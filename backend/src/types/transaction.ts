import { z } from 'zod'

export enum TransactionType {
  INCOME = 'INCOME',          // 수입
  EXPENSE = 'EXPENSE',        // 지출
  TRANSFER = 'TRANSFER'       // 계좌이체
}

/**
 * 거래 생성 스키마 (파일 업로드 포함)
 */
export const CreateTransactionSchema = z.object({
  type: z.enum([TransactionType.INCOME, TransactionType.EXPENSE, TransactionType.TRANSFER])
    .default(TransactionType.EXPENSE),
  amount: z.number().positive('금액은 0보다 커야 합니다'),
  date: z.string().datetime('올바른 날짜 형식입니다'),
  description: z.string().max(500, '설명은 500자 이하여야 합니다').optional(),
  accountId: z.string().min(1, '계좌를 선택하세요'),
  toAccountId: z.string().optional(), // TRANSFER 시에만 필수
  categoryId: z.string().optional()
})

/**
 * 거래 목록 조회 스키마 (필터, 페이징)
 */
export const GetTransactionsSchema = z.object({
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  accountId: z.string().optional(),
  categoryId: z.string().optional(),
  type: z.enum([TransactionType.INCOME, TransactionType.EXPENSE, TransactionType.TRANSFER]).optional(),
  page: z.number().int().positive().default(1),
  limit: z.number().int().min(1).max(100).default(10)
})

/**
 * 거래 수정 스키마
 */
export const UpdateTransactionSchema = z.object({
  type: z.enum([TransactionType.INCOME, TransactionType.EXPENSE, TransactionType.TRANSFER]).optional(),
  amount: z.number().positive('금액은 0보다 커야 합니다').optional(),
  date: z.string().datetime().optional(),
  description: z.string().max(500).optional(),
  accountId: z.string().optional(),
  toAccountId: z.string().optional(),
  categoryId: z.string().optional()
})

export type CreateTransactionInput = z.infer<typeof CreateTransactionSchema>
export type GetTransactionsInput = z.infer<typeof GetTransactionsSchema>
export type UpdateTransactionInput = z.infer<typeof UpdateTransactionSchema>

export interface TransactionResponse {
  id: string
  userId: string
  type: string
  amount: number
  date: string
  description?: string
  receiptUrl?: string
  accountId: string
  toAccountId?: string
  categoryId?: string
  createdAt: string
  updatedAt: string
}

export interface TransactionsListResponse {
  data: TransactionResponse[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}
