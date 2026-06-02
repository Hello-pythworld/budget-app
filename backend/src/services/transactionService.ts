import { prisma } from './index'
import {
  CreateTransactionInput,
  UpdateTransactionInput,
  GetTransactionsInput,
  TransactionResponse,
  TransactionsListResponse,
  TransactionType
} from '../types/transaction'
import * as accountService from './accountService'
import { deleteReceiptFile } from '../middleware/upload'

/**
 * 거래 생성
 */
export const createTransaction = async (
  userId: string,
  data: CreateTransactionInput,
  receiptUrl?: string
): Promise<TransactionResponse> => {
  // 계좌 권한 확인
  await accountService.getAccountById(data.accountId, userId)

  // TRANSFER인 경우 대상 계좌 확인
  if (data.type === TransactionType.TRANSFER && data.toAccountId) {
    await accountService.getAccountById(data.toAccountId, userId)
  }

  const transaction = await prisma.transaction.create({
    data: {
      userId,
      type: data.type,
      amount: data.amount,
      date: new Date(data.date),
      description: data.description,
      receiptUrl,
      accountId: data.accountId,
      toAccountId: data.toAccountId || null,
      categoryId: data.categoryId || null
    }
  })

  // 계좌 잔액 업데이트
  if (data.type === TransactionType.INCOME) {
    await accountService.updateBalance(data.accountId, data.amount)
  } else if (data.type === TransactionType.EXPENSE) {
    await accountService.updateBalance(data.accountId, -data.amount)
  } else if (data.type === TransactionType.TRANSFER && data.toAccountId) {
    // 출금 계좌에서 차감, 입금 계좌에 추가
    await accountService.updateBalance(data.accountId, -data.amount)
    await accountService.updateBalance(data.toAccountId, data.amount)
  }

  return formatTransactionResponse(transaction)
}

/**
 * 거래 목록 조회 (페이징, 필터링)
 */
export const getTransactions = async (
  userId: string,
  filters: GetTransactionsInput
): Promise<TransactionsListResponse> => {
  const where: any = { userId }

  if (filters.startDate) {
    where.date = { gte: new Date(filters.startDate) }
  }
  if (filters.endDate) {
    if (where.date) {
      where.date.lte = new Date(filters.endDate)
    } else {
      where.date = { lte: new Date(filters.endDate) }
    }
  }
  if (filters.accountId) {
    where.accountId = filters.accountId
  }
  if (filters.categoryId) {
    where.categoryId = filters.categoryId
  }
  if (filters.type) {
    where.type = filters.type
  }

  const [transactions, total] = await Promise.all([
    prisma.transaction.findMany({
      where,
      orderBy: { date: 'desc' },
      skip: (filters.page - 1) * filters.limit,
      take: filters.limit
    }),
    prisma.transaction.count({ where })
  ])

  return {
    data: transactions.map(formatTransactionResponse),
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit)
    }
  }
}

/**
 * 거래 상세 조회
 */
export const getTransactionById = async (
  transactionId: string,
  userId: string
): Promise<TransactionResponse> => {
  const transaction = await prisma.transaction.findFirst({
    where: { id: transactionId, userId }
  })

  if (!transaction) {
    throw new Error('TRANSACTION_NOT_FOUND')
  }

  return formatTransactionResponse(transaction)
}

/**
 * 거래 수정
 */
export const updateTransaction = async (
  transactionId: string,
  userId: string,
  data: UpdateTransactionInput,
  newReceiptUrl?: string
): Promise<TransactionResponse> => {
  const transaction = await prisma.transaction.findFirst({
    where: { id: transactionId, userId }
  })

  if (!transaction) {
    throw new Error('TRANSACTION_NOT_FOUND')
  }

  // 계좌 권한 확인
  if (data.accountId) {
    await accountService.getAccountById(data.accountId, userId)
  }

  const updateData: any = {}
  if (data.type !== undefined) updateData.type = data.type
  if (data.amount !== undefined) updateData.amount = data.amount
  if (data.date !== undefined) updateData.date = new Date(data.date)
  if (data.description !== undefined) updateData.description = data.description
  if (data.accountId !== undefined) updateData.accountId = data.accountId
  if (data.toAccountId !== undefined) updateData.toAccountId = data.toAccountId
  if (data.categoryId !== undefined) updateData.categoryId = data.categoryId
  if (newReceiptUrl !== undefined) updateData.receiptUrl = newReceiptUrl

  const updatedTransaction = await prisma.transaction.update({
    where: { id: transactionId },
    data: updateData
  })

  // 기존 영수증 삭제
  if (newReceiptUrl && transaction.receiptUrl) {
    deleteReceiptFile(transaction.receiptUrl.replace('/uploads/', ''))
  }

  return formatTransactionResponse(updatedTransaction)
}

/**
 * 거래 삭제
 */
export const deleteTransaction = async (transactionId: string, userId: string): Promise<void> => {
  const transaction = await prisma.transaction.findFirst({
    where: { id: transactionId, userId }
  })

  if (!transaction) {
    throw new Error('TRANSACTION_NOT_FOUND')
  }

  // 계좌 잔액 원상복구
  if (transaction.type === 'INCOME') {
    await accountService.updateBalance(transaction.accountId, -transaction.amount)
  } else if (transaction.type === 'EXPENSE') {
    await accountService.updateBalance(transaction.accountId, transaction.amount)
  } else if (transaction.type === 'TRANSFER' && transaction.toAccountId) {
    await accountService.updateBalance(transaction.accountId, transaction.amount)
    await accountService.updateBalance(transaction.toAccountId, -transaction.amount)
  }

  // 영수증 파일 삭제
  if (transaction.receiptUrl) {
    deleteReceiptFile(transaction.receiptUrl.replace('/uploads/', ''))
  }

  // 거래 삭제
  await prisma.transaction.delete({
    where: { id: transactionId }
  })
}

/**
 * 응답 포매팅
 */
const formatTransactionResponse = (transaction: any): TransactionResponse => ({
  id: transaction.id,
  userId: transaction.userId,
  type: transaction.type,
  amount: transaction.amount,
  date: transaction.date.toISOString(),
  description: transaction.description || undefined,
  receiptUrl: transaction.receiptUrl || undefined,
  accountId: transaction.accountId,
  toAccountId: transaction.toAccountId || undefined,
  categoryId: transaction.categoryId || undefined,
  createdAt: transaction.createdAt.toISOString(),
  updatedAt: transaction.updatedAt.toISOString()
})
