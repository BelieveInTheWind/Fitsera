package com.fitsera.fitsera_backend.controller;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fitsera.fitsera_backend.model.BrandAdmin;
import com.fitsera.fitsera_backend.service.BrandAdminService;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/api/v1/admin")
@CrossOrigin(origins = {"http://localhost:5173", "http://localhost:5174", "http://localhost:5175"}, allowCredentials = "true")
public class AdminResourcesController {

    private final BrandAdminService brandAdminService;

    public AdminResourcesController(BrandAdminService brandAdminService) {
        this.brandAdminService = brandAdminService;
    }

    @GetMapping("/required-files")
    public ResponseEntity<?> listRequiredAdminFiles(HttpSession session) {
        Long adminId = (Long) session.getAttribute("brandUserId");
        if (adminId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Not authenticated as brand admin");
        BrandAdmin admin = brandAdminService.findById(adminId).orElse(null);
        if (admin == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Admin session invalid");

        // Try to locate the folder "required files" relative to common working dirs
        String[] candidates = new String[] {
            "required files",
            "../required files",
            "../../required files"
        };

        final AtomicReference<Path> baseRef = new AtomicReference<>();
        for (String candidate : candidates) {
            Path p = Paths.get(candidate).normalize().toAbsolutePath();
            if (Files.exists(p) && Files.isDirectory(p)) { baseRef.set(p); break; }
        }
        if (baseRef.get() == null) {
            Map<String, Object> resp = new HashMap<>();
            resp.put("success", false);
            resp.put("message", "Could not locate 'required files' folder");
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(resp);
        }
        Path base = baseRef.get();

        try {
            List<Map<String, Object>> files = Files.list(base)
                    .filter(Files::isRegularFile)
                    .filter(p -> {
                        String name = p.getFileName().toString().toLowerCase();
                        return name.endsWith(".jsx") || name.endsWith(".js");
                    })
                    .sorted()
                    .map(p -> {
                        Map<String, Object> m = new HashMap<>();
                        m.put("name", p.getFileName().toString());
                        m.put("size", safeSize(p));
                        m.put("path", base.relativize(p).toString());
                        return m;
                    })
                    .collect(Collectors.toCollection(ArrayList::new));

            Map<String, Object> resp = new HashMap<>();
            resp.put("success", true);
            resp.put("base", base.toString());
            resp.put("files", files);
            return ResponseEntity.ok(resp);
        } catch (IOException e) {
            Map<String, Object> resp = new HashMap<>();
            resp.put("success", false);
            resp.put("message", e.getMessage());
            return ResponseEntity.status(500).body(resp);
        }
    }

    private long safeSize(Path p) {
        try { return Files.size(p); } catch (IOException e) { return -1L; }
    }
}

