import { useState, useEffect } from 'react'
import { goalsAPI, SavingsGoal } from '../api/goalsAPI'

const fmt = (n: number) => Number(n).toLocaleString('ko-KR')
const COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4']
const ICONS = ['🎯', '✈️', '🏠', '🚗', '💻', '📱', '🎓', '💍', '🏖️', '🎸', '💪', '🐶']

const defaultForm = { name: '', targetAmount: '', currentAmount: '0', deadline: '', color: '#3b82f6', icon: '🎯' }

export default function GoalsPage() {
  const [goals, setGoals] = useState<SavingsGoal[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editTarget, setEditTarget] = useState<SavingsGoal | null>(null)
  const [form, setForm] = useState({ ...defaultForm })
  const [depositModal, setDepositModal] = useState<SavingsGoal | null>(null)
  const [depositAmount, setDepositAmount] = useState('')
  const [error, setError] = useState('')

  useEffect(() => { goalsAPI.getAll().then(setGoals).finally(() => setLoading(false)) }, [])
  const load = () => goalsAPI.getAll().then(setGoals)

  const openCreate = () => { setForm({ ...defaultForm }); setEditTarget(null); setError(''); setShowModal(true) }
  const openEdit = (g: SavingsGoal) => {
    setForm({ name: g.name, targetAmount: String(g.targetAmount), currentAmount: String(g.currentAmount), deadline: g.deadline ?? '', color: g.color, icon: g.icon })
    setEditTarget(g); setError(''); setShowModal(true)
  }

  const handleSave = async () => {
    if (!form.name || !form.targetAmount) { setError('목표명과 목표금액은 필수입니다'); return }
    try {
      const data = { ...form, targetAmount: Number(form.targetAmount), currentAmount: Number(form.currentAmount), deadline: form.deadline || undefined }
      if (editTarget) await goalsAPI.update(editTarget.id, data)
      else await goalsAPI.create(data)
      setShowModal(false); load()
    } catch (e: any) { setError(e.response?.data?.message || '처리 실패') }
  }

  const handleDeposit = async () => {
    if (!depositModal) return
    const amount = Number(depositAmount)
    if (!amount || amount <= 0) return
    await goalsAPI.update(depositModal.id, { currentAmount: Number(depositModal.currentAmount) + amount })
    setDepositModal(null); setDepositAmount(''); load()
  }

  const handleDelete = async (id: string) => {
    if (!confirm('삭제하시겠습니까?')) return
    await goalsAPI.delete(id); load()
  }

  const dDay = (deadline: string | null) => {
    if (!deadline) return null
    const diff = Math.ceil((new Date(deadline).getTime() - Date.now()) / 86400000)
    if (diff < 0) return <span className="text-xs text-red-400">D+{Math.abs(diff)}</span>
    if (diff === 0) return <span className="text-xs text-red-500 font-bold">D-Day</span>
    return <span className="text-xs text-gray-400">D-{diff}</span>
  }

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">목표 저축</h1>
          <p className="text-sm text-gray-500 mt-1">저축 목표를 설정하고 달성률을 확인하세요</p>
        </div>
        <button onClick={openCreate} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">+ 목표 추가</button>
      </div>

      {loading ? <p className="text-gray-400 text-center py-12">불러오는 중...</p>
      : goals.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-4xl mb-3">🎯</p>
          <p>등록된 저축 목표가 없습니다</p>
          <button onClick={openCreate} className="mt-4 text-blue-600 text-sm hover:underline">첫 목표 만들기</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {goals.map(g => (
            <div key={g.id} className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-5">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full flex items-center justify-center text-2xl"
                    style={{ backgroundColor: g.color + '20' }}>{g.icon}</div>
                  <div>
                    <p className="font-bold text-gray-900 dark:text-white">{g.name}</p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      {g.deadline && dDay(g.deadline)}
                      {g.deadline && <span className="text-xs text-gray-400">{g.deadline}</span>}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => openEdit(g)} className="text-xs text-gray-400 hover:text-blue-600">수정</button>
                  <button onClick={() => handleDelete(g.id)} className="text-xs text-gray-400 hover:text-red-500">삭제</button>
                </div>
              </div>

              {/* 달성률 */}
              <div className="mb-3">
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-semibold text-gray-700 dark:text-gray-300">{fmt(Number(g.currentAmount))}원</span>
                  <span className="text-gray-400">{fmt(Number(g.targetAmount))}원</span>
                </div>
                <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-3">
                  <div className="h-3 rounded-full transition-all" style={{ width: `${Math.min(g.percentage, 100)}%`, backgroundColor: g.color }} />
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-xs font-semibold" style={{ color: g.color }}>
                    {g.percentage >= 100 ? '🎉 달성!' : `${g.percentage}%`}
                  </span>
                  <span className="text-xs text-gray-400">
                    {fmt(Math.max(0, Number(g.targetAmount) - Number(g.currentAmount)))}원 남음
                  </span>
                </div>
              </div>

              <button onClick={() => { setDepositModal(g); setDepositAmount('') }}
                className="w-full py-2 text-sm font-medium rounded-lg border-2 transition-colors hover:opacity-80"
                style={{ borderColor: g.color, color: g.color }}>
                + 저축하기
              </button>
            </div>
          ))}
        </div>
      )}

      {/* 목표 생성/수정 모달 */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowModal(false)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-md mx-4 shadow-2xl" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-5">{editTarget ? '목표 수정' : '목표 추가'}</h2>
            {error && <p className="text-red-500 text-sm mb-3 bg-red-50 p-2 rounded-lg">{error}</p>}

            <div className="space-y-3">
              <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                placeholder="목표명 (예: 유럽 여행)"
                className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <input type="number" value={form.targetAmount} onChange={e => setForm(f => ({ ...f, targetAmount: e.target.value }))}
                placeholder="목표 금액 (원)"
                className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <input type="number" value={form.currentAmount} onChange={e => setForm(f => ({ ...f, currentAmount: e.target.value }))}
                placeholder="현재 저축액 (원)"
                className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <div>
                <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">마감일 (선택)</label>
                <input type="date" value={form.deadline} onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))}
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>

              {/* 아이콘 선택 */}
              <div>
                <label className="block text-sm text-gray-600 dark:text-gray-400 mb-2">아이콘</label>
                <div className="flex flex-wrap gap-2">
                  {ICONS.map(icon => (
                    <button key={icon} type="button" onClick={() => setForm(f => ({ ...f, icon }))}
                      className={`w-9 h-9 rounded-lg text-xl flex items-center justify-center ${form.icon === icon ? 'bg-blue-100 ring-2 ring-blue-400' : 'bg-gray-100 dark:bg-gray-700 hover:bg-gray-200'}`}>
                      {icon}
                    </button>
                  ))}
                </div>
              </div>

              {/* 색상 선택 */}
              <div>
                <label className="block text-sm text-gray-600 dark:text-gray-400 mb-2">색상</label>
                <div className="flex gap-2 flex-wrap">
                  {COLORS.map(c => (
                    <button key={c} type="button" onClick={() => setForm(f => ({ ...f, color: c }))}
                      className={`w-8 h-8 rounded-full transition-all ${form.color === c ? 'ring-2 ring-offset-2 ring-gray-400 scale-110' : ''}`}
                      style={{ backgroundColor: c }} />
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-5">
              <button onClick={() => setShowModal(false)}
                className="flex-1 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-600 dark:text-gray-400">취소</button>
              <button onClick={handleSave}
                className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
                {editTarget ? '수정' : '추가'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 저축하기 모달 */}
      {depositModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setDepositModal(null)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-sm mx-4 shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">{depositModal.icon} {depositModal.name}</h3>
            <p className="text-sm text-gray-400 mb-4">현재 {fmt(Number(depositModal.currentAmount))}원 저축됨</p>
            <input type="number" value={depositAmount} onChange={e => setDepositAmount(e.target.value)}
              placeholder="추가 저축 금액 (원)" autoFocus
              className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2.5 text-sm dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4" />
            <div className="flex gap-3">
              <button onClick={() => setDepositModal(null)}
                className="flex-1 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-600 dark:text-gray-400">취소</button>
              <button onClick={handleDeposit}
                className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">저축</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
