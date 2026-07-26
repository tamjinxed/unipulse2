package com.unipulse.repository;

import com.unipulse.entity.Answer;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AnswerRepository extends JpaRepository<Answer, Long> {
    List<Answer> findByAssessmentId(Long assessmentId);
}
