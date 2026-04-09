/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#f4f8f5",
          100: "#dbe9dd",
          200: "#b7d2bc",
          300: "#8ab08f",
          400: "#608e65",
          500: "#416f47",
          600: "#32583a",
          700: "#294730",
          800: "#223a28",
          900: "#1c3021"
        },
        accent: {
          50: "#f5fafb",
          100: "#dceef1",
          200: "#badee4",
          300: "#8fc6d0",
          400: "#5ea7b6",
          500: "#41899a",
          600: "#356f7e",
          700: "#2e5b67",
          800: "#2a4b55",
          900: "#273f48"
        }
      },
      boxShadow: {
        card: "0 10px 30px rgba(19, 33, 23, 0.08)"
      },
      fontFamily: {
        sans: ["'Plus Jakarta Sans'", "system-ui", "sans-serif"]
      }
    }
  },
  plugins: []
};
