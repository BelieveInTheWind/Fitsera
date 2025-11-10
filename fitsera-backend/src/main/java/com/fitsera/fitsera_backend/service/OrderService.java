package com.fitsera.fitsera_backend.service;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fitsera.fitsera_backend.dto.OrderItemResponse;
import com.fitsera.fitsera_backend.dto.OrderResponse;
import com.fitsera.fitsera_backend.model.Listing;
import com.fitsera.fitsera_backend.model.Order;
import com.fitsera.fitsera_backend.model.User;
import com.fitsera.fitsera_backend.repository.ListingRepository;
import com.fitsera.fitsera_backend.repository.OrderRepository;
import com.fitsera.fitsera_backend.repository.UserRepository;

@Service
public class OrderService {
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final ListingRepository listingRepository;

    public OrderService(OrderRepository orderRepository, UserRepository userRepository, ListingRepository listingRepository) {
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
        this.listingRepository = listingRepository;
    }

    @Transactional
    public OrderResponse createOrder(Long userId, Order order) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        order.setUser(user);
        // Always start new client bookings in PENDING status
        order.setStatus("PENDING");

        order.getItems().forEach(item -> {
            item.setOrder(order);

            Listing listing = listingRepository.findById(item.getListing().getId())
                    .orElseThrow(() -> new RuntimeException("Listing not found"));
            item.setListing(listing);

            item.setPrice(item.getDays() * listing.getPricePerDay());
            try {
                // As soon as an order is created, treat the listing as booked (RENTED)
                listing.setStatus(com.fitsera.fitsera_backend.model.ListingStatus.RENTED);
                listingRepository.save(listing);
            } catch (Exception ignored) {}
        });

        Order savedOrder = orderRepository.save(order);
        return mapToResponse(savedOrder);
    }

    public List<OrderResponse> getOrdersByUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        return orderRepository.findByUser(user)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public List<OrderResponse> getOrdersByBrand(String brandName) {
        if (brandName == null || brandName.isBlank()) return java.util.List.of();
        String brandLower = brandName.trim().toLowerCase();
        return orderRepository.findAll().stream()
                .filter(o -> o.getItems() != null && o.getItems().stream().anyMatch(item -> {
                    try {
                        return item.getListing() != null &&
                               item.getListing().getProduct() != null &&
                               item.getListing().getProduct().getBrand() != null &&
                               item.getListing().getProduct().getBrand().trim().toLowerCase().equals(brandLower);
                    } catch (Exception e) {
                        return false;
                    }
                }))
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    private OrderResponse mapToResponse(Order order) {
        OrderResponse response = new OrderResponse();
        response.setId(order.getId());
        response.setStatus(order.getStatus());
        try { response.setCreatedAt(order.getCreatedAt()); } catch (Exception ignored) {}

        List<OrderItemResponse> itemResponses = order.getItems()
                .stream()
                .map(item -> {
                    OrderItemResponse i = new OrderItemResponse();
                    i.setId(item.getId());
                    i.setDays(item.getDays());
                    i.setPrice(item.getPrice());
                    i.setRentalStart(item.getRentalStart());
                    i.setRentalEnd(item.getRentalEnd());
                    try {
                        if (item.getListing() != null) {
                            i.setListingId(item.getListing().getId());
                            i.setListingSku(item.getListing().getSku());
                            if (item.getListing().getProduct() != null) {
                                i.setProductTitle(item.getListing().getProduct().getTitle());
                                try { i.setProductId(item.getListing().getProduct().getId()); } catch (Exception ignored) {}
                                var imgs = item.getListing().getProduct().getImages();
                                if (imgs != null && !imgs.isEmpty()) {
                                    i.setImageUrl(imgs.get(0));
                                }
                            }
                        }
                    } catch (Exception ignored) {}
                    return i;
                })
                .collect(Collectors.toList());

        response.setItems(itemResponses);
        return response;
    }

    public OrderResponse getOrderDetail(Long userId, Long orderId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        if (!order.getUser().getId().equals(user.getId())) {
            throw new RuntimeException("Unauthorized to view this order");
        }

        return mapToResponse(order);
    }

    @org.springframework.transaction.annotation.Transactional
    public OrderResponse updateOrderStatus(Long orderId, String status) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        String target = status == null ? null : status.trim();
        if (target == null || target.isEmpty()) {
            return mapToResponse(order);
        }
        // Idempotent: if already at target status, no-op
        if (order.getStatus() != null && order.getStatus().equalsIgnoreCase(target)) {
            return mapToResponse(order);
        }

        order.setStatus(target);
        Order saved = orderRepository.save(order);

        if (target != null && ("ACCEPTED".equalsIgnoreCase(target) || "DELIVERED".equalsIgnoreCase(target))) {
            // For rentals in progress mark listings as RENTED
            for (var item : saved.getItems()) {
                if (item.getListing() != null) {
                    var listing = item.getListing();
                    listing.setStatus(com.fitsera.fitsera_backend.model.ListingStatus.RENTED);
                    listingRepository.save(listing);
                }
            }
        }

        if (target != null && ("PURCHASED".equalsIgnoreCase(target) || "SOLD".equalsIgnoreCase(target))) {
            // If the item was sold, block listing from rentals
            for (var item : saved.getItems()) {
                if (item.getListing() != null) {
                    var listing = item.getListing();
                    listing.setStatus(com.fitsera.fitsera_backend.model.ListingStatus.BLOCKED);
                    listingRepository.save(listing);
                }
            }
        }

        if (target != null && "RETURNED".equalsIgnoreCase(target)) {
            // Return accepted by admin -> make listings AVAILABLE again
            for (var item : saved.getItems()) {
                try {
                    if (item.getListing() != null) {
                        var listing = item.getListing();
                        listing.setStatus(com.fitsera.fitsera_backend.model.ListingStatus.AVAILABLE);
                        listingRepository.save(listing);
                    }
                } catch (Exception ignored) {}
            }
        }

        return mapToResponse(saved);
    }

    public void deleteOrder(Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        if (!"PENDING".equals(order.getStatus())) {
            throw new RuntimeException("Only PENDING orders can be deleted");
        }

        orderRepository.delete(order);
    }

    public OrderResponse markReturnedForAuthenticated(Long orderId, String username) {
        if (username == null || username.isBlank()) throw new RuntimeException("Unauthorized");
        User user = userRepository.findByEmail(username).orElseThrow(() -> new RuntimeException("User not found"));
        Order order = orderRepository.findById(orderId).orElseThrow(() -> new RuntimeException("Order not found"));
        if (!order.getUser().getId().equals(user.getId())) throw new RuntimeException("Unauthorized");
        if (order.getStatus() == null || !order.getStatus().equalsIgnoreCase("DELIVERED")) {
            throw new RuntimeException("Only delivered orders can be returned");
        }
        // Client initiates a return request; set to awaiting admin processing
        order.setStatus("AWAITING_RETURN");
        Order saved = orderRepository.save(order);
        return mapToResponse(saved);
    }
}
