package com.budget.api.service;

import com.budget.api.entity.User;
import com.budget.api.exception.BudgetException;
import com.budget.api.repository.RefreshTokenRepository;
import com.budget.api.repository.UserRepository;
import com.budget.api.security.JwtTokenProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
@Transactional
public class OAuth2Service {

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final JwtTokenProvider jwtTokenProvider;
    private final PasswordEncoder passwordEncoder;

    // Google ID 토큰 검증 + 로그인/회원가입
    public Map<String, Object> loginWithGoogle(String idToken) {
        Map<String, String> info = verifyGoogleToken(idToken);
        return processOAuth2Login(info.get("email"), info.get("name"), "GOOGLE");
    }

    // Kakao 액세스 토큰으로 유저 정보 조회 + 로그인/회원가입
    public Map<String, Object> loginWithKakao(String accessToken) {
        Map<String, String> info = fetchKakaoUserInfo(accessToken);
        return processOAuth2Login(info.get("email"), info.get("name"), "KAKAO");
    }

    private Map<String, Object> processOAuth2Login(String email, String name, String provider) {
        User user = userRepository.findByEmail(email).orElseGet(() -> {
            // 소셜 유저는 비밀번호를 랜덤 해시값으로 설정 (직접 로그인 불가)
            String randomPassword = passwordEncoder.encode(UUID.randomUUID().toString());
            return userRepository.save(User.builder()
                .email(email)
                .name(name != null ? name : email.split("@")[0])
                .password(randomPassword)
                .provider(provider)
                .build());
        });

        // 기존 리프레시 토큰 삭제
        refreshTokenRepository.deleteByUser(user);

        String accessToken = jwtTokenProvider.generateAccessToken(user.getId(), user.getEmail());
        String refreshToken = jwtTokenProvider.generateRefreshToken(user.getId(), user.getEmail());

        com.budget.api.entity.RefreshToken rt = com.budget.api.entity.RefreshToken.builder()
            .token(refreshToken)
            .user(user)
            .expiresAt(LocalDateTime.now().plusSeconds(jwtTokenProvider.getRefreshExpirationMs() / 1000))
            .build();
        refreshTokenRepository.save(rt);

        Map<String, Object> result = new HashMap<>();
        result.put("user", Map.of("id", user.getId(), "email", user.getEmail(), "name", user.getName()));
        result.put("tokens", Map.of("accessToken", accessToken, "refreshToken", refreshToken));
        return result;
    }

    @SuppressWarnings("unchecked")
    private Map<String, String> verifyGoogleToken(String idToken) {
        try {
            RestTemplate rt = new RestTemplate();
            ResponseEntity<Map> res = rt.getForEntity(
                "https://oauth2.googleapis.com/tokeninfo?id_token=" + idToken, Map.class);
            Map<String, Object> body = res.getBody();
            if (body == null || body.get("email") == null) {
                throw BudgetException.unauthorized("유효하지 않은 Google 토큰입니다", "INVALID_TOKEN");
            }
            return Map.of(
                "email", (String) body.get("email"),
                "name", body.getOrDefault("name", "").toString()
            );
        } catch (BudgetException e) {
            throw e;
        } catch (Exception e) {
            throw BudgetException.unauthorized("Google 인증 실패: " + e.getMessage(), "OAUTH2_ERROR");
        }
    }

    @SuppressWarnings("unchecked")
    private Map<String, String> fetchKakaoUserInfo(String accessToken) {
        try {
            RestTemplate rt = new RestTemplate();
            HttpHeaders headers = new HttpHeaders();
            headers.setBearerAuth(accessToken);
            ResponseEntity<Map> res = rt.exchange(
                "https://kapi.kakao.com/v2/user/me",
                HttpMethod.GET,
                new HttpEntity<>(headers),
                Map.class
            );
            Map<String, Object> body = res.getBody();
            Map<String, Object> account = (Map<String, Object>) body.get("kakao_account");
            Map<String, Object> profile = (Map<String, Object>) account.get("profile");

            // 이메일이 없으면 카카오 ID로 가상 이메일 생성
            String email = account.containsKey("email")
                ? (String) account.get("email")
                : "kakao_" + body.get("id") + "@kakao.local";
            String name = (String) profile.getOrDefault("nickname", "카카오사용자");
            return Map.of("email", email, "name", name);
        } catch (Exception e) {
            throw BudgetException.unauthorized("Kakao 인증 실패: " + e.getMessage(), "OAUTH2_ERROR");
        }
    }
}
