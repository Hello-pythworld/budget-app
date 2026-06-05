package com.budget.api.controller;

import com.budget.api.dto.response.ApiResponse;
import com.budget.api.service.WealthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@Tag(name = "순자산 (Wealth)", description = "비금융 자산/부채 관리 (부동산, 차량, 대출 등)")
@RestController
@RequestMapping("/api/v1/wealth")
@RequiredArgsConstructor
public class WealthController {

    private final WealthService wealthService;

    @Operation(summary = "항목 목록 조회")
    @GetMapping
    public ApiResponse<?> getAll(@AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok(wealthService.getAll(user.getUsername()));
    }

    @Operation(summary = "항목 추가", description = "자산(ASSET) 또는 부채(LIABILITY) 항목 등록")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<?> create(@RequestBody Map<String, Object> req,
                                 @AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok(wealthService.create(user.getUsername(), req), "항목이 추가되었습니다");
    }

    @Operation(summary = "항목 수정")
    @PutMapping("/{id}")
    public ApiResponse<?> update(@PathVariable String id,
                                 @RequestBody Map<String, Object> req,
                                 @AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok(wealthService.update(id, user.getUsername(), req), "수정되었습니다");
    }

    @Operation(summary = "항목 삭제")
    @DeleteMapping("/{id}")
    public ApiResponse<?> delete(@PathVariable String id,
                                 @AuthenticationPrincipal UserDetails user) {
        wealthService.delete(id, user.getUsername());
        return ApiResponse.ok(null, "삭제되었습니다");
    }
}
