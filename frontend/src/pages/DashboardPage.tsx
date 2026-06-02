import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { statisticsAPI, MonthlySummary, BudgetStatus } from '../api/statisticsAPI'
import { transactionAPI } from '../api/transactionAPI'
import { Transaction } from '../types'

const fmt = (n: number) => n.toLocaleString('ko-KR')

const typeLabel: Record<string, string> = {
  INCOME: '수입',
  EXPENSE: '지출',
  TRANSFER: '이체'
}

const typeColor: Record<string, string> = {
  INCOME: 'text-blue-600',
  EXPENSE: 'text-red-500',
  TRANSFER: 'text-gray-600'
}

export const DashboardPage = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1

  const [summary, setSummary] = useState<MonthlySummary | null>(null)
  const [recentTx, setRecentTx] = useState<Transaction[]>([])
  const [budgets, setBudgets] = useState<BudgetStatus[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const [s, tx, b] = await Promise.all([
          statisticsAPI.getMonthlySummary(year, month),
          transactionAPI.getAll({ limit: 5 }),
          statisticsAPI.getBudgetStatus(year, month)
        ])
        setSummary(s)
        setRecentTx(tx.data)
        setBudgets(b)
      } catch (e) {
        console.error(e)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-gray-400">불러오는 중...</p>
      </div>
    )
  }

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto">
      {/* 헤더 */}
      <div className="flex items-center justify-between mb-6 md:mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">대시보드</h1>
          <p className="text-sm text-gray-500 mt-1">
            {year}년 {month}월
          </p>
        </div>
        <Link
          to="/transactions/new"
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          + 거래 추가
        </Link>
      </div>

      {/* 요약 카드 3개 */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4 mb-6 md:mb-8">
        <div className="bg-white rounded-xl p-5 border border-gray-200">
          <p className="text-xs text-gray-500 mb-1">이번 달 수입</p>
          <p className="text-2xl font-bold text-blue-600">{fmt(summary?.income ?? 0)}원</p>
        </div>
        <div className="bg-white rounded-xl p-5 border border-gray-200">
          <p className="text-xs text-gray-500 mb-1">이번 달 지출</p>
          <p className="text-2xl font-bold text-red-500">{fmt(summary?.expense ?? 0)}원</p>
        </div>
        <div className="bg-white rounded-xl p-5 border border-gray-200">
          <p className="text-xs text-gray-500 mb-1">잔액</p>
          <p className={`text-2xl font-bold ${(summary?.balance ?? 0) >= 0 ? 'text-gray-900' : 'text-red-500'}`}>
            {fmt(summary?.balance ?? 0)}원
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
        {/* 최근 거래 5건 */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">최근 거래</h2>
            <Link to="/transactions" className="text-xs text-blue-600 hover:underline">
              전체 보기
            </Link>
          </div>
          {recentTx.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">거래 내역이 없습니다</p>
          ) : (
            <ul className="space-y-3">
              {recentTx.map((tx) => (
                <li key={tx.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-lg">{(tx as any).categoryIcon ?? '💳'}</span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-800 truncate">
                        {tx.description || typeLabel[tx.type]}
                      </p>
                      <p className="text-xs text-gray-400">
                        {new Date(tx.date).toLocaleDateString('ko-KR')}
                      </p>
                    </div>
                  </div>
                  <span className={`text-sm font-semibold ${typeColor[tx.type]}`}>
                    {tx.type === 'INCOME' ? '+' : tx.type === 'EXPENSE' ? '-' : ''}
                    {fmt(tx.amount)}원
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* 예산 현황 */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">예산 현황</h2>
            <Link to="/budgets" className="text-xs text-blue-600 hover:underline">
              예산 설정
            </Link>
          </div>
          {budgets.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">설정된 예산이 없습니다</p>
          ) : (
            <ul className="space-y-4">
              {budgets.map((b) => (
                <li key={b.categoryId}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-gray-700">
                      {b.categoryIcon} {b.categoryName}
                    </span>
                    <span
                      className={`text-xs font-medium ${
                        b.status === 'EXCEEDED'
                          ? 'text-red-600'
                          : b.status === 'WARNING'
                          ? 'text-yellow-600'
                          : 'text-gray-500'
                      }`}
                    >
                      {b.percentage}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full transition-all ${
                        b.status === 'EXCEEDED'
                          ? 'bg-red-500'
                          : b.status === 'WARNING'
                          ? 'bg-yellow-400'
                          : 'bg-blue-500'
                      }`}
                      style={{ width: `${Math.min(b.percentage, 100)}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    {fmt(b.spent)}원 / {fmt(b.budgeted)}원
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}

export default DashboardPage
