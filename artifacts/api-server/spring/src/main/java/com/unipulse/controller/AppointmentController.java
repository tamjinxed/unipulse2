package com.unipulse.controller;

import com.unipulse.service.AppointmentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api/appointments")
@RequiredArgsConstructor
public class AppointmentController {

    private final AppointmentService appointmentService;

    @GetMapping
    public ResponseEntity<?> myAppointments(@AuthenticationPrincipal UserDetails principal) {
        if (principal == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        return ResponseEntity.ok(appointmentService.getMyAppointments(principal.getUsername()));
    }

    @PostMapping
    public ResponseEntity<?> request(@AuthenticationPrincipal UserDetails principal,
                                      @RequestBody Map<String, Object> body) {
        if (principal == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        String reason = (String) body.get("reason");
        boolean anon = Boolean.TRUE.equals(body.get("isAnonymous"));
        String preferredDate = (String) body.get("preferredDate");
        return ResponseEntity.status(201).body(appointmentService.request(principal.getUsername(), reason, anon, preferredDate));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<?> updateStatus(@AuthenticationPrincipal UserDetails principal,
                                           @PathVariable Long id,
                                           @RequestBody Map<String, Object> body) {
        if (principal == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        try {
            String role = getRole(principal);
            String status = (String) body.get("status");
            String notes = (String) body.get("notes");
            String scheduledAt = (String) body.get("scheduledAt");
            return ResponseEntity.ok(appointmentService.updateStatus(id, status, notes, scheduledAt, role));
        } catch (SecurityException e) {
            return ResponseEntity.status(403).body(Map.of("error", "Forbidden"));
        } catch (NoSuchElementException e) {
            return ResponseEntity.status(404).body(Map.of("error", "Not found"));
        }
    }

    @GetMapping("/all")
    public ResponseEntity<?> getAll(@AuthenticationPrincipal UserDetails principal,
                                     @RequestParam(required = false) String status) {
        if (principal == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        try {
            return ResponseEntity.ok(appointmentService.getAll(status, getRole(principal)));
        } catch (SecurityException e) {
            return ResponseEntity.status(403).body(Map.of("error", "Forbidden"));
        }
    }

    private String getRole(UserDetails p) {
        return p.getAuthorities().stream().findFirst()
                .map(a -> a.getAuthority().replace("ROLE_", "").toLowerCase()).orElse("student");
    }
}
