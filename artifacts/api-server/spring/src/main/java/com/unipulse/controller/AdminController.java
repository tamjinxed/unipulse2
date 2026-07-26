package com.unipulse.controller;

import com.unipulse.service.AdminService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;

    @GetMapping("/analytics/heatmap")
    public ResponseEntity<?> heatmap(@AuthenticationPrincipal UserDetails principal) {
        if (principal == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        try {
            return ResponseEntity.ok(adminService.heatmap(getRole(principal)));
        } catch (SecurityException e) {
            return ResponseEntity.status(403).body(Map.of("error", "Forbidden"));
        }
    }

    @GetMapping("/analytics/overview")
    public ResponseEntity<?> overview(@AuthenticationPrincipal UserDetails principal) {
        if (principal == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        try {
            return ResponseEntity.ok(adminService.overview(getRole(principal)));
        } catch (SecurityException e) {
            return ResponseEntity.status(403).body(Map.of("error", "Forbidden"));
        }
    }

    @PatchMapping("/users/{userId}/role")
    public ResponseEntity<?> updateRole(@AuthenticationPrincipal UserDetails principal,
                                         @PathVariable String userId,
                                         @RequestBody Map<String, String> body) {
        if (principal == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        try {
            return ResponseEntity.ok(adminService.updateUserRole(userId, body.get("role"), getRole(principal)));
        } catch (SecurityException e) {
            return ResponseEntity.status(403).body(Map.of("error", "Forbidden"));
        } catch (NoSuchElementException e) {
            return ResponseEntity.status(404).body(Map.of("error", "User not found"));
        }
    }

    private String getRole(UserDetails p) {
        return p.getAuthorities().stream().findFirst()
                .map(a -> a.getAuthority().replace("ROLE_", "").toLowerCase()).orElse("student");
    }
}
