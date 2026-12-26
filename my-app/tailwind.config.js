/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      // sampled from the official Surabhi 2027 logo art
      colors: {
        surabhi: {
          night: "#07201a",
          stage: "#0f3b2e",
          emerald: "#196751",
          gold: "#f3dc9a",
          cream: "#fbf4e0",
        },
      },
      fontFamily: {
        display: ['"Bodoni Moda"', "Didot", "Georgia", "serif"],
        sans: ["Utendo", "system-ui", "-apple-system", "sans-serif"],
      },
    },
  },
  plugins: [],
}
