package com.unipulse.controller;

import com.unipulse.service.MessageService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api/messages")
@RequiredArgsConstructor
public class MessageController {

    private final MessageService messageService;

    @GetMapping("/conversations")
    public ResponseEntity<?> getConversations(@AuthenticationPrincipal UserDetails principal) {
        if (principal == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        return ResponseEntity.ok(messageService.getConversations(principal.getUsername(), getRole(principal)));
    }

    @GetMapping("/conversations/{id}")
    public ResponseEntity<?> getMessages(@AuthenticationPrincipal UserDetails principal,
                                          @PathVariable Long id) {
        if (principal == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        try {
            return ResponseEntity.ok(messageService.getMessages(id, principal.getUsername()));
        } catch (NoSuchElementException e) {
            return ResponseEntity.status(404).body(Map.of("error", "Not found"));
        }
    }

    @PostMapping("/send")
    public ResponseEntity<?> send(@AuthenticationPrincipal UserDetails principal,
                                   @RequestBody Map<String, Object> body) {
        if (principal == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        try {
            Long convId = ((Number) body.get("conversationId")).longValue();
            String content = (String) body.get("content");
            return ResponseEntity.status(201).body(messageService.send(convId, principal.getUsername(), content));
        } catch (NoSuchElementException e) {
            return ResponseEntity.status(404).body(Map.of("error", "Not found"));
        }
    }

    @PostMapping("/start-anonymous")
    public ResponseEntity<?> startAnonymous(@AuthenticationPrincipal UserDetails principal) {
        if (principal == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        return ResponseEntity.status(201).body(messageService.startAnonymous(principal.getUsername()));
    }

    private String getRole(UserDetails p) {
        return p.getAuthorities().stream().findFirst()
                .map(a -> a.getAuthority().replace("ROLE_", "").toLowerCase()).orElse("student");
    }
}
