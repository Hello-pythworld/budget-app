import { useState, useEffect } from 'react'
import { recurringAPI, RecurringTransaction } from '../api/recurringAPI'
import { accountAPI } from '../api/accountAPI'
import { categoryAPI } from '../api/categoryAPI'
import { Account, Category } from '../types'

const fmt = (n: number) => Number(n).toLocaleString('ko-KR')
const freqLabel: Record<string, string> = { DAILY: '매일', WEEKLY: '매주', MONTHLY: '매월', YEARLY: '매년' }
const freqOptions = [
  { value: 'DAILY', label: '매일' },
  { value: 'WEEKLY', label: '매주' },
  { value: 'MONTHLY', label: '매월' },
  { value: 'YEARLY', label: '매년' }
]

const defaultForm = { type: 'EXPENSE', amount: '', description: '', frequency: 'MONTHLY', dayOfMonth: 1, accountId: '', categoryId: '' }

export default function RecurringPage() {
  const [list, setList] = useState<RecurringTransaction[]>([])
  const [accounts, setAccounts] = useState<Account[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editTarget, setEditTarget] = useState<RecurringTransaction | null>(null)
  const [form, setForm] = useState({ ...defaultForm })
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([recurringAPI.getAll(), accountAPI.getAll(), categoryAPI.getAll()])
      .then(([r, a, c]) => { setList(r); setAccounts(a); setCategories(c) })
      .finally(() => setLoading(false))
  }, [])

  const load = () => recurringAPI.getAll().then(setList)

  const openCreate = () => {
    setForm({ ...defaultForm })
    setEditTarget(null)
    setError('')
    setShowModal(true)
  }

  const openEdit = (item: RecurringTransaction) => {
    setForm({
      type: item.type,
      amount: String(item.amount),
      description: item.description ?? '',
      frequency: item.frequency,
      dayOfMonth: item.dayOfMonth,
      accountId: item.accountId,
      categoryId: item.categoryId ?? ''
    })
    setEditTarget(item)
    setError('')
    setShowModal(true)
  }

  const handleSave = async () => {
    if (!form.amount || !form.accountId) { setError('금액과 계좌는 필수입니다'); return }
    try {
      const data = { ...form, amount: Number(form.amount), categoryId: form.categoryId || undefined }
      if (editTarget) await recurringAPI.update(editTarget.id, data)
      else await recurringAPI.create(data)
      setShowModal(false)
      load()
    } catch (e: any) {
      setError(e.response?.data?.message || '처리에 실패했습니다')
    }
  }

  const handleToggle = async (item: RecurringTransaction) => {
    await recurringAPI.update(item.id, { isActive: !item.isActive })
    load()
  }

  const handleDelete = async (id: string) => {
    if (!confirm('삭제하시겠습니까?')) return
    await recurringAPI.delete(id)
    load()
  }

  const filteredCategories = categories.filter(c => c.type === form.type)

  return (
    <div className="p-4 md:p-8 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">반복 거래</h1>
          <p className="text-sm text-gray-500 mt-1">정기 거래를 등록하면 자동으로 실행됩니다</p>
        </div>
        <button onClick={openCreate}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
          + 등록
        </button>
      </div>

      {loading ? <p className="text-gray-400 text-center py-12">불러오는 중...</p> : list.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-4xl mb-3">🔄</p>
          <p>등록된 반복 거래가 없습니다</p>
          <button onClick={openCreate} className="mt-4 text-blue-600 text-sm hover:underline">첫 반복 거래 등록하기</button>
        </div>
      ) : (
        <div className="space-y-3">
          {list.map(item => (
            <div key={item.id} className={`bg-white dark:bg-gray-800 rounded-xl border p-5 transition-opacity ${item.isActive ? 'border-gray-200 dark:border-gray-700' : 'border-gray-100 dark:border-gray-800 opacity-60'}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{item.categoryIcon ?? (item.type === 'INCOME' ? '💰' : '💸')}</span>
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{item.description || freqLabel[item.frequency]}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {freqLabel[item.frequency]} · {item.frequency === 'MONTHLY' ? `${item.dayOfMonth}일` : ''} · {item.accountName}
                    </p>
                    <p className="text-xs text-gray-400">다음 실행: {item.nextExecuteDate}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-base font-bold ${item.type === 'INCOME' ? 'text-blue-600' : 'text-red-500'}`}>
                    {item.type === 'INCOME' ? '+' : '-'}{fmt(Number(item.amount))}원
                  </span>
                  <button onClick={() => handleToggle(item)}
                    className={`text-xs px-2 py-1 rounded-full font-medium ${item.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    {item.isActive ? '활성' : '비활성'}
                  </button>
                  <button onClick={() => openEdit(item)} className="text-xs text-gray-400 hover:text-blue-600">수정</button>
                  <button onClick={() => handleDelete(item.id)} className="text-xs text-gray-400 hover:text-red-500">삭제</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowModal(false)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-md mx-4 shadow-2xl" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-5">{editTarget ? '반복 거래 수정' : '반복 거래 등록'}</h2>
            {error && <p className="text-red-500 text-sm mb-3 bg-red-50 p-2 rounded-lg">{error}</p>}

            <div className="space-y-3">
              {/* 유형 */}
              <div className="grid grid-cols-2 gap-2">
                {(['EXPENSE', 'INCOME'] as const).map(t => (
                  <button key={t} onClick={() => setForm(f => ({ ...f, type: t, categoryId: '' }))}
                    className={`py-2 rounded-lg border text-sm font-medium ${form.type === t
                      ? t === 'EXPENSE' ? 'bg-red-50 text-red-700 border-red-300' : 'bg-blue-50 text-blue-700 border-blue-300'
                      : 'border-gray-200 text-gray-500 dark:border-gray-600 dark:text-gray-400'}`}>
                    {t === 'EXPENSE' ? '지출' : '수입'}
                  </button>
                ))}
              </div>

              <input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                placeholder="메모 (예: 월세, 넷플릭스)"
                className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500" />

              <input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                placeholder="금액 (원)"
                className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500" />

              <select value={form.frequency} onChange={e => setForm(f => ({ ...f, frequency: e.target.value }))}
                className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                {freqOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>

              {form.frequency === 'MONTHLY' && (
                <div className="flex items-center gap-2">
                  <label className="text-sm text-gray-600 dark:text-gray-400 shrink-0">매월</label>
                  <input type="number" min={1} max={31} value={form.dayOfMonth}
                    onChange={e => setForm(f => ({ ...f, dayOfMonth: Number(e.target.value) }))}
                    className="w-20 border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  <label className="text-sm text-gray-600 dark:text-gray-400">일</label>
                </div>
              )}

              <select value={form.accountId} onChange={e => setForm(f => ({ ...f, accountId: e.target.value }))}
                className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">계좌 선택</option>
                {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>

              <select value={form.categoryId} onChange={e => setForm(f => ({ ...f, categoryId: e.target.value }))}
                className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">카테고리 선택 (선택)</option>
                {filteredCategories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
              </select>
            </div>

            <div className="flex gap-3 mt-5">
              <button onClick={() => setShowModal(false)}
                className="flex-1 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700">
                취소
              </button>
              <button onClick={handleSave}
                className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
                {editTarget ? '수정' : '등록'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
