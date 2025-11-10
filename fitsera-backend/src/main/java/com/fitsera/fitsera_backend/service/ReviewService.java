package com.fitsera.fitsera_backend.service;

import com.fitsera.fitsera_backend.dto.ReviewRequest;
import com.fitsera.fitsera_backend.dto.ReviewResponse;
import com.fitsera.fitsera_backend.model.Order;
import com.fitsera.fitsera_backend.model.Product;
import com.fitsera.fitsera_backend.model.Review;
import com.fitsera.fitsera_backend.model.User;
import com.fitsera.fitsera_backend.repository.OrderRepository;
import com.fitsera.fitsera_backend.repository.ProductRepository;
import com.fitsera.fitsera_backend.repository.ReviewRepository;
import com.fitsera.fitsera_backend.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class ReviewService {
    private final ReviewRepository reviewRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;

    public ReviewService(ReviewRepository reviewRepository,
                         UserRepository userRepository,
                         ProductRepository productRepository,
                         OrderRepository orderRepository) {
        this.reviewRepository = reviewRepository;
        this.userRepository = userRepository;
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
    }

    public ReviewResponse create(String userEmail, ReviewRequest req) {
        if (userEmail == null || userEmail.isBlank()) throw new RuntimeException("Unauthorized");
        if (req.getOrderId() == null || req.getProductId() == null || req.getRating() == null)
            throw new RuntimeException("orderId, productId and rating are required");
        if (req.getRating() < 1 || req.getRating() > 5) throw new RuntimeException("rating must be 1-5");

        User user = userRepository.findByEmail(userEmail).orElseThrow(() -> new RuntimeException("User not found"));
        Order order = orderRepository.findById(req.getOrderId()).orElseThrow(() -> new RuntimeException("Order not found"));
        if (!order.getUser().getId().equals(user.getId())) throw new RuntimeException("Cannot review another user's order");
        if (order.getStatus() == null || !order.getStatus().equalsIgnoreCase("RETURNED"))
            throw new RuntimeException("You can only review after returning your rental");

        Product product = productRepository.findById(req.getProductId()).orElseThrow(() -> new RuntimeException("Product not found"));

        // Ensure the product is part of the order
        boolean matches = order.getItems() != null && order.getItems().stream().anyMatch(it ->
                it.getListing() != null && it.getListing().getProduct() != null &&
                        it.getListing().getProduct().getId().equals(product.getId())
        );
        if (!matches) throw new RuntimeException("Product not found in this order");

        if (reviewRepository.existsByUserAndProductAndOrder(user, product, order))
            throw new RuntimeException("You already reviewed this order");

        Review r = new Review();
        r.setUser(user);
        r.setOrder(order);
        r.setProduct(product);
        r.setRating(req.getRating());
        r.setComment(req.getComment());
        Review saved = reviewRepository.save(r);
        return toResponse(saved);
    }

    public List<ReviewResponse> getForProduct(Long productId) {
        return reviewRepository.findByProduct_Id(productId).stream().map(this::toResponse).collect(Collectors.toList());
    }

    public List<ReviewResponse> getForBrand(String brand) {
        if (brand == null) return java.util.List.of();
        return reviewRepository.findByProduct_BrandIgnoreCase(brand).stream().map(this::toResponse).collect(Collectors.toList());
    }

    private ReviewResponse toResponse(Review r) {
        ReviewResponse dto = new ReviewResponse();
        dto.setId(r.getId());
        dto.setProductId(r.getProduct().getId());
        try { dto.setProductTitle(r.getProduct().getTitle()); } catch (Exception ignored) {}
        dto.setRating(r.getRating());
        dto.setComment(r.getComment());
        try { dto.setUserName(r.getUser().getFullName() != null ? r.getUser().getFullName() : r.getUser().getEmail()); } catch (Exception ignored) {}
        dto.setCreatedAt(r.getCreatedAt());
        return dto;
    }
}

