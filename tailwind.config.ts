import type { Config } from 'tailwindcss'

export default <Partial<Config>>{
  content: [],
  theme: {
    extend: {
      colors: {
        page: '#f5f7fa',
        ink: { DEFAULT: '#172033', soft: '#687386' },
        line: '#d9dfe8',
        brand: { DEFAULT: '#1e4fd0', dark: '#1742b5', light: '#e8eefc' },
        ok: { DEFAULT: '#16815e', light: '#dff7ec' },
        bad: { DEFAULT: '#c93838', light: '#fff0f0' },
        warn: { DEFAULT: '#b7791f', dot: '#e6af31', light: '#fff4d5' }
      },
      fontFamily: {
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        display: ['Manrope', '"DM Sans"', 'sans-serif']
      },
      boxShadow: {
        card: '0 8px 30px rgba(23, 32, 51, 0.07)'
      }
    }
  }
}
