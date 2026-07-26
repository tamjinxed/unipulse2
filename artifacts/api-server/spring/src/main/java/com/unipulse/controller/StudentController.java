package com.unipulse.controller;

import com.unipulse.service.StudentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class StudentController {

    private final StudentService studentService;

    @GetMapping("/users/me")
    public ResponseEntity<?> getMe(@AuthenticationPrincipal UserDetails principal) {
        if (principal == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        try {
            return ResponseEntity.ok(studentService.updateProfile(principal.getUsername(), Map.of()));
        } catch (NoSuchElementException e) {
            return ResponseEntity.status(404).body(Map.of("error", "User not found"));
        }
    }

    @PatchMapping("/users/me")
    public ResponseEntity<?> updateMe(@AuthenticationPrincipal UserDetails principal,
                                       @RequestBody Map<String, String> body) {
        if (principal == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        return ResponseEntity.ok(studentService.updateProfile(principal.getUsername(), body));
    }

    @GetMapping("/students")
    public ResponseEntity<?> getAll(@AuthenticationPrincipal UserDetails principal,
                                     @RequestParam(required = false) String department,
                                     @RequestParam(required = false) String riskLevel) {
        if (principal == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        try {
            return ResponseEntity.ok(studentService.getAll(department, riskLevel, getRole(principal)));
        } catch (SecurityException e) {
            return ResponseEntity.status(403).body(Map.of("error", "Forbidden"));
        }
    }

    @GetMapping("/students/{studentId}")
    public ResponseEntity<?> getProfile(@AuthenticationPrincipal UserDetails principal,
                                         @PathVariable String studentId) {
        if (principal == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        try {
            return ResponseEntity.ok(studentService.getProfile(studentId, getRole(principal)));
        } catch (SecurityException e) {
            return ResponseEntity.status(403).body(Map.of("error", "Forbidden"));
        } catch (NoSuchElementException e) {
            return ResponseEntity.status(404).body(Map.of("error", "Not found"));
        }
    }

    @PostMapping("/students/{studentId}/assign-monitoring")
    public ResponseEntity<?> assignMonitoring(@AuthenticationPrincipal UserDetails principal,
                                               @PathVariable String studentId,
                                               @RequestBody Map<String, String> body) {
        if (principal == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        try {
            return ResponseEntity.ok(studentService.assignMonitoring(studentId, body.get("frequency"), getRole(principal)));
        } catch (SecurityException e) {
            return ResponseEntity.status(403).body(Map.of("error", "Forbidden"));
        }
    }

    private String getRole(UserDetails p) {
        return p.getAuthorities().stream().findFirst()
                .map(a -> a.getAuthority().replace("ROLE_", "").toLowerCase()).orElse("student");
    }
}
