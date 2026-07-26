package com.unipulse.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.unipulse.entity.*;
import com.unipulse.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
@RequiredArgsConstructor
public class StudentService {

    private final UserRepository userRepository;
    private final RiskScoreRepository riskScoreRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public List<Map<String, Object>> getAll(String department, String riskLevel, String role) {
        if (!"psychologist".equals(role) && !"admin".equals(role)) throw new SecurityException("Forbidden");
        List<User> students = userRepository.findByRole("student");
        List<Map<String, Object>> result = new ArrayList<>();
        for (User s : students) {
            if (department != null && !department.equals(s.getDepartment())) continue;
            Optional<RiskScore> latest = riskScoreRepository.findTopByStudentIdOrderByCreatedAtDesc(s.getId());
            if (riskLevel != null && (latest.isEmpty() || !riskLevel.equals(latest.get().getLevel()))) continue;
            String trend = computeTrend(s.getId());
            Map<String, Object> m = buildStudentSummary(s, latest, trend);
            result.add(m);
        }
        return result;
    }

    public Map<String, Object> getProfile(String studentId, String role) {
        if (!"psychologist".equals(role) && !"admin".equals(role)) throw new SecurityException("Forbidden");
        User s = userRepository.findById(studentId).orElseThrow(() -> new NoSuchElementException("Student not found"));
        List<RiskScore> history = riskScoreRepository.findByStudentIdOrderByCreatedAtDesc(studentId);
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", s.getId());
        m.put("firstName", s.getFirstName());
        m.put("lastName", s.getLastName());
        m.put("email", s.getEmail());
        m.put("department", s.getDepartment());
        m.put("role", s.getRole());
        m.put("profileImageUrl", s.getProfileImageUrl());
        m.put("monitoringFrequency", s.getMonitoringFrequency());
        m.put("createdAt", s.getCreatedAt());
        m.put("riskHistory", history.stream().map(r -> {
            Map<String, Object> rm = new LinkedHashMap<>();
            rm.put("id", r.getId());
            rm.put("studentId", r.getStudentId());
            rm.put("assessmentId", r.getAssessmentId());
            rm.put("score", r.getScore());
            rm.put("level", r.getLevel());
            rm.put("breakdown", parseJson(r.getBreakdown()));
            rm.put("behaviorAlert", r.getBehaviorAlert() == 1);
            rm.put("createdAt", r.getCreatedAt());
            return rm;
        }).toList());
        return m;
    }

    public Map<String, Object> assignMonitoring(String studentId, String frequency, String role) {
        if (!"psychologist".equals(role) && !"admin".equals(role)) throw new SecurityException("Forbidden");
        User s = userRepository.findById(studentId).orElseThrow(() -> new NoSuchElementException("Student not found"));
        s.setMonitoringFrequency(frequency);
        userRepository.save(s);
        return getProfile(studentId, role);
    }

    public Map<String, Object> updateProfile(String userId, Map<String, String> updates) {
        User u = userRepository.findById(userId).orElseThrow(() -> new NoSuchElementException("User not found"));
        if (updates.containsKey("firstName")) u.setFirstName(updates.get("firstName"));
        if (updates.containsKey("lastName")) u.setLastName(updates.get("lastName"));
        if (updates.containsKey("department")) u.setDepartment(updates.get("department"));
        if (updates.containsKey("phone")) u.setPhone(updates.get("phone"));
        userRepository.save(u);
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", u.getId());
        m.put("email", u.getEmail());
        m.put("firstName", u.getFirstName());
        m.put("lastName", u.getLastName());
        m.put("profileImageUrl", u.getProfileImageUrl());
        m.put("role", u.getRole());
        m.put("department", u.getDepartment());
        m.put("studentId", u.getStudentId());
        m.put("phone", u.getPhone());
        m.put("createdAt", u.getCreatedAt());
        return m;
    }

    private String computeTrend(String studentId) {
        List<RiskScore> last2 = riskScoreRepository.findByStudentIdOrderByCreatedAtDesc(studentId);
        if (last2.size() < 2) return null;
        double diff = last2.get(0).getScore() - last2.get(1).getScore();
        if (diff > 5) return "improving";
        if (diff < -5) return "declining";
        return "stable";
    }

    private Map<String, Object> buildStudentSummary(User s, Optional<RiskScore> latest, String trend) {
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
        return m;
    }

    private Object parseJson(String json) {
        try { return objectMapper.readValue(json, Object.class); } catch (Exception e) { return json; }
    }
}
