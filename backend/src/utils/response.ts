import { Response } from 'express'
import { ErrorCode } from '../types/index'

export interface ErrorResponse {
  success: false
  message: string
  code: string
}

export const sendError = (
  res: Response,
  statusCode: number,
  message: string,
  code: string = 'INTERNAL_ERROR'
): void => {
  res.status(statusCode).json({
    success: false,
    message,
    code
  })
}

export const sendSuccess = <T>(
  res: Response,
  statusCode: number = 200,
  data?: T,
  message?: string
): void => {
  res.status(statusCode).json({
    success: true,
    data,
    ...(message && { message })
  })
}

// 에러 매핑
export const getErrorResponse = (code: ErrorCode) => {
  const errors: Record<ErrorCode, { status: number; message: string }> = {
    [ErrorCode.AUTH_INVALID_CREDENTIALS]: {
      status: 401,
      message: '이메일 또는 비밀번호가 올바르지 않습니다'
    },
    [ErrorCode.AUTH_TOKEN_EXPIRED]: {
      status: 401,
      message: '액세스 토큰이 만료되었습니다'
    },
    [ErrorCode.AUTH_REFRESH_EXPIRED]: {
      status: 401,
      message: '리프레시 토큰이 만료되었습니다'
    },
    [ErrorCode.NOT_FOUND]: {
      status: 404,
      message: '찾을 수 없습니다'
    },
    [ErrorCode.FORBIDDEN]: {
      status: 403,
      message: '권한이 없습니다'
    },
    [ErrorCode.VALIDATION_ERROR]: {
      status: 400,
      message: '입력값이 올바르지 않습니다'
    },
    [ErrorCode.DUPLICATE_EMAIL]: {
      status: 409,
      message: '이미 가입된 이메일입니다'
    },
    [ErrorCode.ACCOUNT_LIMIT_EXCEEDED]: {
      status: 400,
      message: '계좌는 최대 10개까지 생성 가능합니다'
    },
    [ErrorCode.INTERNAL_ERROR]: {
      status: 500,
      message: '서버 오류가 발생했습니다'
    }
  }

  return errors[code] || errors[ErrorCode.INTERNAL_ERROR]
}
