/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#172438",
        muted: "#6d7b8e",
        brand: "#246b67",
        "brand-dark": "#1b5653",
      },
      boxShadow: {
        card: "0 8px 30px rgba(24, 42, 63, 0.06)",
      },
    },
  },
  plugins: [],
};
