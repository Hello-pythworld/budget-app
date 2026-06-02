import apiClient from './authAPI'
import { ApiResponse } from '../types'

export interface MonthlySummary {
  income: number
  expense: number
  balance: number
  transactionCount: number
}

export interface CategoryExpense {
  categoryId: string
  categoryName: string
  categoryIcon: string
  categoryColor: string
  amount: number
  percentage: number
}

export interface MonthlyTrend {
  year: number
  month: number
  income: number
  expense: number
}

export interface BudgetStatus {
  categoryId: string
  categoryName: string
  categoryIcon: string
  categoryColor: string
  budgeted: number
  spent: number
  percentage: number
  status: 'OK' | 'WARNING' | 'EXCEEDED'
}

export const statisticsAPI = {
  getMonthlySummary: (year: number, month: number) =>
    apiClient
      .get<ApiResponse<MonthlySummary>>('/statistics/summary', { params: { year, month } })
      .then((r) => r.data.data!),

  getCategoryExpenses: (year: number, month: number) =>
    apiClient
      .get<ApiResponse<CategoryExpense[]>>('/statistics/categories', { params: { year, month } })
      .then((r) => r.data.data!),

  getMonthlyTrend: (months = 6) =>
    apiClient
      .get<ApiResponse<MonthlyTrend[]>>('/statistics/trend', { params: { months } })
      .then((r) => r.data.data!),

  getBudgetStatus: (year: number, month: number) =>
    apiClient
      .get<ApiResponse<BudgetStatus[]>>('/statistics/budgets', { params: { year, month } })
      .then((r) => r.data.data!)
}
