package com.fitsera.fitsera_backend.controller;

import com.fitsera.fitsera_backend.dto.ReviewRequest;
import com.fitsera.fitsera_backend.dto.ReviewResponse;
import com.fitsera.fitsera_backend.service.ReviewService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/reviews")
public class ReviewController {
    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody ReviewRequest request,
                                    @org.springframework.security.core.annotation.AuthenticationPrincipal Object principal) {
        String email = principal instanceof String ? (String) principal
                : (principal instanceof org.springframework.security.core.userdetails.User u ? u.getUsername() : null);
        if (email == null || email.isBlank()) return ResponseEntity.status(401).body("Unauthorized");
        try {
            ReviewResponse resp = reviewService.create(email, request);
            return ResponseEntity.ok(resp);
        } catch (RuntimeException ex) {
            return ResponseEntity.badRequest().body(ex.getMessage());
        }
    }

    @GetMapping("/product/{productId}")
    public ResponseEntity<List<ReviewResponse>> listByProduct(@PathVariable Long productId) {
        return ResponseEntity.ok(reviewService.getForProduct(productId));
    }
}

