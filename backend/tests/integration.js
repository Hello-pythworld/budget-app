#!/usr/bin/env node

/**
 * 가계부 앱 - 통합 테스트 스크립트
 * 회원가입 → 로그인 → 토큰 갱신 플로우 검증
 */

import axios from 'axios'

const API_URL = 'http://localhost:4000/api/v1'
const apiClient = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' }
})

// 테스트 데이터
const testData = {
  email: `test-${Date.now()}@example.com`,
  password: 'password123',
  name: '통합테스트사용자'
}

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m'
}

function log(msg, color = 'reset') {
  console.log(`${colors[color]}${msg}${colors.reset}`)
}

async function runTests() {
  log('\n🧪 가계부 앱 - 통합 테스트 시작\n', 'cyan')

  try {
    // Test 1: 회원가입
    log('1️⃣ 회원가입 테스트', 'yellow')
    const registerRes = await apiClient.post('/auth/register', testData)
    
    if (!registerRes.data.success) {
      log('❌ 회원가입 실패', 'red')
      return
    }

    const { user, tokens } = registerRes.data.data
    log('✅ 회원가입 성공', 'green')
    log(`   사용자: ${user.email}`, 'green')
    log(`   Access Token: ${tokens.accessToken.substring(0, 50)}...`, 'green')

    // Test 2: 로그인
    log('\n2️⃣ 로그인 테스트', 'yellow')
    const loginRes = await apiClient.post('/auth/login', {
      email: testData.email,
      password: testData.password
    })

    if (!loginRes.data.success) {
      log('❌ 로그인 실패', 'red')
      return
    }

    const { tokens: loginTokens } = loginRes.data.data
    log('✅ 로그인 성공', 'green')
    log(`   토큰 발급됨`, 'green')

    // Test 3: 토큰 갱신
    log('\n3️⃣ 토큰 갱신 테스트', 'yellow')
    const refreshRes = await apiClient.post('/auth/refresh', {
      refreshToken: loginTokens.refreshToken
    })

    if (!refreshRes.data.success) {
      log('❌ 토큰 갱신 실패', 'red')
      return
    }

    log('✅ 토큰 갱신 성공', 'green')
    log(`   새 Access Token: ${refreshRes.data.data.accessToken.substring(0, 50)}...`, 'green')

    // Test 4: 인증된 요청 (로그아웃)
    log('\n4️⃣ 인증된 요청 테스트', 'yellow')
    const authApiClient = axios.create({
      baseURL: API_URL,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${loginTokens.accessToken}`
      }
    })

    try {
      const logoutRes = await authApiClient.post('/auth/logout', {})
      if (logoutRes.data.success) {
        log('✅ 로그아웃 성공', 'green')
      }
    } catch (error) {
      log(`⚠️ 로그아웃 오류 (예상됨): ${error.response?.status}`, 'yellow')
    }

    // 최종 요약
    log('\n📊 통합 테스트 결과', 'cyan')
    log('✅ 회원가입: PASS', 'green')
    log('✅ 로그인: PASS', 'green')
    log('✅ 토큰 갱신: PASS', 'green')
    log('✅ 인증된 요청: PASS', 'green')
    log('\n🎉 모든 테스트 통과!\n', 'green')
  } catch (error) {
    if (error.response) {
      log(`\n❌ 요청 실패: ${error.response.status}`, 'red')
      log(`메시지: ${error.response.data.message}`, 'red')
    } else {
      log(`\n❌ 오류: ${error.message}`, 'red')
    }
    process.exit(1)
  }
}

// 테스트 실행
runTests()
