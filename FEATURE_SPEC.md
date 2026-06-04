# 기능 스펙 (Feature Specification)

## F-01. 인증 (Authentication)

### 회원가입
- **입력**: `email`, `password` (8자 이상, 대문자·특수문자 각 1개 이상), `name`
- **처리**: bcrypt(salt=12) 해싱 후 DB 저장
- **출력**: 201 Created + `{ user: { id, email, name } }`
- **예외**: 중복 이메일 → 409 Conflict

### 로그인
- **입력**: `email`, `password`
- **처리**: 비밀번호 검증 → Access Token(15분) + Refresh Token(7일) 발급
- **출력**: 200 OK + `{ accessToken, refreshToken, user }`
- **저장**: Refresh Token은 DB(RefreshToken 테이블) 저장

### 토큰 갱신
- **입력**: `refreshToken` (쿠키 또는 body)
- **처리**: DB 조회 + 유효성 검증 → 새 Access Token 발급
- **출력**: 200 OK + `{ accessToken }`

### 비밀번호 변경
- **입력**: `currentPassword`, `newPassword`, `confirmPassword`
- **처리**: 현재 비밀번호 검증 → 새 비밀번호 규칙 검사 → bcrypt 해싱 후 저장
- **출력**: 200 OK + `{ message: "비밀번호가 변경되었습니다" }`
- **규칙**: 새 비밀번호는 8자 이상, 대문자·특수문자 각 1개 이상
- **예외**: 현재 비밀번호 불일치 → 400 Bad Request
- **위치**: `PATCH /api/v1/auth/password` (인증 필요)

### 아이디 찾기
- **입력**: `name`
- **처리**: 이름으로 사용자 조회 → 이메일 마스킹 처리
- **출력**: 200 OK + `{ maskedEmail: "q***@naver.com" }`
- **마스킹 규칙**: `@` 앞 첫 글자만 표시, 나머지는 `*` 처리
- **예외**: 해당 이름의 사용자 없음 → 404 Not Found
- **위치**: `POST /api/v1/auth/find-id` (인증 불필요)

### 비밀번호 초기화
- **입력**: `name`, `email`, `newPassword`, `confirmPassword`
- **처리**: 이름 + 이메일 일치 여부 확인 → 새 비밀번호 규칙 검사 → bcrypt 해싱 후 저장
- **출력**: 200 OK + `{ message: "비밀번호가 초기화되었습니다" }`
- **규칙**: 새 비밀번호는 8자 이상, 대문자·특수문자 각 1개 이상
- **예외**: 이름·이메일 불일치 → 404 Not Found
- **위치**: `POST /api/v1/auth/reset-password` (인증 불필요)

---

## F-02. 계좌 (Account)

### 계좌 유형
```
CHECKING   — 입출금 통장
SAVINGS    — 저축 통장
CARD       — 신용/체크카드
CASH       — 현금
INVESTMENT — 투자 계좌
OTHER      — 기타
```

### 계좌 등록
- **필드**: `name`(필수), `type`(필수), `balance`(초기 잔액, 기본 0), `color`(hex, UI 표시용), `icon`
- **제약**: 사용자당 최대 10개 계좌

### 잔액 자동 갱신
- 거래 등록/수정/삭제 시 해당 계좌 `balance` 자동 업데이트

---

## F-03. 카테고리 (Category)

### 기본 카테고리 (시스템 제공, 삭제 불가)
| 이름 | 아이콘 | 유형 |
|------|--------|------|
| 식비 | 🍽️ | EXPENSE |
| 교통 | 🚌 | EXPENSE |
| 쇼핑 | 🛍️ | EXPENSE |
| 의료 | 💊 | EXPENSE |
| 문화 | 🎬 | EXPENSE |
| 급여 | 💰 | INCOME |
| 기타수입 | 📥 | INCOME |
| 기타지출 | 📤 | EXPENSE |

### 커스텀 카테고리
- **필드**: `name`, `icon`(이모지), `color`(hex), `type`(INCOME | EXPENSE)
- **제약**: 사용자당 최대 20개 커스텀 카테고리

---

## F-04. 거래 (Transaction)

### 거래 유형
- `INCOME` — 수입
- `EXPENSE` — 지출
- `TRANSFER` — 계좌 간 이체 (출금 계좌 → 입금 계좌)

### 거래 등록 필드
| 필드 | 필수 | 설명 |
|------|------|------|
| `type` | ✅ | INCOME / EXPENSE / TRANSFER |
| `amount` | ✅ | 양의 정수 (원 단위) |
| `date` | ✅ | ISO 8601 날짜 |
| `accountId` | ✅ | 출금/수입 계좌 |
| `categoryId` | ✅ | 카테고리 (TRANSFER 제외) |
| `description` | - | 메모 (최대 200자) |
| `toAccountId` | 조건부 | TRANSFER일 때 필수 |
| `receiptImage` | - | 이미지 파일 (멀티파트) |

### 영수증 이미지 ✅ 구현
- 허용 형식: `image/jpeg`, `image/png`, `image/webp`
- 최대 크기: 5MB
- 저장 경로: `uploads/receipts/{uuid}_{filename}`
- DB 저장: 파일 경로(URL) 저장
- **업로드 방식**: 거래 생성 후 `POST /api/v1/transactions/:id/receipt` (multipart)
- UI: 거래 등록 폼에서 파일 선택 → 미리보기 → 저장 시 자동 업로드

### 목록 조회 필터
- `startDate` / `endDate` — 날짜 범위
- `type` — 거래 유형
- `categoryId` — 카테고리
- `accountId` — 계좌
- `page` / `limit` — 페이지네이션 (기본 limit=20)

---

## F-05. 예산 (Budget)

### 예산 설정
- **단위**: 월별 + 카테고리별
- **필드**: `year`, `month`, `categoryId`, `amount`
- **중복**: 동일 year+month+category 조합은 upsert 처리

### 예산 알림 로직
```
지출액 / 예산액 × 100 = 사용률
- 사용률 >= 80% && < 100%  → WARNING  (프론트 노란색 경고)
- 사용률 >= 100%            → EXCEEDED (프론트 빨간색 알림)
```
- 알림은 대시보드 및 통계 페이지에서 인라인으로 표시 (푸시 알림 제외)

---

## F-06. 통계 (Statistics)

### 월별 요약 API
- 응답: `{ income: number, expense: number, balance: number, transactionCount: number }`

### 카테고리별 지출
- 응답: `[{ categoryId, categoryName, amount, percentage }]`
- UI: 도넛 차트 (Recharts)

### 월별 추이
- 파라미터: `months` (기본 6)
- 응답: `[{ year, month, income, expense }]`
- UI: 바 차트 (Recharts)

### 예산 vs 실지출
- 응답: `[{ categoryId, budgeted, spent, percentage, status }]`
- UI: 수평 프로그레스 바

---

## F-08. 반응형 UI ✅ 구현
- **지원 범위**: 모바일(375px) ~ 데스크톱(1440px)
- **사이드바**: 데스크톱 고정 표시 / 모바일 햄버거 버튼으로 토글
- **그리드**: 모바일 단일 컬럼 / 태블릿·데스크톱 2~3컬럼
- **거래 필터**: 모바일에서 접기/펼치기 토글

---

## F-09. 캘린더 뷰 (Calendar)

### 기능
- **위치**: 대시보드(`/`) 하단에 통합
- 월별 달력 형태로 거래 내역 시각화
- 날짜별 수입(파란색) · 지출(빨간색) 금액 표시
- 날짜 클릭 시 해당 날의 거래 목록 인라인 표시
- 월 이동 버튼 (◀ ▶)

### API
- 기존 `GET /api/v1/transactions?startDate=&endDate=` 활용 (신규 API 불필요)

### UI 구성
```
[◀ 2026년 6월 ▶]

 일  월  화  수  목  금  토
                         1
                        -12,000
 2   3   4   5   6   7   8
                +350,000
 ...
```
- 수입 있는 날: 파란색 점 + 금액
- 지출 있는 날: 빨간색 점 + 금액
- 클릭 시 하단 패널에 상세 거래 목록 표시

---

## F-10. AI 지출 습관 분석 (AI Spending Advisor)

### 개요
- Claude API(Anthropic)를 활용하여 사용자의 지출 패턴을 분석
- 불필요한 지출 습관을 파악하고 절약 방법을 제안
- 매월 1회 또는 사용자 요청 시 분석 실행

### 분석 입력 데이터
| 항목 | 설명 |
|------|------|
| 최근 3개월 거래 내역 | 카테고리별 지출 금액·빈도 |
| 예산 대비 실지출 | 초과된 카테고리 및 비율 |
| 월별 수입·지출 추이 | 증감 패턴 |

### AI 분석 항목
1. **과소비 카테고리** — 예산 초과 or 지출 빈도 높은 카테고리 지적
2. **소액 반복 지출** — 커피·구독서비스 등 인식 못 하는 소액 누적 비용
3. **절약 제안** — 구체적인 절약 방법 (예: "식비를 주 1회 외식으로 줄이면 월 X만원 절약")
4. **긍정적 피드백** — 잘 지킨 예산 카테고리 칭찬

### API 설계
```
POST /api/v1/ai/analyze
- 인증 필요
- 요청: { months: 3 }  (분석 기간, 기본 3개월)
- 응답: { analysis: string, tips: string[], score: number }
```

### 백엔드 구현
- `spring-ai` 또는 Anthropic Java SDK 사용
- 거래 데이터를 요약하여 Claude에게 프롬프트로 전달
- 응답을 파싱하여 구조화된 JSON으로 반환

### 프론트엔드 UI
- **위치**: 통계 페이지 하단 또는 별도 `/ai-advisor` 페이지
- "AI 분석하기" 버튼 클릭 → 로딩 스피너 → 분석 결과 카드 표시
- 결과 구성: 종합 점수(100점 기준) + 카테고리별 피드백 + 절약 팁 목록

### 환경 변수
```
# backend/src/main/resources/application.yml
anthropic:
  api-key: ${ANTHROPIC_API_KEY}
  model: claude-sonnet-4-6
```

---

## F-11. 반복 거래 (Recurring Transactions)

### 개요
- 월세·구독료·급여 등 정기적으로 발생하는 거래를 미리 등록
- 설정한 주기에 맞춰 서버에서 자동 실행 (Spring `@Scheduled`)

### 필드
| 필드 | 설명 |
|------|------|
| `type` | INCOME / EXPENSE |
| `amount` | 금액 |
| `description` | 거래 메모 |
| `frequency` | DAILY / WEEKLY / MONTHLY / YEARLY |
| `dayOfMonth` | MONTHLY일 때 실행 날짜 (1~31) |
| `accountId` | 계좌 |
| `categoryId` | 카테고리 |
| `nextExecuteDate` | 다음 실행일 |
| `isActive` | 활성/비활성 |

### API
- `GET /api/v1/recurring` — 목록 조회
- `POST /api/v1/recurring` — 등록
- `PUT /api/v1/recurring/:id` — 수정
- `DELETE /api/v1/recurring/:id` — 삭제

### 자동 실행
- 매일 자정 `@Scheduled(cron = "0 0 0 * * *")`으로 실행
- `nextExecuteDate <= 오늘`인 활성 항목을 찾아 거래 자동 생성 후 `nextExecuteDate` 갱신

---

## F-12. 목표 저축 (Savings Goals)

### 개요
- 여행·전자기기 구매 등 특정 목표를 위한 저축 현황 관리
- 목표 금액, 현재 저축액, 마감일 설정
- 달성률 프로그레스 바로 시각화

### 필드
| 필드 | 설명 |
|------|------|
| `name` | 목표명 (예: 유럽 여행) |
| `targetAmount` | 목표 금액 |
| `currentAmount` | 현재 저축액 (수동 업데이트) |
| `deadline` | 마감일 (선택) |
| `color` | 카드 색상 |
| `icon` | 이모지 아이콘 |

### API
- `GET /api/v1/goals` — 목록 조회
- `POST /api/v1/goals` — 목표 생성
- `PUT /api/v1/goals/:id` — 수정 (금액 업데이트 포함)
- `DELETE /api/v1/goals/:id` — 삭제

### UI
- 카드 형태로 목표 목록 표시
- 달성률 프로그레스 바 (100% 달성 시 🎉 표시)
- D-Day 카운트다운 표시

---

## F-13. 소셜 로그인 (Social Login)

### 지원 제공자
- **Google OAuth2** — 구글 계정으로 로그인
- **Kakao OAuth2** — 카카오 계정으로 로그인

### 흐름
1. 프론트엔드: "Google로 로그인" / "카카오로 로그인" 버튼 클릭
2. 백엔드 `/api/v1/auth/oauth2/{provider}` → 소셜 인증 URL로 리다이렉트
3. 소셜 인증 완료 → 콜백 `/api/v1/auth/oauth2/callback/{provider}`
4. 소셜 이메일로 User 조회 or 신규 생성 → JWT 발급 → 프론트엔드로 리다이렉트

### 필요 설정
- Google: Google Cloud Console → OAuth2 클라이언트 ID/시크릿
- Kakao: Kakao Developers → REST API 키

### 환경 변수
```
oauth2.google.client-id=...
oauth2.google.client-secret=...
oauth2.kakao.client-id=...
```

---

## F-14. 이메일 인증 (Email Verification)

### 흐름
1. 회원가입 시 6자리 인증 코드 생성 후 이메일 발송
2. 사용자가 코드 입력 → 검증 → 계정 활성화
3. 미인증 계정은 로그인 불가

### API
- `POST /api/v1/auth/send-code` — 인증 코드 발송
- `POST /api/v1/auth/verify-code` — 코드 검증

### 필요 설정
- Gmail App Password 또는 SMTP 서비스 (SendGrid 등)
- `spring-boot-starter-mail` 의존성

---

## F-15. 카드 명세서 CSV 임포트

### 지원 형식
- 국내 주요 카드사 CSV 형식 (직접 매핑 설정 가능)
- 컬럼 매핑: 날짜, 금액, 상호명 → 거래 자동 등록

### 흐름
1. CSV 파일 업로드
2. 백엔드: 파싱 → 미리보기 데이터 반환
3. 사용자: 계좌·카테고리 지정 후 가져오기 확인
4. 거래 일괄 등록

### API
- `POST /api/v1/transactions/import` — CSV 파일 업로드 + 파싱 결과 반환
- `POST /api/v1/transactions/import/confirm` — 파싱된 거래 일괄 저장

---

## F-16. 영수증 OCR 자동 인식

### 개요
- 영수증 이미지를 업로드하면 AI가 자동으로 날짜·금액·상호명을 추출
- Groq Vision 모델 (`llama-3.2-11b-vision-preview`) 활용
- 거래 등록 폼에 자동으로 값 채워줌

### 흐름
1. 거래 등록 폼에서 영수증 이미지 업로드
2. "OCR 자동 인식" 버튼 클릭
3. 백엔드: 이미지 → Groq Vision API → 날짜·금액·설명 추출
4. 프론트엔드: 추출된 값으로 폼 자동 채우기

### API
- `POST /api/v1/transactions/ocr` — 이미지 업로드 → `{ date, amount, description }` 반환

### 필요 설정
- Groq API 키 (기존 AI 분석과 공유)
- Groq Vision 지원 모델 사용

---

## F-07. 화면 구성 (Pages)

| 경로 | 페이지 | 설명 |
|------|--------|------|
| `/login` | 로그인 | 이메일/비밀번호 로그인 + 아이디 찾기/비밀번호 초기화 링크 |
| `/register` | 회원가입 | 신규 가입 |
| `/find-id` | 아이디 찾기 | 이름 입력 → 마스킹된 이메일 표시 |
| `/reset-password` | 비밀번호 초기화 | 이름·이메일 확인 → 새 비밀번호 설정 |
| `/` | 대시보드 | 이번 달 요약 + 최근 거래 5건 + 예산 현황 |
| `/calendar` | 캘린더 뷰 | 월별 달력으로 거래 시각화 |
| `/transactions` | 거래 목록 | 필터링 + 페이지네이션 |
| `/transactions/new` | 거래 등록 | 폼 + 영수증 업로드 |
| `/transactions/:id` | 거래 상세/수정 | 상세 보기 + 수정/삭제 |
| `/accounts` | 계좌 목록 | 계좌 카드 + 추가/수정/삭제 |
| `/budgets` | 예산 설정 | 월별 카테고리별 예산 입력 |
| `/statistics` | 통계 | 차트 3종 + 예산 현황 + AI 분석 |
| `/recurring` | 반복 거래 | 정기 거래 등록·관리 |
| `/goals` | 목표 저축 | 저축 목표 설정 + 달성률 |
| `/settings` | 설정 | 카테고리 관리, 비밀번호 변경 |
