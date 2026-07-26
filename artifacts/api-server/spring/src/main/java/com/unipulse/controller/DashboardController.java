package com.unipulse.controller;

import com.unipulse.service.DashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
public class DashboardController {

    private final DashboardService dashboardService;

    @GetMapping("/student-summary")
    public ResponseEntity<?> studentSummary(@AuthenticationPrincipal UserDetails principal) {
        if (principal == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        return ResponseEntity.ok(dashboardService.studentSummary(principal.getUsername()));
    }

    @GetMapping("/psychologist-summary")
    public ResponseEntity<?> psychologistSummary(@AuthenticationPrincipal UserDetails principal) {
        if (principal == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        try {
            return ResponseEntity.ok(dashboardService.psychologistSummary(principal.getUsername(), getRole(principal)));
        } catch (SecurityException e) {
            return ResponseEntity.status(403).body(Map.of("error", "Forbidden"));
        }
    }

    @GetMapping("/wellness-trend")
    public ResponseEntity<?> wellnessTrend(@AuthenticationPrincipal UserDetails principal,
                                            @RequestParam(defaultValue = "6") int months) {
        if (principal == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        return ResponseEntity.ok(dashboardService.wellnessTrend(principal.getUsername(), months));
    }

    @GetMapping("/subcategory-breakdown")
    public ResponseEntity<?> subcategoryBreakdown(@AuthenticationPrincipal UserDetails principal) {
        if (principal == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        return ResponseEntity.ok(dashboardService.subcategoryBreakdown(principal.getUsername()));
    }

    private String getRole(UserDetails p) {
        return p.getAuthorities().stream().findFirst()
                .map(a -> a.getAuthority().replace("ROLE_", "").toLowerCase()).orElse("student");
    }
}
