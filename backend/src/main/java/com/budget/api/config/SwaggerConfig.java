package com.budget.api.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.tags.Tag;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class SwaggerConfig {

    @Bean
    public OpenAPI openAPI() {
        String securitySchemeName = "Bearer Auth";

        return new OpenAPI()
            .info(new Info()
                .title("가계부 API")
                .description("""
                    ## 가계부 앱 REST API 문서

                    ### 인증 방법
                    1. **로그인** (`POST /api/v1/auth/login`) 으로 `accessToken` 발급
                    2. 우측 상단 **Authorize** 버튼 클릭
                    3. `accessToken` 값 입력 후 **Authorize**

                    ### 응답 형식
                    모든 응답은 아래 형식으로 통일됩니다:
                    ```json
                    {
                      "success": true,
                      "data": { ... },
                      "message": "처리 완료",
                      "timestamp": "2026-06-05T14:00:00"
                    }
                    ```
                    """)
                .version("v1.0.0")
                .contact(new Contact()
                    .name("이영훈")
                    .email("yeonghun4051@gmail.com")))
            .addSecurityItem(new SecurityRequirement().addList(securitySchemeName))
            .components(new Components()
                .addSecuritySchemes(securitySchemeName,
                    new SecurityScheme()
                        .name(securitySchemeName)
                        .type(SecurityScheme.Type.HTTP)
                        .scheme("bearer")
                        .bearerFormat("JWT")
                        .description("로그인 후 발급받은 Access Token 입력 (Bearer 접두사 불필요)")))
            // 태그 순서 정의
            .tags(List.of(
                new Tag().name("인증 (Auth)").description("회원가입, 로그인, 토큰 관리"),
                new Tag().name("소셜 로그인").description("Google/Kakao OAuth2 로그인"),
                new Tag().name("계좌 (Account)").description("계좌 CRUD (최대 10개)"),
                new Tag().name("거래 (Transaction)").description("수입/지출/이체 거래 관리"),
                new Tag().name("영수증 OCR").description("AI 영수증 자동 인식"),
                new Tag().name("CSV 임포트").description("카드/은행 명세서 가져오기"),
                new Tag().name("카테고리 (Category)").description("지출/수입 카테고리 관리"),
                new Tag().name("예산 (Budget)").description("월별 카테고리 예산 설정"),
                new Tag().name("통계 (Statistics)").description("수입/지출 통계 및 차트"),
                new Tag().name("AI 지출 분석").description("AI 지출 습관 분석"),
                new Tag().name("반복 거래").description("정기 거래 자동 실행"),
                new Tag().name("목표 저축").description("저축 목표 달성률 관리"),
                new Tag().name("헬스 체크").description("서버 상태 확인")
            ));
    }
}
