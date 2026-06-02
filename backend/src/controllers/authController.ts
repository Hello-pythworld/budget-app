import { Request, Response } from 'express'
import * as authService from '../services/authService'
import * as response from '../utils/response'
import { RegisterSchema, LoginSchema, RefreshTokenSchema } from '../types/auth'
import { ErrorCode } from '../types/index'

/**
 * POST /api/v1/auth/register
 */
export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const validationResult = RegisterSchema.safeParse(req.body)

    if (!validationResult.success) {
      const message = validationResult.error.errors[0]?.message || '입력값이 올바르지 않습니다'
      response.sendError(res, 400, message, ErrorCode.VALIDATION_ERROR)
      return
    }

    const result = await authService.register(validationResult.data)
    response.sendSuccess(res, 201, result, '회원가입이 완료되었습니다')
  } catch (error: any) {
    if (error.message === 'DUPLICATE_EMAIL') {
      const err = response.getErrorResponse(ErrorCode.DUPLICATE_EMAIL)
      response.sendError(res, err.status, err.message, ErrorCode.DUPLICATE_EMAIL)
    } else {
      const err = response.getErrorResponse(ErrorCode.INTERNAL_ERROR)
      response.sendError(res, err.status, err.message, ErrorCode.INTERNAL_ERROR)
    }
  }
}

/**
 * POST /api/v1/auth/login
 */
export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const validationResult = LoginSchema.safeParse(req.body)

    if (!validationResult.success) {
      const message = validationResult.error.errors[0]?.message || '입력값이 올바르지 않습니다'
      response.sendError(res, 400, message, ErrorCode.VALIDATION_ERROR)
      return
    }

    const result = await authService.login(validationResult.data)
    response.sendSuccess(res, 200, result)
  } catch (error: any) {
    if (error.message === 'AUTH_INVALID_CREDENTIALS') {
      const err = response.getErrorResponse(ErrorCode.AUTH_INVALID_CREDENTIALS)
      response.sendError(res, err.status, err.message, ErrorCode.AUTH_INVALID_CREDENTIALS)
    } else {
      const err = response.getErrorResponse(ErrorCode.INTERNAL_ERROR)
      response.sendError(res, err.status, err.message, ErrorCode.INTERNAL_ERROR)
    }
  }
}

/**
 * POST /api/v1/auth/refresh
 */
export const refresh = async (req: Request, res: Response): Promise<void> => {
  try {
    const validationResult = RefreshTokenSchema.safeParse(req.body)

    if (!validationResult.success) {
      const message = validationResult.error.errors[0]?.message || '입력값이 올바르지 않습니다'
      response.sendError(res, 400, message, ErrorCode.VALIDATION_ERROR)
      return
    }

    const result = await authService.refreshAccessToken(validationResult.data.refreshToken)
    response.sendSuccess(res, 200, result)
  } catch (error: any) {
    if (error.message === 'AUTH_REFRESH_EXPIRED') {
      const err = response.getErrorResponse(ErrorCode.AUTH_REFRESH_EXPIRED)
      response.sendError(res, err.status, err.message, ErrorCode.AUTH_REFRESH_EXPIRED)
    } else {
      const err = response.getErrorResponse(ErrorCode.INTERNAL_ERROR)
      response.sendError(res, err.status, err.message, ErrorCode.INTERNAL_ERROR)
    }
  }
}

/**
 * POST /api/v1/auth/logout
 */
export const logout = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user?.userId
    
    if (!userId) {
      response.sendError(res, 401, '인증이 필요합니다', 'AUTH_REQUIRED')
      return
    }

    await authService.logout(userId)
    response.sendSuccess(res, 200, null, '로그아웃이 완료되었습니다')
  } catch (error) {
    const err = response.getErrorResponse(ErrorCode.INTERNAL_ERROR)
    response.sendError(res, err.status, err.message, ErrorCode.INTERNAL_ERROR)
  }
}
