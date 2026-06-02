package com.budget.api.service;

import com.budget.api.dto.request.BudgetRequest;
import java.util.HashMap;
import com.budget.api.entity.Budget;
import com.budget.api.entity.Category;
import com.budget.api.entity.User;
import com.budget.api.exception.BudgetException;
import com.budget.api.repository.BudgetRepository;
import com.budget.api.repository.CategoryRepository;
import com.budget.api.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional
public class BudgetService {

    private final BudgetRepository budgetRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getBudgets(String userId, int year, int month) {
        User user = getUser(userId);
        return budgetRepository.findByUserAndYearAndMonth(user, year, month)
            .stream().map(this::toMap).toList();
    }

    public Map<String, Object> createOrUpdateBudget(BudgetRequest req, String userId) {
        User user = getUser(userId);
        Category category = categoryRepository.findById(req.getCategoryId())
            .orElseThrow(() -> BudgetException.notFound("카테고리를 찾을 수 없습니다"));

        // upsert
        Budget budget = budgetRepository
            .findByUserAndCategoryIdAndYearAndMonth(user, req.getCategoryId(), req.getYear(), req.getMonth())
            .orElseGet(() -> Budget.builder().user(user).category(category)
                .year(req.getYear()).month(req.getMonth()).build());

        budget.setAmount(req.getAmount());
        return toMap(budgetRepository.save(budget));
    }

    public Map<String, Object> updateBudget(String budgetId, BudgetRequest req, String userId) {
        User user = getUser(userId);
        Budget budget = budgetRepository.findByIdAndUser(budgetId, user)
            .orElseThrow(() -> BudgetException.notFound("예산을 찾을 수 없습니다"));
        budget.setAmount(req.getAmount());
        return toMap(budget);
    }

    public void deleteBudget(String budgetId, String userId) {
        User user = getUser(userId);
        Budget budget = budgetRepository.findByIdAndUser(budgetId, user)
            .orElseThrow(() -> BudgetException.notFound("예산을 찾을 수 없습니다"));
        budgetRepository.delete(budget);
    }

    private User getUser(String userId) {
        return userRepository.findById(userId)
            .orElseThrow(() -> BudgetException.notFound("사용자를 찾을 수 없습니다"));
    }

    private Map<String, Object> toMap(Budget b) {
        Map<String, Object> map = new HashMap<>();
        map.put("id", b.getId());
        map.put("categoryId", b.getCategory().getId());
        map.put("categoryName", b.getCategory().getName());
        map.put("categoryIcon", b.getCategory().getIcon());
        map.put("year", b.getYear());
        map.put("month", b.getMonth());
        map.put("amount", b.getAmount());
        map.put("createdAt", b.getCreatedAt() != null ? b.getCreatedAt().toString() : null);
        return map;
    }
}
