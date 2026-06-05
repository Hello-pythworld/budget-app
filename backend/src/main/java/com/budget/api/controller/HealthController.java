package com.budget.api.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Map;

@Tag(name = "헬스 체크", description = "서버 상태 확인 API")
@RestController
public class HealthController {

    @Operation(summary = "서버 상태 확인", description = "서버 정상 동작 여부 확인 (인증 불필요)")
    @GetMapping("/health")
    public Map<String, Object> health() {
        return Map.of("status", "ok", "timestamp", Instant.now().toString());
    }
}
