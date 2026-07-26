package com.unipulse.controller;

import com.unipulse.service.AssessmentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api/assessments")
@RequiredArgsConstructor
public class AssessmentController {

    private final AssessmentService assessmentService;

    @GetMapping("/questions")
    public ResponseEntity<?> getQuestions() {
        return ResponseEntity.ok(assessmentService.getActiveQuestions().stream().map(q -> Map.of(
                "id", q.getId(),
                "text", q.getText(),
                "category", q.getCategory(),
                "weight", q.getWeight(),
                "responseOptions", q.getResponseOptions()
        )).toList());
    }

    @GetMapping("/due")
    public ResponseEntity<?> checkDue(@AuthenticationPrincipal UserDetails principal) {
        if (principal == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        return ResponseEntity.ok(assessmentService.checkDue(principal.getUsername()));
    }

    @GetMapping("/my")
    public ResponseEntity<?> myAssessments(@AuthenticationPrincipal UserDetails principal) {
        if (principal == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        return ResponseEntity.ok(assessmentService.getMyAssessments(principal.getUsername()));
    }

    @PostMapping("/submit")
    public ResponseEntity<?> submit(@AuthenticationPrincipal UserDetails principal,
                                     @RequestBody Map<String, Object> body) {
        if (principal == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        String type = (String) body.get("type");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> answers = (List<Map<String, Object>>) body.get("answers");
        Map<String, Object> result = assessmentService.submit(principal.getUsername(), type, answers);
        return ResponseEntity.status(201).body(result);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@AuthenticationPrincipal UserDetails principal,
                                      @PathVariable Long id) {
        if (principal == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        try {
            String role = principal.getAuthorities().stream().findFirst()
                    .map(a -> a.getAuthority().replace("ROLE_", "").toLowerCase()).orElse("student");
            return ResponseEntity.ok(assessmentService.getById(id, principal.getUsername(), role));
        } catch (NoSuchElementException e) {
            return ResponseEntity.status(404).body(Map.of("error", e.getMessage()));
        } catch (SecurityException e) {
            return ResponseEntity.status(403).body(Map.of("error", "Forbidden"));
        }
    }
}
