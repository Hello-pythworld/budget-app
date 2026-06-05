import { useState, useEffect } from 'react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { accountAPI } from '../api/accountAPI'
import { wealthAPI, WealthItem, WEALTH_TYPES } from '../api/wealthAPI'
import { Account } from '../types'

const fmt = (n: number) => Math.abs(n).toLocaleString('ko-KR')

const ACCOUNT_TYPE_INFO: Record<string, { label: string; icon: string; color: string }> = {
  CHECKING:   { label: '입출금 통장', icon: '🏦', color: '#3b82f6' },
  SAVINGS:    { label: '저축 통장',   icon: '🐷', color: '#22c55e' },
  CARD:       { label: '신용/체크카드', icon: '💳', color: '#f59e0b' },
  CASH:       { label: '현금',       icon: '💵', color: '#84cc16' },
  INVESTMENT: { label: '투자 계좌',  icon: '📈', color: '#8b5cf6' },
  OTHER:      { label: '기타',       icon: '📁', color: '#6b7280' },
}

const ALL_WEALTH_TYPES = [...WEALTH_TYPES.ASSET, ...WEALTH_TYPES.LIABILITY]
const getTypeInfo = (type: string) => ALL_WEALTH_TYPES.find(t => t.value === type)

const COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16', '#f97316']

export default function NetWorthPage() {
  const [accounts, setAccounts] = useState<Account[]>([])
  const [wealthItems, setWealthItems] = useState<WealthItem[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editTarget, setEditTarget] = useState<WealthItem | null>(null)
  const [form, setForm] = useState({
    name: '', category: 'ASSET', type: 'REAL_ESTATE',
    amount: '', description: '', icon: '🏠', color: '#3b82f6'
  })
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([accountAPI.getAll(), wealthAPI.getAll()])
      .then(([a, w]) => { setAccounts(a); setWealthItems(w) })
      .finally(() => setLoading(false))
  }, [])

  const load = async () => {
    const [a, w] = await Promise.all([accountAPI.getAll(), wealthAPI.getAll()])
    setAccounts(a); setWealthItems(w)
  }

  // 금융자산 합계 (계좌)
  const financialAssets = accounts.filter(a => Number(a.balance) > 0).reduce((s, a) => s + Number(a.balance), 0)
  const financialLiabilities = accounts.filter(a => Number(a.balance) < 0).reduce((s, a) => s + Math.abs(Number(a.balance)), 0)

  // 비금융 자산/부채
  const nonFinancialAssets = wealthItems.filter(w => w.category === 'ASSET').reduce((s, w) => s + Number(w.amount), 0)
  const nonFinancialLiabilities = wealthItems.filter(w => w.category === 'LIABILITY').reduce((s, w) => s + Number(w.amount), 0)

  const totalAssets = financialAssets + nonFinancialAssets
  const totalLiabilities = financialLiabilities + nonFinancialLiabilities
  const netWorth = totalAssets - totalLiabilities

  // 도넛 차트 데이터
  const chartData = [
    { name: '금융 자산', value: financialAssets, color: '#3b82f6' },
    { name: '비금융 자산', value: nonFinancialAssets, color: '#22c55e' },
    { name: '부채', value: totalLiabilities, color: '#ef4444' },
  ].filter(d => d.value > 0)

  const openCreate = (category: 'ASSET' | 'LIABILITY') => {
    const defaultType = category === 'ASSET' ? 'REAL_ESTATE' : 'MORTGAGE'
    const typeInfo = getTypeInfo(defaultType)
    setForm({ name: '', category, type: defaultType, amount: '', description: '',
      icon: typeInfo?.icon ?? '💰', color: COLORS[0] })
    setEditTarget(null); setError(''); setShowModal(true)
  }

  const openEdit = (item: WealthItem) => {
    setForm({ name: item.name, category: item.category, type: item.type,
      amount: String(item.amount), description: item.description ?? '',
      icon: item.icon, color: item.color })
    setEditTarget(item); setError(''); setShowModal(true)
  }

  const handleSave = async () => {
    if (!form.name || !form.amount) { setError('이름과 금액은 필수입니다'); return }
    try {
      const data = { ...form, amount: Number(form.amount) }
      if (editTarget) await wealthAPI.update(editTarget.id, data)
      else await wealthAPI.create(data)
      setShowModal(false); load()
    } catch (e: any) { setError(e.response?.data?.message || '처리 실패') }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('삭제하시겠습니까?')) return
    await wealthAPI.delete(id); load()
  }

  const onTypeChange = (type: string) => {
    const info = getTypeInfo(type)
    setForm(f => ({ ...f, type, icon: info?.icon ?? f.icon }))
  }

  if (loading) return <div className="flex items-center justify-center h-full"><p className="text-gray-400">불러오는 중...</p></div>

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">순자산</h1>
          <p className="text-sm text-gray-500 mt-1">총 자산 - 총 부채</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => openCreate('ASSET')}
            className="px-3 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
            + 자산 추가
          </button>
          <button onClick={() => openCreate('LIABILITY')}
            className="px-3 py-2 bg-red-500 text-white rounded-lg text-sm font-medium hover:bg-red-600">
            + 부채 추가
          </button>
        </div>
      </div>

      {/* 순자산 메인 카드 */}
      <div className={`rounded-2xl p-8 text-white mb-6 ${netWorth >= 0 ? 'bg-gradient-to-r from-blue-600 to-blue-500' : 'bg-gradient-to-r from-red-500 to-red-400'}`}>
        <p className="text-blue-100 text-sm mb-2">총 순자산</p>
        <p className="text-4xl font-bold mb-2">
          {netWorth >= 0 ? '' : '-'}{fmt(netWorth)}원
        </p>
        <div className="flex gap-4 text-sm text-blue-200">
          <span>자산 {fmt(totalAssets)}원</span>
          <span>-</span>
          <span>부채 {fmt(totalLiabilities)}원</span>
        </div>
      </div>

      {/* 자산/부채 요약 4개 카드 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {[
          { label: '금융 자산', value: financialAssets, color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-900/20', icon: '🏦' },
          { label: '비금융 자산', value: nonFinancialAssets, color: 'text-green-600', bg: 'bg-green-50 dark:bg-green-900/20', icon: '🏠' },
          { label: '금융 부채', value: financialLiabilities, color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-900/20', icon: '💳' },
          { label: '비금융 부채', value: nonFinancialLiabilities, color: 'text-red-500', bg: 'bg-red-50 dark:bg-red-900/20', icon: '🏦' },
        ].map(card => (
          <div key={card.label} className={`${card.bg} rounded-xl p-4`}>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">{card.icon} {card.label}</p>
            <p className={`text-lg font-bold ${card.color}`}>{fmt(card.value)}원</p>
          </div>
        ))}
      </div>

      {/* 도넛 차트 + 비율 */}
      {chartData.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
            <h2 className="font-semibold text-gray-900 dark:text-white mb-4">자산 구성</h2>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={chartData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={75} innerRadius={40}>
                  {chartData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
                <Tooltip formatter={(v: number) => `${fmt(v)}원`} />
                <Legend formatter={(value) => <span className="text-xs">{value}</span>} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
            <h2 className="font-semibold text-gray-900 dark:text-white mb-4">구성 비율</h2>
            <div className="space-y-3">
              {chartData.map(d => (
                <div key={d.name}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600 dark:text-gray-400">{d.name}</span>
                    <span className="font-semibold text-gray-900 dark:text-white">{fmt(d.value)}원</span>
                  </div>
                  <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-2">
                    <div className="h-2 rounded-full" style={{
                      width: `${(d.value / (totalAssets + totalLiabilities)) * 100}%`,
                      backgroundColor: d.color
                    }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 자산 섹션 */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 mb-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-blue-500"></span> 자산 합계: {fmt(totalAssets)}원
          </h2>
        </div>

        {/* 금융 자산 (계좌) */}
        {accounts.filter(a => Number(a.balance) > 0).length > 0 && (
          <div className="mb-4">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">💰 금융 자산</p>
            {accounts.filter(a => Number(a.balance) > 0).map(acc => (
              <div key={acc.id} className="flex items-center justify-between py-2 pl-4 border-l-2 border-blue-400 mb-1">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold"
                    style={{ backgroundColor: acc.color }}>{acc.name[0]}</div>
                  <div>
                    <p className="text-sm text-gray-700 dark:text-gray-300">{acc.name}</p>
                    <p className="text-xs text-gray-400">{ACCOUNT_TYPE_INFO[acc.type]?.label}</p>
                  </div>
                </div>
                <span className="text-sm font-semibold text-gray-900 dark:text-white">{fmt(Number(acc.balance))}원</span>
              </div>
            ))}
          </div>
        )}

        {/* 비금융 자산 */}
        {wealthItems.filter(w => w.category === 'ASSET').length > 0 && (
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">🏠 비금융 자산</p>
            {wealthItems.filter(w => w.category === 'ASSET').map(item => (
              <div key={item.id} className="flex items-center justify-between py-2 pl-4 border-l-2 border-green-400 mb-1">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{item.icon}</span>
                  <div>
                    <p className="text-sm text-gray-700 dark:text-gray-300">{item.name}</p>
                    <p className="text-xs text-gray-400">{getTypeInfo(item.type)?.label}</p>
                    {item.description && <p className="text-xs text-gray-400">{item.description}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-gray-900 dark:text-white">{fmt(Number(item.amount))}원</span>
                  <button onClick={() => openEdit(item)} className="text-xs text-gray-400 hover:text-blue-600">수정</button>
                  <button onClick={() => handleDelete(item.id)} className="text-xs text-gray-400 hover:text-red-500">삭제</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {totalAssets === 0 && (
          <p className="text-sm text-gray-400 text-center py-4">등록된 자산이 없습니다</p>
        )}
      </div>

      {/* 부채 섹션 */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-red-200 dark:border-red-900 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-red-400"></span> 부채 합계: {fmt(totalLiabilities)}원
          </h2>
        </div>

        {/* 금융 부채 (음수 계좌) */}
        {accounts.filter(a => Number(a.balance) < 0).length > 0 && (
          <div className="mb-4">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">💳 금융 부채</p>
            {accounts.filter(a => Number(a.balance) < 0).map(acc => (
              <div key={acc.id} className="flex items-center justify-between py-2 pl-4 border-l-2 border-orange-400 mb-1">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold"
                    style={{ backgroundColor: acc.color }}>{acc.name[0]}</div>
                  <span className="text-sm text-gray-700 dark:text-gray-300">{acc.name}</span>
                </div>
                <span className="text-sm font-semibold text-red-500">-{fmt(Math.abs(Number(acc.balance)))}원</span>
              </div>
            ))}
          </div>
        )}

        {/* 비금융 부채 */}
        {wealthItems.filter(w => w.category === 'LIABILITY').length > 0 && (
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">📋 비금융 부채</p>
            {wealthItems.filter(w => w.category === 'LIABILITY').map(item => (
              <div key={item.id} className="flex items-center justify-between py-2 pl-4 border-l-2 border-red-400 mb-1">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{item.icon}</span>
                  <div>
                    <p className="text-sm text-gray-700 dark:text-gray-300">{item.name}</p>
                    <p className="text-xs text-gray-400">{getTypeInfo(item.type)?.label}</p>
                    {item.description && <p className="text-xs text-gray-400">{item.description}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-red-500">-{fmt(Number(item.amount))}원</span>
                  <button onClick={() => openEdit(item)} className="text-xs text-gray-400 hover:text-blue-600">수정</button>
                  <button onClick={() => handleDelete(item.id)} className="text-xs text-gray-400 hover:text-red-500">삭제</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {totalLiabilities === 0 && (
          <p className="text-sm text-gray-400 text-center py-4">등록된 부채가 없습니다</p>
        )}
      </div>

      {/* 자산/부채 추가 모달 */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowModal(false)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-md mx-4 shadow-2xl" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-5">
              {editTarget ? '수정' : form.category === 'ASSET' ? '자산 추가' : '부채 추가'}
            </h2>
            {error && <p className="text-red-500 text-sm mb-3 bg-red-50 p-2 rounded-lg">{error}</p>}

            <div className="space-y-3">
              {/* 유형 선택 */}
              {!editTarget && (
                <div>
                  <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">유형</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(form.category === 'ASSET' ? WEALTH_TYPES.ASSET : WEALTH_TYPES.LIABILITY).map(t => (
                      <button key={t.value} type="button"
                        onClick={() => onTypeChange(t.value)}
                        className={`py-2 px-3 rounded-lg border text-sm text-left transition-colors ${form.type === t.value
                          ? form.category === 'ASSET' ? 'border-blue-400 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'
                            : 'border-red-400 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400'
                          : 'border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400'}`}>
                        {t.icon} {t.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">이름</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="예: 강남 아파트, 그랜저, 주택담보대출"
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>

              <div>
                <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">
                  {form.category === 'ASSET' ? '자산 가치 (원)' : '잔여 부채 (원)'}
                </label>
                <input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                  placeholder="0"
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>

              <div>
                <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">메모 (선택)</label>
                <input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="예: 2024년 시세 기준"
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>

            <div className="flex gap-3 mt-5">
              <button onClick={() => setShowModal(false)}
                className="flex-1 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-600 dark:text-gray-400">취소</button>
              <button onClick={handleSave}
                className={`flex-1 py-2.5 text-white rounded-lg text-sm font-medium ${form.category === 'ASSET' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-red-500 hover:bg-red-600'}`}>
                {editTarget ? '수정' : '추가'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
