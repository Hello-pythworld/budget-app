package com.budget.api.service;

import com.budget.api.entity.Budget;
import com.budget.api.entity.Transaction;
import com.budget.api.entity.User;
import com.budget.api.exception.BudgetException;
import com.budget.api.repository.BudgetRepository;
import com.budget.api.repository.TransactionRepository;
import com.budget.api.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class StatisticsService {

    private final TransactionRepository transactionRepository;
    private final BudgetRepository budgetRepository;
    private final UserRepository userRepository;

    public Map<String, Object> getMonthlySummary(String userId, int year, int month) {
        User user = getUser(userId);
        LocalDate start = LocalDate.of(year, month, 1);
        LocalDate end = start.plusMonths(1);

        List<Transaction> transactions = transactionRepository.findByUserAndDateRange(user, start, end);

        BigDecimal income = BigDecimal.ZERO;
        BigDecimal expense = BigDecimal.ZERO;
        for (Transaction t : transactions) {
            if ("INCOME".equals(t.getType())) income = income.add(t.getAmount());
            else if ("EXPENSE".equals(t.getType())) expense = expense.add(t.getAmount());
        }

        return Map.of(
            "income", income,
            "expense", expense,
            "balance", income.subtract(expense),
            "transactionCount", transactions.size()
        );
    }

    public List<Map<String, Object>> getCategoryExpenses(String userId, int year, int month) {
        User user = getUser(userId);
        LocalDate start = LocalDate.of(year, month, 1);
        LocalDate end = start.plusMonths(1);

        List<Transaction> transactions = transactionRepository.findByUserAndDateRange(user, start, end);

        Map<String, Map<String, Object>> categoryMap = new LinkedHashMap<>();
        BigDecimal total = BigDecimal.ZERO;

        for (Transaction t : transactions) {
            if (!"EXPENSE".equals(t.getType()) || t.getCategory() == null) continue;
            String catId = t.getCategory().getId();
            total = total.add(t.getAmount());

            categoryMap.computeIfAbsent(catId, k -> {
                Map<String, Object> m = new HashMap<>();
                m.put("categoryId", catId);
                m.put("categoryName", t.getCategory().getName());
                m.put("categoryIcon", t.getCategory().getIcon());
                m.put("categoryColor", t.getCategory().getColor());
                m.put("amount", BigDecimal.ZERO);
                return m;
            });
            BigDecimal prev = (BigDecimal) categoryMap.get(catId).get("amount");
            categoryMap.get(catId).put("amount", prev.add(t.getAmount()));
        }

        final BigDecimal finalTotal = total;
        categoryMap.values().forEach(m -> {
            BigDecimal amount = (BigDecimal) m.get("amount");
            int pct = finalTotal.compareTo(BigDecimal.ZERO) > 0
                ? amount.multiply(BigDecimal.valueOf(100)).divide(finalTotal, 0, java.math.RoundingMode.HALF_UP).intValue()
                : 0;
            m.put("percentage", pct);
        });

        return categoryMap.values().stream()
            .sorted(Comparator.comparingDouble(m -> -((BigDecimal) m.get("amount")).doubleValue()))
            .toList();
    }

    public List<Map<String, Object>> getMonthlyTrend(String userId, int months) {
        User user = getUser(userId);
        List<Map<String, Object>> result = new ArrayList<>();
        LocalDate now = LocalDate.now();

        for (int i = months - 1; i >= 0; i--) {
            LocalDate date = now.minusMonths(i).withDayOfMonth(1);
            LocalDate end = date.plusMonths(1);

            List<Transaction> transactions = transactionRepository.findByUserAndDateRange(user, date, end);
            BigDecimal income = BigDecimal.ZERO;
            BigDecimal expense = BigDecimal.ZERO;
            for (Transaction t : transactions) {
                if ("INCOME".equals(t.getType())) income = income.add(t.getAmount());
                else if ("EXPENSE".equals(t.getType())) expense = expense.add(t.getAmount());
            }
            result.add(Map.of("year", date.getYear(), "month", date.getMonthValue(),
                "income", income, "expense", expense));
        }
        return result;
    }

    public List<Map<String, Object>> getBudgetStatus(String userId, int year, int month) {
        User user = getUser(userId);
        LocalDate start = LocalDate.of(year, month, 1);
        LocalDate end = start.plusMonths(1);

        List<Budget> budgets = budgetRepository.findByUserAndYearAndMonth(user, year, month);
        List<Transaction> transactions = transactionRepository.findByUserAndDateRange(user, start, end);

        Map<String, BigDecimal> spentMap = new HashMap<>();
        for (Transaction t : transactions) {
            if (!"EXPENSE".equals(t.getType()) || t.getCategory() == null) continue;
            spentMap.merge(t.getCategory().getId(), t.getAmount(), BigDecimal::add);
        }

        return budgets.stream().map(b -> {
            BigDecimal budgeted = b.getAmount();
            BigDecimal spent = spentMap.getOrDefault(b.getCategory().getId(), BigDecimal.ZERO);
            int pct = budgeted.compareTo(BigDecimal.ZERO) > 0
                ? spent.multiply(BigDecimal.valueOf(100))
                    .divide(budgeted, 0, java.math.RoundingMode.HALF_UP).intValue()
                : 0;
            String status = pct >= 100 ? "EXCEEDED" : pct >= 80 ? "WARNING" : "OK";

            Map<String, Object> row = new HashMap<>();
            row.put("categoryId", b.getCategory().getId());
            row.put("categoryName", b.getCategory().getName());
            row.put("categoryIcon", b.getCategory().getIcon());
            row.put("categoryColor", b.getCategory().getColor());
            row.put("budgeted", budgeted);
            row.put("spent", spent);
            row.put("percentage", pct);
            row.put("status", status);
            return row;
        }).toList();
    }

    private User getUser(String userId) {
        return userRepository.findById(userId)
            .orElseThrow(() -> BudgetException.notFound("사용자를 찾을 수 없습니다"));
    }
}
