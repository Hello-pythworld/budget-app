import { prisma } from './index'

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

export const getMonthlySummary = async (
  userId: string,
  year: number,
  month: number
): Promise<MonthlySummary> => {
  const start = new Date(year, month - 1, 1)
  const end = new Date(year, month, 1)

  const transactions = await prisma.transaction.findMany({
    where: { userId, date: { gte: start, lt: end } }
  })

  let income = 0
  let expense = 0
  for (const t of transactions) {
    if (t.type === 'INCOME') income += Number(t.amount)
    else if (t.type === 'EXPENSE') expense += Number(t.amount)
  }

  return { income, expense, balance: income - expense, transactionCount: transactions.length }
}

export const getCategoryExpenses = async (
  userId: string,
  year: number,
  month: number
): Promise<CategoryExpense[]> => {
  const start = new Date(year, month - 1, 1)
  const end = new Date(year, month, 1)

  const transactions = await prisma.transaction.findMany({
    where: { userId, type: 'EXPENSE', date: { gte: start, lt: end }, categoryId: { not: null } },
    include: { category: true }
  })

  const categoryMap = new Map<string, { name: string; icon: string; color: string; amount: number }>()
  let total = 0

  for (const t of transactions) {
    if (!t.category) continue
    const amount = Number(t.amount)
    total += amount
    const existing = categoryMap.get(t.categoryId!)
    if (existing) {
      existing.amount += amount
    } else {
      categoryMap.set(t.categoryId!, {
        name: t.category.name,
        icon: t.category.icon,
        color: t.category.color,
        amount
      })
    }
  }

  return Array.from(categoryMap.entries())
    .map(([categoryId, data]) => ({
      categoryId,
      categoryName: data.name,
      categoryIcon: data.icon,
      categoryColor: data.color,
      amount: data.amount,
      percentage: total > 0 ? Math.round((data.amount / total) * 100) : 0
    }))
    .sort((a, b) => b.amount - a.amount)
}

export const getMonthlyTrend = async (
  userId: string,
  months: number = 6
): Promise<MonthlyTrend[]> => {
  const result: MonthlyTrend[] = []
  const now = new Date()

  for (let i = months - 1; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const year = date.getFullYear()
    const month = date.getMonth() + 1
    const start = new Date(year, month - 1, 1)
    const end = new Date(year, month, 1)

    const transactions = await prisma.transaction.findMany({
      where: { userId, date: { gte: start, lt: end } }
    })

    let income = 0
    let expense = 0
    for (const t of transactions) {
      if (t.type === 'INCOME') income += Number(t.amount)
      else if (t.type === 'EXPENSE') expense += Number(t.amount)
    }

    result.push({ year, month, income, expense })
  }

  return result
}

export const getBudgetStatus = async (
  userId: string,
  year: number,
  month: number
): Promise<BudgetStatus[]> => {
  const start = new Date(year, month - 1, 1)
  const end = new Date(year, month, 1)

  const [budgets, transactions] = await Promise.all([
    prisma.budget.findMany({
      where: { userId, year, month },
      include: { category: true }
    }),
    prisma.transaction.findMany({
      where: { userId, type: 'EXPENSE', date: { gte: start, lt: end }, categoryId: { not: null } }
    })
  ])

  const spentMap = new Map<string, number>()
  for (const t of transactions) {
    if (!t.categoryId) continue
    spentMap.set(t.categoryId, (spentMap.get(t.categoryId) || 0) + Number(t.amount))
  }

  return budgets.map((b) => {
    const budgeted = Number(b.amount)
    const spent = spentMap.get(b.categoryId) || 0
    const percentage = budgeted > 0 ? Math.round((spent / budgeted) * 100) : 0
    const status: 'OK' | 'WARNING' | 'EXCEEDED' =
      percentage >= 100 ? 'EXCEEDED' : percentage >= 80 ? 'WARNING' : 'OK'

    return {
      categoryId: b.categoryId,
      categoryName: b.category.name,
      categoryIcon: b.category.icon,
      categoryColor: b.category.color,
      budgeted,
      spent,
      percentage,
      status
    }
  })
}
