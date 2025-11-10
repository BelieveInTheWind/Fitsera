package com.fitsera.fitsera_backend.dto;

public class OrderItemResponse {
    private Long id;
    private int days;
    private double price;

    // Enriched listing info for UI display
    private Long listingId;
    private String listingSku;
    private String productTitle;
    private Long productId;
    private String imageUrl;

    private java.time.LocalDate rentalStart;
    private java.time.LocalDate rentalEnd;

    public Long getId() {
        return id;
    }
    public void setId(Long id) {
        this.id = id;
    }

    public int getDays() {
        return days;
    }
    public void setDays(int days) {
        this.days = days;
    }

    public double getPrice() {
        return price;
    }
    public void setPrice(double price) {
        this.price = price;
    }

    public Long getListingId() {
        return listingId;
    }
    public void setListingId(Long listingId) {
        this.listingId = listingId;
    }

    public String getListingSku() {
        return listingSku;
    }
    public void setListingSku(String listingSku) {
        this.listingSku = listingSku;
    }

    public String getProductTitle() {
        return productTitle;
    }
    public void setProductTitle(String productTitle) {
        this.productTitle = productTitle;
    }
    public Long getProductId() { return productId; }
    public void setProductId(Long productId) { this.productId = productId; }

    public String getImageUrl() {
        return imageUrl;
    }
    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public java.time.LocalDate getRentalStart() {
        return rentalStart;
    }
    public void setRentalStart(java.time.LocalDate rentalStart) {
        this.rentalStart = rentalStart;
    }

    public java.time.LocalDate getRentalEnd() {
        return rentalEnd;
    }
    public void setRentalEnd(java.time.LocalDate rentalEnd) {
        this.rentalEnd = rentalEnd;
    }
}
