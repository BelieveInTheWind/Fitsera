package com.fitsera.fitsera_backend.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fitsera.fitsera_backend.dto.OrderResponse;
import com.fitsera.fitsera_backend.repository.OrderRepository;
import com.fitsera.fitsera_backend.model.BrandAdmin;
import com.fitsera.fitsera_backend.service.BrandAdminService;
import com.fitsera.fitsera_backend.service.OrderService;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/api/v1/admin/orders")
@CrossOrigin(origins = {"http://localhost:5173", "http://localhost:5174", "http://localhost:5175"}, allowCredentials = "true")
public class AdminOrderController {
    private final OrderService orderService;
    private final BrandAdminService brandAdminService;
    private final OrderRepository orderRepository;

    public AdminOrderController(OrderService orderService, BrandAdminService brandAdminService, OrderRepository orderRepository) {
        this.orderService = orderService;
        this.brandAdminService = brandAdminService;
        this.orderRepository = orderRepository;
    }

    @GetMapping
    public ResponseEntity<?> listForBrand(HttpSession session) {
        Long adminId = (Long) session.getAttribute("brandUserId");
        if (adminId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Not authenticated as brand admin");
        BrandAdmin admin = brandAdminService.findById(adminId).orElse(null);
        if (admin == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Admin session invalid");
        List<OrderResponse> orders = orderService.getOrdersByBrand(admin.getBrandName());
        return ResponseEntity.ok(orders);
    }

    @PatchMapping("/{orderId}/status")
    public ResponseEntity<?> updateStatus(@PathVariable Long orderId,
                                          @RequestParam String status,
                                          HttpSession session) {
        Long adminId = (Long) session.getAttribute("brandUserId");
        if (adminId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Not authenticated as brand admin");
        BrandAdmin admin = brandAdminService.findById(adminId).orElse(null);
        if (admin == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Admin session invalid");
        if (status == null || status.isBlank()) return ResponseEntity.badRequest().body("status is required");
        try {
            // Light transition guard: disallow moving from RETURNED back to DELIVERED
            var orderOpt = orderRepository.findById(orderId);
            if (orderOpt.isPresent()) {
                var current = orderOpt.get().getStatus();
                if (current != null && current.equalsIgnoreCase("RETURNED") && status.equalsIgnoreCase("DELIVERED")) {
                    return ResponseEntity.status(HttpStatus.CONFLICT).body("Cannot change status from RETURNED to DELIVERED");
                }
            }
            var updated = orderService.updateOrderStatus(orderId, status);
            return ResponseEntity.ok(updated);
        } catch (org.springframework.dao.DataIntegrityViolationException dive) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body("Data conflict updating order status: " + dive.getMostSpecificCause().getMessage());
        } catch (RuntimeException ex) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(ex.getMessage());
        }
    }
}
