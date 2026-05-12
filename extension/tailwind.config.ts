import type { Config } from 'tailwindcss'

export default {
  content: ['./src/**/*.{ts,tsx,html}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Helvetica',
          'Arial',
          'sans-serif',
        ],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        ink: {
          950: '#0A0A0A',
          900: '#111111',
          800: '#161616',
          700: '#1C1C1C',
          600: '#232323',
          500: '#2A2A2A',
          400: '#3A3A3A',
          300: '#5A5A5A',
          200: '#8A8A8A',
          100: '#B5B5B5',
          50: '#E6E6E6',
        },
        paper: {
          DEFAULT: '#FAFAFA',
          soft: '#F2F2F2',
        },
        danger: '#FF5C5C',
      },
      borderRadius: {
        card: '12px',
        ctrl: '8px',
      },
      letterSpacing: {
        tightish: '-0.012em',
        tighter2: '-0.024em',
      },
      boxShadow: {
        card: '0 1px 0 rgba(255,255,255,0.04) inset, 0 8px 28px rgba(0,0,0,0.35)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
      animation: {
        'fade-up': 'fade-up 260ms cubic-bezier(0.2, 0.7, 0.2, 1) both',
        'fade-in': 'fade-in 220ms ease-out both',
      },
    },
  },
  plugins: [],
} satisfies Config
