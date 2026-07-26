package com.unipulse.entity;

import jakarta.persistence.*;
import lombok.Data;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;

@Data
@Entity
@Table(name = "assessments")
public class Assessment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "student_id", nullable = false)
    private String studentId;

    @Column(name = "type", nullable = false)
    private String type = "monthly";

    @Column(name = "risk_level", nullable = false)
    private String riskLevel = "green";

    @Column(name = "risk_score", nullable = false)
    private Double riskScore = 0.0;

    @Column(name = "breakdown", nullable = false, columnDefinition = "jsonb")
    @JdbcTypeCode(SqlTypes.JSON)
    private String breakdown = "{}";

    @Column(name = "recommendations", nullable = false, columnDefinition = "jsonb")
    @JdbcTypeCode(SqlTypes.JSON)
    private String recommendations = "[]";

    @Column(name = "behavior_alert")
    private Integer behaviorAlert = 0;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private OffsetDateTime createdAt;
}
