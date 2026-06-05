package com.budget.api.controller;

import com.budget.api.dto.request.LoginRequest;
import com.budget.api.dto.request.RegisterRequest;
import com.budget.api.exception.BudgetException;
import com.budget.api.service.AuthService;
import com.budget.api.service.EmailVerificationService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Map;

import static org.mockito.BDDMockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(AuthController.class)
@DisplayName("AuthController 통합 테스트")
class AuthControllerTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    @MockBean private AuthService authService;
    @MockBean private EmailVerificationService emailVerificationService;

    @Nested
    @DisplayName("회원가입 API")
    class Register {

        @Test
        @DisplayName("POST /api/v1/auth/register - 성공")
        void registerSuccess() throws Exception {
            // given
            Map<String, Object> mockResult = Map.of(
                "user", Map.of("id", "1", "email", "test@test.com", "name", "테스트"),
                "tokens", Map.of("accessToken", "token", "refreshToken", "refresh")
            );
            given(authService.register(any())).willReturn(mockResult);

            RegisterRequest req = new RegisterRequest();

            // when & then
            mockMvc.perform(post("/api/v1/auth/register")
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.timestamp").exists());
        }

        @Test
        @DisplayName("POST /api/v1/auth/register - 이메일 중복 시 409")
        void registerDuplicate() throws Exception {
            // given
            given(authService.register(any()))
                .willThrow(BudgetException.conflict("이미 가입된 이메일입니다", "DUPLICATE_EMAIL"));

            // when & then
            mockMvc.perform(post("/api/v1/auth/register")
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(new RegisterRequest())))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.code").value("DUPLICATE_EMAIL"));
        }
    }

    @Nested
    @DisplayName("로그인 API")
    class Login {

        @Test
        @DisplayName("POST /api/v1/auth/login - 성공")
        void loginSuccess() throws Exception {
            // given
            Map<String, Object> mockResult = Map.of(
                "user", Map.of("id", "1", "email", "test@test.com"),
                "tokens", Map.of("accessToken", "token", "refreshToken", "refresh")
            );
            given(authService.login(any())).willReturn(mockResult);

            // when & then
            mockMvc.perform(post("/api/v1/auth/login")
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(new LoginRequest())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.tokens.accessToken").value("token"));
        }
    }

    @Nested
    @DisplayName("비밀번호 변경 API")
    class ChangePassword {

        @Test
        @WithMockUser
        @DisplayName("PATCH /api/v1/auth/password - 성공")
        void changePasswordSuccess() throws Exception {
            // given
            willDoNothing().given(authService).changePassword(any(), any(), any(), any());

            Map<String, String> req = Map.of(
                "currentPassword", "Current1!",
                "newPassword", "New1!Password",
                "confirmPassword", "New1!Password"
            );

            // when & then
            mockMvc.perform(patch("/api/v1/auth/password")
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("비밀번호가 변경되었습니다"));
        }
    }
}
