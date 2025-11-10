package com.fitsera.fitsera_backend.controller;

import java.util.HashMap;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.fitsera.fitsera_backend.model.BrandAdmin;
import com.fitsera.fitsera_backend.service.BrandAdminService;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/api/v1/brand-users")
@CrossOrigin(origins = {"http://localhost:5173", "http://localhost:5174", "http://localhost:5175"}, allowCredentials = "true")
public class BrandAdminController {

    private final BrandAdminService service;

    public BrandAdminController(BrandAdminService service) {
        this.service = service;
    }

    @GetMapping("/me")
    public ResponseEntity<BrandAdmin> me(HttpSession session) {
        Long id = (Long) session.getAttribute("brandUserId");
        if (id == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return service.findById(id)
                .map(user -> {
                    user.setPassword(null);
                    return ResponseEntity.ok(user);
                })
                .orElse(ResponseEntity.status(HttpStatus.UNAUTHORIZED).build());
    }

    @PostMapping("/signup")
    public ResponseEntity<Map<String, Object>> signup(@RequestBody Map<String, String> body, HttpSession session) {
        Map<String, Object> resp = new HashMap<>();
        try {
            String adminName = body.get("adminName");
            String email = body.get("email");
            String brandName = body.get("brandName");
            String password = body.get("password");
            if (email == null || email.isBlank() || password == null || password.isBlank() || adminName == null || adminName.isBlank()) {
                resp.put("success", false);
                resp.put("message", "Missing required fields");
                return ResponseEntity.badRequest().body(resp);
            }
            BrandAdmin created = service.createOwner(adminName, email, brandName, password);
            session.setAttribute("brandUserId", created.getId());
            created.setPassword(null);
            resp.put("success", true);
            resp.put("user", created);
            return ResponseEntity.ok(resp);
        } catch (RuntimeException ex) {
            resp.put("success", false);
            resp.put("message", ex.getMessage());
            return ResponseEntity.badRequest().body(resp);
        }
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody Map<String, String> body, HttpSession session) {
        Map<String, Object> resp = new HashMap<>();
        String email = body.get("email");
        String password = body.get("password");
        BrandAdmin user = service.authenticate(email, password);
        if (user == null) {
            resp.put("success", false);
            resp.put("message", "Invalid credentials");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(resp);
        }
        session.setAttribute("brandUserId", user.getId());
        user.setPassword(null);
        resp.put("success", true);
        resp.put("user", user);
        return ResponseEntity.ok(resp);
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, Object>> logout(HttpSession session) {
        session.invalidate();
        Map<String, Object> resp = new HashMap<>();
        resp.put("success", true);
        resp.put("message", "Logged out successfully");
        return ResponseEntity.ok(resp);
    }

    @PutMapping("/{id}")
    public ResponseEntity<BrandAdmin> update(@PathVariable Long id, @RequestBody BrandAdmin updates) {
        try {
            BrandAdmin updated = service.update(id, updates);
            updated.setPassword(null);
            return ResponseEntity.ok(updated);
        } catch (RuntimeException ex) {
            return ResponseEntity.badRequest().build();
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}

