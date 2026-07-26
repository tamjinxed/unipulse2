package com.unipulse.service;

import com.unipulse.entity.*;
import com.unipulse.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.OffsetDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
public class MessageService {

    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final UserRepository userRepository;

    public List<Map<String, Object>> getConversations(String userId, String role) {
        List<Conversation> convs = ("psychologist".equals(role) || "admin".equals(role))
                ? conversationRepository.findByPsychologistIdOrderByLastMessageAtDesc(userId)
                : conversationRepository.findByStudentIdOrderByLastMessageAtDesc(userId);

        List<Map<String, Object>> result = new ArrayList<>();
        for (Conversation c : convs) {
            Optional<Message> lastMsg = messageRepository.findTopByConversationIdOrderByCreatedAtDesc(c.getId());
            long unread = messageRepository.findByConversationIdAndIsRead(c.getId(), 0).stream()
                    .filter(m -> !m.getSenderId().equals(userId)).count();

            String participantName, participantRole;
            if (c.getIsAnonymous() == 1 && ("psychologist".equals(role) || "admin".equals(role))) {
                participantName = "Anonymous Student"; participantRole = "student";
            } else if ("psychologist".equals(role) || "admin".equals(role)) {
                Optional<User> student = userRepository.findById(c.getStudentId());
                participantName = student.map(s -> trim(s.getFirstName(), s.getLastName())).orElse("Student");
                participantRole = "student";
            } else {
                if (c.getPsychologistId() != null) {
                    Optional<User> psych = userRepository.findById(c.getPsychologistId());
                    participantName = psych.map(p -> trim(p.getFirstName(), p.getLastName())).orElse("Counselor");
                } else { participantName = "Counselor"; }
                participantRole = "psychologist";
            }

            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", c.getId());
            m.put("isAnonymous", c.getIsAnonymous() == 1);
            m.put("participantName", participantName);
            m.put("participantRole", participantRole);
            m.put("lastMessage", lastMsg.map(Message::getContent).orElse(null));
            m.put("lastMessageAt", c.getLastMessageAt());
            m.put("unreadCount", unread);
            m.put("createdAt", c.getCreatedAt());
            result.add(m);
        }
        return result;
    }

    public List<Map<String, Object>> getMessages(Long conversationId, String userId) {
        Conversation conv = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new NoSuchElementException("Conversation not found"));
        List<Message> msgs = messageRepository.findByConversationIdOrderByCreatedAtAsc(conversationId);
        // Mark as read
        msgs.stream().filter(m -> !m.getSenderId().equals(userId) && m.getIsRead() == 0).forEach(m -> {
            m.setIsRead(1);
            messageRepository.save(m);
        });
        List<Map<String, Object>> result = new ArrayList<>();
        for (Message msg : msgs) {
            String senderName;
            if (conv.getIsAnonymous() == 1 && msg.getSenderId().equals(conv.getStudentId())) {
                senderName = "Anonymous Student";
            } else {
                Optional<User> sender = userRepository.findById(msg.getSenderId());
                senderName = sender.map(s -> trim(s.getFirstName(), s.getLastName())).orElse(null);
            }
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", msg.getId());
            m.put("conversationId", msg.getConversationId());
            m.put("content", msg.getContent());
            m.put("isFromMe", msg.getSenderId().equals(userId));
            m.put("senderName", senderName);
            m.put("isAnonymous", conv.getIsAnonymous() == 1 && msg.getSenderId().equals(conv.getStudentId()));
            m.put("createdAt", msg.getCreatedAt());
            result.add(m);
        }
        return result;
    }

    public Map<String, Object> send(Long conversationId, String senderId, String content) {
        Conversation conv = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new NoSuchElementException("Conversation not found"));
        Message msg = new Message();
        msg.setConversationId(conv.getId());
        msg.setSenderId(senderId);
        msg.setContent(content);
        msg = messageRepository.save(msg);
        conv.setLastMessageAt(OffsetDateTime.now());
        conversationRepository.save(conv);

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", msg.getId());
        m.put("conversationId", msg.getConversationId());
        m.put("content", msg.getContent());
        m.put("isFromMe", true);
        m.put("senderName", null);
        m.put("isAnonymous", conv.getIsAnonymous() == 1 && msg.getSenderId().equals(conv.getStudentId()));
        m.put("createdAt", msg.getCreatedAt());
        return m;
    }

    public Map<String, Object> startAnonymous(String studentId) {
        Optional<User> psych = userRepository.findByRole("psychologist").stream().findFirst();
        Conversation conv = new Conversation();
        conv.setStudentId(studentId);
        conv.setPsychologistId(psych.map(User::getId).orElse(null));
        conv.setIsAnonymous(1);
        conv.setLastMessageAt(OffsetDateTime.now());
        conv = conversationRepository.save(conv);
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", conv.getId());
        m.put("isAnonymous", true);
        m.put("participantName", "Counselor");
        m.put("participantRole", "psychologist");
        m.put("lastMessage", null);
        m.put("lastMessageAt", conv.getLastMessageAt());
        m.put("unreadCount", 0);
        m.put("createdAt", conv.getCreatedAt());
        return m;
    }

    private String trim(String f, String l) {
        return ((f != null ? f : "") + " " + (l != null ? l : "")).trim();
    }
}
