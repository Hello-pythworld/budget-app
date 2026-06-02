# 가계부 (Budget App)

개인 및 가족의 수입·지출을 체계적으로 기록하고, 예산 관리·월별 통계를 통해 소비 패턴을 파악할 수 있는 풀스택 가계부 웹 앱입니다.

## 🚀 시작하기

### 1️⃣ 사전 요구사항
- Node.js 18+
- Docker & Docker Compose
- Git

### 2️⃣ 데이터베이스 시작

```bash
docker-compose up -d
# PostgreSQL이 localhost:5432에 시작됨
```

### 3️⃣ Backend 초기화

```bash
cd backend
npm install

# Prisma 마이그레이션 (DB 스키마 생성)
npx prisma migrate dev --name init

# 기본 카테고리 시드 (개발 단계에서 실행)
npx prisma db seed

# 개발 서버 시작
npm run dev
# http://localhost:4000
```

### 4️⃣ Frontend 초기화

```bash
cd frontend
npm install

# 개발 서버 시작
npm run dev
# http://localhost:5173
```

## 📁 프로젝트 구조

```
budget-app/
├── docs/                      # 문서
│   ├── PRD.md                # 제품 요구사항
│   ├── FEATURE_SPEC.md       # 기능 스펙
│   └── openapi.yaml          # API 스펙
│
├── backend/                   # Express + TypeScript
│   ├── src/
│   │   ├── index.ts          # 서버 진입점
│   │   ├── routes/           # API 라우터
│   │   ├── controllers/      # 요청 처리 로직
│   │   ├── services/         # 비즈니스 로직
│   │   ├── middleware/       # Express 미들웨어
│   │   ├── types/            # TypeScript 타입
│   │   ├── utils/            # 헬퍼 함수
│   │   └── prisma/
│   │       ├── schema.prisma # DB 스키마
│   │       ├── seed.ts       # 초기 데이터
│   │       └── migrations/   # DB 마이그레이션
│   ├── uploads/              # 업로드된 영수증 이미지
│   ├── .env                  # 환경변수
│   ├── .env.example          # 환경변수 템플릿
│   └── package.json
│
├── frontend/                  # React + TypeScript + Vite
│   ├── src/
│   │   ├── main.tsx          # 진입점
│   │   ├── App.tsx
│   │   ├── pages/            # 라우트별 페이지
│   │   ├── components/       # UI 컴포넌트
│   │   ├── api/              # API 클라이언트
│   │   ├── hooks/            # 커스텀 훅
│   │   ├── stores/           # 상태 관리 (Zustand)
│   │   ├── types/            # 타입 정의
│   │   └── utils/            # 유틸 함수
│   ├── index.html
│   ├── vite.config.ts
│   ├── tailwind.config.ts
│   ├── .env.local            # 환경변수
│   ├── .env.example          # 환경변수 템플릿
│   └── package.json
│
├── docker-compose.yml        # PostgreSQL
├── CLAUDE.md                 # 개발 가이드
└── .gitignore
```

## 🛠️ 주요 기술 스택

### Backend
- **Express** - 웹 프레임워크
- **TypeScript** - 타입 안정성
- **Prisma** - ORM
- **PostgreSQL** - 데이터베이스
- **JWT** - 인증
- **bcryptjs** - 비밀번호 해싱

### Frontend
- **React 18** - UI 라이브러리
- **TypeScript** - 타입 안정성
- **Vite** - 번들러
- **TailwindCSS** - 스타일링
- **React Router** - 라우팅
- **React Query** - 서버 상태 관리
- **Zustand** - 클라이언트 상태 관리
- **Axios** - HTTP 클라이언트
- **React Hook Form** - 폼 관리

## 📋 개발 단계

### Phase 1: 기반 구축 ✅ (현재)
- [x] 디렉토리 구조
- [x] package.json
- [x] TypeScript 설정
- [ ] Prisma 마이그레이션
- [ ] 기본 카테고리 시드

### Phase 2: 인증 API
- [ ] 회원가입 (POST /auth/register)
- [ ] 로그인 (POST /auth/login)
- [ ] 토큰 갱신 (POST /auth/refresh)
- [ ] 로그아웃 (POST /auth/logout)

### Phase 3: 핵심 CRUD
- [ ] 계좌 관리 API
- [ ] 거래 기록 API
- [ ] 카테고리 API

### Phase 4: 부가 기능
- [ ] 예산 관리 API
- [ ] 통계 API

### Phase 5: Frontend
- [ ] 인증 페이지
- [ ] 대시보드
- [ ] 거래 관리
- [ ] 통계 페이지

## 📝 커밋 컨벤션

```
feat: 새 기능
fix: 버그 수정
refactor: 코드 정리
docs: 문서 수정
test: 테스트 추가
```

## 🔐 보안

- JWT 토큰: Access 15분, Refresh 7일
- 비밀번호: bcryptjs (salt=12) 해싱
- CORS: Frontend URL만 허용
- Helmet: HTTP 헤더 보안

## 📧 API 기본 응답 형식

### 성공
```json
{
  "success": true,
  "data": { /* 데이터 */ }
}
```

### 실패
```json
{
  "success": false,
  "message": "오류 메시지",
  "code": "ERROR_CODE"
}
```

## 🎯 다음 단계

1. Prisma 마이그레이션 실행
2. 기본 카테고리 시드 데이터 생성
3. 인증 API 구현 (Phase 2)
4. Frontend 라우팅 및 레이아웃 설정

---

**개발 가이드**: [CLAUDE.md](./CLAUDE.md)
**스펙 문서**: [docs/](./docs/)
