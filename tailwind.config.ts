import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        shell: '#090E0C',
        surface: {
          DEFAULT: '#111815',
          2: '#16201C',
          3: '#1C2A25',
        },
        cream: {
          DEFAULT: '#F4F1E7',
          dim: '#A6B0AA',
          mute: '#6F7C76',
        },
        butter: {
          DEFAULT: '#F7E08B',
          300: '#FBF1C7',
          400: '#F9E8A6',
          500: '#F7E08B',
          600: '#E6CC66',
        },
        mint: {
          DEFAULT: '#8CF2C2',
          300: '#B8F8D9',
          400: '#6FE8B0',
          500: '#3BD193',
        },
        danger: '#FF6B6B',
        warn: '#F5C177',
      },
      fontFamily: {
        sans: [
          'Manrope Variable',
          'Manrope',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'sans-serif',
        ],
        mono: [
          'JetBrains Mono Variable',
          'JetBrains Mono',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'monospace',
        ],
      },
      boxShadow: {
        phone: '0 0 120px rgba(0, 0, 0, 0.85)',
        card: '0 24px 60px -32px rgba(0, 0, 0, 0.95)',
        sheet: '0 -24px 80px rgba(0, 0, 0, 0.7)',
        glowButter: '0 14px 34px -14px rgba(247, 224, 139, 0.42)',
        glowMint: '0 14px 34px -16px rgba(140, 242, 194, 0.45)',
      },
      keyframes: {
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(10px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'sheet-up': {
          from: { opacity: '0', transform: 'translateY(28px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'pop-in': {
          '0%': { opacity: '0', transform: 'scale(0.92)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'ring-pulse': {
          '0%': { transform: 'scale(0.85)', opacity: '0.55' },
          '70%': { transform: 'scale(1.45)', opacity: '0' },
          '100%': { transform: 'scale(1.45)', opacity: '0' },
        },
        'soft-pulse': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.45' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.35s cubic-bezier(0.22, 1, 0.36, 1) both',
        'fade-in': 'fade-in 0.2s ease-out both',
        'sheet-up': 'sheet-up 0.32s cubic-bezier(0.22, 1, 0.36, 1) both',
        'pop-in': 'pop-in 0.24s cubic-bezier(0.22, 1, 0.36, 1) both',
        'ring-pulse': 'ring-pulse 2.2s cubic-bezier(0.22, 1, 0.36, 1) infinite',
        'soft-pulse': 'soft-pulse 1.6s ease-in-out infinite',
        shimmer: 'shimmer 2.4s linear infinite',
      },
    },
  },
  plugins: [],
};

export default config;
