package com.budget.api.service;

import com.budget.api.dto.request.LoginRequest;
import com.budget.api.dto.request.RegisterRequest;
import com.budget.api.entity.RefreshToken;
import com.budget.api.entity.User;
import com.budget.api.exception.BudgetException;
import com.budget.api.repository.RefreshTokenRepository;
import com.budget.api.repository.UserRepository;
import com.budget.api.security.JwtTokenProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional
public class AuthService {

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;

    public Map<String, Object> register(RegisterRequest req) {
        if (userRepository.existsByEmail(req.getEmail())) {
            throw BudgetException.conflict("이미 가입된 이메일입니다", "DUPLICATE_EMAIL");
        }

        User user = User.builder()
            .email(req.getEmail())
            .password(passwordEncoder.encode(req.getPassword()))
            .name(req.getName())
            .build();
        User savedUser = userRepository.save(user);

        return buildAuthResponse(savedUser);
    }

    public Map<String, Object> login(LoginRequest req) {
        User user = userRepository.findByEmail(req.getEmail())
            .orElseThrow(() -> BudgetException.unauthorized("이메일 또는 비밀번호가 올바르지 않습니다", "AUTH_INVALID_CREDENTIALS"));

        if (!passwordEncoder.matches(req.getPassword(), user.getPassword())) {
            throw BudgetException.unauthorized("이메일 또는 비밀번호가 올바르지 않습니다", "AUTH_INVALID_CREDENTIALS");
        }

        // 기존 토큰 삭제
        refreshTokenRepository.deleteByUser(user);

        return buildAuthResponse(user);  // 로그인은 이미 관리 상태의 entity
    }

    public Map<String, String> refresh(String token) {
        RefreshToken stored = refreshTokenRepository.findByToken(token)
            .orElseThrow(() -> BudgetException.unauthorized("유효하지 않은 리프레시 토큰입니다", "AUTH_REFRESH_EXPIRED"));

        if (stored.getExpiresAt().isBefore(LocalDateTime.now())) {
            refreshTokenRepository.delete(stored);
            throw BudgetException.unauthorized("리프레시 토큰이 만료되었습니다", "AUTH_REFRESH_EXPIRED");
        }

        User user = stored.getUser();
        String newAccessToken = jwtTokenProvider.generateAccessToken(user.getId(), user.getEmail());
        return Map.of("accessToken", newAccessToken);
    }

    public void logout(String userId) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> BudgetException.notFound("사용자를 찾을 수 없습니다"));
        refreshTokenRepository.deleteByUser(user);
    }

    public Map<String, Object> updateProfile(String userId, String name) {
        if (name == null || name.trim().isEmpty()) {
            throw BudgetException.badRequest("이름을 입력하세요", "VALIDATION_ERROR");
        }
        User user = userRepository.findById(userId)
            .orElseThrow(() -> BudgetException.notFound("사용자를 찾을 수 없습니다"));
        user.setName(name.trim());
        Map<String, Object> result = new HashMap<>();
        result.put("id", user.getId());
        result.put("email", user.getEmail());
        result.put("name", user.getName());
        return result;
    }

    public Map<String, String> findId(String name) {
        User user = userRepository.findByName(name)
            .orElseThrow(() -> BudgetException.notFound("해당 이름으로 가입된 계정이 없습니다"));
        String email = user.getEmail();
        int atIdx = email.indexOf('@');
        String masked = email.charAt(0) + "*".repeat(atIdx - 1) + email.substring(atIdx);
        return Map.of("maskedEmail", masked);
    }

    public void resetPassword(String name, String email, String newPassword, String confirmPassword) {
        if (!newPassword.equals(confirmPassword)) {
            throw BudgetException.badRequest("새 비밀번호와 확인 비밀번호가 일치하지 않습니다", "VALIDATION_ERROR");
        }
        User user = userRepository.findByNameAndEmail(name, email)
            .orElseThrow(() -> BudgetException.notFound("이름과 이메일이 일치하는 계정이 없습니다"));
        user.setPassword(passwordEncoder.encode(newPassword));
    }

    public void changePassword(String userId, String currentPassword, String newPassword, String confirmPassword) {
        if (!newPassword.equals(confirmPassword)) {
            throw BudgetException.badRequest("새 비밀번호와 확인 비밀번호가 일치하지 않습니다", "VALIDATION_ERROR");
        }
        User user = userRepository.findById(userId)
            .orElseThrow(() -> BudgetException.notFound("사용자를 찾을 수 없습니다"));
        if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw BudgetException.badRequest("현재 비밀번호가 올바르지 않습니다", "INVALID_PASSWORD");
        }
        user.setPassword(passwordEncoder.encode(newPassword));
    }

    private Map<String, Object> buildAuthResponse(User user) {
        // DB flush 후 createdAt 등이 채워진 상태로 재조회
        User freshUser = userRepository.findById(user.getId()).orElse(user);

        String accessToken = jwtTokenProvider.generateAccessToken(freshUser.getId(), freshUser.getEmail());
        String refreshToken = jwtTokenProvider.generateRefreshToken(freshUser.getId(), freshUser.getEmail());

        RefreshToken rt = RefreshToken.builder()
            .token(refreshToken)
            .user(freshUser)
            .expiresAt(LocalDateTime.now().plusSeconds(jwtTokenProvider.getRefreshExpirationMs() / 1000))
            .build();
        refreshTokenRepository.save(rt);

        Map<String, Object> userMap = new HashMap<>();
        userMap.put("id", freshUser.getId());
        userMap.put("email", freshUser.getEmail());
        userMap.put("name", freshUser.getName());
        userMap.put("createdAt", freshUser.getCreatedAt() != null ? freshUser.getCreatedAt().toString() : LocalDateTime.now().toString());
        userMap.put("updatedAt", freshUser.getUpdatedAt() != null ? freshUser.getUpdatedAt().toString() : LocalDateTime.now().toString());

        Map<String, Object> result = new HashMap<>();
        result.put("user", userMap);
        result.put("tokens", Map.of("accessToken", accessToken, "refreshToken", refreshToken));
        return result;
    }
}
