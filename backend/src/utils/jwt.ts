import jwt from 'jsonwebtoken'

const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'access-secret'
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'refresh-secret'
const ACCESS_EXPIRES = process.env.JWT_ACCESS_EXPIRES_IN || '15m'
const REFRESH_EXPIRES = process.env.JWT_REFRESH_EXPIRES_IN || '7d'

export interface TokenPayload {
  userId: string
  email: string
}

// Access Token 발급
export const generateAccessToken = (payload: TokenPayload): string => {
  return jwt.sign(payload, ACCESS_SECRET, {
    expiresIn: ACCESS_EXPIRES
  })
}

// Refresh Token 발급
export const generateRefreshToken = (payload: TokenPayload): string => {
  return jwt.sign(payload, REFRESH_SECRET, {
    expiresIn: REFRESH_EXPIRES
  })
}

// Access Token 검증
export const verifyAccessToken = (token: string): TokenPayload | null => {
  try {
    const decoded = jwt.verify(token, ACCESS_SECRET) as TokenPayload
    return decoded
  } catch (error) {
    return null
  }
}

// Refresh Token 검증
export const verifyRefreshToken = (token: string): TokenPayload | null => {
  try {
    const decoded = jwt.verify(token, REFRESH_SECRET) as TokenPayload
    return decoded
  } catch (error) {
    return null
  }
}

// 토큰 만료 시간 계산
export const getRefreshTokenExpiresAt = (): Date => {
  const expiresInMs = parseDurationToMs(REFRESH_EXPIRES)
  return new Date(Date.now() + expiresInMs)
}

// 시간 문자열을 밀리초로 변환 (예: "7d" -> 604800000)
const parseDurationToMs = (duration: string): number => {
  const match = duration.match(/^(\d+)([dhms])$/)
  if (!match) return 604800000 // 기본값: 7일
  
  const [, value, unit] = match
  const num = parseInt(value)
  
  switch (unit) {
    case 'd': return num * 24 * 60 * 60 * 1000
    case 'h': return num * 60 * 60 * 1000
    case 'm': return num * 60 * 1000
    case 's': return num * 1000
    default: return 604800000
  }
}
