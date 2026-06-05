import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { transactionAPI } from '../api/transactionAPI'
import { categoryAPI } from '../api/categoryAPI'
import { accountAPI } from '../api/accountAPI'
import { Transaction, Category, Account } from '../types'
import { TransactionSkeleton } from '../components/ui/Skeleton'

const fmt = (n: number) => Number(n).toLocaleString('ko-KR')
const typeLabel: Record<string, string> = { INCOME: '수입', EXPENSE: '지출', TRANSFER: '이체' }
const typeColor: Record<string, string> = { INCOME: 'text-blue-600', EXPENSE: 'text-red-500', TRANSFER: 'text-gray-500' }
const typeBg: Record<string, string> = { INCOME: 'bg-blue-50 text-blue-700', EXPENSE: 'bg-red-50 text-red-700', TRANSFER: 'bg-gray-100 text-gray-600' }

export default function TransactionListPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [accounts, setAccounts] = useState<Account[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [filterOpen, setFilterOpen] = useState(false)

  const [filters, setFilters] = useState({
    startDate: '', endDate: '', type: '', categoryId: '', accountId: '', keyword: ''
  })
  const [searchInput, setSearchInput] = useState('')

  useEffect(() => {
    Promise.all([categoryAPI.getAll(), accountAPI.getAll()]).then(([c, a]) => {
      setCategories(c)
      setAccounts(a)
    })
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''))
      const result = await transactionAPI.getAll({ ...params, page, limit: 20 })
      setTransactions(result.data)
      setTotalPages(result.pagination.totalPages)
    } finally {
      setLoading(false)
    }
  }, [filters, page])

  useEffect(() => { load() }, [load])

  const handleFilter = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }))
    setPage(1)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('거래를 삭제하시겠습니까?')) return
    await transactionAPI.delete(id)
    load()
  }

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white">거래 내역</h1>
        <div className="flex gap-2">
          <button onClick={() => setFilterOpen(f => !f)}
            className="md:hidden px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-600">
            {filterOpen ? '필터 닫기' : '필터'}
          </button>
          <Link to="/import"
            className="border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400 px-3 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors hidden sm:block">
            📄 CSV
          </Link>
          <Link to="/transactions/new"
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
            + 추가
          </Link>
        </div>
      </div>

      {/* 검색 */}
      <form onSubmit={e => { e.preventDefault(); handleFilter('keyword', searchInput); setPage(1) }}
        className="flex gap-2 mb-4">
        <input
          value={searchInput}
          onChange={e => setSearchInput(e.target.value)}
          placeholder="메모로 검색..."
          className="flex-1 border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
        />
        <button type="submit"
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
          검색
        </button>
        {filters.keyword && (
          <button type="button" onClick={() => { setSearchInput(''); handleFilter('keyword', ''); }}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-500 hover:bg-gray-50">
            ✕
          </button>
        )}
      </form>

      {/* 필터 - 모바일: 토글 / 데스크톱: 항상 표시 */}
      <div className={`bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 mb-4 gap-3 ${filterOpen ? 'grid' : 'hidden md:grid'} grid-cols-2 sm:grid-cols-5`}>
        <input type="date" value={filters.startDate}
          onChange={e => handleFilter('startDate', e.target.value)}
          className="border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white" />
        <input type="date" value={filters.endDate}
          onChange={e => handleFilter('endDate', e.target.value)}
          className="border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white" />
        <select value={filters.type} onChange={e => handleFilter('type', e.target.value)}
          className="border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white">
          <option value="">전체 유형</option>
          <option value="INCOME">수입</option>
          <option value="EXPENSE">지출</option>
          <option value="TRANSFER">이체</option>
        </select>
        <select value={filters.categoryId} onChange={e => handleFilter('categoryId', e.target.value)}
          className="border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white">
          <option value="">전체 카테고리</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
        </select>
        <select value={filters.accountId} onChange={e => handleFilter('accountId', e.target.value)}
          className="border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white">
          <option value="">전체 계좌</option>
          {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      </div>

      {/* 목록 */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        {loading ? (
          <div>{[1,2,3,4,5].map(i => <TransactionSkeleton key={i} />)}</div>
        ) : transactions.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <p className="text-3xl mb-2">💳</p>
            <p>거래 내역이 없습니다</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-100 dark:divide-gray-700">
            {transactions.map(tx => (
              <li key={tx.id} className="flex items-center justify-between px-5 py-4 hover:bg-gray-50 group">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-2xl shrink-0">{(tx as any).categoryIcon ?? '💳'}</span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${typeBg[tx.type]}`}>
                        {typeLabel[tx.type]}
                      </span>
                      {(tx as any).receiptUrl && (
                        <span className="text-xs text-gray-400" title="영수증 첨부됨">📎</span>
                      )}
                      <span className="text-sm text-gray-500 truncate">
                        {(tx as any).categoryName ?? ''}
                      </span>
                    </div>
                    <p className="text-sm text-gray-800 font-medium truncate">
                      {tx.description || typeLabel[tx.type]}
                    </p>
                    <p className="text-xs text-gray-400">{new Date(tx.date).toLocaleDateString('ko-KR')}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className={`text-base font-bold ${typeColor[tx.type]}`}>
                    {tx.type === 'INCOME' ? '+' : tx.type === 'EXPENSE' ? '-' : ''}
                    {fmt(Number(tx.amount))}원
                  </span>
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Link to={`/transactions/${tx.id}`}
                      className="text-xs text-gray-400 hover:text-blue-600">수정</Link>
                    <button onClick={() => handleDelete(tx.id)}
                      className="text-xs text-gray-400 hover:text-red-500">삭제</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* 페이지네이션 */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-2 mt-5">
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
            className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg disabled:opacity-40 hover:bg-gray-50">
            이전
          </button>
          <span className="text-sm text-gray-600">{page} / {totalPages}</span>
          <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
            className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg disabled:opacity-40 hover:bg-gray-50">
            다음
          </button>
        </div>
      )}
    </div>
  )
}
