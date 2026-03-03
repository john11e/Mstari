import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Mstari Brand
        brand: {
          navy:      '#1E3A8A',
          navyDark:  '#1A2B5F',
          navyLight: '#3B5BBD',
          gold:      '#D4A017',
          goldLight: '#F5E6C8',
          goldDark:  '#A07812',
        },
        // Level themes
        early: {
          primary:  '#FF8FAB',
          accent:   '#FFD700',
          bg:       '#FFF8F9',
        },
        primary_level: {
          primary:  '#2563EB',
          accent:   '#22C55E',
          bg:       '#EFF6FF',
        },
        junior: {
          primary:  '#0891B2',
          accent:   '#F59E0B',
          bg:       '#ECFEFF',
        },
        senior: {
          primary:  '#1E3A8A',
          accent:   '#D4A017',
          bg:       '#F0F4FF',
        },
        university: {
          primary:  '#1E293B',
          accent:   '#64748B',
          bg:       '#F8FAFC',
        },
        // Pathways
        stem:   { DEFAULT: '#1D4ED8', light: '#DBEAFE' },
        social: { DEFAULT: '#D97706', light: '#FEF3C7' },
        arts:   { DEFAULT: '#7C3AED', light: '#EDE9FE' },
      },
      fontFamily: {
        display: ['var(--font-display)', 'serif'],
        body:    ['var(--font-body)', 'sans-serif'],
        mono:    ['var(--font-mono)', 'monospace'],
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in': {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        'pulse-gold': {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(212, 160, 23, 0.4)' },
          '50%': { boxShadow: '0 0 0 8px rgba(212, 160, 23, 0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        'fade-in':    'fade-in 0.4s ease-out',
        'slide-in':   'slide-in 0.3s ease-out',
        'pulse-gold': 'pulse-gold 2s infinite',
        shimmer:      'shimmer 1.5s infinite linear',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
}

export default config
