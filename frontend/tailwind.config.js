/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: { extend: {
    colors: { 'vb-dark': '#030306', 'vb-purple': '#8b5cf6', 'vb-pink': '#ec4899', 'vb-blue': '#06b6d4' },
    fontFamily: { 'sans': ['Inter', 'sans-serif'], 'mono': ['JetBrains Mono', 'monospace'] },
  }},
  plugins: [],
}
