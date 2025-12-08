/** @type {import('tailwindcss').Config} */
export default {
  // AQUI é onde o Tailwind procura por classes.
  content: [
    "./index.html",
    // Esta linha cobre todos os arquivos JS, TS, JSX e TSX dentro da pasta src/
    "./src/**/*.{js,ts,jsx,tsx}",
    // Esta linha cobre arquivos JS/JSX que possam estar diretamente na raiz do projeto (como o OneFile.jsx)
    "./*.{js,ts,jsx,tsx}" 
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
