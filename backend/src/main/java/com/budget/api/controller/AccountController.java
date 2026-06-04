package com.budget.api.controller;

import com.budget.api.dto.request.AccountRequest;
import com.budget.api.dto.response.ApiResponse;
import com.budget.api.service.AccountService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/accounts")
@RequiredArgsConstructor
public class AccountController {

    private final AccountService accountService;

    @GetMapping
    public ApiResponse<?> getAccounts(@AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok(accountService.getAccounts(user.getUsername()));
    }

    @GetMapping("/{accountId}")
    public ApiResponse<?> getAccount(@PathVariable String accountId,
                                     @AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok(accountService.getAccount(accountId, user.getUsername()));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<?> createAccount(@Valid @RequestBody AccountRequest req,
                                        @AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok(accountService.createAccount(req, user.getUsername()), "계좌가 생성되었습니다");
    }

    @PutMapping("/{accountId}")
    public ApiResponse<?> updateAccount(@PathVariable String accountId,
                                        @RequestBody AccountRequest req,
                                        @AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok(accountService.updateAccount(accountId, req, user.getUsername()), "계좌가 수정되었습니다");
    }

    @DeleteMapping("/{accountId}")
    public ApiResponse<?> deleteAccount(@PathVariable String accountId,
                                        @AuthenticationPrincipal UserDetails user) {
        accountService.deleteAccount(accountId, user.getUsername());
        return ApiResponse.ok(null, "계좌가 삭제되었습니다");
    }
}
