/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['Tajawal', 'sans-serif'],
        body: ['Cairo', 'sans-serif'],
      },
      keyframes: {
        ring: {
          '0%':   { transform: 'scale(.8)', opacity: '0.9' },
          '100%': { transform: 'scale(2.2)', opacity: '0' },
        },
        'fade-up': {
          '0%':   { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        ring: 'ring 1.4s ease-out infinite',
        'fade-up': 'fade-up .25s ease-out both',
      },
      boxShadow: {
        panel: '0 8px 30px -8px rgb(0 0 0 / 0.15)',
        'panel-dark': '0 8px 30px -8px rgb(0 0 0 / 0.5)',
      },
    },
  },
  plugins: [],
}
