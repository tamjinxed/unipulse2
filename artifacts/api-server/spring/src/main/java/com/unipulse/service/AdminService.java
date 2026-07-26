package com.unipulse.service;

import com.unipulse.entity.*;
import com.unipulse.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.*;
import java.util.*;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final UserRepository userRepository;
    private final AssessmentRepository assessmentRepository;
    private final RiskScoreRepository riskScoreRepository;

    public List<Map<String, Object>> heatmap(String role) {
        if (!"admin".equals(role) && !"psychologist".equals(role)) throw new SecurityException("Forbidden");
        List<User> students = userRepository.findByRole("student");
        Map<String, List<Double>> deptScores = new LinkedHashMap<>();
        Map<String, Map<String, Integer>> deptLevels = new LinkedHashMap<>();
        for (User s : students) {
            String dept = s.getDepartment() != null ? s.getDepartment() : "Unknown";
            deptScores.putIfAbsent(dept, new ArrayList<>());
            deptLevels.putIfAbsent(dept, new LinkedHashMap<>(Map.of("green", 0, "yellow", 0, "orange", 0, "red", 0)));
            Optional<RiskScore> r = riskScoreRepository.findTopByStudentIdOrderByCreatedAtDesc(s.getId());
            r.ifPresent(rs -> {
                deptScores.get(dept).add(rs.getScore());
                deptLevels.get(dept).merge(rs.getLevel(), 1, Integer::sum);
            });
        }
        List<Map<String, Object>> result = new ArrayList<>();
        for (Map.Entry<String, List<Double>> e : deptScores.entrySet()) {
            List<Double> scores = e.getValue();
            double avg = scores.isEmpty() ? 50 : scores.stream().mapToDouble(Double::doubleValue).average().orElse(50);
            int avgInt = (int) Math.round(avg);
            String level = avgInt >= 75 ? "green" : avgInt >= 55 ? "yellow" : avgInt >= 35 ? "orange" : "red";
            Map<String, Integer> levels = deptLevels.get(e.getKey());
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("department", e.getKey());
            m.put("averageRiskScore", avgInt);
            m.put("riskLevel", level);
            m.put("studentCount", scores.size());
            m.put("redCount", levels.getOrDefault("red", 0));
            m.put("orangeCount", levels.getOrDefault("orange", 0));
            m.put("yellowCount", levels.getOrDefault("yellow", 0));
            m.put("greenCount", levels.getOrDefault("green", 0));
            result.add(m);
        }
        return result;
    }

    public Map<String, Object> overview(String role) {
        if (!"admin".equals(role) && !"psychologist".equals(role)) throw new SecurityException("Forbidden");
        List<User> allUsers = userRepository.findAll();
        List<User> students = allUsers.stream().filter(u -> "student".equals(u.getRole())).toList();
        List<Assessment> allAssessments = assessmentRepository.findAll();

        Map<String, RiskScore> latestByStudent = new LinkedHashMap<>();
        for (RiskScore r : riskScoreRepository.findAll()) {
            latestByStudent.merge(r.getStudentId(), r, (a, b) -> a.getCreatedAt().isAfter(b.getCreatedAt()) ? a : b);
        }

        Map<String, Integer> dist = new LinkedHashMap<>(Map.of("green", 0, "yellow", 0, "orange", 0, "red", 0));
        double totalScore = 0; int scoredCount = 0;
        for (RiskScore r : latestByStudent.values()) {
            dist.merge(r.getLevel(), 1, Integer::sum);
            totalScore += r.getScore(); scoredCount++;
        }

        OffsetDateTime startOfMonth = OffsetDateTime.now().withDayOfMonth(1).withHour(0).withMinute(0).withSecond(0).withNano(0);
        long assessmentsThisMonth = allAssessments.stream().filter(a -> a.getCreatedAt() != null && !a.getCreatedAt().isBefore(startOfMonth)).count();
        long newStudentsThisMonth = students.stream().filter(s -> s.getCreatedAt() != null && !s.getCreatedAt().isBefore(startOfMonth)).count();

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("totalUsers", allUsers.size());
        m.put("totalStudents", students.size());
        m.put("totalAssessments", allAssessments.size());
        m.put("completionRate", students.isEmpty() ? 0 : Math.round(100.0 * scoredCount / students.size()));
        m.put("averageWellnessScore", scoredCount > 0 ? (int) Math.round(totalScore / scoredCount) : 0);
        m.put("riskDistribution", dist);
        m.put("assessmentsThisMonth", assessmentsThisMonth);
        m.put("newStudentsThisMonth", newStudentsThisMonth);
        return m;
    }

    public Map<String, Object> updateUserRole(String userId, String newRole, String requesterRole) {
        if (!"admin".equals(requesterRole)) throw new SecurityException("Forbidden");
        User u = userRepository.findById(userId).orElseThrow(() -> new NoSuchElementException("User not found"));
        u.setRole(newRole);
        userRepository.save(u);
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", u.getId());
        m.put("email", u.getEmail());
        m.put("firstName", u.getFirstName());
        m.put("lastName", u.getLastName());
        m.put("role", u.getRole());
        m.put("department", u.getDepartment());
        m.put("createdAt", u.getCreatedAt());
        return m;
    }
}
