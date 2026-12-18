import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        /* Light, playful Kivo theme. */
        shell: '#F3EFE8',
        surface: {
          DEFAULT: '#FFFFFF',
          2: '#F8F5EF',
          3: '#EFEAE1',
        },
        cream: {
          DEFAULT: '#16130F',
          dim: '#57534B',
          mute: '#8C867C',
        },
        butter: {
          DEFAULT: '#FFC531',
          300: '#C2410C',
          400: '#FFD25A',
          500: '#FFC531',
          600: '#F0A90A',
        },
        mint: {
          DEFAULT: '#16A34A',
          300: '#15803D',
          400: '#22C55E',
          500: '#16A34A',
        },
        danger: '#E5484D',
        warn: '#B45309',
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
        phone: '0 40px 120px -60px rgba(70, 45, 10, 0.35)',
        card: '0 24px 60px -34px rgba(70, 45, 10, 0.35)',
        sheet: '0 -24px 80px rgba(70, 45, 10, 0.22)',
        glowButter: '0 14px 30px -12px rgba(240, 169, 10, 0.55)',
        glowMint: '0 14px 34px -16px rgba(22, 163, 74, 0.4)',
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
