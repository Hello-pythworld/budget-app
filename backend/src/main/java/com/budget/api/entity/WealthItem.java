package com.budget.api.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "wealth_items")
@Getter @Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WealthItem {

    @Id
    @Column(length = 36)
    @Builder.Default
    private String id = UUID.randomUUID().toString();

    @Column(nullable = false)
    private String name; // 예: 아파트, 그랜저, 주택담보대출

    @Column(nullable = false)
    private String category; // ASSET, LIABILITY

    @Column(nullable = false)
    private String type; // REAL_ESTATE, VEHICLE, INVESTMENT_ASSET, OTHER_ASSET / MORTGAGE, LOAN, CARD_DEBT, OTHER_LIABILITY

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal amount; // 항상 양수로 저장

    private String description;

    @Builder.Default
    private String icon = "💰";

    @Builder.Default
    private String color = "#6b7280";

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    @PrePersist
    void prePersist() { createdAt = LocalDateTime.now(); updatedAt = LocalDateTime.now(); }

    @PreUpdate
    void preUpdate() { updatedAt = LocalDateTime.now(); }

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;
}
