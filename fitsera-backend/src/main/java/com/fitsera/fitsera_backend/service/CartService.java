package com.fitsera.fitsera_backend.service;

import java.time.LocalDateTime;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fitsera.fitsera_backend.dto.CartItemRequest;
import com.fitsera.fitsera_backend.dto.CartItemResponse;
import com.fitsera.fitsera_backend.dto.CartResponse;
import com.fitsera.fitsera_backend.dto.OrderItemResponse;
import com.fitsera.fitsera_backend.dto.OrderResponse;
import com.fitsera.fitsera_backend.model.Cart;
import com.fitsera.fitsera_backend.model.CartItem;
import com.fitsera.fitsera_backend.model.Listing;
import com.fitsera.fitsera_backend.model.User;
import com.fitsera.fitsera_backend.model.Order;
import com.fitsera.fitsera_backend.model.OrderItem;
import com.fitsera.fitsera_backend.repository.CartItemRepository;
import com.fitsera.fitsera_backend.repository.CartRepository;
import com.fitsera.fitsera_backend.repository.ListingBookingRepository; 
import com.fitsera.fitsera_backend.repository.ListingRepository;
import com.fitsera.fitsera_backend.repository.UserRepository;
import com.fitsera.fitsera_backend.repository.OrderRepository;
import com.fitsera.fitsera_backend.model.ListingBooking;

@Service
public class CartService {
    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final UserRepository userRepository;
    private final ListingRepository listingRepository;
    private final ListingBookingRepository listingBookingRepository; 
    private final OrderRepository orderRepository;

    public CartService(CartRepository cartRepository,
                       CartItemRepository cartItemRepository,
                       UserRepository userRepository,
                       ListingRepository listingRepository,
                       ListingBookingRepository listingBookingRepository,
                       OrderRepository orderRepository) {
        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.userRepository = userRepository;
        this.listingRepository = listingRepository;
        this.listingBookingRepository = listingBookingRepository;
        this.orderRepository = orderRepository;
    }

    private Cart getOrCreateCart(User user) {
        return cartRepository.findByUser(user).orElseGet(() -> {
            Cart c = new Cart();
            c.setUser(user);
            c.setUpdatedAt(LocalDateTime.now());
            return cartRepository.save(c);
        });
    }

    public CartResponse getMyCart(User user) {
        Cart cart = getOrCreateCart(user);
        return toResponse(cart);
    }

    @Transactional
    public CartResponse addItem(User user, CartItemRequest req) {
        if (req.getRentalStart() == null || req.getRentalEnd() == null || !req.getRentalEnd().isAfter(req.getRentalStart().minusDays(0))) {
            throw new IllegalArgumentException("Invalid date range");
        }
        Listing listing = listingRepository.findById(req.getListingId())
                .orElseThrow(() -> new RuntimeException("Listing not found"));

        boolean conflict = listingBookingRepository.existsOverlap(
                listing.getId(), req.getRentalStart(), req.getRentalEnd()
        );
        if (conflict) throw new IllegalArgumentException("Listing not available in requested range");

        Cart cart = getOrCreateCart(user);

        CartItem item = new CartItem();
        item.setCart(cart);
        item.setListing(listing);
        item.setRentalStart(req.getRentalStart());
        item.setRentalEnd(req.getRentalEnd());
        item.setQty(req.getQty() == null || req.getQty() < 1 ? 1 : req.getQty());
        item.setPricePerDay(listing.getPricePerDay());

        cart.getItems().add(item);
        cart.setUpdatedAt(LocalDateTime.now());
        Cart saved = cartRepository.save(cart); 

        return toResponse(saved);
    }

    @Transactional
    public CartResponse updateItem(User user, Long itemId, CartItemRequest req) {
        Cart cart = getOrCreateCart(user);
        CartItem item = cart.getItems().stream()
                .filter(i -> i.getId().equals(itemId))
                .findFirst()
                .orElseThrow(() -> new RuntimeException("Cart item not found"));

        if (req.getRentalStart() != null) item.setRentalStart(req.getRentalStart());
        if (req.getRentalEnd() != null)   item.setRentalEnd(req.getRentalEnd());
        if (req.getQty() != null && req.getQty() > 0) item.setQty(req.getQty());

        if (item.getRentalStart() == null || item.getRentalEnd() == null ||
                !item.getRentalEnd().isAfter(item.getRentalStart().minusDays(0))) {
            throw new IllegalArgumentException("Invalid date range");
        }

        boolean conflict = listingBookingRepository.existsOverlap(
                item.getListing().getId(), item.getRentalStart(), item.getRentalEnd()
        );
        if (conflict) throw new IllegalArgumentException("Listing not available in requested range");

        cart.setUpdatedAt(LocalDateTime.now());
        Cart saved = cartRepository.save(cart);
        return toResponse(saved);
    }

    @Transactional
    public CartResponse removeItem(User user, Long itemId) {
        Cart cart = getOrCreateCart(user);
        cart.getItems().removeIf(i -> i.getId().equals(itemId));
        cart.setUpdatedAt(LocalDateTime.now());
        Cart saved = cartRepository.save(cart);
        return toResponse(saved);
    }

    @Transactional
    public void clear(User user) {
        Cart cart = getOrCreateCart(user);
        cart.getItems().clear();
        cart.setUpdatedAt(LocalDateTime.now());
        cartRepository.save(cart);
    }

    @Transactional
    public com.fitsera.fitsera_backend.dto.OrderResponse checkout(User user) {
        Cart cart = getOrCreateCart(user);
        if (cart.getItems() == null || cart.getItems().isEmpty()) {
            throw new IllegalArgumentException("Cart is empty");
        }

        Order order = new Order();
        order.setUser(user);
        order.setStatus("PENDING");

        java.util.List<OrderItem> orderItems = new java.util.ArrayList<>();
        for (CartItem ci : cart.getItems()) {
            OrderItem oi = new OrderItem();
            oi.setOrder(order);
            oi.setListing(ci.getListing());
            oi.setDays(ci.getDays());
            oi.setPrice(ci.getTotalPrice());
            oi.setRentalStart(ci.getRentalStart());
            oi.setRentalEnd(ci.getRentalEnd());
            orderItems.add(oi);
            // Create booking rows so the listing is unavailable in this date range
            if (ci.getRentalStart() != null && ci.getRentalEnd() != null) {
                ListingBooking lb = new ListingBooking();
                lb.setListing(ci.getListing());
                lb.setStartDate(ci.getRentalStart());
                lb.setEndDate(ci.getRentalEnd());
                listingBookingRepository.save(lb);
            }
        }
        order.setItems(orderItems);

        Order saved = orderRepository.save(order);

        cart.getItems().clear();
        cart.setUpdatedAt(LocalDateTime.now());
        cartRepository.save(cart);

        OrderResponse resp = new OrderResponse();
        resp.setId(saved.getId());
        resp.setStatus(saved.getStatus());
        java.util.List<OrderItemResponse> itemResponses = saved.getItems().stream().map(it -> {
            OrderItemResponse ir = new OrderItemResponse();
            ir.setId(it.getId());
            ir.setDays(it.getDays());
            ir.setPrice(it.getPrice());
            ir.setRentalStart(it.getRentalStart());
            ir.setRentalEnd(it.getRentalEnd());
            try {
                if (it.getListing() != null) {
                    ir.setListingId(it.getListing().getId());
                    ir.setListingSku(it.getListing().getSku());
                    if (it.getListing().getProduct() != null) {
                        ir.setProductTitle(it.getListing().getProduct().getTitle());
                        var imgs = it.getListing().getProduct().getImages();
                        if (imgs != null && !imgs.isEmpty()) {
                            ir.setImageUrl(imgs.get(0));
                        }
                    }
                }
            } catch (Exception ignored) {}
            return ir;
        }).collect(java.util.stream.Collectors.toList());
        resp.setItems(itemResponses);
        return resp;
    }

    private CartResponse toResponse(Cart cart) {
        CartResponse res = new CartResponse();
        res.setId(cart.getId());
        res.setUserId(cart.getUser().getId());
        res.setUpdatedAt(cart.getUpdatedAt());

        var items = cart.getItems().stream().map(i -> {
            CartItemResponse ir = new CartItemResponse();
            ir.setId(i.getId());
            ir.setListingId(i.getListing().getId());
            ir.setListingSku(i.getListing().getSku());
            try {
                if (i.getListing() != null && i.getListing().getProduct() != null) {
                    ir.setProductTitle(i.getListing().getProduct().getTitle());
                    var imgs = i.getListing().getProduct().getImages();
                    if (imgs != null && !imgs.isEmpty()) {
                        ir.setImageUrl(imgs.get(0));
                    }
                }
            } catch (Exception ignored) {}
            ir.setPricePerDay(i.getPricePerDay());
            ir.setQty(i.getQty());
            ir.setRentalStart(i.getRentalStart());
            ir.setRentalEnd(i.getRentalEnd());
            ir.setDays(i.getDays());
            ir.setTotalPrice(i.getTotalPrice());
            return ir;
        }).collect(Collectors.toList());
        res.setItems(items);
        res.setSubtotal(items.stream().mapToDouble(CartItemResponse::getTotalPrice).sum());
        return res;
    }
}
