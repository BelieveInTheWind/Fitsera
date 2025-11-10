package com.fitsera.fitsera_backend;

import com.fitsera.fitsera_backend.model.Listing;
import com.fitsera.fitsera_backend.model.ListingBooking;
import com.fitsera.fitsera_backend.model.ListingStatus;
import com.fitsera.fitsera_backend.model.Product;
import com.fitsera.fitsera_backend.repository.ListingBookingRepository;
import com.fitsera.fitsera_backend.repository.ListingRepository;
import com.fitsera.fitsera_backend.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
public class BookingOverlapQueryTest {

    @Autowired private ListingBookingRepository bookingRepo;
    @Autowired private ListingRepository listingRepo;
    @Autowired private ProductRepository productRepo;

    private Listing listing;
    private LocalDate s;
    private LocalDate e;

    @BeforeEach
    void setup() {
        bookingRepo.deleteAll();
        listingRepo.deleteAll();
        productRepo.deleteAll();

        Product p = productRepo.save(Product.builder().slug("p-ov").title("Overlap").brand("B").build());
        listing = listingRepo.save(Listing.builder().sku("SKU-OV").product(p).size("M").color("Black").pricePerDay(10.0).depositAmount(0.0).status(ListingStatus.AVAILABLE).conditionScore(80).build());

        s = LocalDate.now().plusDays(5);
        e = s.plusDays(3); // 4 days inclusive

        ListingBooking b = new ListingBooking();
        b.setListing(listing);
        b.setStartDate(s);
        b.setEndDate(e);
        bookingRepo.save(b);
    }

    @Test
    void existsOverlap_trueForInclusiveBoundaries() {
        // exact same
        assertThat(bookingRepo.existsOverlap(listing.getId(), s, e)).isTrue();
        // starts before, ends inside
        assertThat(bookingRepo.existsOverlap(listing.getId(), s.minusDays(2), s.plusDays(1))).isTrue();
        // starts inside, ends after
        assertThat(bookingRepo.existsOverlap(listing.getId(), e.minusDays(1), e.plusDays(2))).isTrue();
        // inside entirely
        assertThat(bookingRepo.existsOverlap(listing.getId(), s.plusDays(1), e.minusDays(1))).isTrue();
        // touches end boundary
        assertThat(bookingRepo.existsOverlap(listing.getId(), e, e.plusDays(2))).isTrue();
        // touches start boundary
        assertThat(bookingRepo.existsOverlap(listing.getId(), s.minusDays(2), s)).isTrue();
    }

    @Test
    void existsOverlap_falseWhenOutside() {
        // completely before
        assertThat(bookingRepo.existsOverlap(listing.getId(), s.minusDays(5), s.minusDays(1))).isFalse();
        // completely after
        assertThat(bookingRepo.existsOverlap(listing.getId(), e.plusDays(1), e.plusDays(4))).isFalse();
    }
}

