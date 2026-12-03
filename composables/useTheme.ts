const STORAGE_KEY = 'cd-theme'

export function useTheme() {
  const isDark = useState<boolean>('theme-dark', () => false)

  function apply(dark: boolean) {
    isDark.value = dark
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', dark)
    }
  }

  function initTheme() {
    if (typeof window === 'undefined') return
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'dark' || saved === 'light') {
      apply(saved === 'dark')
    } else {
      apply(window.matchMedia('(prefers-color-scheme: dark)').matches)
    }
  }

  function toggleTheme() {
    const next = !isDark.value
    apply(next)
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, next ? 'dark' : 'light')
    }
  }

  return { isDark, initTheme, toggleTheme }
}
