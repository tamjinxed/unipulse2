package com.unipulse.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.unipulse.entity.RiskScore;
import com.unipulse.entity.User;
import com.unipulse.repository.RiskScoreRepository;
import com.unipulse.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
@RequiredArgsConstructor
public class RiskScoreService {

    private final RiskScoreRepository riskScoreRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public List<Map<String, Object>> getMyHistory(String studentId) {
        return riskScoreRepository.findByStudentIdOrderByCreatedAtDesc(studentId).stream()
                .map(this::formatRisk).toList();
    }

    public List<Map<String, Object>> getAllStudentRisks(String filterLevel) {
        List<User> students = userRepository.findByRole("student");
        List<Map<String, Object>> result = new ArrayList<>();
        for (User s : students) {
            Optional<RiskScore> latest = riskScoreRepository.findTopByStudentIdOrderByCreatedAtDesc(s.getId());
            if (filterLevel != null && (latest.isEmpty() || !filterLevel.equals(latest.get().getLevel()))) continue;

            String trend = computeTrend(s.getId());
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", s.getId());
            m.put("firstName", s.getFirstName());
            m.put("lastName", s.getLastName());
            m.put("email", s.getEmail());
            m.put("department", s.getDepartment());
            m.put("latestRiskLevel", latest.map(RiskScore::getLevel).orElse(null));
            m.put("latestRiskScore", latest.map(RiskScore::getScore).orElse(null));
            m.put("lastAssessmentDate", latest.map(RiskScore::getCreatedAt).orElse(null));
            m.put("trend", trend);
            m.put("profileImageUrl", s.getProfileImageUrl());
            result.add(m);
        }
        return result;
    }

    public List<Map<String, Object>> getStudentHistory(String studentId) {
        return riskScoreRepository.findByStudentIdOrderByCreatedAtDesc(studentId).stream()
                .map(this::formatRisk).toList();
    }

    private String computeTrend(String studentId) {
        List<RiskScore> last2 = riskScoreRepository.findByStudentIdOrderByCreatedAtDesc(studentId);
        if (last2.size() < 2) return null;
        double diff = last2.get(0).getScore() - last2.get(1).getScore();
        if (diff > 5) return "improving";
        if (diff < -5) return "declining";
        return "stable";
    }

    private Map<String, Object> formatRisk(RiskScore r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.getId());
        m.put("studentId", r.getStudentId());
        m.put("assessmentId", r.getAssessmentId());
        m.put("score", r.getScore());
        m.put("level", r.getLevel());
        m.put("breakdown", parseJson(r.getBreakdown()));
        m.put("behaviorAlert", r.getBehaviorAlert() == 1);
        m.put("createdAt", r.getCreatedAt());
        return m;
    }

    private Object parseJson(String json) {
        try { return objectMapper.readValue(json, Object.class); } catch (Exception e) { return json; }
    }
}
