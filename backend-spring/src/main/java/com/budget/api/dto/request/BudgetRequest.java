package com.budget.api.dto.request;

import jakarta.validation.constraints.*;
import lombok.Getter;

import java.math.BigDecimal;

@Getter
public class BudgetRequest {
    @NotBlank(message = "카테고리는 필수입니다")
    private String categoryId;

    @NotNull @Min(2000) @Max(2100)
    private Integer year;

    @NotNull @Min(1) @Max(12)
    private Integer month;

    @NotNull @Positive(message = "예산은 0보다 커야 합니다")
    private BigDecimal amount;
}
