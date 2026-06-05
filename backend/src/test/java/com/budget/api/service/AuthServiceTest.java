package com.budget.api.service;

import com.budget.api.dto.request.LoginRequest;
import com.budget.api.dto.request.RegisterRequest;
import com.budget.api.entity.User;
import com.budget.api.exception.BudgetException;
import com.budget.api.repository.RefreshTokenRepository;
import com.budget.api.repository.UserRepository;
import com.budget.api.security.JwtTokenProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.BDDMockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("AuthService 테스트")
class AuthServiceTest {

    @InjectMocks
    private AuthService authService;

    @Mock private UserRepository userRepository;
    @Mock private RefreshTokenRepository refreshTokenRepository;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private JwtTokenProvider jwtTokenProvider;

    private RegisterRequest registerRequest;
    private LoginRequest loginRequest;

    @BeforeEach
    void setUp() {
        registerRequest = new RegisterRequest();
        loginRequest = new LoginRequest();
    }

    @Nested
    @DisplayName("회원가입")
    class Register {

        @Test
        @DisplayName("정상 회원가입 성공")
        void registerSuccess() {
            // given
            given(userRepository.existsByEmail(anyString())).willReturn(false);
            given(passwordEncoder.encode(anyString())).willReturn("encodedPassword");

            User savedUser = User.builder()
                .email("test@test.com")
                .name("테스트")
                .password("encodedPassword")
                .build();
            given(userRepository.save(any())).willReturn(savedUser);
            given(userRepository.findById(any())).willReturn(Optional.of(savedUser));
            given(jwtTokenProvider.generateAccessToken(any(), any())).willReturn("accessToken");
            given(jwtTokenProvider.generateRefreshToken(any(), any())).willReturn("refreshToken");
            given(jwtTokenProvider.getRefreshExpirationMs()).willReturn(604800000L);
            given(refreshTokenRepository.save(any())).willReturn(null);

            // when
            Map<String, Object> result = authService.register(registerRequest);

            // then
            assertThat(result).containsKey("user");
            assertThat(result).containsKey("tokens");
        }

        @Test
        @DisplayName("이메일 중복 시 예외 발생")
        void registerDuplicateEmail() {
            // given
            given(userRepository.existsByEmail(anyString())).willReturn(true);

            // when & then
            assertThatThrownBy(() -> authService.register(registerRequest))
                .isInstanceOf(BudgetException.class)
                .hasMessageContaining("이미 가입된 이메일");
        }
    }

    @Nested
    @DisplayName("로그인")
    class Login {

        @Test
        @DisplayName("존재하지 않는 이메일로 로그인 시 예외 발생")
        void loginEmailNotFound() {
            // given
            given(userRepository.findByEmail(anyString())).willReturn(Optional.empty());

            // when & then
            assertThatThrownBy(() -> authService.login(loginRequest))
                .isInstanceOf(BudgetException.class)
                .hasMessageContaining("이메일 또는 비밀번호");
        }

        @Test
        @DisplayName("비밀번호 불일치 시 예외 발생")
        void loginWrongPassword() {
            // given
            User user = User.builder()
                .email("test@test.com")
                .password("encodedPassword")
                .build();
            given(userRepository.findByEmail(anyString())).willReturn(Optional.of(user));
            given(passwordEncoder.matches(any(), any())).willReturn(false);

            // when & then
            assertThatThrownBy(() -> authService.login(loginRequest))
                .isInstanceOf(BudgetException.class)
                .hasMessageContaining("이메일 또는 비밀번호");
        }
    }

    @Nested
    @DisplayName("비밀번호 변경")
    class ChangePassword {

        @Test
        @DisplayName("새 비밀번호 불일치 시 예외 발생")
        void changePasswordMismatch() {
            // given
            User user = User.builder().id("userId").build();
            given(userRepository.findById(any())).willReturn(Optional.of(user));
            given(passwordEncoder.matches(any(), any())).willReturn(true);

            // when & then
            assertThatThrownBy(() ->
                authService.changePassword("userId", "current", "newPass1!", "newPass2!")
            )
                .isInstanceOf(BudgetException.class)
                .hasMessageContaining("일치하지 않습니다");
        }

        @Test
        @DisplayName("현재 비밀번호 불일치 시 예외 발생")
        void changePasswordWrongCurrent() {
            // given
            User user = User.builder().id("userId").password("encoded").build();
            given(userRepository.findById(any())).willReturn(Optional.of(user));
            given(passwordEncoder.matches(any(), any())).willReturn(false);

            // when & then
            assertThatThrownBy(() ->
                authService.changePassword("userId", "wrongCurrent", "New1!", "New1!")
            )
                .isInstanceOf(BudgetException.class)
                .hasMessageContaining("현재 비밀번호");
        }
    }
}
