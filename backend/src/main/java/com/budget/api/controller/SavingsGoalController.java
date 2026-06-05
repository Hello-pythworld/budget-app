package com.budget.api.controller;

import com.budget.api.dto.response.ApiResponse;
import com.budget.api.service.SavingsGoalService;
import lombok.RequiredArgsConstructor;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@Tag(name = "목표 저축", description = "저축 목표 관리 API")
@RestController
@RequestMapping("/api/v1/goals")
@RequiredArgsConstructor
public class SavingsGoalController {

    private final SavingsGoalService goalService;

    @GetMapping
    public ApiResponse<?> getAll(@AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok(goalService.getAll(user.getUsername()));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<?> create(@RequestBody Map<String, Object> req,
                                 @AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok(goalService.create(user.getUsername(), req), "목표가 생성되었습니다");
    }

    @PutMapping("/{id}")
    public ApiResponse<?> update(@PathVariable String id,
                                 @RequestBody Map<String, Object> req,
                                 @AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok(goalService.update(id, user.getUsername(), req), "수정되었습니다");
    }

    @DeleteMapping("/{id}")
    public ApiResponse<?> delete(@PathVariable String id,
                                 @AuthenticationPrincipal UserDetails user) {
        goalService.delete(id, user.getUsername());
        return ApiResponse.ok(null, "삭제되었습니다");
    }
}
