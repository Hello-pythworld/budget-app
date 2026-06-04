package com.budget.api.service;

import com.budget.api.entity.User;
import com.budget.api.exception.BudgetException;
import com.budget.api.repository.UserRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDate;
import java.util.*;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AiService {

    private final UserRepository userRepository;
    private final StatisticsService statisticsService;
    private final ObjectMapper objectMapper;

    @Value("${groq.api-key:}")
    private String apiKey;

    @Value("${groq.model:llama-3.3-70b-versatile}")
    private String model;

    public Map<String, Object> analyzeSpending(String userId, int months) {
        if (apiKey == null || apiKey.isBlank() || apiKey.equals("여기에_Groq_키_붙여넣기")) {
            throw BudgetException.badRequest(
                "Groq API 키가 설정되지 않았습니다. application.yml의 groq.api-key를 설정하세요.",
                "API_KEY_MISSING"
            );
        }

        userRepository.findById(userId)
            .orElseThrow(() -> BudgetException.notFound("사용자를 찾을 수 없습니다"));

        String spendingData = buildSpendingData(userId, months);
        String prompt = buildPrompt(spendingData, months);
        String aiResponse = callGroq(prompt);
        return parseAiResponse(aiResponse);
    }

    private String buildSpendingData(String userId, int months) {
        StringBuilder sb = new StringBuilder();
        LocalDate now = LocalDate.now();

        for (int i = months - 1; i >= 0; i--) {
            LocalDate date = now.minusMonths(i).withDayOfMonth(1);
            int y = date.getYear(), m = date.getMonthValue();

            Map<String, Object> summary = statisticsService.getMonthlySummary(userId, y, m);
            List<Map<String, Object>> categories = statisticsService.getCategoryExpenses(userId, y, m);
            List<Map<String, Object>> budgets = statisticsService.getBudgetStatus(userId, y, m);

            sb.append(String.format("\n[%d년 %d월]\n", y, m));
            sb.append(String.format("  수입: %s원 / 지출: %s원 / 잔액: %s원 / 거래 %s건\n",
                summary.get("income"), summary.get("expense"), summary.get("balance"), summary.get("transactionCount")));

            if (!categories.isEmpty()) {
                sb.append("  카테고리별 지출:\n");
                categories.forEach(c -> sb.append(String.format("    · %s(%s%%): %s원\n",
                    c.get("categoryName"), c.get("percentage"), c.get("amount"))));
            }

            if (!budgets.isEmpty()) {
                sb.append("  예산 현황:\n");
                budgets.forEach(b -> sb.append(String.format("    · %s: 예산 %s원, 실지출 %s원 (%s%%) [%s]\n",
                    b.get("categoryName"), b.get("budgeted"), b.get("spent"), b.get("percentage"), b.get("status"))));
            }
        }
        return sb.toString();
    }

    private String buildPrompt(String data, int months) {
        return String.format("""
            당신은 개인 재무 전문가입니다. 아래 최근 %d개월 가계부 데이터를 분석해주세요.

            [데이터]
            %s

            반드시 아래 JSON 형식으로만 응답하세요. 다른 텍스트는 절대 포함하지 마세요:
            {
              "score": (0~100 재정 건강 점수, 숫자),
              "summary": "전반적인 지출 패턴 요약 2~3문장",
              "warnings": ["주의할 지출 습관1", "주의할 지출 습관2"],
              "tips": ["절약 팁1", "절약 팁2", "절약 팁3"],
              "praise": "잘 하고 있는 점 1문장"
            }

            한국어로 작성하고, JSON만 반환하세요.
            """, months, data);
    }

    private String callGroq(String prompt) {
        RestTemplate restTemplate = new RestTemplate();

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setBearerAuth(apiKey);

        Map<String, Object> body = Map.of(
            "model", model,
            "messages", List.of(Map.of("role", "user", "content", prompt)),
            "max_tokens", 1024,
            "temperature", 0.7
        );

        try {
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);
            ResponseEntity<Map> response = restTemplate.postForEntity(
                "https://api.groq.com/openai/v1/chat/completions", entity, Map.class);

            @SuppressWarnings("unchecked")
            List<Map<String, Object>> choices = (List<Map<String, Object>>) response.getBody().get("choices");
            Map<String, Object> message = (Map<String, Object>) choices.get(0).get("message");
            return (String) message.get("content");
        } catch (Exception e) {
            throw BudgetException.badRequest("AI 분석 중 오류가 발생했습니다: " + e.getMessage(), "AI_ERROR");
        }
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> parseAiResponse(String response) {
        try {
            String json = response.trim();
            int start = json.indexOf('{');
            int end = json.lastIndexOf('}');
            if (start >= 0 && end > start) json = json.substring(start, end + 1);
            return objectMapper.readValue(json, Map.class);
        } catch (Exception e) {
            return Map.of(
                "score", 50,
                "summary", response,
                "warnings", List.of(),
                "tips", List.of(),
                "praise", ""
            );
        }
    }
}
