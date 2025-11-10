package com.fitsera.fitsera_backend.controller;

import java.time.LocalDate;
import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fitsera.fitsera_backend.dto.ListingRequest;
import com.fitsera.fitsera_backend.dto.ListingResponse;
import com.fitsera.fitsera_backend.dto.FacetsResponse;
import com.fitsera.fitsera_backend.dto.BookingRangeResponse;
import com.fitsera.fitsera_backend.model.Listing;
import com.fitsera.fitsera_backend.service.ListingService;

@RestController
@RequestMapping("/api/v1/listings")
public class ListingController {
    private final ListingService listingService;

    public ListingController(ListingService listingService) {
        this.listingService = listingService;
    }

    @GetMapping
    public ResponseEntity<List<ListingResponse>> getListings() {
        return ResponseEntity.ok(listingService.getAllListings());
    }

    @GetMapping("/{id:\\d+}")
    public ResponseEntity<ListingResponse> getListing(@PathVariable Long id) {
        return ResponseEntity.ok(listingService.getListing(id));
    }

    @PostMapping
    public ResponseEntity<ListingResponse> createListing(@RequestBody ListingRequest request) {
        return ResponseEntity.ok(listingService.createListing(request));
    }

    @PutMapping("/{id:\\d+}")
    public ResponseEntity<Listing> updateListing(@PathVariable Long id,
                                                @RequestBody Listing listing) {
        return ResponseEntity.ok(listingService.updateListing(id, listing));
    }

    @DeleteMapping("/{id:\\d+}")
    public ResponseEntity<Void> deleteListing(@PathVariable Long id) {
        listingService.deleteListing(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/filter")
    public ResponseEntity<List<ListingResponse>> filterListings(
            @RequestParam(required = false) Long productId,
            @RequestParam(required = false) String size,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String color,
            @RequestParam(required = false) String brand,
            @RequestParam(required = false) String tag,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Double priceMin,
            @RequestParam(required = false) Double priceMax,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to
    ) {
        LocalDate startDate = (from != null && !from.isBlank()) ? LocalDate.parse(from) : null;
        LocalDate endDate = (to != null && !to.isBlank()) ? LocalDate.parse(to) : null;
        return ResponseEntity.ok(
                listingService.filterListings(
                        productId,
                        size,
                        status,
                        color,
                        brand,
                        tag,
                        categoryId,
                        priceMin,
                        priceMax,
                        q,
                        startDate,
                        endDate)
        );
    }

    @GetMapping("/facets")
    public ResponseEntity<FacetsResponse> getFacets() {
        return ResponseEntity.ok(listingService.getFacets());
    }

    @GetMapping("/occasions")
    public ResponseEntity<java.util.List<String>> getOccasionTags() {
        return ResponseEntity.ok(listingService.getOccasionTags());
    }

    @GetMapping("/{id}/bookings")
    public ResponseEntity<java.util.List<BookingRangeResponse>> getBookings(@PathVariable Long id) {
        return ResponseEntity.ok(listingService.getBookingsForListing(id));
    }
}
