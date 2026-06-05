package com.budget.api.controller;

import com.budget.api.dto.request.CategoryRequest;
import com.budget.api.dto.response.ApiResponse;
import com.budget.api.service.CategoryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@io.swagger.v3.oas.annotations.tags.Tag(name = "카테고리 (Category)", description = "카테고리 관리 API")
@RestController
@RequestMapping("/api/v1/categories")
@RequiredArgsConstructor
public class CategoryController {

    private final CategoryService categoryService;

    @GetMapping
    public ApiResponse<?> getCategories(@AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok(categoryService.getCategories(user.getUsername()));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<?> createCategory(@Valid @RequestBody CategoryRequest req,
                                         @AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok(categoryService.createCategory(req, user.getUsername()), "카테고리가 생성되었습니다");
    }

    @PutMapping("/{categoryId}")
    public ApiResponse<?> updateCategory(@PathVariable String categoryId,
                                         @RequestBody CategoryRequest req,
                                         @AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok(categoryService.updateCategory(categoryId, req, user.getUsername()), "카테고리가 수정되었습니다");
    }

    @DeleteMapping("/{categoryId}")
    public ApiResponse<?> deleteCategory(@PathVariable String categoryId,
                                         @AuthenticationPrincipal UserDetails user) {
        categoryService.deleteCategory(categoryId, user.getUsername());
        return ApiResponse.ok(null, "카테고리가 삭제되었습니다");
    }
}
