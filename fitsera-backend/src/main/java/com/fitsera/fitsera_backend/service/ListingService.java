package com.fitsera.fitsera_backend.service;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.fitsera.fitsera_backend.dto.ListingRequest;
import com.fitsera.fitsera_backend.dto.ListingResponse;
import com.fitsera.fitsera_backend.dto.FacetsResponse;
import com.fitsera.fitsera_backend.dto.BookingRangeResponse;
import com.fitsera.fitsera_backend.dto.FacetCategory;
import com.fitsera.fitsera_backend.model.Listing;
import com.fitsera.fitsera_backend.model.ListingStatus;
import com.fitsera.fitsera_backend.model.Product;
import com.fitsera.fitsera_backend.repository.ListingRepository;
import com.fitsera.fitsera_backend.repository.ProductRepository;
import com.fitsera.fitsera_backend.repository.ListingBookingRepository;
import com.fitsera.fitsera_backend.repository.ReviewRepository;

@Service
public class ListingService {
    private final ListingRepository listingRepository;
    private final ProductRepository productRepository;
    private final ListingBookingRepository listingBookingRepository;
    private final ReviewRepository reviewRepository;

    public ListingService(ListingRepository listingRepository, ProductRepository productRepository, ListingBookingRepository listingBookingRepository, ReviewRepository reviewRepository) {
        this.listingRepository = listingRepository;
        this.productRepository = productRepository;
        this.listingBookingRepository = listingBookingRepository;
        this.reviewRepository = reviewRepository;
    }

    public ListingResponse createListing(ListingRequest request) {
        Product product = productRepository.findById(request.getProductId())
                .orElseThrow(() -> new RuntimeException("Product not found"));

        Listing listing = Listing.builder()
                .sku(request.getSku())
                .product(product)
                .size(request.getSize())
                .color(request.getColor())
                .pricePerDay(request.getPricePerDay())
                .depositAmount(request.getDepositAmount())
                .status(ListingStatus.valueOf(request.getStatus()))
                .conditionScore(request.getConditionScore())
                .build();

        Listing saved = listingRepository.save(listing);
        return mapToResponse(saved);
    }

    public List<ListingResponse> getAllListings() {
        LocalDate today = LocalDate.now();
        LocalDate horizon = today.plusYears(1); // treat any upcoming booking within 1 year as not rentable
        var available = listingRepository.findAvailableListings(today, horizon)
                .stream()
                .filter(l -> l.getStatus() == com.fitsera.fitsera_backend.model.ListingStatus.AVAILABLE)
                .collect(Collectors.toList());
        return available.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    public ListingResponse getListing(Long id) {
        Listing listing = listingRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Listing not found"));
        return mapToResponse(listing);
    }

    public java.util.List<ListingResponse> getAllByProduct(Long productId) {
        var list = listingRepository.findByProductId(productId);
        if (list == null) return java.util.List.of();
        return list.stream().map(this::mapToResponse).collect(java.util.stream.Collectors.toList());
    }

    private ListingResponse mapToResponse(Listing listing) {
        ListingResponse res = new ListingResponse();
        res.setId(listing.getId());
        res.setSku(listing.getSku());
        res.setProductId(listing.getProduct().getId());
        res.setProductTitle(listing.getProduct().getTitle());
        res.setProductBrand(listing.getProduct().getBrand());
        if (listing.getProduct().getImages() != null && !listing.getProduct().getImages().isEmpty()) {
            res.setImageUrl(listing.getProduct().getImages().get(0));
        }
        res.setSize(listing.getSize());
        res.setColor(listing.getColor());
        res.setPricePerDay(listing.getPricePerDay());
        res.setDepositAmount(listing.getDepositAmount());
        res.setStatus(listing.getStatus().name());
        res.setConditionScore(listing.getConditionScore());
        try {
            var reviews = reviewRepository.findByProduct_Id(listing.getProduct().getId());
            int count = reviews != null ? reviews.size() : 0;
            double avg = 0.0;
            if (count > 0) {
                avg = reviews.stream().filter(r -> r.getRating() != null).mapToInt(r -> r.getRating()).average().orElse(0.0);
            }
            res.setProductReviewCount(count);
            res.setProductAverageRating(count > 0 ? Math.round(avg * 10.0) / 10.0 : 0.0);
        } catch (Exception ignored) {}
        return res;
    }

    public Listing updateListing(Long id, Listing update) {
        Listing existing = listingRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Listing not found"));
        existing.setSku(update.getSku());
        existing.setSize(update.getSize());
        existing.setColor(update.getColor());
        existing.setPricePerDay(update.getPricePerDay());
        existing.setDepositAmount(update.getDepositAmount());
        existing.setStatus(update.getStatus());
        existing.setConditionScore(update.getConditionScore());
        return listingRepository.save(existing);
    }

    public void deleteListing(Long id) {
        Listing listing = listingRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Listing not found"));
        listingRepository.delete(listing);
    }

    public List<ListingResponse> filterListings(Long productId,
                                                String size,
                                                String status,
                                                String color,
                                                String brand,
                                                String tagName,
                                                Long categoryId,
                                                Double priceMin,
                                                Double priceMax,
                                                String q,
                                                LocalDate from,
                                                LocalDate to) {
        String qPattern = (q != null && !q.isBlank()) ? ("%" + q.toLowerCase() + "%") : null;
        String tagLower = (tagName != null && !tagName.isBlank()) ? tagName.trim().toLowerCase() : null;
        String colorLower = (color != null && !color.isBlank()) ? color.trim().toLowerCase() : null;
        List<Listing> base = listingRepository.searchListings(
                productId,
                size,
                colorLower,
                status != null ? ListingStatus.valueOf(status) : null,
                brand,
                tagLower,
                categoryId,
                priceMin,
                priceMax,
                qPattern
        );

        // Show only AVAILABLE by default unless status explicitly filtered
        if (status == null || status.isBlank()) {
            base = base.stream()
                    .filter(l -> l.getStatus() == ListingStatus.AVAILABLE)
                    .collect(Collectors.toList());
        }

        // Only apply booking availability filter when the client provides both dates
        if (from != null && to != null) {
            List<Listing> available = listingRepository.findAvailableListings(from, to);
            var availableIds = available.stream().map(Listing::getId).collect(Collectors.toSet());
            base = base.stream().filter(l -> availableIds.contains(l.getId())).collect(Collectors.toList());
        }

        return base.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    public FacetsResponse getFacets() {
        var brands = listingRepository.findDistinctBrandsFromListings();
        var categories = listingRepository.findDistinctCategoriesFromListings()
                .stream()
                .map(c -> new FacetCategory(c.getId(), c.getName()))
                .collect(Collectors.toList());
        var colors = listingRepository.findDistinctColorsFromListings();
        if (colors == null) colors = java.util.List.of();
        colors = colors.stream()
                .filter(c -> c != null && !c.isBlank())
                .map(String::toLowerCase)
                .distinct()
                .sorted()
                .collect(Collectors.toList());
        return new FacetsResponse(brands, categories, colors);
    }

    public java.util.List<String> getOccasionTags() {
        var names = listingRepository.findDistinctTagNamesFromListings();
        return names == null ? java.util.List.of() : names.stream()
                .filter(n -> n != null && !n.isBlank())
                .map(n -> n.toLowerCase())
                .distinct()
                .sorted()
                .collect(java.util.stream.Collectors.toList());
    }

    public java.util.List<BookingRangeResponse> getBookingsForListing(Long listingId) {
        var bookings = listingBookingRepository.findByListing_IdOrderByStartDateAsc(listingId);
        if (bookings == null) return java.util.List.of();
        return bookings.stream()
                .map(b -> new BookingRangeResponse(b.getStartDate(), b.getEndDate()))
                .collect(java.util.stream.Collectors.toList());
    }
}
