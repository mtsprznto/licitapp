/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary:   { DEFAULT: '#185FA5', foreground: '#ffffff' },
        secondary: { DEFAULT: '#1D9E75', foreground: '#ffffff' },
        success:   { DEFAULT: '#3B6D11', foreground: '#ffffff' },
        warning:   { DEFAULT: '#BA7517', foreground: '#ffffff' },
        danger:    { DEFAULT: '#A32D2D', foreground: '#ffffff' },
      },
      fontFamily: {
        // DM Sans — UI por defecto: botones, labels, nav, badges
        sans:       ['var(--font-dm-sans)', 'system-ui', 'sans-serif'],
        // Montserrat — títulos, headings, KPIs, brand
        heading:    ['var(--font-montserrat)', 'system-ui', 'sans-serif'],
        // Roboto — cuerpo de texto largo, tablas, descripciones
        body:       ['var(--font-roboto)', 'system-ui', 'sans-serif'],
        // Aliases explícitos para uso directo
        montserrat: ['var(--font-montserrat)', 'system-ui', 'sans-serif'],
        roboto:     ['var(--font-roboto)', 'system-ui', 'sans-serif'],
        dm:         ['var(--font-dm-sans)', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        lg: '12px',
        md: '8px',
        sm: '4px',
      },
    },
  },
  plugins: [],
};
