package com.budget.api.repository;

import com.budget.api.entity.RecurringTransaction;
import com.budget.api.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface RecurringTransactionRepository extends JpaRepository<RecurringTransaction, String> {
    List<RecurringTransaction> findByUserOrderByCreatedAtDesc(User user);
    Optional<RecurringTransaction> findByIdAndUser(String id, User user);
    List<RecurringTransaction> findByIsActiveTrueAndNextExecuteDateLessThanEqual(LocalDate date);
}
