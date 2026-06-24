/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        body: ['"Hanken Grotesk"', 'system-ui', 'sans-serif'],
        display: ['"Press Start 2P"', 'system-ui', 'sans-serif'],
      },
      colors: {
        brown: {
          50: '#fdf8f3',
          100: '#f4e7d4',
          200: '#e6cda7',
          300: '#d4a978',
          400: '#bf8b53',
          500: '#a87142',
          600: '#8b5a34',
          700: '#6e4429',
          800: '#503120',
          900: '#3a241a',
        },
        night: '#0c0a17',
      },
      backgroundImage: {
        'game-bg': "url('/background.webp')",
      },
    },
  },
  plugins: [],
};
