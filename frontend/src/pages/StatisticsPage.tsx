import { useState, useEffect } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts'
import { statisticsAPI, MonthlySummary, CategoryExpense, MonthlyTrend, BudgetStatus } from '../api/statisticsAPI'
import { aiAPI, AiAnalysis } from '../api/aiAPI'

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

  const [aiResult, setAiResult] = useState<AiAnalysis | null>(null)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState('')
  const [aiMonths, setAiMonths] = useState(3)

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

  const analyzeAi = async () => {
    setAiLoading(true)
    setAiError('')
    setAiResult(null)
    try {
      const result = await aiAPI.analyze(aiMonths)
      setAiResult(result)
    } catch (e: any) {
      setAiError(e.response?.data?.message || 'AI 분석에 실패했습니다')
    } finally {
      setAiLoading(false)
    }
  }

  const trendData = trend.map(t => ({
    name: `${t.month}월`,
    수입: Number(t.income),
    지출: Number(t.expense)
  }))

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto">
      {/* 헤더 */}
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">통계</h1>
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
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
              <p className="text-xs text-gray-500 mb-1">수입</p>
              <p className="text-2xl font-bold text-blue-600">{fmt(summary?.income ?? 0)}원</p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
              <p className="text-xs text-gray-500 mb-1">지출</p>
              <p className="text-2xl font-bold text-red-500">{fmt(summary?.expense ?? 0)}원</p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
              <p className="text-xs text-gray-500 mb-1">잔액</p>
              <p className={`text-2xl font-bold ${(summary?.balance ?? 0) >= 0 ? 'text-gray-900' : 'text-red-500'}`}>
                {fmt(summary?.balance ?? 0)}원
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
            {/* 카테고리별 지출 도넛 차트 */}
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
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
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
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
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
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

          {/* AI 지출 습관 분석 */}
          <div className="bg-gradient-to-br from-indigo-50 to-blue-50 rounded-xl border border-indigo-200 p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="font-bold text-gray-900 text-lg flex items-center gap-2">
                  🤖 AI 지출 습관 분석
                </h2>
                <p className="text-sm text-gray-500 mt-0.5">Claude AI가 지출 패턴을 분석하고 절약 팁을 제안합니다</p>
              </div>
              <div className="flex items-center gap-2">
                <select value={aiMonths} onChange={e => setAiMonths(Number(e.target.value))}
                  className="text-sm border border-indigo-200 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400">
                  <option value={1}>최근 1개월</option>
                  <option value={3}>최근 3개월</option>
                  <option value={6}>최근 6개월</option>
                </select>
                <button onClick={analyzeAi} disabled={aiLoading}
                  className="px-4 py-1.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-60 transition-colors flex items-center gap-2">
                  {aiLoading ? (
                    <><span className="animate-spin">⟳</span> 분석 중...</>
                  ) : '✨ 분석하기'}
                </button>
              </div>
            </div>

            {aiError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">{aiError}</div>
            )}

            {aiLoading && (
              <div className="py-10 text-center text-indigo-400">
                <div className="text-3xl mb-2 animate-pulse">🤖</div>
                <p className="text-sm">AI가 지출 데이터를 분석하고 있습니다...</p>
              </div>
            )}

            {aiResult && !aiLoading && (
              <div className="space-y-4">
                {/* 재정 건강 점수 */}
                <div className="bg-white rounded-xl p-4 flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold text-white shrink-0"
                    style={{ backgroundColor: aiResult.score >= 80 ? '#22c55e' : aiResult.score >= 60 ? '#f59e0b' : '#ef4444' }}>
                    {aiResult.score}
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-0.5">재정 건강 점수</p>
                    <div className="w-40 bg-gray-100 rounded-full h-2 mb-1">
                      <div className="h-2 rounded-full transition-all"
                        style={{
                          width: `${aiResult.score}%`,
                          backgroundColor: aiResult.score >= 80 ? '#22c55e' : aiResult.score >= 60 ? '#f59e0b' : '#ef4444'
                        }} />
                    </div>
                    <p className="text-sm text-gray-600">{aiResult.summary}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* 주의 사항 */}
                  {aiResult.warnings?.length > 0 && (
                    <div className="bg-white rounded-xl p-4">
                      <h3 className="text-sm font-semibold text-red-600 mb-2 flex items-center gap-1">⚠️ 주의할 지출 습관</h3>
                      <ul className="space-y-1.5">
                        {aiResult.warnings.map((w, i) => (
                          <li key={i} className="text-sm text-gray-700 flex items-start gap-2">
                            <span className="text-red-400 shrink-0">•</span>{w}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* 절약 팁 */}
                  {aiResult.tips?.length > 0 && (
                    <div className="bg-white rounded-xl p-4">
                      <h3 className="text-sm font-semibold text-blue-600 mb-2 flex items-center gap-1">💡 절약 팁</h3>
                      <ul className="space-y-1.5">
                        {aiResult.tips.map((t, i) => (
                          <li key={i} className="text-sm text-gray-700 flex items-start gap-2">
                            <span className="text-blue-400 shrink-0">•</span>{t}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* 칭찬 */}
                {aiResult.praise && (
                  <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-start gap-2">
                    <span className="text-xl shrink-0">🎉</span>
                    <p className="text-sm text-green-800">{aiResult.praise}</p>
                  </div>
                )}
              </div>
            )}

            {!aiResult && !aiLoading && !aiError && (
              <div className="py-8 text-center text-gray-400">
                <p className="text-sm">분석하기 버튼을 눌러 AI 지출 분석을 시작하세요</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
