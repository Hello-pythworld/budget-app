package com.budget.api.service;

import com.budget.api.entity.User;
import com.budget.api.entity.WealthItem;
import com.budget.api.exception.BudgetException;
import com.budget.api.repository.UserRepository;
import com.budget.api.repository.WealthItemRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional
public class WealthService {

    private final WealthItemRepository wealthRepo;
    private final UserRepository userRepo;

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getAll(String userId) {
        User user = getUser(userId);
        return wealthRepo.findByUserOrderByCreatedAtDesc(user).stream().map(this::toMap).toList();
    }

    public Map<String, Object> create(String userId, Map<String, Object> req) {
        User user = getUser(userId);
        WealthItem item = WealthItem.builder()
            .name((String) req.get("name"))
            .category((String) req.get("category"))
            .type((String) req.get("type"))
            .amount(new BigDecimal(req.get("amount").toString()))
            .description((String) req.get("description"))
            .icon(req.get("icon") != null ? (String) req.get("icon") : "💰")
            .color(req.get("color") != null ? (String) req.get("color") : "#6b7280")
            .user(user)
            .build();
        return toMap(wealthRepo.save(item));
    }

    public Map<String, Object> update(String id, String userId, Map<String, Object> req) {
        User user = getUser(userId);
        WealthItem item = wealthRepo.findByIdAndUser(id, user)
            .orElseThrow(() -> BudgetException.notFound("항목을 찾을 수 없습니다"));
        if (req.get("name") != null) item.setName((String) req.get("name"));
        if (req.get("amount") != null) item.setAmount(new BigDecimal(req.get("amount").toString()));
        if (req.get("description") != null) item.setDescription((String) req.get("description"));
        if (req.get("icon") != null) item.setIcon((String) req.get("icon"));
        if (req.get("color") != null) item.setColor((String) req.get("color"));
        return toMap(item);
    }

    public void delete(String id, String userId) {
        User user = getUser(userId);
        WealthItem item = wealthRepo.findByIdAndUser(id, user)
            .orElseThrow(() -> BudgetException.notFound("항목을 찾을 수 없습니다"));
        wealthRepo.delete(item);
    }

    private User getUser(String userId) {
        return userRepo.findById(userId).orElseThrow(() -> BudgetException.notFound("사용자를 찾을 수 없습니다"));
    }

    private Map<String, Object> toMap(WealthItem w) {
        Map<String, Object> map = new HashMap<>();
        map.put("id", w.getId());
        map.put("name", w.getName());
        map.put("category", w.getCategory());
        map.put("type", w.getType());
        map.put("amount", w.getAmount());
        map.put("description", w.getDescription());
        map.put("icon", w.getIcon());
        map.put("color", w.getColor());
        map.put("createdAt", w.getCreatedAt() != null ? w.getCreatedAt().toString() : null);
        return map;
    }
}
