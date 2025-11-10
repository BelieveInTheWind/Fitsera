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

import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
@org.springframework.transaction.annotation.Transactional
public class BookingControllerTest {

    @Autowired private BookingController bookingController;
    @Autowired private UserRepository userRepository;
    @Autowired private ProductRepository productRepository;
    @Autowired private ListingRepository listingRepository;
    @Autowired private ListingBookingRepository bookingRepository;
    @Autowired private OrderRepository orderRepository;

    private User user;
    private Listing listing;
    private LocalDate start;
    private LocalDate end;

    @BeforeEach
    void setup() {
        orderRepository.deleteAll();
        bookingRepository.deleteAll();
        listingRepository.deleteAll();
        productRepository.deleteAll();
        userRepository.deleteAll();

        user = User.builder()
                .email("u@test.com")
                .password("x")
                .fullName("U Test")
                .roles(java.util.Set.of("ROLE_USER"))
                .build();
        user = userRepository.save(user);

        Product p = Product.builder()
                .slug("p-1")
                .title("Dress")
                .brand("Brand")
                .build();
        p = productRepository.save(p);

        listing = Listing.builder()
                .sku("SKU-1")
                .product(p)
                .size("M")
                .color("Red")
                .pricePerDay(10.0)
                .depositAmount(0.0)
                .status(ListingStatus.AVAILABLE)
                .conditionScore(90)
                .build();
        listing = listingRepository.save(listing);

        start = LocalDate.now().plusDays(5);
        end = start.plusDays(3);

        // booking row
        ListingBooking lb = new ListingBooking();
        lb.setListing(listing);
        lb.setStartDate(start);
        lb.setEndDate(end);
        bookingRepository.save(lb);

        // order + item
        Order order = new Order();
        order.setUser(user);
        order.setStatus("PENDING");
        OrderItem item = new OrderItem();
        item.setOrder(order);
        item.setListing(listing);
        item.setDays(4);
        item.setPrice(40.0);
        item.setRentalStart(start);
        item.setRentalEnd(end);
        order.setItems(new java.util.ArrayList<>(List.of(item)));
        orderRepository.save(order);
    }

    @Test
    void cancelBooking_removesBooking_andOrderItem() {
        Authentication auth = new UsernamePasswordAuthenticationToken(user.getEmail(), null, java.util.List.of());

        // sanity: present before
        assertThat(bookingRepository.findByListing_IdOrderByStartDateAsc(listing.getId())).isNotEmpty();
        assertThat(orderRepository.findByUser(user)).hasSize(1);
        assertThat(orderRepository.findByUser(user).get(0).getItems()).hasSize(1);

        bookingController.cancelBooking(listing.getId(), start.toString(), end.toString(), auth);

        // bookings removed
        assertThat(bookingRepository.findByListing_IdOrderByStartDateAsc(listing.getId())).isEmpty();

        // order item removed and order deleted (since empty)
        assertThat(orderRepository.findByUser(user)).isEmpty();
    }
}
