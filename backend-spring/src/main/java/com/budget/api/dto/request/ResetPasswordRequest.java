package com.budget.api.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Getter;

@Getter
public class ResetPasswordRequest {
    @NotBlank(message = "이름을 입력하세요")
    private String name;

    @Email @NotBlank(message = "이메일을 입력하세요")
    private String email;

    @NotBlank(message = "새 비밀번호를 입력하세요")
    @Pattern(
        regexp = "^(?=.*[A-Z])(?=.*[!@#$%^&*()_+\\-=\\[\\]{};':\"\\\\|,.<>\\/?]).{8,}$",
        message = "비밀번호는 8자 이상, 대문자·특수문자를 각 1개 이상 포함해야 합니다"
    )
    private String newPassword;

    @NotBlank(message = "비밀번호 확인을 입력하세요")
    private String confirmPassword;
}
