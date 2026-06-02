import { useState, useEffect } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts'
import { statisticsAPI, MonthlySummary, CategoryExpense, MonthlyTrend, BudgetStatus } from '../api/statisticsAPI'

const fmt = (n: number) => Number(n).toLocaleString('ko-KR')

export default function StatisticsPage() {
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)

  const [summary, setSummary] = useState<MonthlySummary | null>(null)
  const [categoryExpenses, setCategoryExpenses] = useState<CategoryExpense[]>([])
  const [trend, setTrend] = useState<MonthlyTrend[]>([])
  const [budgetStatus, setBudgetStatus] = useState<BudgetStatus[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [year, month])

  const load = async () => {
    setLoading(true)
    try {
      const [s, c, t, b] = await Promise.all([
        statisticsAPI.getMonthlySummary(year, month),
        statisticsAPI.getCategoryExpenses(year, month),
        statisticsAPI.getMonthlyTrend(6),
        statisticsAPI.getBudgetStatus(year, month)
      ])
      setSummary(s)
      setCategoryExpenses(c)
      setTrend(t)
      setBudgetStatus(b)
    } finally {
      setLoading(false)
    }
  }

  const prevMonth = () => { if (month === 1) { setYear(y => y - 1); setMonth(12) } else setMonth(m => m - 1) }
  const nextMonth = () => { if (month === 12) { setYear(y => y + 1); setMonth(1) } else setMonth(m => m + 1) }

  const trendData = trend.map(t => ({
    name: `${t.month}월`,
    수입: Number(t.income),
    지출: Number(t.expense)
  }))

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto">
      {/* 헤더 */}
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-gray-900">통계</h1>
        <div className="flex items-center gap-3">
          <button onClick={prevMonth} className="p-1 text-gray-400 hover:text-gray-700">‹</button>
          <span className="text-sm font-medium text-gray-700 w-20 text-center">{year}년 {month}월</span>
          <button onClick={nextMonth} className="p-1 text-gray-400 hover:text-gray-700">›</button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-gray-400">불러오는 중...</div>
      ) : (
        <div className="space-y-6">
          {/* 월 요약 카드 */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4">
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <p className="text-xs text-gray-500 mb-1">수입</p>
              <p className="text-2xl font-bold text-blue-600">{fmt(summary?.income ?? 0)}원</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <p className="text-xs text-gray-500 mb-1">지출</p>
              <p className="text-2xl font-bold text-red-500">{fmt(summary?.expense ?? 0)}원</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <p className="text-xs text-gray-500 mb-1">잔액</p>
              <p className={`text-2xl font-bold ${(summary?.balance ?? 0) >= 0 ? 'text-gray-900' : 'text-red-500'}`}>
                {fmt(summary?.balance ?? 0)}원
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
            {/* 카테고리별 지출 도넛 차트 */}
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h2 className="font-semibold text-gray-900 mb-4">카테고리별 지출</h2>
              {categoryExpenses.length === 0 ? (
                <p className="text-gray-400 text-sm text-center py-10">지출 데이터가 없습니다</p>
              ) : (
                <>
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie data={categoryExpenses} dataKey="amount" nameKey="categoryName"
                        cx="50%" cy="50%" outerRadius={80} innerRadius={40}>
                        {categoryExpenses.map((entry, index) => (
                          <Cell key={index} fill={entry.categoryColor} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v: number) => `${fmt(v)}원`} />
                      <Legend formatter={(value) => <span className="text-xs">{value}</span>} />
                    </PieChart>
                  </ResponsiveContainer>
                  <ul className="space-y-2 mt-2">
                    {categoryExpenses.map(c => (
                      <li key={c.categoryId} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.categoryColor }} />
                          <span className="text-gray-600">{c.categoryIcon} {c.categoryName}</span>
                        </div>
                        <span className="font-medium text-gray-800">{fmt(c.amount)}원 ({c.percentage}%)</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>

            {/* 예산 현황 */}
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h2 className="font-semibold text-gray-900 mb-4">예산 현황</h2>
              {budgetStatus.length === 0 ? (
                <p className="text-gray-400 text-sm text-center py-10">예산이 설정되지 않았습니다</p>
              ) : (
                <ul className="space-y-4">
                  {budgetStatus.map(b => (
                    <li key={b.categoryId}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-700">{b.categoryIcon} {b.categoryName}</span>
                        <span className={`font-medium text-xs ${
                          b.status === 'EXCEEDED' ? 'text-red-600' : b.status === 'WARNING' ? 'text-yellow-600' : 'text-gray-500'
                        }`}>{b.percentage}%</span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-2">
                        <div className={`h-2 rounded-full ${
                          b.status === 'EXCEEDED' ? 'bg-red-500' : b.status === 'WARNING' ? 'bg-yellow-400' : 'bg-blue-500'
                        }`} style={{ width: `${Math.min(b.percentage, 100)}%` }} />
                      </div>
                      <p className="text-xs text-gray-400 mt-1">{fmt(b.spent)}원 / {fmt(b.budgeted)}원</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* 6개월 수입/지출 바 차트 */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="font-semibold text-gray-900 mb-4">월별 수입 · 지출 추이 (6개월)</h2>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={trendData} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={v => `${(v / 10000).toFixed(0)}만`} />
                <Tooltip formatter={(v: number) => `${fmt(v)}원`} />
                <Legend />
                <Bar dataKey="수입" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="지출" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  )
}
