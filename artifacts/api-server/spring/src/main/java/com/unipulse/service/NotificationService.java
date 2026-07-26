package com.unipulse.service;

import com.unipulse.entity.Notification;
import com.unipulse.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;

    public List<Map<String, Object>> getAll(String userId) {
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(this::format).toList();
    }

    public Map<String, Object> markRead(Long id, String userId) {
        Notification n = notificationRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Notification not found"));
        if (!n.getUserId().equals(userId)) throw new SecurityException("Forbidden");
        n.setIsRead(1);
        return format(notificationRepository.save(n));
    }

    public Map<String, Object> markAllRead(String userId) {
        List<Notification> notifications = notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
        notifications.forEach(n -> n.setIsRead(1));
        notificationRepository.saveAll(notifications);
        return Map.of("success", true);
    }

    private Map<String, Object> format(Notification n) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", n.getId());
        m.put("title", n.getTitle());
        m.put("message", n.getMessage());
        m.put("type", n.getType());
        m.put("isRead", n.getIsRead() == 1);
        m.put("createdAt", n.getCreatedAt());
        return m;
    }
}
