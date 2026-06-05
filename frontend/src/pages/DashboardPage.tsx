import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { statisticsAPI, MonthlySummary, BudgetStatus } from '../api/statisticsAPI'
import { transactionAPI } from '../api/transactionAPI'
import { Transaction } from '../types'
import { DashboardSkeleton } from '../components/ui/Skeleton'

const fmt = (n: number) => n.toLocaleString('ko-KR')
const typeLabel: Record<string, string> = { INCOME: '수입', EXPENSE: '지출', TRANSFER: '이체' }
const typeColor: Record<string, string> = { INCOME: 'text-blue-600', EXPENSE: 'text-red-500', TRANSFER: 'text-gray-600' }
const DAYS = ['일', '월', '화', '수', '목', '금', '토']

// 날짜별 거래 집계
interface DayData {
  income: number
  expense: number
  transactions: Transaction[]
}

export const DashboardPage = () => {
  const now = new Date()
  const [calYear, setCalYear] = useState(now.getFullYear())
  const [calMonth, setCalMonth] = useState(now.getMonth() + 1)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)

  const year = now.getFullYear()
  const month = now.getMonth() + 1

  const [summary, setSummary] = useState<MonthlySummary | null>(null)
  const [recentTx, setRecentTx] = useState<Transaction[]>([])
  const [budgets, setBudgets] = useState<BudgetStatus[]>([])
  const [calTx, setCalTx] = useState<Transaction[]>([])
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

  // 캘린더 월 변경 시 거래 로드
  useEffect(() => {
    const startDate = `${calYear}-${String(calMonth).padStart(2, '0')}-01`
    const lastDay = new Date(calYear, calMonth, 0).getDate()
    const endDate = `${calYear}-${String(calMonth).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`
    transactionAPI.getAll({ startDate, endDate, limit: 200 }).then(r => setCalTx(r.data)).catch(() => {})
  }, [calYear, calMonth])

  // 날짜별 데이터 집계
  const dayMap: Record<string, DayData> = {}
  calTx.forEach(tx => {
    const d = tx.date.split('T')[0]
    if (!dayMap[d]) dayMap[d] = { income: 0, expense: 0, transactions: [] }
    if (tx.type === 'INCOME') dayMap[d].income += Number(tx.amount)
    else if (tx.type === 'EXPENSE') dayMap[d].expense += Number(tx.amount)
    dayMap[d].transactions.push(tx)
  })

  // 달력 날짜 계산
  const firstDay = new Date(calYear, calMonth - 1, 1).getDay()
  const lastDate = new Date(calYear, calMonth, 0).getDate()
  const cells: (number | null)[] = [...Array(firstDay).fill(null), ...Array.from({ length: lastDate }, (_, i) => i + 1)]

  const prevMonth = () => { if (calMonth === 1) { setCalYear(y => y - 1); setCalMonth(12) } else setCalMonth(m => m - 1); setSelectedDate(null) }
  const nextMonth = () => { if (calMonth === 12) { setCalYear(y => y + 1); setCalMonth(1) } else setCalMonth(m => m + 1); setSelectedDate(null) }

  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

  const selectedTx = selectedDate ? (dayMap[selectedDate]?.transactions ?? []) : []

  if (loading) return <DashboardSkeleton />

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto">
      {/* 헤더 */}
      <div className="flex items-center justify-between mb-6 md:mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">대시보드</h1>
          <p className="text-sm text-gray-500 mt-1">{year}년 {month}월</p>
        </div>
        <Link to="/transactions/new"
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
          + 거래 추가
        </Link>
      </div>

      {/* 예산 초과 배너 */}
      {budgets.some(b => b.status === 'EXCEEDED') && (
        <div className="mb-5 p-4 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-700 rounded-xl flex items-start gap-3">
          <span className="text-xl shrink-0">🚨</span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-red-700 dark:text-red-400 mb-1">예산 초과!</p>
            <p className="text-xs text-red-600 dark:text-red-400">
              {budgets.filter(b => b.status === 'EXCEEDED').map(b => b.categoryName).join(', ')} 카테고리의 예산이 초과되었습니다.
            </p>
          </div>
          <Link to="/budgets" className="text-xs text-red-600 dark:text-red-400 font-medium hover:underline shrink-0">
            예산 보기
          </Link>
        </div>
      )}

      {/* 예산 경고 배너 */}
      {!budgets.some(b => b.status === 'EXCEEDED') && budgets.some(b => b.status === 'WARNING') && (
        <div className="mb-5 p-4 bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-700 rounded-xl flex items-start gap-3">
          <span className="text-xl shrink-0">⚠️</span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-yellow-700 dark:text-yellow-400 mb-1">예산 주의</p>
            <p className="text-xs text-yellow-600 dark:text-yellow-400">
              {budgets.filter(b => b.status === 'WARNING').map(b => `${b.categoryName} (${b.percentage}%)`).join(', ')} 예산의 80% 이상 사용했습니다.
            </p>
          </div>
          <Link to="/budgets" className="text-xs text-yellow-600 dark:text-yellow-400 font-medium hover:underline shrink-0">
            예산 보기
          </Link>
        </div>
      )}

      {/* 요약 카드 */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4 mb-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-200 dark:border-gray-700">
          <p className="text-xs text-gray-500 mb-1">이번 달 수입</p>
          <p className="text-2xl font-bold text-blue-600">{fmt(summary?.income ?? 0)}원</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-200 dark:border-gray-700">
          <p className="text-xs text-gray-500 mb-1">이번 달 지출</p>
          <p className="text-2xl font-bold text-red-500">{fmt(summary?.expense ?? 0)}원</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-200 dark:border-gray-700">
          <p className="text-xs text-gray-500 mb-1">잔액</p>
          <p className={`text-2xl font-bold ${(summary?.balance ?? 0) >= 0 ? 'text-gray-900' : 'text-red-500'}`}>
            {fmt(summary?.balance ?? 0)}원
          </p>
        </div>
      </div>

      {/* 최근 거래 + 예산 현황 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900 dark:text-white">최근 거래</h2>
            <Link to="/transactions" className="text-xs text-blue-600 hover:underline">전체 보기</Link>
          </div>
          {recentTx.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">거래 내역이 없습니다</p>
          ) : (
            <ul className="space-y-3">
              {recentTx.map(tx => (
                <li key={tx.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-lg">{(tx as any).categoryIcon ?? '💳'}</span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-800 truncate">{tx.description || typeLabel[tx.type]}</p>
                      <p className="text-xs text-gray-400">{new Date(tx.date).toLocaleDateString('ko-KR')}</p>
                    </div>
                  </div>
                  <span className={`text-sm font-semibold ${typeColor[tx.type]}`}>
                    {tx.type === 'INCOME' ? '+' : tx.type === 'EXPENSE' ? '-' : ''}{fmt(tx.amount)}원
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900 dark:text-white">예산 현황</h2>
            <Link to="/budgets" className="text-xs text-blue-600 hover:underline">예산 설정</Link>
          </div>
          {budgets.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">설정된 예산이 없습니다</p>
          ) : (
            <ul className="space-y-4">
              {budgets.map(b => (
                <li key={b.categoryId}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-gray-700">{b.categoryIcon} {b.categoryName}</span>
                    <span className={`text-xs font-medium ${b.status === 'EXCEEDED' ? 'text-red-600' : b.status === 'WARNING' ? 'text-yellow-600' : 'text-gray-500'}`}>
                      {b.percentage}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2">
                    <div className={`h-2 rounded-full transition-all ${b.status === 'EXCEEDED' ? 'bg-red-500' : b.status === 'WARNING' ? 'bg-yellow-400' : 'bg-blue-500'}`}
                      style={{ width: `${Math.min(b.percentage, 100)}%` }} />
                  </div>
                  <p className="text-xs text-gray-400 mt-1">{fmt(b.spent)}원 / {fmt(b.budgeted)}원</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* 캘린더 */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
        {/* 캘린더 헤더 */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-900 dark:text-white">거래 캘린더</h2>
          <div className="flex items-center gap-3">
            <button onClick={prevMonth} className="p-1 text-gray-400 hover:text-gray-700 text-lg">‹</button>
            <span className="text-sm font-medium text-gray-700 w-24 text-center">{calYear}년 {calMonth}월</span>
            <button onClick={nextMonth} className="p-1 text-gray-400 hover:text-gray-700 text-lg">›</button>
          </div>
        </div>

        {/* 요일 헤더 */}
        <div className="grid grid-cols-7 mb-1">
          {DAYS.map((d, i) => (
            <div key={d} className={`text-center text-xs font-medium py-1 ${i === 0 ? 'text-red-400' : i === 6 ? 'text-blue-400' : 'text-gray-400'}`}>
              {d}
            </div>
          ))}
        </div>

        {/* 날짜 그리드 */}
        <div className="grid grid-cols-7 gap-px bg-gray-100 rounded-lg overflow-hidden">
          {cells.map((date, idx) => {
            if (!date) return <div key={idx} className="bg-white h-16 md:h-20" />
            const dateStr = `${calYear}-${String(calMonth).padStart(2, '0')}-${String(date).padStart(2, '0')}`
            const data = dayMap[dateStr]
            const isToday = dateStr === todayStr
            const isSelected = dateStr === selectedDate
            const dayOfWeek = (idx) % 7

            return (
              <button key={dateStr} onClick={() => setSelectedDate(isSelected ? null : dateStr)}
                className={`bg-white h-16 md:h-20 p-1 flex flex-col items-center hover:bg-blue-50 transition-colors ${isSelected ? 'bg-blue-50 ring-2 ring-inset ring-blue-400' : ''}`}>
                <span className={`text-xs font-medium w-6 h-6 flex items-center justify-center rounded-full mb-0.5
                  ${isToday ? 'bg-blue-600 text-white' : dayOfWeek === 0 ? 'text-red-400' : dayOfWeek === 6 ? 'text-blue-400' : 'text-gray-700'}`}>
                  {date}
                </span>
                {data?.income ? (
                  <span className="text-blue-500 text-xs leading-tight hidden sm:block">
                    +{data.income >= 10000 ? `${Math.round(data.income / 10000)}만` : fmt(data.income)}
                  </span>
                ) : null}
                {data?.expense ? (
                  <span className="text-red-400 text-xs leading-tight hidden sm:block">
                    -{data.expense >= 10000 ? `${Math.round(data.expense / 10000)}만` : fmt(data.expense)}
                  </span>
                ) : null}
                {/* 모바일: 점으로 표시 */}
                {data && (
                  <div className="flex gap-0.5 sm:hidden mt-0.5">
                    {data.income > 0 && <span className="w-1 h-1 rounded-full bg-blue-500" />}
                    {data.expense > 0 && <span className="w-1 h-1 rounded-full bg-red-400" />}
                  </div>
                )}
              </button>
            )
          })}
        </div>

        {/* 선택된 날짜 거래 목록 */}
        {selectedDate && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <p className="text-sm font-semibold text-gray-700 mb-3">
              {new Date(selectedDate + 'T00:00:00').toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' })} 거래
            </p>
            {selectedTx.length === 0 ? (
              <p className="text-sm text-gray-400 py-2">거래 내역이 없습니다</p>
            ) : (
              <ul className="space-y-2">
                {selectedTx.map(tx => (
                  <li key={tx.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{(tx as any).categoryIcon ?? '💳'}</span>
                      <div>
                        <p className="text-sm font-medium text-gray-800">{tx.description || typeLabel[tx.type]}</p>
                        <p className="text-xs text-gray-400">{(tx as any).categoryName ?? typeLabel[tx.type]}</p>
                      </div>
                    </div>
                    <span className={`text-sm font-bold ${typeColor[tx.type]}`}>
                      {tx.type === 'INCOME' ? '+' : tx.type === 'EXPENSE' ? '-' : ''}{fmt(tx.amount)}원
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default DashboardPage
