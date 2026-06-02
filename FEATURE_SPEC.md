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
- **모달**: 모바일 하단 시트(bottom sheet) 스타일

---

## F-07. 화면 구성 (Pages)

| 경로 | 페이지 | 설명 |
|------|--------|------|
| `/login` | 로그인 | 이메일/비밀번호 로그인 + 아이디 찾기/비밀번호 초기화 링크 |
| `/register` | 회원가입 | 신규 가입 |
| `/find-id` | 아이디 찾기 | 이름 입력 → 마스킹된 이메일 표시 |
| `/reset-password` | 비밀번호 초기화 | 이름·이메일 확인 → 새 비밀번호 설정 |
| `/` | 대시보드 | 이번 달 요약 + 최근 거래 5건 + 예산 현황 |
| `/transactions` | 거래 목록 | 필터링 + 무한스크롤 또는 페이지네이션 |
| `/transactions/new` | 거래 등록 | 폼 + 영수증 업로드 |
| `/transactions/:id` | 거래 상세/수정 | 상세 보기 + 수정/삭제 |
| `/accounts` | 계좌 목록 | 계좌 카드 + 추가/수정/삭제 |
| `/budgets` | 예산 설정 | 월별 카테고리별 예산 입력 |
| `/statistics` | 통계 | 차트 3종 + 예산 현황 |
| `/settings` | 설정 | 카테고리 관리, 비밀번호 변경 |
