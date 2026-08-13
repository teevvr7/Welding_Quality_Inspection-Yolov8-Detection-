/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        industrial: {
          950: '#090b0e',
          900: '#11141a',
          850: '#161b22',
          800: '#1d232c',
          750: '#252d38',
          700: '#303947',
          600: '#465365',
          500: '#64748b',
          400: '#94a3b8',
          300: '#cbd5e1',
          200: '#e2e8f0',
          100: '#f1f5f9',
          50: '#f8fafc',
        },
        status: {
          defect: '#ef4444',
          defectBg: 'rgba(239, 68, 68, 0.12)',
          defectBorder: 'rgba(239, 68, 68, 0.35)',
          good: '#22c55e',
          goodBg: 'rgba(34, 197, 94, 0.12)',
          goodBorder: 'rgba(34, 197, 94, 0.35)',
          warning: '#f59e0b',
          warningBg: 'rgba(245, 158, 11, 0.12)',
          warningBorder: 'rgba(245, 158, 11, 0.35)',
          neutral: '#64748b',
        }
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
}
