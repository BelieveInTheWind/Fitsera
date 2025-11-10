package com.fitsera.fitsera_backend.controller;

import java.util.HashMap;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fitsera.fitsera_backend.dto.AdminCreateProductRequest;
import com.fitsera.fitsera_backend.dto.ProductResponse;
import com.fitsera.fitsera_backend.model.Category;
import com.fitsera.fitsera_backend.model.Listing;
import com.fitsera.fitsera_backend.model.ListingStatus;
import com.fitsera.fitsera_backend.model.Product;
import com.fitsera.fitsera_backend.model.BrandAdmin;
import com.fitsera.fitsera_backend.repository.CategoryRepository;
import com.fitsera.fitsera_backend.repository.ListingRepository;
import com.fitsera.fitsera_backend.repository.ProductRepository;
import com.fitsera.fitsera_backend.repository.TagRepository;
import com.fitsera.fitsera_backend.model.Tag;
import com.fitsera.fitsera_backend.service.BrandAdminService;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/api/v1/admin/products")
@CrossOrigin(origins = {"http://localhost:5173", "http://localhost:5174", "http://localhost:5175"}, allowCredentials = "true")
public class AdminProductController {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final ListingRepository listingRepository;
    private final BrandAdminService brandAdminService;
    private final TagRepository tagRepository;

    public AdminProductController(ProductRepository productRepository,
                                  CategoryRepository categoryRepository,
                                  ListingRepository listingRepository,
                                  BrandAdminService brandAdminService,
                                  TagRepository tagRepository) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.listingRepository = listingRepository;
        this.brandAdminService = brandAdminService;
        this.tagRepository = tagRepository;
    }

    @PostMapping
    public ResponseEntity<?> createProductWithStock(@RequestBody AdminCreateProductRequest req, HttpSession session) {
        Long adminId = (Long) session.getAttribute("brandUserId");
        if (adminId == null) {
            return ResponseEntity.status(401).body("Not authenticated as brand admin");
        }
        BrandAdmin admin = brandAdminService.findById(adminId).orElse(null);
        if (admin == null) {
            return ResponseEntity.status(401).body("Admin session invalid");
        }

        if (req.getTitle() == null || req.getTitle().isBlank()) {
            return ResponseEntity.badRequest().body("title is required");
        }

        // Build product
        Product p = new Product();
        p.setTitle(req.getTitle());
        p.setDescription(req.getDescription());
        p.setBrand(admin.getBrandName());
        String desiredSlug = (req.getSlug() != null && !req.getSlug().isBlank())
                ? req.getSlug()
                : slugify(req.getTitle());
        p.setSlug(ensureUniqueSlug(desiredSlug));
        if (req.getCategoryId() != null) {
            Category c = categoryRepository.findById(req.getCategoryId()).orElse(null);
            if (c != null) p.setCategory(c);
        } else if (req.getCategorySlug() != null && !req.getCategorySlug().isBlank()) {
            Category c = categoryRepository.findBySlug(req.getCategorySlug()).orElse(null);
            if (c != null) p.setCategory(c);
        }
        if (req.getImages() != null && !req.getImages().isEmpty()) {
            p.setImages(req.getImages());
        }
        p.setAttributes(req.getAttributes());

        // Tags (optional): by ids or slugs
        java.util.List<Tag> tags = new java.util.ArrayList<>();
        if (req.getTagIds() != null) {
            for (Long id : req.getTagIds()) {
                if (id != null) tagRepository.findById(id).ifPresent(tags::add);
            }
        }
        if (req.getTagSlugs() != null) {
            for (String slug : req.getTagSlugs()) {
                if (slug != null && !slug.isBlank()) tagRepository.findBySlug(slug).ifPresent(tags::add);
            }
        }
        if (!tags.isEmpty()) {
            // ensure unique
            tags = tags.stream().distinct().toList();
            p.setTags(tags);
        }

        Product saved;
        try {
            saved = productRepository.save(p);
        } catch (DataIntegrityViolationException ex) {
            // Handle rare race on slug uniqueness by regenerating a unique slug
            String fallback = ensureUniqueSlug(p.getSlug() + "-" + System.currentTimeMillis());
            p.setSlug(fallback);
            saved = productRepository.save(p);
        }

        // Create listings based on quantity (defaults to 1)
        int qty = (req.getQuantity() == null || req.getQuantity() < 1) ? 1 : req.getQuantity();
        int created = 0;
        for (int i = 1; i <= qty; i++) {
            try {
                Listing listing = Listing.builder()
                        .sku(generateUniqueSku(saved.getSlug(), i))
                        .product(saved)
                        .size(req.getSize())
                        .color(req.getColor())
                        .pricePerDay(req.getPricePerDay() != null ? req.getPricePerDay() : 0.0)
                        .depositAmount(req.getDepositAmount() != null ? req.getDepositAmount() : 0.0)
                        .conditionScore(req.getConditionScore() != null ? req.getConditionScore() : 8)
                        .status(ListingStatus.AVAILABLE)
                        .build();
                try {
                    listingRepository.save(listing);
                } catch (DataIntegrityViolationException dex) {
                    // Retry a couple times with a different SKU if a unique constraint triggers
                    boolean ok = false;
                    for (int retry = 1; retry <= 3 && !ok; retry++) {
                        String altSku = generateUniqueSku(saved.getSlug(), i) + "-R" + retry;
                        listing.setSku(altSku);
                        try {
                            listingRepository.save(listing);
                            ok = true;
                        } catch (DataIntegrityViolationException ignoredEx) { /* try next */ }
                    }
                    if (!ok) {
                        // Give up on this one listing but continue others
                        continue;
                    }
                }
                created++;
            } catch (Exception ignored) { /* continue next */ }
        }

        ProductResponse resp = new ProductResponse();
        resp.setId(saved.getId());
        resp.setSlug(saved.getSlug());
        resp.setTitle(saved.getTitle());
        resp.setDescription(saved.getDescription());
        resp.setBrand(saved.getBrand());
        resp.setCategoryName(saved.getCategory() != null ? saved.getCategory().getName() : null);
        resp.setImages(saved.getImages());
        resp.setAttributes(saved.getAttributes());

        Map<String, Object> out = new HashMap<>();
        out.put("product", resp);
        out.put("createdListings", created);
        return ResponseEntity.ok(out);
    }

    private String slugify(String input) {
        String s = input.toLowerCase().replaceAll("[^a-z0-9\\s-]", "").replaceAll("\\s+", "-").replaceAll("-+", "-");
        return s.length() > 0 ? s : ("product-" + System.currentTimeMillis());
    }

    private String ensureUniqueSlug(String base) {
        String candidate = base;
        int attempt = 1;
        while (productRepository.findBySlug(candidate).isPresent()) {
            attempt++;
            candidate = base + "-" + attempt;
            // As a last resort, break possible infinite loop by appending timestamp
            if (attempt > 50 && productRepository.findBySlug(candidate).isPresent()) {
                candidate = base + "-" + System.currentTimeMillis();
                break;
            }
        }
        return candidate;
    }

    private String generateUniqueSku(String slug, int index) {
        String base = (slug != null && !slug.isBlank()) ? slug : ("SKU" + System.currentTimeMillis());
        String baseSku = base + "-" + String.format("%03d", index);
        int attempt = 0;
        String result;
        
        while (true) {
            String candidate = (attempt == 0) ? baseSku : baseSku + "-" + attempt;
            if (attempt > 50) {
                candidate = baseSku + "-" + System.currentTimeMillis();
            }
            if (!skuExists(candidate)) {
                result = candidate;
                break;
            }
            attempt++;
        }
        return result.toUpperCase();
    }

    private boolean skuExists(String sku) {
        return listingRepository.findAll().stream().anyMatch(l -> sku.equalsIgnoreCase(l.getSku()));
    }
}
