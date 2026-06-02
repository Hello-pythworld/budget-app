package com.budget.api.controller;

import com.budget.api.dto.request.ChangePasswordRequest;
import com.budget.api.dto.request.FindIdRequest;
import com.budget.api.dto.request.LoginRequest;
import com.budget.api.dto.request.RefreshTokenRequest;
import com.budget.api.dto.request.RegisterRequest;
import com.budget.api.dto.request.ResetPasswordRequest;
import com.budget.api.dto.response.ApiResponse;
import com.budget.api.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<?> register(@Valid @RequestBody RegisterRequest req) {
        return ApiResponse.ok(authService.register(req), "회원가입이 완료되었습니다");
    }

    @PostMapping("/login")
    public ApiResponse<?> login(@Valid @RequestBody LoginRequest req) {
        return ApiResponse.ok(authService.login(req));
    }

    @PostMapping("/refresh")
    public ApiResponse<?> refresh(@Valid @RequestBody RefreshTokenRequest req) {
        return ApiResponse.ok(authService.refresh(req.getRefreshToken()));
    }

    @PostMapping("/logout")
    public ApiResponse<?> logout(@AuthenticationPrincipal UserDetails user) {
        authService.logout(user.getUsername());
        return ApiResponse.ok(null, "로그아웃이 완료되었습니다");
    }

    @PatchMapping("/password")
    public ApiResponse<?> changePassword(@Valid @RequestBody ChangePasswordRequest req,
                                         @AuthenticationPrincipal UserDetails user) {
        authService.changePassword(user.getUsername(), req.getCurrentPassword(), req.getNewPassword(), req.getConfirmPassword());
        return ApiResponse.ok(null, "비밀번호가 변경되었습니다");
    }

    @PostMapping("/find-id")
    public ApiResponse<?> findId(@Valid @RequestBody FindIdRequest req) {
        return ApiResponse.ok(authService.findId(req.getName()));
    }

    @PostMapping("/reset-password")
    public ApiResponse<?> resetPassword(@Valid @RequestBody ResetPasswordRequest req) {
        authService.resetPassword(req.getName(), req.getEmail(), req.getNewPassword(), req.getConfirmPassword());
        return ApiResponse.ok(null, "비밀번호가 초기화되었습니다");
    }
}
