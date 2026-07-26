package com.unipulse.repository;

import com.unipulse.entity.Question;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface QuestionRepository extends JpaRepository<Question, Long> {
    List<Question> findByIsActive(Integer isActive);
}
