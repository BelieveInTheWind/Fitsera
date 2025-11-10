package com.fitsera.fitsera_backend.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fitsera.fitsera_backend.dto.ListingRequest;
import com.fitsera.fitsera_backend.dto.ListingResponse;
import com.fitsera.fitsera_backend.model.ListingStatus;
import com.fitsera.fitsera_backend.model.Product;
import com.fitsera.fitsera_backend.model.BrandAdmin;
import com.fitsera.fitsera_backend.repository.ProductRepository;
import com.fitsera.fitsera_backend.service.BrandAdminService;
import com.fitsera.fitsera_backend.service.ListingService;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/api/v1/admin/listings")
@CrossOrigin(origins = {"http://localhost:5173", "http://localhost:5174", "http://localhost:5175"}, allowCredentials = "true")
public class AdminListingController {

    private final ListingService listingService;
    private final ProductRepository productRepository;
    private final BrandAdminService brandAdminService;

    public AdminListingController(ListingService listingService,
                                  ProductRepository productRepository,
                                  BrandAdminService brandAdminService) {
        this.listingService = listingService;
        this.productRepository = productRepository;
        this.brandAdminService = brandAdminService;
    }

    @GetMapping
    public ResponseEntity<?> listForProduct(@RequestParam Long productId, HttpSession session) {
        Long adminId = (Long) session.getAttribute("brandUserId");
        if (adminId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Not authenticated as brand admin");
        BrandAdmin admin = brandAdminService.findById(adminId).orElse(null);
        if (admin == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Admin session invalid");
        Product p = productRepository.findById(productId).orElse(null);
        if (p == null) return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Product not found");
        if (p.getBrand() != null && admin.getBrandName() != null && !p.getBrand().equalsIgnoreCase(admin.getBrandName())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Not authorized for this product");
        }
        return ResponseEntity.ok(listingService.getAllByProduct(productId));
    }

    @PostMapping
    public ResponseEntity<?> createListingForBrand(@RequestBody ListingRequest request, HttpSession session) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Listing creation is disabled");
    }
}
