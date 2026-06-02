import { z } from 'zod'

export enum AccountType {
  CHECKING = 'CHECKING',      // 입출금 계좌
  SAVINGS = 'SAVINGS',        // 저축 계좌
  CARD = 'CARD',              // 신용카드/체크카드
  CASH = 'CASH',              // 현금
  INVESTMENT = 'INVESTMENT',  // 투자 계좌
  OTHER = 'OTHER'             // 기타
}

/**
 * 계좌 생성 스키마
 */
export const CreateAccountSchema = z.object({
  name: z.string().min(1, '계좌명은 필수입니다').max(50, '계좌명은 50자 이하여야 합니다'),
  type: z.enum([AccountType.CHECKING, AccountType.SAVINGS, AccountType.CARD, AccountType.CASH, AccountType.INVESTMENT, AccountType.OTHER])
    .default(AccountType.CHECKING),
  balance: z.number().nonnegative('초기 잔액은 0 이상이어야 합니다').default(0),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, '올바른 색상 형식(#RRGGBB)입니다').optional().default('#4CAF50'),
  icon: z.string().default('wallet')
})

/**
 * 계좌 수정 스키마
 */
export const UpdateAccountSchema = z.object({
  name: z.string().min(1, '계좌명은 필수입니다').max(50, '계좌명은 50자 이하여야 합니다').optional(),
  type: z.enum([AccountType.CHECKING, AccountType.SAVINGS, AccountType.CARD, AccountType.CASH, AccountType.INVESTMENT, AccountType.OTHER]).optional(),
  balance: z.number().nonnegative('잔액은 0 이상이어야 합니다').optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, '올바른 색상 형식입니다').optional(),
  icon: z.string().optional(),
  isActive: z.boolean().optional()
})

export type CreateAccountInput = z.infer<typeof CreateAccountSchema>
export type UpdateAccountInput = z.infer<typeof UpdateAccountSchema>

export interface AccountResponse {
  id: string
  userId: string
  name: string
  type: string
  balance: number
  color: string
  icon: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}
