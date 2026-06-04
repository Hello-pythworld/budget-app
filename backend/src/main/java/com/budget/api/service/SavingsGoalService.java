package com.budget.api.service;

import com.budget.api.entity.SavingsGoal;
import com.budget.api.entity.User;
import com.budget.api.exception.BudgetException;
import com.budget.api.repository.SavingsGoalRepository;
import com.budget.api.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional
public class SavingsGoalService {

    private final SavingsGoalRepository goalRepo;
    private final UserRepository userRepo;

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getAll(String userId) {
        User user = getUser(userId);
        return goalRepo.findByUserOrderByCreatedAtDesc(user).stream().map(this::toMap).toList();
    }

    public Map<String, Object> create(String userId, Map<String, Object> req) {
        User user = getUser(userId);
        SavingsGoal goal = SavingsGoal.builder()
            .name((String) req.get("name"))
            .targetAmount(new BigDecimal(req.get("targetAmount").toString()))
            .currentAmount(req.get("currentAmount") != null
                ? new BigDecimal(req.get("currentAmount").toString()) : BigDecimal.ZERO)
            .deadline(req.get("deadline") != null ? LocalDate.parse((String) req.get("deadline")) : null)
            .color(req.get("color") != null ? (String) req.get("color") : "#3b82f6")
            .icon(req.get("icon") != null ? (String) req.get("icon") : "🎯")
            .user(user)
            .build();
        return toMap(goalRepo.save(goal));
    }

    public Map<String, Object> update(String id, String userId, Map<String, Object> req) {
        User user = getUser(userId);
        SavingsGoal goal = goalRepo.findByIdAndUser(id, user)
            .orElseThrow(() -> BudgetException.notFound("목표를 찾을 수 없습니다"));

        if (req.get("name") != null) goal.setName((String) req.get("name"));
        if (req.get("targetAmount") != null) goal.setTargetAmount(new BigDecimal(req.get("targetAmount").toString()));
        if (req.get("currentAmount") != null) goal.setCurrentAmount(new BigDecimal(req.get("currentAmount").toString()));
        if (req.get("deadline") != null) goal.setDeadline(LocalDate.parse((String) req.get("deadline")));
        if (req.get("color") != null) goal.setColor((String) req.get("color"));
        if (req.get("icon") != null) goal.setIcon((String) req.get("icon"));
        return toMap(goal);
    }

    public void delete(String id, String userId) {
        User user = getUser(userId);
        SavingsGoal goal = goalRepo.findByIdAndUser(id, user)
            .orElseThrow(() -> BudgetException.notFound("목표를 찾을 수 없습니다"));
        goalRepo.delete(goal);
    }

    private User getUser(String userId) {
        return userRepo.findById(userId).orElseThrow(() -> BudgetException.notFound("사용자를 찾을 수 없습니다"));
    }

    private Map<String, Object> toMap(SavingsGoal g) {
        Map<String, Object> map = new HashMap<>();
        map.put("id", g.getId());
        map.put("name", g.getName());
        map.put("targetAmount", g.getTargetAmount());
        map.put("currentAmount", g.getCurrentAmount());
        map.put("deadline", g.getDeadline() != null ? g.getDeadline().toString() : null);
        map.put("color", g.getColor());
        map.put("icon", g.getIcon());
        map.put("percentage", g.getTargetAmount().compareTo(BigDecimal.ZERO) > 0
            ? g.getCurrentAmount().multiply(BigDecimal.valueOf(100))
                .divide(g.getTargetAmount(), 0, java.math.RoundingMode.HALF_UP).intValue()
            : 0);
        map.put("createdAt", g.getCreatedAt() != null ? g.getCreatedAt().toString() : null);
        return map;
    }
}
