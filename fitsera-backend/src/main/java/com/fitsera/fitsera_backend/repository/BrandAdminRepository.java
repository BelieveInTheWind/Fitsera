package com.fitsera.fitsera_backend.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fitsera.fitsera_backend.model.BrandAdmin;

public interface BrandAdminRepository extends JpaRepository<BrandAdmin, Long> {
    Optional<BrandAdmin> findByEmail(String email);
    boolean existsByEmail(String email);
}

