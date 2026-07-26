package com.unipulse.controller;

import com.unipulse.service.RiskScoreService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/risk")
@RequiredArgsConstructor
public class RiskScoreController {

    private final RiskScoreService riskScoreService;

    @GetMapping("/my")
    public ResponseEntity<?> myRisk(@AuthenticationPrincipal UserDetails principal) {
        if (principal == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        return ResponseEntity.ok(riskScoreService.getMyHistory(principal.getUsername()));
    }

    @GetMapping("/students")
    public ResponseEntity<?> allStudentRisks(@AuthenticationPrincipal UserDetails principal,
                                              @RequestParam(required = false) String level) {
        if (principal == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        String role = getRole(principal);
        if (!"psychologist".equals(role) && !"admin".equals(role) && !"faculty".equals(role)) {
            return ResponseEntity.status(403).body(Map.of("error", "Forbidden"));
        }
        return ResponseEntity.ok(riskScoreService.getAllStudentRisks(level));
    }

    @GetMapping("/students/{studentId}")
    public ResponseEntity<?> studentHistory(@AuthenticationPrincipal UserDetails principal,
                                             @PathVariable String studentId) {
        if (principal == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        String role = getRole(principal);
        if (!"psychologist".equals(role) && !"admin".equals(role)) {
            return ResponseEntity.status(403).body(Map.of("error", "Forbidden"));
        }
        return ResponseEntity.ok(riskScoreService.getStudentHistory(studentId));
    }

    private String getRole(UserDetails p) {
        return p.getAuthorities().stream().findFirst()
                .map(a -> a.getAuthority().replace("ROLE_", "").toLowerCase()).orElse("student");
    }
}
