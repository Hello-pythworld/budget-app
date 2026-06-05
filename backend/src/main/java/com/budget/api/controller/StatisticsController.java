package com.budget.api.controller;

import com.budget.api.dto.response.ApiResponse;
import com.budget.api.service.StatisticsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@Tag(name = "통계 (Statistics)", description = "수입/지출 통계 및 차트 데이터")
@RestController
@RequestMapping("/api/v1/statistics")
@RequiredArgsConstructor
public class StatisticsController {

    private final StatisticsService statisticsService;

    @Operation(summary = "월별 요약", description = "특정 월의 수입/지출/잔액/거래건수 요약")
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

    @Operation(summary = "카테고리별 지출", description = "특정 월의 카테고리별 지출 금액 및 비율 (도넛 차트용)")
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

    @Operation(summary = "월별 추이", description = "최근 N개월의 수입/지출 추이 (바 차트용, 기본 6개월)")
    @GetMapping("/trend")
    public ApiResponse<?> trend(
        @AuthenticationPrincipal UserDetails user,
        @RequestParam(defaultValue = "6") int months
    ) {
        return ApiResponse.ok(statisticsService.getMonthlyTrend(user.getUsername(), months));
    }

    @Operation(summary = "예산 현황", description = "특정 월의 카테고리별 예산 대비 실지출 현황")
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
