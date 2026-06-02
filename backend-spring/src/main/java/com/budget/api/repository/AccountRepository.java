package com.budget.api.repository;

import com.budget.api.entity.Account;
import com.budget.api.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AccountRepository extends JpaRepository<Account, String> {
    List<Account> findByUserOrderByCreatedAtDesc(User user);
    Optional<Account> findByIdAndUser(String id, User user);
    long countByUser(User user);
}
