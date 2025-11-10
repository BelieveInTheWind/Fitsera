package com.fitsera.fitsera_backend;

import com.fitsera.fitsera_backend.model.*;
import com.fitsera.fitsera_backend.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
public class ListingAvailabilityTest {

    @Autowired private ProductRepository productRepository;
    @Autowired private ListingRepository listingRepository;
    @Autowired private ListingBookingRepository bookingRepository;

    private Listing l1;
    private Listing l2;

    @BeforeEach
    void setup() {
        bookingRepository.deleteAll();
        listingRepository.deleteAll();
        productRepository.deleteAll();

        Product p = Product.builder().slug("p-x").title("Dress X").brand("B").build();
        p = productRepository.save(p);

        l1 = Listing.builder().sku("SKU-A").product(p).size("S").color("Red").pricePerDay(12.0).depositAmount(0.0).status(ListingStatus.AVAILABLE).conditionScore(80).build();
        l2 = Listing.builder().sku("SKU-B").product(p).size("M").color("Blue").pricePerDay(15.0).depositAmount(0.0).status(ListingStatus.AVAILABLE).conditionScore(85).build();
        l1 = listingRepository.save(l1);
        l2 = listingRepository.save(l2);

        LocalDate bookedStart = LocalDate.now().plusDays(2);
        LocalDate bookedEnd = bookedStart.plusDays(2);
        ListingBooking lb = new ListingBooking();
        lb.setListing(l1);
        lb.setStartDate(bookedStart);
        lb.setEndDate(bookedEnd);
        bookingRepository.save(lb);
    }

    @Test
    void findAvailableListings_excludesOverlaps() {
        LocalDate from = LocalDate.now();
        LocalDate to = from.plusYears(1);
        List<Listing> available = listingRepository.findAvailableListings(from, to);
        assertThat(available).extracting(Listing::getId).doesNotContain(l1.getId());
        assertThat(available).extracting(Listing::getId).contains(l2.getId());
    }
}

