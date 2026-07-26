package com.unipulse.repository;

import com.unipulse.entity.RiskScore;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface RiskScoreRepository extends JpaRepository<RiskScore, Long> {
    List<RiskScore> findByStudentIdOrderByCreatedAtDesc(String studentId);
    Optional<RiskScore> findTopByStudentIdOrderByCreatedAtDesc(String studentId);
    List<RiskScore> findByBehaviorAlert(Integer behaviorAlert);
    List<RiskScore> findByLevel(String level);
}
