/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        brand: {
          50: '#eef7ff',
          100: '#d8ecff',
          200: '#b9ddff',
          300: '#89c9ff',
          400: '#52abff',
          500: '#2a86ff',
          600: '#1464f5',
          700: '#0d4ee1',
          800: '#1140b6',
          900: '#14398f',
          950: '#112457',
        },
      },
    },
  },
  plugins: [],
};
