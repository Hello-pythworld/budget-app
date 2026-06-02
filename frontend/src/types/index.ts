// API Response
export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  message?: string
  code?: string
  pagination?: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

// User
export interface User {
  id: string
  email: string
  name: string
  createdAt: string
  updatedAt: string
}

// Auth
export interface AuthTokens {
  accessToken: string
  refreshToken: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  email: string
  password: string
  name: string
}

// Account
export type AccountType = 'CHECKING' | 'SAVINGS' | 'CARD' | 'CASH' | 'INVESTMENT' | 'OTHER'

export interface Account {
  id: string
  name: string
  type: AccountType
  balance: number
  color: string
  icon: string
  isActive: boolean
  createdAt: string
}

// Category
export type TransactionType = 'INCOME' | 'EXPENSE' | 'TRANSFER'

export interface Category {
  id: string
  name: string
  icon: string
  color: string
  type: TransactionType
  isSystem: boolean
  createdAt: string
}

// Transaction
export interface Transaction {
  id: string
  type: TransactionType
  amount: number
  date: string
  description?: string
  receiptUrl?: string
  account: Account
  toAccount?: Account
  category?: Category
  createdAt: string
  updatedAt: string
}

// Budget
export interface Budget {
  id: string
  categoryId: string
  year: number
  month: number
  amount: number
  spent?: number
  createdAt: string
}

// Statistics
export interface MonthlyStatistics {
  month: string
  income: number
  expense: number
}

export interface CategoryStatistics {
  categoryId: string
  categoryName: string
  percentage: number
  amount: number
}

export interface MonthlySummary {
  totalIncome: number
  totalExpense: number
  balance: number
}
