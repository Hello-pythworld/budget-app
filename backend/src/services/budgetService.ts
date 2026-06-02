import { prisma } from './index'
import { CreateBudgetInput, UpdateBudgetInput, GetBudgetsInput, BudgetResponse } from '../types/budget'

/**
 * 예산 생성
 */
export const createBudget = async (userId: string, data: CreateBudgetInput): Promise<BudgetResponse> => {
  // 중복 확인
  const existing = await prisma.budget.findFirst({
    where: {
      userId,
      categoryId: data.categoryId,
      year: data.year,
      month: data.month
    }
  })

  if (existing) {
    throw new Error('BUDGET_ALREADY_EXISTS')
  }

  const budget = await prisma.budget.create({
    data: {
      userId,
      categoryId: data.categoryId,
      year: data.year,
      month: data.month,
      amount: data.amount
    }
  })

  return formatBudgetResponse(budget)
}

/**
 * 예산 목록 조회
 */
export const getBudgets = async (userId: string, filters: GetBudgetsInput): Promise<BudgetResponse[]> => {
  const where: any = { userId }

  if (filters.year) where.year = filters.year
  if (filters.month) where.month = filters.month
  if (filters.categoryId) where.categoryId = filters.categoryId

  const budgets = await prisma.budget.findMany({
    where,
    orderBy: [{ year: 'desc' }, { month: 'desc' }, { categoryId: 'asc' }]
  })

  return budgets.map(formatBudgetResponse)
}

/**
 * 예산 상세 조회
 */
export const getBudgetById = async (budgetId: string, userId: string): Promise<BudgetResponse> => {
  const budget = await prisma.budget.findFirst({
    where: { id: budgetId, userId }
  })

  if (!budget) {
    throw new Error('BUDGET_NOT_FOUND')
  }

  return formatBudgetResponse(budget)
}

/**
 * 예산 수정
 */
export const updateBudget = async (
  budgetId: string,
  userId: string,
  data: UpdateBudgetInput
): Promise<BudgetResponse> => {
  const budget = await prisma.budget.findFirst({
    where: { id: budgetId, userId }
  })

  if (!budget) {
    throw new Error('BUDGET_NOT_FOUND')
  }

  const updatedBudget = await prisma.budget.update({
    where: { id: budgetId },
    data: { amount: data.amount }
  })

  return formatBudgetResponse(updatedBudget)
}

/**
 * 예산 삭제
 */
export const deleteBudget = async (budgetId: string, userId: string): Promise<void> => {
  const budget = await prisma.budget.findFirst({
    where: { id: budgetId, userId }
  })

  if (!budget) {
    throw new Error('BUDGET_NOT_FOUND')
  }

  await prisma.budget.delete({
    where: { id: budgetId }
  })
}

/**
 * 응답 포매팅
 */
const formatBudgetResponse = (budget: any): BudgetResponse => ({
  id: budget.id,
  userId: budget.userId,
  categoryId: budget.categoryId,
  year: budget.year,
  month: budget.month,
  amount: budget.amount,
  createdAt: budget.createdAt.toISOString(),
  updatedAt: budget.updatedAt.toISOString()
})
