/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./client/index.html', './client/src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        px: {
          bg: '#0c0524',
          panel: '#190e3d',
          surface: '#2a185c',
          border: '#6c3fd1',
          cyan: '#3df2e6',
          gold: '#f7c948',
          snow: '#e6f6ff',
          ice: '#8db2e6',
          grinch: '#4cd964',
          santa: '#e83b4a',
          duende: '#2ec4b6',
          reno: '#e69138',
          ink: '#070314'
        }
      },
      fontFamily: {
        pixelTitle: ['"Chakra Petch"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        pixelBody: ['"Chakra Petch"', 'ui-sans-serif', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
};
