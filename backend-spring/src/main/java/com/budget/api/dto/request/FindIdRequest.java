package com.budget.api.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;

@Getter
public class FindIdRequest {
    @NotBlank(message = "이름을 입력하세요")
    private String name;
}
