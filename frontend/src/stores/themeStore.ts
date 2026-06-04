import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface ThemeStore {
  isDark: boolean
  toggle: () => void
}

export const useThemeStore = create<ThemeStore>()(
  persist(
    (set, get) => ({
      isDark: false,
      toggle: () => {
        const next = !get().isDark
        set({ isDark: next })
        document.documentElement.classList.toggle('dark', next)
      }
    }),
    { name: 'theme' }
  )
)

// 앱 초기 로드 시 저장된 테마 적용
export function initTheme() {
  const stored = localStorage.getItem('theme')
  if (stored) {
    const { state } = JSON.parse(stored)
    if (state?.isDark) document.documentElement.classList.add('dark')
  }
}
