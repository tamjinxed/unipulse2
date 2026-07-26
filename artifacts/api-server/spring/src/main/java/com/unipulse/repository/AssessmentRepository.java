package com.unipulse.repository;

import com.unipulse.entity.Assessment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AssessmentRepository extends JpaRepository<Assessment, Long> {
    List<Assessment> findByStudentIdOrderByCreatedAtDesc(String studentId);
    Optional<Assessment> findTopByStudentIdOrderByCreatedAtDesc(String studentId);
}
