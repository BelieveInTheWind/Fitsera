package com.fitsera.fitsera_backend.repository;

import com.fitsera.fitsera_backend.model.Review;
import com.fitsera.fitsera_backend.model.User;
import com.fitsera.fitsera_backend.model.Product;
import com.fitsera.fitsera_backend.model.Order;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ReviewRepository extends JpaRepository<Review, Long> {
    List<Review> findByProduct_Id(Long productId);
    List<Review> findByProduct_BrandIgnoreCase(String brand);
    boolean existsByUserAndProductAndOrder(User user, Product product, Order order);
}

