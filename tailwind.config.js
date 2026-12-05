/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#eef3ff', 100: '#d9e4ff', 200: '#b9caff', 300: '#8aa6ff',
          400: '#5578ff', 500: '#1d55f5', 600: '#1242d9', 700: '#0f35ad',
          800: '#112e88', 900: '#122a6e'
        }
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] }
    }
  },
  plugins: []
};