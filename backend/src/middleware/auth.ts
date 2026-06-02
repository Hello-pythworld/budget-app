import { Request, Response, NextFunction } from 'express'
import { verifyAccessToken } from '../utils/jwt'
import * as response from '../utils/response'
import { ErrorCode } from '../types/index'

export interface AuthenticatedRequest extends Request {
  user?: {
    userId: string
    email: string
  }
}

/**
 * JWT 토큰 검증 미들웨어
 */
export const authenticateToken = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  try {
    // Authorization 헤더에서 토큰 추출
    const authHeader = req.headers.authorization
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null

    if (!token) {
      response.sendError(res, 401, '토큰이 필요합니다', 'AUTH_REQUIRED')
      return
    }

    // 토큰 검증
    const payload = verifyAccessToken(token)
    if (!payload) {
      response.sendError(res, 401, '유효하지 않은 토큰입니다', ErrorCode.AUTH_TOKEN_EXPIRED)
      return
    }

    // 요청 객체에 사용자 정보 추가
    req.user = {
      userId: payload.userId,
      email: payload.email
    }

    next()
  } catch (error) {
    response.sendError(res, 401, '토큰 검증 실패', ErrorCode.AUTH_TOKEN_EXPIRED)
  }
}
