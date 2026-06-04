package com.budget.api.controller;

import com.budget.api.dto.response.ApiResponse;
import com.budget.api.service.AiService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/ai")
@RequiredArgsConstructor
public class AiController {

    private final AiService aiService;

    @PostMapping("/analyze")
    public ApiResponse<?> analyze(
        @RequestParam(defaultValue = "3") int months,
        @AuthenticationPrincipal UserDetails user
    ) {
        return ApiResponse.ok(aiService.analyzeSpending(user.getUsername(), months));
    }
}
