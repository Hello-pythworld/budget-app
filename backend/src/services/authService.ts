import { PrismaClient } from '@prisma/client'
import { hashPassword, verifyPassword } from '../utils/password'
import { generateAccessToken, generateRefreshToken, getRefreshTokenExpiresAt, verifyRefreshToken } from '../utils/jwt'
import { RegisterInput, LoginInput } from '../types/auth'

const prisma = new PrismaClient()

export interface AuthTokens {
  accessToken: string
  refreshToken: string
}

export interface AuthUser {
  id: string
  email: string
  name: string
  createdAt: Date
  updatedAt: Date
}

/**
 * 회원가입
 */
export const register = async (input: RegisterInput): Promise<{ user: AuthUser; tokens: AuthTokens }> => {
  // 중복 이메일 확인
  const existingUser = await prisma.user.findUnique({
    where: { email: input.email }
  })

  if (existingUser) {
    throw new Error('DUPLICATE_EMAIL')
  }

  // 비밀번호 해싱
  const hashedPassword = await hashPassword(input.password)

  // 사용자 생성
  const user = await prisma.user.create({
    data: {
      email: input.email,
      password: hashedPassword,
      name: input.name
    }
  })

  // 토큰 생성
  const accessToken = generateAccessToken({
    userId: user.id,
    email: user.email
  })

  const refreshToken = generateRefreshToken({
    userId: user.id,
    email: user.email
  })

  // Refresh Token 저장
  await prisma.refreshToken.create({
    data: {
      token: refreshToken,
      userId: user.id,
      expiresAt: getRefreshTokenExpiresAt()
    }
  })

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    },
    tokens: { accessToken, refreshToken }
  }
}

/**
 * 로그인
 */
export const login = async (input: LoginInput): Promise<{ user: AuthUser; tokens: AuthTokens }> => {
  // 사용자 찾기
  const user = await prisma.user.findUnique({
    where: { email: input.email }
  })

  if (!user) {
    throw new Error('AUTH_INVALID_CREDENTIALS')
  }

  // 비밀번호 검증
  const isPasswordValid = await verifyPassword(input.password, user.password)
  if (!isPasswordValid) {
    throw new Error('AUTH_INVALID_CREDENTIALS')
  }

  // 토큰 생성
  const accessToken = generateAccessToken({
    userId: user.id,
    email: user.email
  })

  const refreshToken = generateRefreshToken({
    userId: user.id,
    email: user.email
  })

  // 이전 리프레시 토큰 삭제 (선택사항)
  await prisma.refreshToken.deleteMany({
    where: { userId: user.id }
  })

  // 새 Refresh Token 저장
  await prisma.refreshToken.create({
    data: {
      token: refreshToken,
      userId: user.id,
      expiresAt: getRefreshTokenExpiresAt()
    }
  })

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    },
    tokens: { accessToken, refreshToken }
  }
}

/**
 * 토큰 갱신
 */
export const refreshAccessToken = async (refreshToken: string): Promise<{ accessToken: string }> => {
  // 토큰 검증
  const payload = verifyRefreshToken(refreshToken)
  if (!payload) {
    throw new Error('AUTH_REFRESH_EXPIRED')
  }

  // DB에서 토큰 확인
  const storedToken = await prisma.refreshToken.findUnique({
    where: { token: refreshToken }
  })

  if (!storedToken || storedToken.expiresAt < new Date()) {
    throw new Error('AUTH_REFRESH_EXPIRED')
  }

  // 새 Access Token 발급
  const newAccessToken = generateAccessToken({
    userId: payload.userId,
    email: payload.email
  })

  return { accessToken: newAccessToken }
}

/**
 * 로그아웃
 */
export const logout = async (userId: string): Promise<void> => {
  // 사용자의 모든 리프레시 토큰 삭제
  await prisma.refreshToken.deleteMany({
    where: { userId }
  })
}
