package com.fitsera.fitsera_backend.service;

import java.util.Optional;

import org.springframework.stereotype.Service;

import com.fitsera.fitsera_backend.model.BrandAdmin;
import com.fitsera.fitsera_backend.repository.BrandAdminRepository;

@Service
public class BrandAdminService {
    private final BrandAdminRepository repo;

    public BrandAdminService(BrandAdminRepository repo) {
        this.repo = repo;
    }

    public Optional<BrandAdmin> findById(Long id) {
        return repo.findById(id);
    }

    public Optional<BrandAdmin> findByEmail(String email) {
        return repo.findByEmail(email);
    }

    public boolean emailExists(String email) {
        return repo.existsByEmail(email);
    }

    public BrandAdmin createOwner(String adminName, String email, String brandName, String password) {
        if (emailExists(email)) {
            throw new RuntimeException("Email already exists");
        }
        BrandAdmin admin = new BrandAdmin();
        admin.setFullName(adminName);
        admin.setEmail(email);
        admin.setBrandName(brandName);
        // NOTE: In production, hash this with BCrypt
        admin.setPassword(password);
        admin.setRole(BrandAdmin.Role.OWNER);
        return repo.save(admin);
    }

    public BrandAdmin authenticate(String email, String password) {
        return findByEmail(email)
            .filter(u -> u.getPassword().equals(password))
            .orElse(null);
    }

    public BrandAdmin update(Long id, BrandAdmin updates) {
        BrandAdmin existing = repo.findById(id).orElseThrow(() -> new RuntimeException("Brand admin not found"));
        if (updates.getFullName() != null) existing.setFullName(updates.getFullName());
        if (updates.getEmail() != null && !updates.getEmail().equals(existing.getEmail())) {
            if (emailExists(updates.getEmail())) {
                throw new RuntimeException("Email already exists");
            }
            existing.setEmail(updates.getEmail());
        }
        if (updates.getPassword() != null) existing.setPassword(updates.getPassword());
        if (updates.getBrandName() != null) existing.setBrandName(updates.getBrandName());
        if (updates.getRole() != null) existing.setRole(updates.getRole());
        return repo.save(existing);
    }

    public void delete(Long id) {
        repo.deleteById(id);
    }
}

