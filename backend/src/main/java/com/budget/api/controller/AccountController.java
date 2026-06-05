package com.budget.api.controller;

import com.budget.api.dto.request.AccountRequest;
import com.budget.api.dto.response.ApiResponse;
import com.budget.api.service.AccountService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@Tag(name = "계좌 (Account)", description = "계좌 CRUD (최대 10개)")
@RestController
@RequestMapping("/api/v1/accounts")
@RequiredArgsConstructor
public class AccountController {

    private final AccountService accountService;

    @Operation(summary = "계좌 목록 조회", description = "로그인한 사용자의 모든 계좌 목록 반환")
    @GetMapping
    public ApiResponse<?> getAccounts(@AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok(accountService.getAccounts(user.getUsername()));
    }

    @Operation(summary = "계좌 상세 조회", description = "특정 계좌의 상세 정보 반환")
    @GetMapping("/{accountId}")
    public ApiResponse<?> getAccount(@PathVariable String accountId,
                                     @AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok(accountService.getAccount(accountId, user.getUsername()));
    }

    @Operation(summary = "계좌 생성", description = "새 계좌 등록 (사용자당 최대 10개)")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<?> createAccount(@Valid @RequestBody AccountRequest req,
                                        @AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok(accountService.createAccount(req, user.getUsername()), "계좌가 생성되었습니다");
    }

    @Operation(summary = "계좌 수정", description = "계좌 이름, 유형, 잔액, 색상 등 수정")
    @PutMapping("/{accountId}")
    public ApiResponse<?> updateAccount(@PathVariable String accountId,
                                        @RequestBody AccountRequest req,
                                        @AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok(accountService.updateAccount(accountId, req, user.getUsername()), "계좌가 수정되었습니다");
    }

    @Operation(summary = "계좌 삭제", description = "거래 내역이 없는 계좌만 삭제 가능")
    @DeleteMapping("/{accountId}")
    public ApiResponse<?> deleteAccount(@PathVariable String accountId,
                                        @AuthenticationPrincipal UserDetails user) {
        accountService.deleteAccount(accountId, user.getUsername());
        return ApiResponse.ok(null, "계좌가 삭제되었습니다");
    }
}
