import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        domu: {
          blue: '#0560F0',
          'blue-dark': '#0449BD',
          'blue-soft': '#EAF1FF',
          navy: '#0B0C10',
          'navy-2': '#1B1D23',
          ink: '#0F172A',
          paper: '#F7F7F4',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'var(--font-sans)', 'system-ui', 'sans-serif'],
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(15,23,42,.04), 0 8px 24px -12px rgba(15,23,42,.12)',
        lift: '0 2px 4px rgba(15,23,42,.06), 0 18px 40px -16px rgba(15,23,42,.22)',
      },
      keyframes: {
        enter: { from: { opacity: '0', transform: 'translateY(14px)' }, to: { opacity: '1', transform: 'none' } },
        pulseDot: { '0%,100%': { opacity: '.35' }, '50%': { opacity: '1' } },
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-8px)' } },
        toast: { '0%,8%': { opacity: '0', transform: 'translateY(10px) scale(.96)' }, '14%,80%': { opacity: '1', transform: 'none' }, '88%,100%': { opacity: '0', transform: 'translateY(-6px)' } },
      },
      animation: {
        enter: 'enter .7s cubic-bezier(.2,.7,.2,1) both',
        'pulse-dot': 'pulseDot 2.8s ease-in-out infinite',
        float: 'float 6s ease-in-out infinite',
        toast: 'toast 4s cubic-bezier(.2,.7,.2,1) infinite',
      },
    },
  },
  plugins: [],
};

export default config;
