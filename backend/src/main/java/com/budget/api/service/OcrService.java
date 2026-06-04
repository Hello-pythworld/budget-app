package com.budget.api.service;

import com.budget.api.exception.BudgetException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;

import java.util.*;

@Service
@RequiredArgsConstructor
public class OcrService {

    private final ObjectMapper objectMapper;

    @Value("${groq.api-key:}")
    private String apiKey;

    public Map<String, Object> extractFromReceipt(MultipartFile file) {
        if (apiKey == null || apiKey.isBlank()) {
            throw BudgetException.badRequest("Groq API 키가 설정되지 않았습니다", "API_KEY_MISSING");
        }
        try {
            String base64 = Base64.getEncoder().encodeToString(file.getBytes());
            String mimeType = file.getContentType() != null ? file.getContentType() : "image/jpeg";
            String dataUrl = "data:" + mimeType + ";base64," + base64;

            String prompt = """
                이 영수증 이미지에서 정보를 추출해주세요.
                반드시 아래 JSON 형식으로만 응답하세요. 다른 텍스트는 절대 포함하지 마세요:
                {"date": "YYYY-MM-DD", "amount": 숫자만, "description": "상호명 또는 품목"}
                - date: 영수증의 날짜 (없으면 오늘 날짜)
                - amount: 최종 결제 금액 (숫자만, 원 기호 제외)
                - description: 가게 이름 또는 주요 품목
                """;

            RestTemplate restTemplate = new RestTemplate();
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setBearerAuth(apiKey);

            Map<String, Object> imageContent = Map.of(
                "type", "image_url",
                "image_url", Map.of("url", dataUrl)
            );
            Map<String, Object> textContent = Map.of("type", "text", "text", prompt);

            Map<String, Object> body = Map.of(
                "model", "llama-3.2-11b-vision-preview",
                "messages", List.of(Map.of("role", "user", "content", List.of(imageContent, textContent))),
                "max_tokens", 256,
                "temperature", 0.1
            );

            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);
            ResponseEntity<Map> response = restTemplate.postForEntity(
                "https://api.groq.com/openai/v1/chat/completions", entity, Map.class);

            @SuppressWarnings("unchecked")
            List<Map<String, Object>> choices = (List<Map<String, Object>>) response.getBody().get("choices");
            Map<String, Object> message = (Map<String, Object>) choices.get(0).get("message");
            String content = (String) message.get("content");

            // JSON 추출
            int start = content.indexOf('{');
            int end = content.lastIndexOf('}');
            if (start >= 0 && end > start) {
                content = content.substring(start, end + 1);
            }

            @SuppressWarnings("unchecked")
            Map<String, Object> result = objectMapper.readValue(content, Map.class);
            return result;

        } catch (BudgetException e) {
            throw e;
        } catch (Exception e) {
            throw BudgetException.badRequest("OCR 처리 중 오류가 발생했습니다: " + e.getMessage(), "OCR_ERROR");
        }
    }
}
