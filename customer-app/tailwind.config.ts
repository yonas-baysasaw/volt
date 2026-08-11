import type { Config } from 'tailwindcss';

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        circuit: {
          DEFAULT: '#0B0F14', // near-black charcoal — dark-mode base
          soft: '#121821',
          line: '#1E2733',
        },
        porcelain: {
          DEFAULT: '#F7F9FB', // light-mode base
          soft: '#FFFFFF',
          line: '#E6EAEF',
        },
        volt: {
          DEFAULT: '#2F6FED',
          400: '#5A8CFF',
          600: '#2558C4',
        },
        charge: {
          DEFAULT: '#00D4B4',
          400: '#3EEBD2',
          600: '#00B79C',
        },
        signal: {
          amber: '#FFB020',
          red: '#FF5A5F',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        body: ['"Inter"', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
      backgroundImage: {
        'volt-gradient': 'linear-gradient(135deg, #2F6FED 0%, #00D4B4 100%)',
        'volt-gradient-soft': 'linear-gradient(135deg, rgba(47,111,237,0.15) 0%, rgba(0,212,180,0.15) 100%)',
      },
      borderRadius: {
        '2xl': '1.25rem',
        '3xl': '1.75rem',
      },
      boxShadow: {
        glass: '0 8px 32px rgba(11, 15, 20, 0.08)',
        'glass-dark': '0 8px 32px rgba(0, 0, 0, 0.4)',
      },
      keyframes: {
        pulseRing: {
          '0%': { transform: 'scale(0.9)', opacity: '0.8' },
          '80%': { transform: 'scale(1.6)', opacity: '0' },
          '100%': { transform: 'scale(1.6)', opacity: '0' },
        },
      },
      animation: {
        pulseRing: 'pulseRing 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
    },
  },
  plugins: [],
} satisfies Config;
