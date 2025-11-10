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

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
public class BookingControllerSingleDayTest {

    @Autowired private BookingController controller;
    @Autowired private UserRepository userRepo;
    @Autowired private ProductRepository productRepo;
    @Autowired private ListingRepository listingRepo;
    @Autowired private ListingBookingRepository bookingRepo;
    @Autowired private OrderRepository orderRepo;

    private User user;
    private Listing listing;
    private LocalDate day;

    @BeforeEach void setup() {
        orderRepo.deleteAll(); bookingRepo.deleteAll(); listingRepo.deleteAll(); productRepo.deleteAll(); userRepo.deleteAll();
        user = userRepo.save(User.builder().email("single@test.com").password("x").fullName("Single Day").roles(java.util.Set.of("ROLE_USER")).build());
        Product p = productRepo.save(Product.builder().slug("p-1d").title("Dress 1D").brand("B").build());
        listing = listingRepo.save(Listing.builder().sku("SKU-1D").product(p).size("S").color("Red").pricePerDay(9.0).depositAmount(0.0).status(ListingStatus.AVAILABLE).conditionScore(75).build());
        day = LocalDate.now().plusDays(9);

        // booking start=end
        ListingBooking b = new ListingBooking(); b.setListing(listing); b.setStartDate(day); b.setEndDate(day); bookingRepo.save(b);

        Order o = new Order(); o.setUser(user); o.setStatus("PENDING");
        OrderItem i = new OrderItem(); i.setOrder(o); i.setListing(listing); i.setDays(1); i.setPrice(9.0); i.setRentalStart(day); i.setRentalEnd(day);
        o.setItems(new java.util.ArrayList<>(List.of(i)));
        orderRepo.save(o);
    }

    @Test
    void cancelBooking_singleDayRange_isRemoved() {
        Authentication auth = new UsernamePasswordAuthenticationToken(user.getEmail(), null, java.util.List.of());
        controller.cancelBooking(listing.getId(), day.toString(), day.toString(), auth);
        assertThat(bookingRepo.findByListing_IdOrderByStartDateAsc(listing.getId())).isEmpty();
        assertThat(orderRepo.findByUser(user)).isEmpty();
    }
}

