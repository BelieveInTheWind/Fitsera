package com.fitsera.fitsera_backend.repository;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.fitsera.fitsera_backend.model.Listing;
import com.fitsera.fitsera_backend.model.ListingStatus;

public interface ListingRepository extends JpaRepository<Listing, Long> {
    List<Listing> findByProductId(Long productId);
    List<Listing> findBySize(String size);
    List<Listing> findByStatus(String status);

    @Query("SELECT l FROM Listing l WHERE l.id NOT IN (" +
       "SELECT lb.listing.id FROM ListingBooking lb " +
       "WHERE (lb.startDate <= :endDate AND lb.endDate >= :startDate))")
    List<Listing> findAvailableListings(@Param("startDate") LocalDate startDate,
                                    @Param("endDate") LocalDate endDate);

    @Query("SELECT l FROM Listing l JOIN l.product p " +
           "WHERE (:productId IS NULL OR p.id = :productId) " +
           "AND (:size IS NULL OR l.size = :size) " +
           "AND (:colorLower IS NULL OR lower(l.color) = :colorLower) " +
           "AND (:status IS NULL OR l.status = :status) " +
           "AND (:brand IS NULL OR p.brand = :brand) " +
           "AND (:tagLower IS NULL OR EXISTS (SELECT t FROM p.tags t WHERE lower(t.name) = :tagLower)) " +
           "AND (:categoryId IS NULL OR p.category.id = :categoryId) " +
           "AND (:priceMin IS NULL OR l.pricePerDay >= :priceMin) " +
           "AND (:priceMax IS NULL OR l.pricePerDay <= :priceMax) " +
           "AND (:qPattern IS NULL OR LOWER(p.title) LIKE :qPattern)"
    )
    List<Listing> searchListings(
            @Param("productId") Long productId,
            @Param("size") String size,
            @Param("colorLower") String colorLower,
            @Param("status") ListingStatus status,
            @Param("brand") String brand,
            @Param("tagLower") String tagLower,
            @Param("categoryId") Long categoryId,
            @Param("priceMin") Double priceMin,
            @Param("priceMax") Double priceMax,
            @Param("qPattern") String qPattern
    );

    @Query("SELECT DISTINCT p.brand FROM Listing l JOIN l.product p WHERE p.brand IS NOT NULL")
    List<String> findDistinctBrandsFromListings();

    @Query("SELECT DISTINCT p.category FROM Listing l JOIN l.product p WHERE p.category IS NOT NULL")
    List<com.fitsera.fitsera_backend.model.Category> findDistinctCategoriesFromListings();

    @Query("SELECT DISTINCT t.name FROM Listing l JOIN l.product p JOIN p.tags t WHERE t.name IS NOT NULL")
    List<String> findDistinctTagNamesFromListings();

    @Query("SELECT DISTINCT LOWER(l.color) FROM Listing l WHERE l.color IS NOT NULL AND l.color <> '' AND l.status = com.fitsera.fitsera_backend.model.ListingStatus.AVAILABLE")
    List<String> findDistinctColorsFromListings();
}
