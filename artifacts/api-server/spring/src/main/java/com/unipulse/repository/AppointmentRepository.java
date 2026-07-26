package com.unipulse.repository;

import com.unipulse.entity.Appointment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AppointmentRepository extends JpaRepository<Appointment, Long> {
    List<Appointment> findByStudentId(String studentId);
    List<Appointment> findByStatus(String status);
    List<Appointment> findByPsychologistId(String psychologistId);
}
