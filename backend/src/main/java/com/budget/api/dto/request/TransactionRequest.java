package com.budget.api.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Getter;

import java.math.BigDecimal;

@Getter
public class TransactionRequest {
    @NotBlank(message = "거래 유형은 필수입니다")
    private String type; // INCOME, EXPENSE, TRANSFER

    @NotNull(message = "금액은 필수입니다")
    @Positive(message = "금액은 0보다 커야 합니다")
    private BigDecimal amount;

    @NotBlank(message = "날짜는 필수입니다")
    private String date; // ISO 8601: yyyy-MM-dd

    @NotBlank(message = "계좌는 필수입니다")
    private String accountId;

    private String categoryId;
    private String toAccountId;
    private String description;
}
