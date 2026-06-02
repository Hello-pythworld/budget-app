import { Response } from 'express'
import { AuthenticatedRequest } from '../middleware/auth'
import * as statisticsService from '../services/statisticsService'
import * as response from '../utils/response'
import { ErrorCode } from '../types/index'

const now = new Date()

export const getMonthlySummary = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId
    const year = parseInt(req.query.year as string) || now.getFullYear()
    const month = parseInt(req.query.month as string) || now.getMonth() + 1
    const data = await statisticsService.getMonthlySummary(userId, year, month)
    response.sendSuccess(res, 200, data)
  } catch {
    response.sendError(res, 500, '서버 오류가 발생했습니다', ErrorCode.INTERNAL_ERROR)
  }
}

export const getCategoryExpenses = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId
    const year = parseInt(req.query.year as string) || now.getFullYear()
    const month = parseInt(req.query.month as string) || now.getMonth() + 1
    const data = await statisticsService.getCategoryExpenses(userId, year, month)
    response.sendSuccess(res, 200, data)
  } catch {
    response.sendError(res, 500, '서버 오류가 발생했습니다', ErrorCode.INTERNAL_ERROR)
  }
}

export const getMonthlyTrend = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId
    const months = parseInt(req.query.months as string) || 6
    const data = await statisticsService.getMonthlyTrend(userId, months)
    response.sendSuccess(res, 200, data)
  } catch {
    response.sendError(res, 500, '서버 오류가 발생했습니다', ErrorCode.INTERNAL_ERROR)
  }
}

export const getBudgetStatus = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId
    const year = parseInt(req.query.year as string) || now.getFullYear()
    const month = parseInt(req.query.month as string) || now.getMonth() + 1
    const data = await statisticsService.getBudgetStatus(userId, year, month)
    response.sendSuccess(res, 200, data)
  } catch {
    response.sendError(res, 500, '서버 오류가 발생했습니다', ErrorCode.INTERNAL_ERROR)
  }
}
