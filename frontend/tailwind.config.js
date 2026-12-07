/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ivory: '#F9F6F0',
        forest: {
          DEFAULT: '#6D1B22',
          hover: '#56141A',
          light: '#862730',
        },
        navybrand: {
          DEFAULT: '#1D3557',
          soft: '#EEF2F7',
        },
        sage: {
          DEFAULT: '#D4A373',
          soft: '#F4EBE1',
        },
        terracotta: {
          DEFAULT: '#B23A48',
          soft: '#FBEAE8',
        },
        sand: {
          DEFAULT: '#E6DFD3',
          light: '#F2ECE2',
        },
        charcoal: '#292B27',
        muted: '#7A7872',
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        display: ['Manrope', 'Inter', '-apple-system', 'sans-serif'],
        serif: ['Lora', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};
