/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // WhisperBox design system
        surface: {
          DEFAULT: '#0d0f14',
          secondary: '#13161e',
          elevated: '#1a1e2a',
          overlay: '#1f2433',
        },
        accent: {
          DEFAULT: '#00e5a0',
          dim: '#00c98c',
          muted: 'rgba(0,229,160,0.12)',
          glow: 'rgba(0,229,160,0.3)',
        },
        text: {
          primary: '#e8eaf0',
          secondary: '#8b92a8',
          muted: '#525970',
          inverse: '#0d0f14',
        },
        bubble: {
          sent: '#003d28',
          received: '#1a1e2a',
        },
        danger: '#ff4d6d',
        warning: '#ffb347',
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
        display: ['"Space Grotesk"', 'sans-serif'],
      },
      animation: {
        'slide-up': 'slideUp 0.3s ease forwards',
        'fade-in': 'fadeIn 0.2s ease forwards',
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
        'typing': 'typing 1.4s ease-in-out infinite',
      },
      keyframes: {
        slideUp: {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 8px rgba(0,229,160,0.2)' },
          '50%': { boxShadow: '0 0 20px rgba(0,229,160,0.5)' },
        },
        typing: {
          '0%, 100%': { opacity: '0.3' },
          '50%': { opacity: '1' },
        },
      },
      backgroundImage: {
        'grid-pattern': `linear-gradient(rgba(0,229,160,0.03) 1px, transparent 1px),
          linear-gradient(90deg, rgba(0,229,160,0.03) 1px, transparent 1px)`,
      },
      backgroundSize: {
        'grid': '32px 32px',
      },
    },
  },
  plugins: [],
}
