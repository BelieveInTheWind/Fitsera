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
import java.util.List;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
public class BookingControllerUnauthorizedTest {

    @Autowired private BookingController controller;
    @Autowired private UserRepository userRepo;
    @Autowired private ProductRepository productRepo;
    @Autowired private ListingRepository listingRepo;
    @Autowired private ListingBookingRepository bookingRepo;
    @Autowired private OrderRepository orderRepo;

    private User owner;
    private User other;
    private Listing listing;
    private LocalDate start;
    private LocalDate end;

    @BeforeEach void setup() {
        orderRepo.deleteAll(); bookingRepo.deleteAll(); listingRepo.deleteAll(); productRepo.deleteAll(); userRepo.deleteAll();
        owner = userRepo.save(User.builder().email("owner@test.com").password("x").fullName("Owner").roles(java.util.Set.of("ROLE_USER")).build());
        other = userRepo.save(User.builder().email("other@test.com").password("x").fullName("Other").roles(java.util.Set.of("ROLE_USER")).build());
        Product p = productRepo.save(Product.builder().slug("p-auth").title("Dress").brand("B").build());
        listing = listingRepo.save(Listing.builder().sku("SKU-AUTH").product(p).size("M").color("Black").pricePerDay(10.0).depositAmount(0.0).status(ListingStatus.AVAILABLE).conditionScore(80).build());
        start = LocalDate.now().plusDays(4); end = start.plusDays(2);

        // booking
        ListingBooking b = new ListingBooking(); b.setListing(listing); b.setStartDate(start); b.setEndDate(end); bookingRepo.save(b);
        // order for 'owner'
        Order o = new Order(); o.setUser(owner); o.setStatus("PENDING");
        OrderItem i = new OrderItem(); i.setOrder(o); i.setListing(listing); i.setDays(3); i.setPrice(30.0); i.setRentalStart(start); i.setRentalEnd(end);
        o.setItems(new java.util.ArrayList<>(List.of(i)));
        orderRepo.save(o);
    }

    @Test
    void cancelBooking_deniedForDifferentUser() {
        Authentication auth = new UsernamePasswordAuthenticationToken(other.getEmail(), null, java.util.List.of());
        assertThatThrownBy(() -> controller.cancelBooking(listing.getId(), start.toString(), end.toString(), auth))
                .isInstanceOf(RuntimeException.class)
                .hasMessageContaining("Unauthorized");
    }
}

