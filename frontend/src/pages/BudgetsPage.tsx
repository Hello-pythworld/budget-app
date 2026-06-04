import { useState, useEffect } from 'react'
import { categoryAPI } from '../api/categoryAPI'
import { statisticsAPI, BudgetStatus } from '../api/statisticsAPI'
import { Category } from '../types'
import apiClient from '../api/authAPI'
import { ApiResponse } from '../types'

const fmt = (n: number) => Number(n).toLocaleString('ko-KR')

export default function BudgetsPage() {
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [budgets, setBudgets] = useState<BudgetStatus[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [editModal, setEditModal] = useState<{ categoryId: string; categoryName: string; budgetId?: string; current: number } | null>(null)
  const [inputAmount, setInputAmount] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    categoryAPI.getAll().then(cats => setCategories(cats.filter(c => c.type === 'EXPENSE')))
  }, [])

  useEffect(() => { loadBudgets() }, [year, month])

  const loadBudgets = async () => {
    setLoading(true)
    try {
      setBudgets(await statisticsAPI.getBudgetStatus(year, month))
    } finally {
      setLoading(false)
    }
  }

  const openModal = (categoryId: string, categoryName: string) => {
    const existing = budgets.find(b => b.categoryId === categoryId)
    setInputAmount(existing ? String(existing.budgeted) : '')
    setEditModal({ categoryId, categoryName, current: existing?.budgeted ?? 0 })
    setError('')
  }

  const saveBudget = async () => {
    const amount = Number(inputAmount)
    if (!amount || amount <= 0) { setError('올바른 금액을 입력하세요'); return }
    try {
      await apiClient.post<ApiResponse<any>>('/budgets', { categoryId: editModal!.categoryId, year, month, amount })
      setEditModal(null)
      loadBudgets()
    } catch (e: any) {
      setError(e.response?.data?.message || '저장에 실패했습니다')
    }
  }

  const deleteBudget = async (categoryId: string) => {
    const budget = budgets.find(b => b.categoryId === categoryId)
    if (!budget || !confirm('예산을 삭제하시겠습니까?')) return
    // find budget id from API
    const res = await apiClient.get<ApiResponse<any[]>>(`/budgets?year=${year}&month=${month}`)
    const budgetItem = res.data.data?.find((b: any) => b.categoryId === categoryId)
    if (budgetItem) {
      await apiClient.delete(`/budgets/${budgetItem.id}`)
      loadBudgets()
    }
  }

  const prevMonth = () => { if (month === 1) { setYear(y => y - 1); setMonth(12) } else setMonth(m => m - 1) }
  const nextMonth = () => { if (month === 12) { setYear(y => y + 1); setMonth(1) } else setMonth(m => m + 1) }

  const budgetedCategories = new Set(budgets.map(b => b.categoryId))
  const unbudgetedCategories = categories.filter(c => !budgetedCategories.has(c.id))

  return (
    <div className="p-4 md:p-8 max-w-3xl mx-auto">
      {/* 월 선택 */}
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">예산 설정</h1>
        <div className="flex items-center gap-3">
          <button onClick={prevMonth} className="p-1 text-gray-400 hover:text-gray-700">‹</button>
          <span className="text-sm font-medium text-gray-700 w-20 text-center">{year}년 {month}월</span>
          <button onClick={nextMonth} className="p-1 text-gray-400 hover:text-gray-700">›</button>
        </div>
      </div>

      {/* 설정된 예산 목록 */}
      <div className="space-y-4 mb-8">
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">설정된 예산</h2>
        {loading ? (
          <p className="text-gray-400 text-sm">불러오는 중...</p>
        ) : budgets.length === 0 ? (
          <p className="text-gray-400 text-sm py-4">설정된 예산이 없습니다</p>
        ) : (
          budgets.map(b => (
            <div key={b.categoryId} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{b.categoryIcon}</span>
                  <span className="font-medium text-gray-900 dark:text-white">{b.categoryName}</span>
                  {b.status === 'EXCEEDED' && (
                    <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-medium">초과</span>
                  )}
                  {b.status === 'WARNING' && (
                    <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full font-medium">주의</span>
                  )}
                </div>
                <div className="flex gap-3">
                  <button onClick={() => openModal(b.categoryId, b.categoryName)}
                    className="text-xs text-blue-600 hover:underline">수정</button>
                  <button onClick={() => deleteBudget(b.categoryId)}
                    className="text-xs text-red-400 hover:underline">삭제</button>
                </div>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2.5 mb-2">
                <div className={`h-2.5 rounded-full transition-all ${
                  b.status === 'EXCEEDED' ? 'bg-red-500' : b.status === 'WARNING' ? 'bg-yellow-400' : 'bg-blue-500'
                }`} style={{ width: `${Math.min(b.percentage, 100)}%` }} />
              </div>
              <div className="flex justify-between text-xs text-gray-400">
                <span>지출 {fmt(b.spent)}원</span>
                <span className={`font-medium ${b.percentage >= 100 ? 'text-red-500' : 'text-gray-600'}`}>
                  {b.percentage}% / 예산 {fmt(b.budgeted)}원
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* 예산 미설정 카테고리 */}
      {unbudgetedCategories.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">예산 추가</h2>
          <div className="grid grid-cols-2 gap-3">
            {unbudgetedCategories.map(c => (
              <button key={c.id} onClick={() => openModal(c.id, c.name)}
                className="flex items-center gap-3 bg-white border border-gray-200 rounded-xl p-4 hover:border-blue-400 hover:bg-blue-50 transition-colors text-left">
                <span className="text-xl">{c.icon}</span>
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{c.name}</p>
                  <p className="text-xs text-gray-400">예산 설정하기</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 예산 설정 모달 */}
      {editModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          onClick={() => setEditModal(null)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm mx-4 shadow-2xl"
            onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-gray-900 mb-4">
              {editModal.categoryName} 예산 설정
            </h3>
            {error && <p className="text-red-500 text-sm mb-3">{error}</p>}
            <p className="text-sm text-gray-500 mb-2">{year}년 {month}월 예산 금액 (원)</p>
            <input type="number" value={inputAmount} onChange={e => setInputAmount(e.target.value)}
              placeholder="0" min={1} autoFocus
              className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4" />
            <div className="flex gap-3">
              <button onClick={() => setEditModal(null)}
                className="flex-1 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
                취소
              </button>
              <button onClick={saveBudget}
                className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
                저장
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
