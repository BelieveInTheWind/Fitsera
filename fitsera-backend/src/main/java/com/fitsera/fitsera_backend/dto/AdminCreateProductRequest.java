package com.fitsera.fitsera_backend.dto;

import java.util.List;

import lombok.Data;

@Data
public class AdminCreateProductRequest {
    private String slug;
    private String title;
    private String description;
    private Long categoryId; // optional
    private String categorySlug; // optional
    private List<String> images; // optional
    private String attributes; // optional
    private List<Long> tagIds; // optional
    private List<String> tagSlugs; // optional

    // Listing defaults and stock
    private String size; // optional
    private String color; // optional
    private Double pricePerDay; // optional
    private Double depositAmount; // optional
    private Integer conditionScore; // optional
    private Integer quantity; // number of listings to create (defaults to 1)
}
