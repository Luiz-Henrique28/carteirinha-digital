import type { Config } from 'tailwindcss'

const rgb = (name: string) => `rgb(var(${name}) / <alpha-value>)`

export default <Partial<Config>>{
  darkMode: 'class',
  content: [],
  theme: {
    extend: {
      colors: {
        page: rgb('--c-page'),
        surface: rgb('--c-surface'),
        'surface-alt': rgb('--c-surface-alt'),
        ink: { DEFAULT: rgb('--c-ink'), soft: rgb('--c-ink-soft') },
        line: rgb('--c-line'),
        brand: { DEFAULT: rgb('--c-brand'), dark: rgb('--c-brand-dark'), light: rgb('--c-brand-light') },
        ok: { DEFAULT: rgb('--c-ok'), light: rgb('--c-ok-light') },
        bad: { DEFAULT: rgb('--c-bad'), light: rgb('--c-bad-light') },
        warn: { DEFAULT: rgb('--c-warn'), dot: rgb('--c-warn-dot'), light: rgb('--c-warn-light') }
      },
      fontFamily: {
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        display: ['Manrope', '"DM Sans"', 'sans-serif']
      },
      boxShadow: {
        card: '0 8px 30px var(--c-shadow)'
      }
    }
  }
}
