package com.unipulse.repository;

import com.unipulse.entity.Conversation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ConversationRepository extends JpaRepository<Conversation, Long> {
    List<Conversation> findByStudentIdOrderByLastMessageAtDesc(String studentId);
    List<Conversation> findByPsychologistIdOrderByLastMessageAtDesc(String psychologistId);
}
