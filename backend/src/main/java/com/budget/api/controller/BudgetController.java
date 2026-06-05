package com.budget.api.controller;

import com.budget.api.dto.request.BudgetRequest;
import com.budget.api.dto.response.ApiResponse;
import com.budget.api.service.BudgetService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@io.swagger.v3.oas.annotations.tags.Tag(name = "예산 (Budget)", description = "월별 카테고리 예산 설정 API")
@RestController
@RequestMapping("/api/v1/budgets")
@RequiredArgsConstructor
public class BudgetController {

    private final BudgetService budgetService;

    @GetMapping
    public ApiResponse<?> getBudgets(
        @AuthenticationPrincipal UserDetails user,
        @RequestParam(defaultValue = "0") int year,
        @RequestParam(defaultValue = "0") int month
    ) {
        if (year == 0) year = LocalDate.now().getYear();
        if (month == 0) month = LocalDate.now().getMonthValue();
        return ApiResponse.ok(budgetService.getBudgets(user.getUsername(), year, month));
    }

    @PostMapping
    public ApiResponse<?> createOrUpdate(@Valid @RequestBody BudgetRequest req,
                                         @AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok(budgetService.createOrUpdateBudget(req, user.getUsername()), "예산이 설정되었습니다");
    }

    @PutMapping("/{budgetId}")
    public ApiResponse<?> update(@PathVariable String budgetId,
                                 @Valid @RequestBody BudgetRequest req,
                                 @AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok(budgetService.updateBudget(budgetId, req, user.getUsername()), "예산이 수정되었습니다");
    }

    @DeleteMapping("/{budgetId}")
    public ApiResponse<?> delete(@PathVariable String budgetId,
                                 @AuthenticationPrincipal UserDetails user) {
        budgetService.deleteBudget(budgetId, user.getUsername());
        return ApiResponse.ok(null, "예산이 삭제되었습니다");
    }
}
