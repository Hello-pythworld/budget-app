# CLAUDE.md — 가계부 프로젝트 개발 가이드

> 이 파일은 Claude Code 또는 AI 어시스턴트가 이 프로젝트를 이해하고 작업할 때 읽는 컨텍스트 문서입니다.

## 프로젝트 구조

```
budget-app/
├── FEATURE_SPEC.md         # 기능 상세 스펙
├── PRD.md                  # 제품 요구사항 문서
├── openapi.yaml            # REST API 스펙
├── docker-compose.yml      # PostgreSQL 컨테이너 (선택)
│
├── frontend/               # React + TypeScript + Vite
│   ├── src/
│   │   ├── api/            # Axios 인스턴스 + API 함수
│   │   ├── components/     # Layout, 공통 UI 컴포넌트
│   │   ├── pages/          # 라우트별 페이지
│   │   ├── stores/         # Zustand 전역 상태 (auth)
│   │   └── types/          # TypeScript 타입 정의
│   └── package.json
│
└── backend/                # Spring Boot 3.4 + Java 21
    ├── src/main/java/com/budget/api/
    │   ├── controller/     # REST 컨트롤러
    │   ├── service/        # 비즈니스 로직
    │   ├── entity/         # JPA 엔티티
    │   ├── repository/     # Spring Data JPA
    │   ├── dto/            # Request/Response DTO
    │   ├── security/       # JWT 필터, UserDetailsService
    │   ├── config/         # SecurityConfig, DataInitializer
    │   └── exception/      # GlobalExceptionHandler
    ├── src/main/resources/
    │   └── application.yml # DB, JWT 설정
    ├── build.gradle
    └── gradlew.bat
```

## 기술 스택

### Frontend
| 라이브러리 | 용도 |
|-----------|------|
| React 18 + TypeScript | UI 프레임워크 |
| Vite | 빌드 도구 |
| TailwindCSS | 스타일링 |
| React Router v6 | 클라이언트 라우팅 |
| Zustand | 전역 상태 (auth) |
| Axios | HTTP 클라이언트 |
| Recharts | 차트 |
| React Hook Form + Zod | 폼 + 유효성 검사 |

### Backend
| 라이브러리 | 용도 |
|-----------|------|
| Spring Boot 3.4.5 | 웹 프레임워크 |
| Spring Data JPA + Hibernate | ORM |
| Spring Security | 인증/인가 |
| H2 Database | 개발용 DB (파일 기반) |
| PostgreSQL | 운영용 DB (Docker) |
| jjwt 0.12.5 | JWT 인증 |
| BCryptPasswordEncoder | 비밀번호 해싱 |
| Lombok | 보일러플레이트 제거 |
| Jakarta Validation | 요청 유효성 검사 |

## 개발 서버 실행

```bash
# 백엔드 (H2 기본, Docker 불필요)
cd backend
.\gradlew.bat bootRun      # localhost:4000

# PostgreSQL 사용 시 (Docker 필요)
docker-compose up -d
.\gradlew.bat bootRun --args='--spring.profiles.active=postgres'

# 프론트엔드
cd frontend
npm run dev                # localhost:5173
```

## API 응답 형식

```java
// 성공
{ "success": true, "data": T, "message": "..." }

// 실패
{ "success": false, "message": "에러 메시지", "code": "ERROR_CODE" }
```

## 에러 코드
| 코드 | 상황 |
|------|------|
| `AUTH_INVALID_CREDENTIALS` | 이메일/비밀번호 불일치 |
| `DUPLICATE_EMAIL` | 이메일 중복 |
| `VALIDATION_ERROR` | 입력값 오류 |
| `NOT_FOUND` | 리소스 없음 |
| `FORBIDDEN` | 권한 없음 |
| `ACCOUNT_LIMIT_EXCEEDED` | 계좌 10개 초과 |

## 비밀번호 규칙
- 8자 이상
- 대문자 1개 이상
- 특수문자 1개 이상 (!@#$%^&* 등)

## JWT 설정 (application.yml)
- Access Token: 1시간
- Refresh Token: 7일
- 만료 시 프론트엔드에서 자동 갱신 → 실패 시 로그인 페이지 이동
