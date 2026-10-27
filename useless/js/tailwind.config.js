/**
 * SparkDuo — Shared Tailwind CSS Configuration
 * "Artisanal Match & Sunlit Clay" Design System
 *
 * Usage: Include this file in every HTML page AFTER the Tailwind CDN script:
 *   <script src="https://cdn.tailwindcss.com/3.4.17"></script>
 *   <script src="js/tailwind.config.js"></script>
 */

tailwind.config = {
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        serif: ['"Fraunces"', 'Lora', 'Georgia', 'serif'],
        display: ['"Fraunces"', 'Lora', 'Georgia', 'serif'],
      },
      colors: {
        spark: {
          // Base & Surface
          canvas: '#F7F4EE',
          dark: '#1A1B20',
          surface: '#FFFFFF',
          surfaceDark: '#24262D',
          subtle: '#EFECE5',
          border: '#E5DFD5',

          // Text
          text: '#1A1B20',
          textSecondary: '#63646B',
          textOnDark: '#F7F4EE',
          textOnDarkSecondary: '#A3A4AD',

          // Brand Accents
          clay: '#D45D43',
          clayLight: '#E07A63',
          clayDark: '#B84A35',
          ochre: '#E2A03F',
          ochreLight: '#EDBB6A',
          sage: '#507255',
          sageLight: '#6A8E6F',
          tint: '#FBECE8',

          // Gradient anchors (legacy compatibility)
          gradient1: '#D45D43',
          gradient2: '#E2A03F',

          // Legacy rose shades (backward compat for existing markup)
          50: '#FBECE8',
          100: '#F8DBD4',
          200: '#F0B5A8',
          400: '#E07A63',
          500: '#D45D43',
          600: '#B84A35',
        }
      },
      boxShadow: {
        'card': '0 8px 24px -4px rgba(26, 27, 32, 0.06), 0 2px 6px -1px rgba(26, 27, 32, 0.04)',
        'spark-glow': '0 14px 34px -6px rgba(212, 93, 67, 0.18)',
        'glow': '0 0 20px rgba(212, 93, 67, 0.25)',
        'glow-lg': '0 0 50px -10px rgba(212, 93, 67, 0.3)',
        'glow-amber': '0 0 35px -5px rgba(226, 160, 63, 0.3)',
        'timer': '0 0 15px rgba(226, 160, 63, 0.4)',
        'elevated': '0 20px 60px -15px rgba(26, 27, 32, 0.12)',
      },
      borderRadius: {
        'card': '24px',
        'inner': '16px',
      }
    }
  }
};
