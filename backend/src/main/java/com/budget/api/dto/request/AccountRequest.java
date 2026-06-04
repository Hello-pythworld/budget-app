package com.budget.api.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;

import java.math.BigDecimal;

@Getter
public class AccountRequest {
    @NotBlank(message = "계좌명은 필수입니다")
    private String name;

    @NotBlank(message = "계좌 유형은 필수입니다")
    private String type;

    private BigDecimal balance;
    private String color;
    private String icon;
}
