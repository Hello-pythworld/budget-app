import { z } from 'zod'

/**
 * 예산 생성 스키마
 */
export const CreateBudgetSchema = z.object({
  categoryId: z.string().min(1, '카테고리를 선택하세요'),
  year: z.number().int().min(2000).max(2099),
  month: z.number().int().min(1).max(12),
  amount: z.number().positive('예산 금액은 0보다 커야 합니다')
})

/**
 * 예산 수정 스키마
 */
export const UpdateBudgetSchema = z.object({
  amount: z.number().positive('예산 금액은 0보다 커야 합니다').optional()
})

/**
 * 예산 조회 스키마
 */
export const GetBudgetsSchema = z.object({
  year: z.number().int().optional(),
  month: z.number().int().optional(),
  categoryId: z.string().optional()
})

export type CreateBudgetInput = z.infer<typeof CreateBudgetSchema>
export type UpdateBudgetInput = z.infer<typeof UpdateBudgetSchema>
export type GetBudgetsInput = z.infer<typeof GetBudgetsSchema>

export interface BudgetResponse {
  id: string
  userId: string
  categoryId: string
  year: number
  month: number
  amount: number
  createdAt: string
  updatedAt: string
}
