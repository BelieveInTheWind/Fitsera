package com.fitsera.fitsera_backend.controller;

import java.time.LocalDate;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import org.springframework.transaction.annotation.Transactional;

import java.util.Iterator;

import com.fitsera.fitsera_backend.model.User;
import com.fitsera.fitsera_backend.model.Order;
import com.fitsera.fitsera_backend.model.OrderItem;
import com.fitsera.fitsera_backend.repository.ListingBookingRepository;
import com.fitsera.fitsera_backend.repository.OrderRepository;
import com.fitsera.fitsera_backend.repository.UserRepository;

@org.springframework.web.bind.annotation.CrossOrigin(origins = {"http://localhost:5173"})
@RestController
@RequestMapping("/api/v1/bookings")
public class BookingController {
    private final ListingBookingRepository bookingRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;

    public BookingController(ListingBookingRepository bookingRepository,
                             OrderRepository orderRepository,
                             UserRepository userRepository) {
        this.bookingRepository = bookingRepository;
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
    }

    private User me(Authentication auth) {
        String email = auth.getName();
        return userRepository.findByEmail(email).orElseThrow(() -> new RuntimeException("User not found"));
    }

    @DeleteMapping
    @Transactional
    public ResponseEntity<Void> cancelBooking(@RequestParam Long listingId,
                                              @RequestParam String start,
                                              @RequestParam String end,
                                              Authentication auth) {
        return ResponseEntity.status(403).build();
    }
}
