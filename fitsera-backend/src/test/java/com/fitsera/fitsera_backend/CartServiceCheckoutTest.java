package com.fitsera.fitsera_backend;

import com.fitsera.fitsera_backend.model.*;
import com.fitsera.fitsera_backend.repository.*;
import com.fitsera.fitsera_backend.service.CartService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
public class CartServiceCheckoutTest {

    @Autowired private CartService cartService;
    @Autowired private UserRepository userRepository;
    @Autowired private ProductRepository productRepository;
    @Autowired private ListingRepository listingRepository;
    @Autowired private CartRepository cartRepository;
    @Autowired private ListingBookingRepository bookingRepository;

    private User user;
    private Listing listing;

    @BeforeEach
    void setup() {
        bookingRepository.deleteAll();
        cartRepository.deleteAll();
        listingRepository.deleteAll();
        productRepository.deleteAll();
        userRepository.deleteAll();

        user = userRepository.save(User.builder()
                .email("buyer@test.com")
                .password("x")
                .fullName("Buyer Test")
                .roles(java.util.Set.of("ROLE_USER"))
                .build());

        Product p = productRepository.save(Product.builder().slug("p-c").title("Dress C").brand("B").build());
        listing = listingRepository.save(Listing.builder().sku("SKU-C").product(p).size("M").color("Black").pricePerDay(20.0).depositAmount(0.0).status(ListingStatus.AVAILABLE).conditionScore(88).build());

        Cart cart = new Cart();
        cart.setUser(user);
        cart.setUpdatedAt(java.time.LocalDateTime.now());
        cart.setItems(new ArrayList<>());
        cart = cartRepository.save(cart);

        CartItem ci = new CartItem();
        ci.setCart(cart);
        ci.setListing(listing);
        ci.setRentalStart(LocalDate.now().plusDays(3));
        ci.setRentalEnd(LocalDate.now().plusDays(6));
        ci.setQty(1);
        ci.setPricePerDay(listing.getPricePerDay());
        cart.getItems().add(ci);
        cartRepository.save(cart);
    }

    @Test
    void checkout_createsOrder_andBookings_andClearsCart() {
        var response = cartService.checkout(user);
        assertThat(response.getId()).isNotNull();
        assertThat(response.getItems()).hasSize(1);

        // Booking created
        var bookings = bookingRepository.findByListing_IdOrderByStartDateAsc(listing.getId());
        assertThat(bookings).hasSize(1);

        // Cart cleared
        var refreshedCart = cartRepository.findByUser(user).orElseThrow();
        assertThat(refreshedCart.getItems()).isEmpty();
    }
}

