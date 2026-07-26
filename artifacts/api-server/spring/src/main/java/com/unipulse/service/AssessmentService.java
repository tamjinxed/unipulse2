package com.unipulse.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.unipulse.entity.*;
import com.unipulse.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.OffsetDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
public class AssessmentService {

    private final AssessmentRepository assessmentRepository;
    private final AnswerRepository answerRepository;
    private final QuestionRepository questionRepository;
    private final RiskScoreRepository riskScoreRepository;
    private final NotificationRepository notificationRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public List<Question> getActiveQuestions() {
        return questionRepository.findByIsActive(1);
    }

    public Map<String, Object> checkDue(String studentId) {
        Optional<Assessment> latest = assessmentRepository.findTopByStudentIdOrderByCreatedAtDesc(studentId);
        if (latest.isEmpty()) {
            return Map.of("isDue", true, "type", "monthly", "daysUntilDue", 0, "nextDueDate", OffsetDateTime.now().toString());
        }
        OffsetDateTime lastDate = latest.get().getCreatedAt();
        long daysSince = java.time.temporal.ChronoUnit.DAYS.between(lastDate, OffsetDateTime.now());
        boolean isDue = daysSince >= 30;
        OffsetDateTime nextDue = lastDate.plusDays(30);
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("isDue", isDue);
        res.put("type", isDue ? "monthly" : null);
        res.put("daysUntilDue", isDue ? 0 : Math.max(0, 30 - (int) daysSince));
        res.put("nextDueDate", nextDue.toString());
        return res;
    }

    public List<Map<String, Object>> getMyAssessments(String studentId) {
        return assessmentRepository.findByStudentIdOrderByCreatedAtDesc(studentId).stream()
                .map(a -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", a.getId());
                    m.put("type", a.getType());
                    m.put("riskLevel", a.getRiskLevel());
                    m.put("riskScore", a.getRiskScore());
                    m.put("createdAt", a.getCreatedAt());
                    return m;
                }).toList();
    }

    public Map<String, Object> submit(String studentId, String type, List<Map<String, Object>> answers) {
        List<Question> questions = questionRepository.findByIsActive(1);
        Map<String, double[]> catTotals = new LinkedHashMap<>();
        for (String cat : List.of("mood", "stress", "sleep", "social", "academic")) {
            catTotals.put(cat, new double[]{0, 0}); // [weighted, maxWeighted]
        }

        for (Map<String, Object> ans : answers) {
            long qid = ((Number) ans.get("questionId")).longValue();
            int val = ((Number) ans.get("value")).intValue();
            questions.stream().filter(q -> q.getId() == qid).findFirst().ifPresent(q -> {
                String cat = q.getCategory();
                double normalized = ((val - 1) / 4.0) * 100;
                catTotals.get(cat)[0] += normalized * q.getWeight();
                catTotals.get(cat)[1] += 100 * q.getWeight();
            });
        }

        Map<String, Integer> breakdown = new LinkedHashMap<>();
        for (Map.Entry<String, double[]> e : catTotals.entrySet()) {
            double max = e.getValue()[1];
            breakdown.put(e.getKey(), max > 0 ? (int) Math.round(e.getValue()[0] / max * 100) : 50);
        }

        Map<String, Double> weights = Map.of("mood", 1.0, "stress", 1.5, "sleep", 1.5, "social", 1.0, "academic", 1.0);
        double totalW = 0, totalScore = 0;
        for (Map.Entry<String, Integer> e : breakdown.entrySet()) {
            double w = weights.getOrDefault(e.getKey(), 1.0);
            totalScore += e.getValue() * w;
            totalW += w;
        }
        int overallScore = (int) Math.round(totalScore / totalW);
        String riskLevel = calcRiskLevel(overallScore);

        Optional<RiskScore> prev = riskScoreRepository.findTopByStudentIdOrderByCreatedAtDesc(studentId);
        boolean behaviorAlert = prev.isPresent() && (prev.get().getScore() - overallScore) >= 20;

        List<String> recommendations = calcRecommendations(riskLevel, breakdown);

        try {
            Assessment assessment = new Assessment();
            assessment.setStudentId(studentId);
            assessment.setType(type != null ? type : "monthly");
            assessment.setRiskLevel(riskLevel);
            assessment.setRiskScore((double) overallScore);
            assessment.setBreakdown(objectMapper.writeValueAsString(breakdown));
            assessment.setRecommendations(objectMapper.writeValueAsString(recommendations));
            assessment.setBehaviorAlert(behaviorAlert ? 1 : 0);
            assessment = assessmentRepository.save(assessment);

            for (Map<String, Object> ans : answers) {
                Answer answer = new Answer();
                answer.setAssessmentId(assessment.getId());
                answer.setQuestionId(((Number) ans.get("questionId")).longValue());
                answer.setValue(((Number) ans.get("value")).intValue());
                answerRepository.save(answer);
            }

            RiskScore rs = new RiskScore();
            rs.setStudentId(studentId);
            rs.setAssessmentId(assessment.getId());
            rs.setScore((double) overallScore);
            rs.setLevel(riskLevel);
            rs.setBreakdown(objectMapper.writeValueAsString(breakdown));
            rs.setBehaviorAlert(behaviorAlert ? 1 : 0);
            riskScoreRepository.save(rs);

            if ("red".equals(riskLevel) || "orange".equals(riskLevel)) {
                Notification notif = new Notification();
                notif.setUserId(studentId);
                notif.setTitle("Your wellness score needs attention");
                notif.setMessage("Your latest assessment shows a " + ("red".equals(riskLevel) ? "high" : "moderate") + " risk level. Consider scheduling a counseling session.");
                notif.setType("risk_alert");
                notificationRepository.save(notif);
            }

            Map<String, Object> result = new LinkedHashMap<>();
            result.put("assessmentId", assessment.getId());
            result.put("riskLevel", riskLevel);
            result.put("riskScore", overallScore);
            result.put("breakdown", breakdown);
            result.put("recommendations", recommendations);
            result.put("behaviorAlert", behaviorAlert);
            return result;
        } catch (Exception e) {
            throw new RuntimeException("Failed to save assessment: " + e.getMessage(), e);
        }
    }

    public Map<String, Object> getById(Long id, String requestingUserId, String role) {
        Assessment a = assessmentRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Assessment not found"));
        if (!"psychologist".equals(role) && !"admin".equals(role) && !a.getStudentId().equals(requestingUserId)) {
            throw new SecurityException("Forbidden");
        }
        List<Answer> answers = answerRepository.findByAssessmentId(a.getId());
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", a.getId());
        m.put("type", a.getType());
        m.put("riskLevel", a.getRiskLevel());
        m.put("riskScore", a.getRiskScore());
        m.put("breakdown", parseJson(a.getBreakdown()));
        m.put("answers", answers.stream().map(ans -> Map.of("questionId", ans.getQuestionId(), "value", ans.getValue())).toList());
        m.put("createdAt", a.getCreatedAt());
        return m;
    }

    private String calcRiskLevel(int score) {
        if (score >= 75) return "green";
        if (score >= 55) return "yellow";
        if (score >= 35) return "orange";
        return "red";
    }

    private List<String> calcRecommendations(String level, Map<String, Integer> breakdown) {
        List<String> recs = new ArrayList<>();
        if (breakdown.getOrDefault("sleep", 50) < 50) recs.add("Consider establishing a consistent sleep schedule — aim for 7-9 hours per night.");
        if (breakdown.getOrDefault("stress", 50) < 50) recs.add("Practice mindfulness or breathing exercises for 10 minutes daily to manage stress.");
        if (breakdown.getOrDefault("social", 50) < 50) recs.add("Make time for social activities — connect with friends or join a campus group.");
        if (breakdown.getOrDefault("academic", 50) < 50) recs.add("Speak with an academic advisor about managing your workload and deadlines.");
        if (breakdown.getOrDefault("mood", 50) < 50) recs.add("Consider journaling your daily experiences to track your emotional patterns.");
        if ("red".equals(level) || "orange".equals(level)) recs.add("We recommend scheduling an appointment with the university counselor for additional support.");
        if (recs.isEmpty()) recs.add("Keep up the great work! Stay active, maintain social connections, and check in regularly.");
        return recs;
    }

    private Object parseJson(String json) {
        try {
            return objectMapper.readValue(json, Object.class);
        } catch (Exception e) {
            return json;
        }
    }
}
