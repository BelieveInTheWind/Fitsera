package com.fitsera.fitsera_backend.controller;

import com.fitsera.fitsera_backend.dto.ReviewResponse;
import com.fitsera.fitsera_backend.model.BrandAdmin;
import com.fitsera.fitsera_backend.service.BrandAdminService;
import com.fitsera.fitsera_backend.service.ReviewService;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/reviews")
@CrossOrigin(origins = {"http://localhost:5173", "http://localhost:5174", "http://localhost:5175"}, allowCredentials = "true")
public class AdminReviewController {
    private final ReviewService reviewService;
    private final BrandAdminService brandAdminService;

    public AdminReviewController(ReviewService reviewService, BrandAdminService brandAdminService) {
        this.reviewService = reviewService;
        this.brandAdminService = brandAdminService;
    }

    @GetMapping
    public ResponseEntity<?> listForBrand(HttpSession session) {
        Long adminId = (Long) session.getAttribute("brandUserId");
        if (adminId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Not authenticated as brand admin");
        BrandAdmin admin = brandAdminService.findById(adminId).orElse(null);
        if (admin == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Admin session invalid");
        List<ReviewResponse> list = reviewService.getForBrand(admin.getBrandName());
        return ResponseEntity.ok(list);
    }
}

