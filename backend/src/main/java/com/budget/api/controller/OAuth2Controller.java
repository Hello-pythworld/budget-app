package com.budget.api.controller;

import com.budget.api.dto.response.ApiResponse;
import com.budget.api.service.OAuth2Service;
import lombok.RequiredArgsConstructor;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@Tag(name = "소셜 로그인", description = "Google/Kakao OAuth2 로그인 API")
@RestController
@RequestMapping("/api/v1/auth/oauth2")
@RequiredArgsConstructor
public class OAuth2Controller {

    private final OAuth2Service oAuth2Service;

    @PostMapping("/google")
    public ApiResponse<?> google(@RequestBody Map<String, String> body) {
        String idToken = body.get("idToken");
        if (idToken == null || idToken.isBlank()) {
            return ApiResponse.fail("Google ID 토큰이 없습니다", "VALIDATION_ERROR");
        }
        return ApiResponse.ok(oAuth2Service.loginWithGoogle(idToken));
    }

    @PostMapping("/kakao")
    public ApiResponse<?> kakao(@RequestBody Map<String, String> body) {
        String accessToken = body.get("accessToken");
        if (accessToken == null || accessToken.isBlank()) {
            return ApiResponse.fail("Kakao 액세스 토큰이 없습니다", "VALIDATION_ERROR");
        }
        return ApiResponse.ok(oAuth2Service.loginWithKakao(accessToken));
    }
}
