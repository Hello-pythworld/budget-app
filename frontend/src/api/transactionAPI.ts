import apiClient from './authAPI'
import { Transaction, ApiResponse } from '../types'

export type TransactionType = 'INCOME' | 'EXPENSE' | 'TRANSFER'

export interface CreateTransactionInput {
  type: TransactionType
  amount: number
  date: string
  accountId: string
  categoryId?: string
  toAccountId?: string
  description?: string
}

export interface UpdateTransactionInput {
  type?: TransactionType
  amount?: number
  date?: string
  accountId?: string
  categoryId?: string
  toAccountId?: string
  description?: string
}

export interface TransactionFilters {
  startDate?: string
  endDate?: string
  type?: TransactionType
  categoryId?: string
  accountId?: string
  page?: number
  limit?: number
}

export interface TransactionListResponse {
  data: Transaction[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export const transactionAPI = {
  getAll: (filters: TransactionFilters = {}) =>
    apiClient
      .get<ApiResponse<TransactionListResponse>>('/transactions', { params: filters })
      .then((r) => r.data.data!),

  getById: (id: string) =>
    apiClient.get<ApiResponse<Transaction>>(`/transactions/${id}`).then((r) => r.data.data!),

  create: (data: CreateTransactionInput | FormData) =>
    apiClient.post<ApiResponse<Transaction>>('/transactions', data, {
      headers: data instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : {}
    }).then((r) => r.data.data!),

  update: (id: string, data: UpdateTransactionInput | FormData) =>
    apiClient.put<ApiResponse<Transaction>>(`/transactions/${id}`, data, {
      headers: data instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : {}
    }).then((r) => r.data.data!),

  delete: (id: string) =>
    apiClient.delete<ApiResponse>(`/transactions/${id}`).then((r) => r.data),

  uploadReceipt: (id: string, file: File) => {
    const form = new FormData()
    form.append('receipt', file)
    return apiClient
      .post<ApiResponse<any>>(`/transactions/${id}/receipt`, form, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      .then((r) => r.data)
  }
}
