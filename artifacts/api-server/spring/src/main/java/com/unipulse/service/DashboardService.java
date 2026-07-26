package com.unipulse.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.unipulse.entity.*;
import com.unipulse.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.OffsetDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private final AssessmentRepository assessmentRepository;
    private final RiskScoreRepository riskScoreRepository;
    private final AppointmentRepository appointmentRepository;
    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public Map<String, Object> studentSummary(String userId) {
        Optional<RiskScore> latestRisk = riskScoreRepository.findTopByStudentIdOrderByCreatedAtDesc(userId);
        List<Assessment> assessments = assessmentRepository.findByStudentIdOrderByCreatedAtDesc(userId);
        Optional<Assessment> latestA = assessmentRepository.findTopByStudentIdOrderByCreatedAtDesc(userId);

        OffsetDateTime nextDue = latestA.map(a -> a.getCreatedAt().plusDays(30)).orElse(OffsetDateTime.now());
        long pendingAppts = appointmentRepository.findByStudentId(userId).stream()
                .filter(a -> "pending".equals(a.getStatus())).count();

        long unreadMessages = 0;
        for (Conversation c : conversationRepository.findByStudentIdOrderByLastMessageAtDesc(userId)) {
            unreadMessages += messageRepository.findByConversationIdAndIsRead(c.getId(), 0).stream()
                    .filter(m -> !m.getSenderId().equals(userId)).count();
        }

        List<String> recs = new ArrayList<>();
        if (latestRisk.isPresent()) {
            latestA.ifPresent(a -> {
                try { Object obj = objectMapper.readValue(a.getRecommendations(), Object.class);
                    if (obj instanceof List<?> list) list.stream().limit(3).forEach(r -> recs.add(r.toString()));
                } catch (Exception ignored) {}
            });
        }

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("currentRiskLevel", latestRisk.map(RiskScore::getLevel).orElse(null));
        m.put("currentRiskScore", latestRisk.map(RiskScore::getScore).orElse(null));
        m.put("assessmentStreak", assessments.size());
        m.put("totalAssessments", assessments.size());
        m.put("nextAssessmentDue", nextDue);
        m.put("lastBreakdown", latestRisk.map(r -> parseJson(r.getBreakdown())).orElse(null));
        m.put("recentRecommendations", recs);
        m.put("pendingAppointments", pendingAppts);
        m.put("unreadMessages", unreadMessages);
        return m;
    }

    public Map<String, Object> psychologistSummary(String userId, String role) {
        if (!"psychologist".equals(role) && !"admin".equals(role)) throw new SecurityException("Forbidden");
        List<User> students = userRepository.findByRole("student");
        int red = 0, orange = 0, yellow = 0, green = 0;
        List<Map<String, Object>> flagged = new ArrayList<>();
        for (User s : students) {
            Optional<RiskScore> r = riskScoreRepository.findTopByStudentIdOrderByCreatedAtDesc(s.getId());
            if (r.isEmpty()) continue;
            switch (r.get().getLevel()) {
                case "red" -> { red++; flagged.add(buildFlag(s, r.get())); }
                case "orange" -> { orange++; flagged.add(buildFlag(s, r.get())); }
                case "yellow" -> yellow++;
                default -> green++;
            }
        }
        flagged.sort((a, b) -> ((OffsetDateTime)b.get("lastAssessmentDate")).compareTo((OffsetDateTime)a.get("lastAssessmentDate")));

        long pendingAppts = appointmentRepository.findByStatus("pending").size();
        long behaviorAlerts = riskScoreRepository.findByBehaviorAlert(1).size();

        long unreadMessages = 0;
        for (Conversation c : conversationRepository.findByPsychologistIdOrderByLastMessageAtDesc(userId)) {
            unreadMessages += messageRepository.findByConversationIdAndIsRead(c.getId(), 0).stream()
                    .filter(m -> !m.getSenderId().equals(userId)).count();
        }

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("totalStudents", students.size());
        m.put("redRiskCount", red);
        m.put("orangeRiskCount", orange);
        m.put("yellowRiskCount", yellow);
        m.put("greenRiskCount", green);
        m.put("pendingAppointments", pendingAppts);
        m.put("behaviorAlerts", behaviorAlerts);
        m.put("recentlyFlagged", flagged.subList(0, Math.min(5, flagged.size())));
        m.put("unreadMessages", unreadMessages);
        return m;
    }

    public List<Map<String, Object>> wellnessTrend(String userId, int months) {
        return riskScoreRepository.findByStudentIdOrderByCreatedAtDesc(userId).stream()
                .limit(months)
                .sorted(Comparator.comparing(RiskScore::getCreatedAt))
                .map(r -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("date", r.getCreatedAt().toLocalDate().toString());
                    m.put("score", r.getScore());
                    m.put("riskLevel", r.getLevel());
                    return m;
                }).toList();
    }

    public Map<String, Object> subcategoryBreakdown(String userId) {
        Optional<RiskScore> latest = riskScoreRepository.findTopByStudentIdOrderByCreatedAtDesc(userId);
        if (latest.isEmpty()) return Map.of("mood", 50, "stress", 50, "sleep", 50, "social", 50, "academic", 50);
        Object parsed = parseJson(latest.get().getBreakdown());
        if (parsed instanceof Map<?,?> map) {
            Map<String, Object> result = new LinkedHashMap<>();
            for (String cat : List.of("mood", "stress", "sleep", "social", "academic")) {
                result.put(cat, map.getOrDefault(cat, 50));
            }
            return result;
        }
        return Map.of("mood", 50, "stress", 50, "sleep", 50, "social", 50, "academic", 50);
    }

    private Map<String, Object> buildFlag(User s, RiskScore r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", s.getId());
        m.put("firstName", s.getFirstName());
        m.put("lastName", s.getLastName());
        m.put("email", s.getEmail());
        m.put("department", s.getDepartment());
        m.put("latestRiskLevel", r.getLevel());
        m.put("latestRiskScore", r.getScore());
        m.put("lastAssessmentDate", r.getCreatedAt());
        m.put("trend", null);
        m.put("profileImageUrl", s.getProfileImageUrl());
        return m;
    }

    private Object parseJson(String json) {
        try { return objectMapper.readValue(json, Object.class); } catch (Exception e) { return json; }
    }
}
