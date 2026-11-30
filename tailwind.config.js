/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}'
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          paper: '#f0f0ec',
          sage: '#c5c6a5',
          green: '#5c6e4e',
          plum: '#4a0e2e',
          brown: '#8b4513',
          gold: '#b8975a'
        }
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'Arial', 'sans-serif'],
        display: ['var(--font-playfair)', 'Georgia', 'serif']
      },
      boxShadow: {
        soft: '0 12px 35px rgba(37, 45, 31, 0.08)'
      }
    }
  },
  plugins: []
};
