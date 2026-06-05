package com.budget.api.controller;

import com.budget.api.dto.request.ChangePasswordRequest;
import com.budget.api.dto.request.FindIdRequest;
import com.budget.api.dto.request.LoginRequest;
import com.budget.api.dto.request.RefreshTokenRequest;
import com.budget.api.dto.request.RegisterRequest;
import com.budget.api.dto.request.ResetPasswordRequest;
import com.budget.api.dto.response.ApiResponse;
import com.budget.api.service.AuthService;
import com.budget.api.service.EmailVerificationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@Tag(name = "인증 (Auth)", description = "회원가입, 로그인, 토큰 관리 API")
@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final EmailVerificationService emailVerificationService;

    @Operation(summary = "회원가입", description = "이메일 인증 완료 후 회원가입")
    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<?> register(@Valid @RequestBody RegisterRequest req) {
        return ApiResponse.ok(authService.register(req), "회원가입이 완료되었습니다");
    }

    @Operation(summary = "로그인", description = "이메일/비밀번호로 로그인. Access Token + Refresh Token 반환")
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

    @PatchMapping("/profile")
    public ApiResponse<?> updateProfile(@RequestBody java.util.Map<String, String> body,
                                        @AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok(authService.updateProfile(user.getUsername(), body.get("name")), "프로필이 수정되었습니다");
    }

    @PostMapping("/send-code")
    public ApiResponse<?> sendCode(@RequestBody java.util.Map<String, String> body) {
        String email = body.get("email");
        if (email == null || email.isBlank()) {
            return ApiResponse.fail("이메일을 입력하세요", "VALIDATION_ERROR");
        }
        emailVerificationService.sendCode(email);
        return ApiResponse.ok(null, "인증 코드가 발송되었습니다");
    }

    @PostMapping("/verify-code")
    public ApiResponse<?> verifyCode(@RequestBody java.util.Map<String, String> body) {
        emailVerificationService.verifyCode(body.get("email"), body.get("code"));
        return ApiResponse.ok(null, "이메일 인증이 완료되었습니다");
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
