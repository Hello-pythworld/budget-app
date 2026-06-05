// 기본 스켈레톤 블록
export const Skeleton = ({ className = '' }: { className?: string }) => (
  <div className={`animate-pulse bg-gray-200 dark:bg-gray-700 rounded ${className}`} />
)

// 카드 스켈레톤 (대시보드 요약 카드)
export const CardSkeleton = () => (
  <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-200 dark:border-gray-700">
    <Skeleton className="h-3 w-20 mb-3" />
    <Skeleton className="h-8 w-32" />
  </div>
)

// 거래 항목 스켈레톤
export const TransactionSkeleton = () => (
  <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-700">
    <div className="flex items-center gap-3">
      <Skeleton className="w-10 h-10 rounded-full" />
      <div>
        <Skeleton className="h-4 w-32 mb-2" />
        <Skeleton className="h-3 w-20" />
      </div>
    </div>
    <Skeleton className="h-5 w-20" />
  </div>
)

// 계좌 카드 스켈레톤
export const AccountCardSkeleton = () => (
  <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
    <div className="flex items-center gap-3 mb-3">
      <Skeleton className="w-10 h-10 rounded-full" />
      <div>
        <Skeleton className="h-4 w-28 mb-2" />
        <Skeleton className="h-3 w-16" />
      </div>
    </div>
    <Skeleton className="h-7 w-36" />
  </div>
)

// 예산 항목 스켈레톤
export const BudgetSkeleton = () => (
  <div className="py-3">
    <div className="flex justify-between mb-1">
      <Skeleton className="h-4 w-20" />
      <Skeleton className="h-4 w-10" />
    </div>
    <Skeleton className="h-2 w-full rounded-full" />
    <Skeleton className="h-3 w-28 mt-1" />
  </div>
)

// 통계 차트 스켈레톤
export const ChartSkeleton = () => (
  <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
    <Skeleton className="h-5 w-32 mb-4" />
    <div className="flex items-end justify-center gap-4 h-40">
      {[60, 80, 45, 90, 70, 55].map((h, i) => (
        <Skeleton key={i} className="w-8 rounded-t" style={{ height: `${h}%` }} />
      ))}
    </div>
  </div>
)

// 페이지 전체 스켈레톤 (대시보드용)
export const DashboardSkeleton = () => (
  <div className="p-4 md:p-8 max-w-5xl mx-auto">
    <div className="flex justify-between items-center mb-6">
      <div>
        <Skeleton className="h-7 w-32 mb-2" />
        <Skeleton className="h-4 w-20" />
      </div>
      <Skeleton className="h-9 w-24 rounded-lg" />
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
      {[1,2,3].map(i => <CardSkeleton key={i} />)}
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
        <Skeleton className="h-5 w-24 mb-4" />
        {[1,2,3,4,5].map(i => (
          <div key={i} className="flex justify-between items-center py-2">
            <div className="flex items-center gap-2">
              <Skeleton className="w-8 h-8 rounded-full" />
              <Skeleton className="h-4 w-24" />
            </div>
            <Skeleton className="h-4 w-16" />
          </div>
        ))}
      </div>
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
        <Skeleton className="h-5 w-24 mb-4" />
        {[1,2,3].map(i => <BudgetSkeleton key={i} />)}
      </div>
    </div>
  </div>
)
