package com.budget.api.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;

@Getter
public class CategoryRequest {
    @NotBlank(message = "카테고리 이름은 필수입니다")
    private String name;

    private String icon;
    private String color;

    @NotBlank(message = "카테고리 유형은 필수입니다")
    private String type; // INCOME, EXPENSE
}
