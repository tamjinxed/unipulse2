package com.unipulse.auth;

import com.unipulse.auth.dto.AuthResponse;
import com.unipulse.auth.dto.LoginRequest;
import com.unipulse.auth.dto.RegisterRequest;
import com.unipulse.entity.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/register")
    public ResponseEntity<?> register(@Valid @RequestBody RegisterRequest req) {
        try {
            AuthResponse resp = authService.register(req);
            return ResponseEntity.ok(resp);
        } catch (IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest req) {
        try {
            AuthResponse resp = authService.login(req);
            return ResponseEntity.ok(resp);
        } catch (BadCredentialsException e) {
            return ResponseEntity.status(401).body(Map.of("error", "Invalid credentials"));
        }
    }

    @GetMapping("/user")
    public ResponseEntity<?> getCurrentUser(@AuthenticationPrincipal UserDetails principal) {
        if (principal == null) {
            return ResponseEntity.ok(Map.of("user", (Object) null));
        }
        User user = authService.getCurrentUser(principal.getUsername());
        return ResponseEntity.ok(Map.of("user", Map.of(
                "id", user.getId(),
                "email", nullOrEmpty(user.getEmail()),
                "firstName", nullOrEmpty(user.getFirstName()),
                "lastName", nullOrEmpty(user.getLastName()),
                "role", user.getRole(),
                "department", nullOrEmpty(user.getDepartment()),
                "profileImageUrl", nullOrEmpty(user.getProfileImageUrl())
        )));
    }

    private Object nullOrEmpty(String s) {
        return s == null ? "" : s;
    }
}
