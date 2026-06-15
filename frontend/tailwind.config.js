/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        token: {
          bg:        'rgb(var(--bg) / <alpha-value>)',
          surface:   'rgb(var(--surface) / <alpha-value>)',
          'surface-2': 'rgb(var(--surface-2) / <alpha-value>)',
          border:    'rgb(var(--border) / <alpha-value>)',
          text:      'rgb(var(--text) / <alpha-value>)',
          muted:     'rgb(var(--muted) / <alpha-value>)',
          accent:    'rgb(var(--accent) / <alpha-value>)',
          'accent-2': 'rgb(var(--accent-2) / <alpha-value>)',
          success:   'rgb(var(--success) / <alpha-value>)',
          warning:   'rgb(var(--warning) / <alpha-value>)',
          danger:    'rgb(var(--danger) / <alpha-value>)',
        },
        primary: {
          50:  '#fff7ed', 100: '#ffedd5', 200: '#fed7aa', 300: '#fdba74',
          400: '#fb923c', 500: '#f97316', 600: '#ea580c', 700: '#c2410c',
          800: '#9a3412', 900: '#7c2d12',
        },
      },
      fontFamily: {
        sans:    ['Inter', 'Space Grotesk', 'system-ui', '-apple-system', 'sans-serif'],
        heading: ['Outfit', 'Space Grotesk', 'Inter', 'sans-serif'],
      },
      borderRadius: {
        xl:   'var(--radius)',
        '2xl': '1rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      boxShadow: {
        'glass':     '0 8px 32px rgba(0,0,0,0.3)',
        'glass-lg':  '0 16px 60px rgba(0,0,0,0.45)',
        'glow':      '0 0 20px rgba(249,115,22,0.2)',
        'glow-sm':   '0 0 12px rgba(249,115,22,0.25)',
        'glow-lg':   '0 0 40px rgba(249,115,22,0.15), 0 0 80px rgba(249,115,22,0.05)',
        'card':      '0 8px 40px rgba(0,0,0,0.45), 0 2px 8px rgba(0,0,0,0.3)',
      },
      transitionTimingFunction: {
        'expo-out':  'cubic-bezier(0.16, 1, 0.3, 1)',
        'spring':    'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
      animation: {
        'fade-in':      'fadeIn 0.4s ease-out forwards',
        'slide-up':     'slideUp 0.5s ease-out forwards',
        'slide-in':     'slideIn 0.3s ease-out forwards',
        'scale-in':     'scaleIn 0.3s ease-out forwards',
        'shimmer':      'shimmer 1.6s infinite',
        'float':        'floatY 4s ease-in-out infinite',
        'float-slow':   'floatSlow 7s ease-in-out infinite',
        'glow-pulse':   'glowPulse 2.5s ease-in-out infinite',
        'gradient':     'gradientFlow 8s ease infinite',
        'ken-burns':    'kenBurns 10s ease-in-out alternate infinite',
        'marquee':      'marquee 30s linear infinite',
      },
      keyframes: {
        fadeIn: {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%':   { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideIn: {
          '0%':   { opacity: '0', transform: 'translateX(-8px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        scaleIn: {
          '0%':   { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        shimmer: {
          '0%':   { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        floatY: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%':      { transform: 'translateY(-10px)' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0) rotate(0deg)' },
          '33%':      { transform: 'translateY(-6px) rotate(1deg)' },
          '66%':      { transform: 'translateY(3px) rotate(-1deg)' },
        },
        glowPulse: {
          '0%, 100%': { boxShadow: '0 0 15px rgba(249,115,22,0.2)' },
          '50%':      { boxShadow: '0 0 35px rgba(249,115,22,0.45), 0 0 70px rgba(249,115,22,0.15)' },
        },
        gradientFlow: {
          '0%':   { backgroundPosition: '0% 50%' },
          '50%':  { backgroundPosition: '100% 50%' },
          '100%': { backgroundPosition: '0% 50%' },
        },
        kenBurns: {
          '0%':   { transform: 'scale(1) translateX(0)' },
          '100%': { transform: 'scale(1.08) translateX(-1.5%)' },
        },
        marquee: {
          from: { transform: 'translateX(0)' },
          to:   { transform: 'translateX(-50%)' },
        },
      },
    },
  },
  plugins: [],
};
