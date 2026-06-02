package com.budget.api.controller;

import com.budget.api.dto.response.ApiResponse;
import com.budget.api.service.StatisticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/statistics")
@RequiredArgsConstructor
public class StatisticsController {

    private final StatisticsService statisticsService;

    @GetMapping("/summary")
    public ApiResponse<?> summary(
        @AuthenticationPrincipal UserDetails user,
        @RequestParam(defaultValue = "0") int year,
        @RequestParam(defaultValue = "0") int month
    ) {
        if (year == 0) year = LocalDate.now().getYear();
        if (month == 0) month = LocalDate.now().getMonthValue();
        return ApiResponse.ok(statisticsService.getMonthlySummary(user.getUsername(), year, month));
    }

    @GetMapping("/categories")
    public ApiResponse<?> categories(
        @AuthenticationPrincipal UserDetails user,
        @RequestParam(defaultValue = "0") int year,
        @RequestParam(defaultValue = "0") int month
    ) {
        if (year == 0) year = LocalDate.now().getYear();
        if (month == 0) month = LocalDate.now().getMonthValue();
        return ApiResponse.ok(statisticsService.getCategoryExpenses(user.getUsername(), year, month));
    }

    @GetMapping("/trend")
    public ApiResponse<?> trend(
        @AuthenticationPrincipal UserDetails user,
        @RequestParam(defaultValue = "6") int months
    ) {
        return ApiResponse.ok(statisticsService.getMonthlyTrend(user.getUsername(), months));
    }

    @GetMapping("/budgets")
    public ApiResponse<?> budgets(
        @AuthenticationPrincipal UserDetails user,
        @RequestParam(defaultValue = "0") int year,
        @RequestParam(defaultValue = "0") int month
    ) {
        if (year == 0) year = LocalDate.now().getYear();
        if (month == 0) month = LocalDate.now().getMonthValue();
        return ApiResponse.ok(statisticsService.getBudgetStatus(user.getUsername(), year, month));
    }
}
