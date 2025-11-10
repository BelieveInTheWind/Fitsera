package com.fitsera.fitsera_backend.repository;

import java.time.LocalDate;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.fitsera.fitsera_backend.model.ListingBooking;
import java.util.List;

public interface ListingBookingRepository extends JpaRepository<ListingBooking, Long> {
    @Query("""
        SELECT COUNT(lb) > 0 FROM ListingBooking lb
        WHERE lb.listing.id = :listingId
          AND lb.startDate <= :endDate
          AND lb.endDate   >= :startDate
    """)
    boolean existsOverlap(@org.springframework.data.repository.query.Param("listingId") Long listingId,
                          @org.springframework.data.repository.query.Param("startDate") LocalDate startDate,
                          @org.springframework.data.repository.query.Param("endDate") LocalDate endDate);

    java.util.List<ListingBooking> findByListing_IdOrderByStartDateAsc(Long listingId);

    java.util.List<ListingBooking> findByListing_IdAndStartDateAndEndDate(Long listingId, LocalDate startDate, LocalDate endDate);
}
