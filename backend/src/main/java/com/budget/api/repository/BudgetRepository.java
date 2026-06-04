package com.budget.api.repository;

import com.budget.api.entity.Budget;
import com.budget.api.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BudgetRepository extends JpaRepository<Budget, String> {
    List<Budget> findByUserAndYearAndMonth(User user, int year, int month);
    Optional<Budget> findByIdAndUser(String id, User user);
    Optional<Budget> findByUserAndCategoryIdAndYearAndMonth(User user, String categoryId, int year, int month);
}
