import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Mord'Z'Nacht Farbpalette — theatralisch, dunkel
        background: '#0a0a0a',
        foreground: '#f5f5f0',
        bordeaux: {
          DEFAULT: '#8B1A1A',
          light: '#A52222',
          dark: '#6B1414',
          text: '#D44444',
        },
        gold: {
          DEFAULT: '#C9A84C',
          light: '#D9BC6A',
          dark: '#9E8338',
        },
        admin: {
          bg: '#111111',
          surface: '#1a1a1a',
          border: '#2a2a2a',
        },
      },
      fontFamily: {
        serif: ['var(--font-playfair)', 'Playfair Display', 'serif'],
        sans: ['var(--font-inter)', 'Inter', 'system-ui', 'sans-serif'],
      },
      backgroundImage: {
        'hero-overlay':
          'linear-gradient(to bottom, rgba(10,10,10,0.4), rgba(10,10,10,0.95))',
      },
    },
  },
  plugins: [],
}

export default config
