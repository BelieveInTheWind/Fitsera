package com.fitsera.fitsera_backend;

import com.fitsera.fitsera_backend.controller.BookingController;
import com.fitsera.fitsera_backend.model.*;
import com.fitsera.fitsera_backend.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
public class BookingControllerMultiItemTest {

    @Autowired private BookingController bookingController;
    @Autowired private UserRepository userRepository;
    @Autowired private ProductRepository productRepository;
    @Autowired private ListingRepository listingRepository;
    @Autowired private ListingBookingRepository bookingRepository;
    @Autowired private OrderRepository orderRepository;

    private User user;
    private Listing l1;
    private Listing l2;
    private LocalDate s1;
    private LocalDate e1;

    @BeforeEach
    void setup() {
        orderRepository.deleteAll();
        bookingRepository.deleteAll();
        listingRepository.deleteAll();
        productRepository.deleteAll();
        userRepository.deleteAll();

        user = userRepository.save(User.builder()
                .email("u2@test.com")
                .password("x")
                .fullName("U Two")
                .roles(java.util.Set.of("ROLE_USER"))
                .build());

        Product p = productRepository.save(Product.builder().slug("p-m").title("Dress M").brand("B").build());
        l1 = listingRepository.save(Listing.builder().sku("SKU-1").product(p).size("S").color("Red").pricePerDay(10.0).depositAmount(0.0).status(ListingStatus.AVAILABLE).conditionScore(90).build());
        l2 = listingRepository.save(Listing.builder().sku("SKU-2").product(p).size("M").color("Blue").pricePerDay(12.0).depositAmount(0.0).status(ListingStatus.AVAILABLE).conditionScore(85).build());

        s1 = LocalDate.now().plusDays(7);
        e1 = s1.plusDays(2);

        // Bookings for both listings
        var b1 = new ListingBooking(); b1.setListing(l1); b1.setStartDate(s1); b1.setEndDate(e1);
        var b2 = new ListingBooking(); b2.setListing(l2); b2.setStartDate(s1.plusDays(10)); b2.setEndDate(e1.plusDays(10));
        bookingRepository.save(b1);
        bookingRepository.save(b2);

        // Order with two items
        Order o = new Order();
        o.setUser(user);
        o.setStatus("PENDING");
        OrderItem i1 = new OrderItem(); i1.setOrder(o); i1.setListing(l1); i1.setDays(3); i1.setPrice(30.0); i1.setRentalStart(s1); i1.setRentalEnd(e1);
        OrderItem i2 = new OrderItem(); i2.setOrder(o); i2.setListing(l2); i2.setDays(3); i2.setPrice(36.0); i2.setRentalStart(s1.plusDays(10)); i2.setRentalEnd(e1.plusDays(10));
        o.setItems(new ArrayList<>(List.of(i1, i2)));
        orderRepository.save(o);
    }

    @Test
    void cancelBooking_removesOnlyMatchingItem_andKeepsOrder() {
        Authentication auth = new UsernamePasswordAuthenticationToken(user.getEmail(), null, java.util.List.of());

        // Before: two bookings, one order with 2 items
        assertThat(bookingRepository.findByListing_IdOrderByStartDateAsc(l1.getId())).isNotEmpty();
        assertThat(bookingRepository.findByListing_IdOrderByStartDateAsc(l2.getId())).isNotEmpty();
        assertThat(orderRepository.findByUser(user)).hasSize(1);
        assertThat(orderRepository.findByUser(user).get(0).getItems()).hasSize(2);

        // Cancel for l1/s1..e1
        bookingController.cancelBooking(l1.getId(), s1.toString(), e1.toString(), auth);

        // After: l1 booking removed, l2 remains; order still exists with 1 item
        assertThat(bookingRepository.findByListing_IdAndStartDateAndEndDate(l1.getId(), s1, e1)).isEmpty();
        assertThat(bookingRepository.findByListing_IdOrderByStartDateAsc(l2.getId())).isNotEmpty();

        var orders = orderRepository.findByUser(user);
        assertThat(orders).hasSize(1);
        assertThat(orders.get(0).getItems()).hasSize(1);
        assertThat(orders.get(0).getItems().get(0).getListing().getId()).isEqualTo(l2.getId());
    }
}

