package com.unipulse.service;

import com.unipulse.entity.Appointment;
import com.unipulse.entity.RiskScore;
import com.unipulse.entity.User;
import com.unipulse.repository.AppointmentRepository;
import com.unipulse.repository.RiskScoreRepository;
import com.unipulse.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.OffsetDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
public class AppointmentService {

    private final AppointmentRepository appointmentRepository;
    private final UserRepository userRepository;
    private final RiskScoreRepository riskScoreRepository;

    public List<Map<String, Object>> getMyAppointments(String studentId) {
        return appointmentRepository.findByStudentId(studentId).stream().map(this::format).toList();
    }

    public Map<String, Object> request(String studentId, String reason, boolean isAnonymous, String preferredDate) {
        Appointment a = new Appointment();
        a.setStudentId(studentId);
        a.setReason(reason);
        a.setIsAnonymous(isAnonymous ? 1 : 0);
        a.setPreferredDate(preferredDate);
        a.setStatus("pending");
        a.setRequestedAt(OffsetDateTime.now());
        return format(appointmentRepository.save(a));
    }

    public Map<String, Object> updateStatus(Long id, String status, String notes, String scheduledAt, String role) {
        if (!"psychologist".equals(role) && !"admin".equals(role)) throw new SecurityException("Forbidden");
        Appointment a = appointmentRepository.findById(id).orElseThrow(() -> new NoSuchElementException("Not found"));
        a.setStatus(status);
        if (notes != null) a.setNotes(notes);
        if (scheduledAt != null) a.setScheduledAt(OffsetDateTime.parse(scheduledAt));
        return format(appointmentRepository.save(a));
    }

    public List<Map<String, Object>> getAll(String filterStatus, String role) {
        if (!"psychologist".equals(role) && !"admin".equals(role)) throw new SecurityException("Forbidden");
        List<Appointment> list = filterStatus != null
                ? appointmentRepository.findByStatus(filterStatus)
                : appointmentRepository.findAll();

        List<Map<String, Object>> results = new ArrayList<>();
        for (Appointment a : list) {
            Map<String, Object> m = new LinkedHashMap<>(format(a));
            if (a.getIsAnonymous() == 1) {
                m.put("studentName", "Anonymous Student");
                m.put("studentDepartment", null);
                m.put("studentRiskLevel", null);
            } else {
                Optional<User> student = userRepository.findById(a.getStudentId());
                Optional<RiskScore> risk = riskScoreRepository.findTopByStudentIdOrderByCreatedAtDesc(a.getStudentId());
                m.put("studentName", student.map(s -> trim(s.getFirstName(), s.getLastName())).orElse(null));
                m.put("studentDepartment", student.map(User::getDepartment).orElse(null));
                m.put("studentRiskLevel", risk.map(RiskScore::getLevel).orElse(null));
            }
            results.add(m);
        }
        return results;
    }

    private Map<String, Object> format(Appointment a) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", a.getId());
        m.put("studentId", a.getIsAnonymous() == 1 ? null : a.getStudentId());
        m.put("psychologistId", a.getPsychologistId());
        m.put("status", a.getStatus());
        m.put("isAnonymous", a.getIsAnonymous() == 1);
        m.put("notes", a.getNotes());
        m.put("reason", a.getReason());
        m.put("scheduledAt", a.getScheduledAt());
        m.put("requestedAt", a.getRequestedAt());
        m.put("createdAt", a.getCreatedAt());
        return m;
    }

    private String trim(String f, String l) {
        return ((f != null ? f : "") + " " + (l != null ? l : "")).trim();
    }
}
