/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        space: {
          950: '#070917',
          900: '#0c1029',
          800: '#151b3d',
          700: '#21295c',
        },
        star: {
          gold: '#FFD166',
          amber: '#F4A261',
          glow: '#FFE699',
        },
        pastel: {
          mint: '#7AE582',
          teal: '#4ECDC4',
          coral: '#FF7B89',
          lavender: '#B8A9FF',
          peach: '#FFB5A7',
          sky: '#8ECAE6',
          cream: '#FFF8EC',
        }
      },
      animation: {
        'float-slow': 'float 4s ease-in-out infinite',
        'float-fast': 'float 2.4s ease-in-out infinite',
        'spin-slow': 'spin 18s linear infinite',
        'spin-reverse': 'spin-reverse 14s linear infinite',
        'pulse-soft': 'pulse-soft 3s ease-in-out infinite',
        'twinkle': 'twinkle 3.5s ease-in-out infinite',
        'wiggle': 'wiggle 0.6s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        'spin-reverse': {
          from: { transform: 'rotate(360deg)' },
          to: { transform: 'rotate(0deg)' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '0.85', transform: 'scale(1)' },
          '50%': { opacity: '1', transform: 'scale(1.06)' },
        },
        twinkle: {
          '0%, 100%': { opacity: '0.25', transform: 'scale(0.85)' },
          '50%': { opacity: '1', transform: 'scale(1.15)' },
        },
        wiggle: {
          '0%, 100%': { transform: 'rotate(-4deg)' },
          '50%': { transform: 'rotate(4deg)' },
        }
      }
    },
  },
  plugins: [],
}
