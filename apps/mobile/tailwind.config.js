/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    '../../packages/ui/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        bowie: {
          50: '#f0f7ff',
          100: '#dbeafe',
          300: '#93c5fd',
          500: '#3b82f6',
          900: '#1e3a5f',
        },
        cream: '#faf8f5',
      },
    },
  },
  plugins: [],
};
