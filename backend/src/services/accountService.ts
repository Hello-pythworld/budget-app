import { prisma } from './index'
import { CreateAccountInput, UpdateAccountInput, AccountResponse } from '../types/account'

/**
 * 계좌 생성
 */
export const createAccount = async (
  userId: string,
  data: CreateAccountInput
): Promise<AccountResponse> => {
  const account = await prisma.account.create({
    data: {
      userId,
      name: data.name,
      type: data.type,
      balance: data.balance,
      color: data.color,
      icon: data.icon,
      isActive: true
    }
  })

  return formatAccountResponse(account)
}

/**
 * 사용자의 모든 계좌 조회 (활성 계좌만)
 */
export const getAccountsByUserId = async (userId: string): Promise<AccountResponse[]> => {
  const accounts = await prisma.account.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' }
  })

  return accounts.map(formatAccountResponse)
}

/**
 * 계좌 상세 조회 (권한 확인)
 */
export const getAccountById = async (accountId: string, userId: string): Promise<AccountResponse> => {
  const account = await prisma.account.findFirst({
    where: { id: accountId, userId }
  })

  if (!account) {
    throw new Error('ACCOUNT_NOT_FOUND')
  }

  return formatAccountResponse(account)
}

/**
 * 계좌 수정 (권한 확인)
 */
export const updateAccount = async (
  accountId: string,
  userId: string,
  data: UpdateAccountInput
): Promise<AccountResponse> => {
  // 권한 확인
  const account = await prisma.account.findFirst({
    where: { id: accountId, userId }
  })

  if (!account) {
    throw new Error('ACCOUNT_NOT_FOUND')
  }

  // 수정 가능한 필드만 업데이트
  const updateData: any = {}
  if (data.name !== undefined) updateData.name = data.name
  if (data.type !== undefined) updateData.type = data.type
  if (data.balance !== undefined) updateData.balance = data.balance
  if (data.color !== undefined) updateData.color = data.color
  if (data.icon !== undefined) updateData.icon = data.icon
  if (data.isActive !== undefined) updateData.isActive = data.isActive

  const updatedAccount = await prisma.account.update({
    where: { id: accountId },
    data: updateData
  })

  return formatAccountResponse(updatedAccount)
}

/**
 * 계좌 삭제
 * 실제 삭제가 아닌 soft delete (isActive = false)
 */
export const deleteAccount = async (accountId: string, userId: string): Promise<void> => {
  const account = await prisma.account.findFirst({
    where: { id: accountId, userId }
  })

  if (!account) {
    throw new Error('ACCOUNT_NOT_FOUND')
  }

  // 거래 내역이 있는지 확인
  const transactions = await prisma.transaction.count({
    where: {
      OR: [
        { accountId },
        { toAccountId: accountId }
      ]
    }
  })

  if (transactions > 0) {
    throw new Error('ACCOUNT_HAS_TRANSACTIONS')
  }

  // soft delete
  await prisma.account.update({
    where: { id: accountId },
    data: { isActive: false }
  })
}

/**
 * 계좌 잔액 업데이트 (내부용)
 */
export const updateBalance = async (accountId: string, amount: number): Promise<void> => {
  await prisma.account.update({
    where: { id: accountId },
    data: { balance: { increment: amount } }
  })
}

/**
 * 응답 포매팅
 */
const formatAccountResponse = (account: any): AccountResponse => ({
  id: account.id,
  userId: account.userId,
  name: account.name,
  type: account.type,
  balance: account.balance,
  color: account.color,
  icon: account.icon,
  isActive: account.isActive,
  createdAt: account.createdAt.toISOString(),
  updatedAt: account.updatedAt.toISOString()
})
