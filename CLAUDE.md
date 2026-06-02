# CLAUDE.md — 가계부 프로젝트 개발 가이드

> 이 파일은 Claude Code 또는 AI 어시스턴트가 이 프로젝트를 이해하고 작업할 때 읽는 컨텍스트 문서입니다.

## 프로젝트 구조

```
budget-app/
├── docs/
│   ├── PRD.md              # 제품 요구사항 문서
│   ├── FEATURE_SPEC.md     # 기능 상세 스펙
│   ├── openapi.yaml        # REST API 스펙
│   └── schema.prisma       # DB 스키마 (참고용)
│
├── frontend/               # React + TypeScript + Vite
│   ├── src/
│   │   ├── api/            # Axios 인스턴스 + API 함수
│   │   ├── components/     # 공통 UI 컴포넌트
│   │   │   ├── ui/         # 버튼, 인풋, 모달 등 원자 컴포넌트
│   │   │   └── layout/     # 헤더, 사이드바, 레이아웃
│   │   ├── pages/          # 라우트별 페이지 컴포넌트
│   │   ├── hooks/          # 커스텀 훅 (useAuth, useTransactions 등)
│   │   ├── stores/         # Zustand 전역 상태
│   │   ├── types/          # TypeScript 타입 정의
│   │   └── utils/          # 포맷터, 날짜 유틸 등
│   ├── .env.local
│   └── package.json
│
├── backend/                # Node.js + Express + TypeScript
│   ├── src/
│   │   ├── routes/         # Express 라우터 (auth, accounts, ...)
│   │   ├── controllers/    # 요청 처리 로직
│   │   ├── services/       # 비즈니스 로직
│   │   ├── middleware/     # auth, errorHandler, upload
│   │   ├── prisma/         # schema.prisma + migrations
│   │   └── utils/          # 헬퍼 함수
│   ├── uploads/            # 영수증 이미지 저장소 (gitignore)
│   ├── .env
│   └── package.json
│
└── docker-compose.yml      # PostgreSQL 컨테이너
```

## 기술 스택

### Frontend
| 라이브러리 | 용도 |
|-----------|------|
| React 18 + TypeScript | UI 프레임워크 |
| Vite | 빌드 도구 |
| TailwindCSS | 스타일링 |
| React Router v6 | 클라이언트 라우팅 |
| TanStack Query (React Query) | 서버 상태 관리 |
| Zustand | 클라이언트 전역 상태 (auth) |
| Axios | HTTP 클라이언트 |
| Recharts | 차트 |
| React Hook Form + Zod | 폼 + 유효성 검사 |
| date-fns | 날짜 처리 |

### Backend
| 라이브러리 | 용도 |
|-----------|------|
| Express + TypeScript | 웹 서버 |
| Prisma | ORM |
| PostgreSQL 16 | 데이터베이스 |
| jsonwebtoken | JWT 인증 |
| bcryptjs | 비밀번호 해싱 |
| Multer | 파일 업로드 |
| Zod | 요청 유효성 검사 |
| cors, helmet | 보안 미들웨어 |

## 환경 변수

### backend/.env
```
DATABASE_URL="postgresql://budget_user:budget_pass@localhost:5432/budget_db"
JWT_ACCESS_SECRET="your-access-secret-here"
JWT_REFRESH_SECRET="your-refresh-secret-here"
JWT_ACCESS_EXPIRES_IN="15m"
JWT_REFRESH_EXPIRES_IN="7d"
PORT=4000
UPLOAD_DIR="./uploads"
MAX_FILE_SIZE=5242880
```

### frontend/.env.local
```
VITE_API_URL="http://localhost:4000/api/v1"
```

## 개발 서버 실행

```bash
# 1. DB 컨테이너 시작
docker-compose up -d

# 2. 백엔드
cd backend
npm install
npx prisma migrate dev
npx prisma db seed   # 기본 카테고리 시드
npm run dev          # localhost:4000

# 3. 프론트엔드
cd frontend
npm install
npm run dev          # localhost:5173
```

## 코딩 컨벤션

### 공통
- TypeScript strict mode 사용
- 함수는 화살표 함수 선호
- 파일명: 컴포넌트는 PascalCase, 유틸/훅은 camelCase

### API 응답 형식
```typescript
// 성공
{ success: true, data: T }

// 실패
{ success: false, message: string, code: string }

// 목록
{ success: true, data: T[], pagination: { page, limit, total, totalPages } }
```

### 에러 코드
| 코드 | 상황 |
|------|------|
| `AUTH_INVALID_CREDENTIALS` | 이메일/비밀번호 불일치 |
| `AUTH_TOKEN_EXPIRED` | 액세스 토큰 만료 |
| `AUTH_REFRESH_EXPIRED` | 리프레시 토큰 만료 |
| `NOT_FOUND` | 리소스 없음 |
| `FORBIDDEN` | 권한 없음 |
| `VALIDATION_ERROR` | 입력값 오류 |
| `DUPLICATE_EMAIL` | 이메일 중복 |
| `ACCOUNT_LIMIT_EXCEEDED` | 계좌 10개 초과 |

## 개발 순서 (권장)

```
Phase 1: 기반 구축
  ├── docker-compose.yml (PostgreSQL)
  ├── backend 프로젝트 초기화
  ├── Prisma 스키마 + 마이그레이션
  └── 기본 카테고리 시드

Phase 2: 인증 API
  ├── POST /auth/register
  ├── POST /auth/login
  ├── POST /auth/refresh
  └── POST /auth/logout

Phase 3: 핵심 CRUD API
  ├── /accounts CRUD
  ├── /categories CRUD
  └── /transactions CRUD (파일 업로드 포함)

Phase 4: 예산 + 통계 API
  ├── /budgets CRUD
  └── /statistics 3종

Phase 5: 프론트엔드
  ├── 라우팅 설정 + 레이아웃
  ├── 인증 페이지
  ├── 대시보드
  ├── 거래 목록/등록
  ├── 계좌 관리
  ├── 예산 설정
  └── 통계 페이지
```
