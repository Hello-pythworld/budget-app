package com.budget.api.repository;

import com.budget.api.entity.User;
import com.budget.api.entity.WealthItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface WealthItemRepository extends JpaRepository<WealthItem, String> {
    List<WealthItem> findByUserOrderByCreatedAtDesc(User user);
    Optional<WealthItem> findByIdAndUser(String id, User user);
}
