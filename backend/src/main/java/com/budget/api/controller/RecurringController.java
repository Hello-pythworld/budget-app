package com.budget.api.controller;

import com.budget.api.dto.response.ApiResponse;
import com.budget.api.service.RecurringTransactionService;
import lombok.RequiredArgsConstructor;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@Tag(name = "반복 거래", description = "정기 거래 등록 및 자동 실행 API")
@RestController
@RequestMapping("/api/v1/recurring")
@RequiredArgsConstructor
public class RecurringController {

    private final RecurringTransactionService recurringService;

    @GetMapping
    public ApiResponse<?> getAll(@AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok(recurringService.getAll(user.getUsername()));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<?> create(@RequestBody Map<String, Object> req,
                                 @AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok(recurringService.create(user.getUsername(), req), "반복 거래가 등록되었습니다");
    }

    @PutMapping("/{id}")
    public ApiResponse<?> update(@PathVariable String id,
                                 @RequestBody Map<String, Object> req,
                                 @AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok(recurringService.update(id, user.getUsername(), req), "수정되었습니다");
    }

    @DeleteMapping("/{id}")
    public ApiResponse<?> delete(@PathVariable String id,
                                 @AuthenticationPrincipal UserDetails user) {
        recurringService.delete(id, user.getUsername());
        return ApiResponse.ok(null, "삭제되었습니다");
    }
}
