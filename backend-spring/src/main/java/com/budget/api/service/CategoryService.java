package com.budget.api.service;

import com.budget.api.dto.request.CategoryRequest;
import com.budget.api.entity.Category;
import com.budget.api.entity.User;
import com.budget.api.exception.BudgetException;
import com.budget.api.repository.CategoryRepository;
import com.budget.api.repository.TransactionRepository;
import com.budget.api.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import java.util.HashMap;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final TransactionRepository transactionRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getCategories(String userId) {
        User user = getUser(userId);
        return categoryRepository.findAllByUserOrSystem(user)
            .stream().map(this::toMap).toList();
    }

    public Map<String, Object> createCategory(CategoryRequest req, String userId) {
        User user = getUser(userId);
        if (categoryRepository.countByUser(user) >= 20) {
            throw BudgetException.badRequest("카테고리는 최대 20개까지 생성 가능합니다", "CATEGORY_LIMIT_EXCEEDED");
        }

        Category category = Category.builder()
            .name(req.getName())
            .icon(req.getIcon() != null ? req.getIcon() : "tag")
            .color(req.getColor() != null ? req.getColor() : "#9E9E9E")
            .type(req.getType())
            .user(user)
            .build();
        return toMap(categoryRepository.save(category));
    }

    public Map<String, Object> updateCategory(String categoryId, CategoryRequest req, String userId) {
        User user = getUser(userId);
        Category category = categoryRepository.findByIdAndUser(categoryId, user)
            .orElseThrow(() -> BudgetException.notFound("카테고리를 찾을 수 없습니다"));
        if (category.isSystem()) {
            throw BudgetException.badRequest("시스템 카테고리는 수정할 수 없습니다", "FORBIDDEN");
        }

        if (req.getName() != null) category.setName(req.getName());
        if (req.getIcon() != null) category.setIcon(req.getIcon());
        if (req.getColor() != null) category.setColor(req.getColor());
        return toMap(category);
    }

    public void deleteCategory(String categoryId, String userId) {
        User user = getUser(userId);
        Category category = categoryRepository.findByIdAndUser(categoryId, user)
            .orElseThrow(() -> BudgetException.notFound("카테고리를 찾을 수 없습니다"));
        if (category.isSystem()) {
            throw BudgetException.badRequest("시스템 카테고리는 삭제할 수 없습니다", "FORBIDDEN");
        }
        if (transactionRepository.existsByCategoryId(categoryId)) {
            throw BudgetException.badRequest("사용 중인 카테고리는 삭제할 수 없습니다", "CATEGORY_IN_USE");
        }
        categoryRepository.delete(category);
    }

    private User getUser(String userId) {
        return userRepository.findById(userId)
            .orElseThrow(() -> BudgetException.notFound("사용자를 찾을 수 없습니다"));
    }

    private Map<String, Object> toMap(Category c) {
        Map<String, Object> map = new HashMap<>();
        map.put("id", c.getId());
        map.put("name", c.getName());
        map.put("icon", c.getIcon());
        map.put("color", c.getColor());
        map.put("type", c.getType());
        map.put("isSystem", c.isSystem());
        map.put("createdAt", c.getCreatedAt() != null ? c.getCreatedAt().toString() : null);
        return map;
    }
}
