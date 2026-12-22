/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          50: "#EEF2FF",
          100: "#E0E7FF",
          700: "#1E3A6E",
          800: "#14264C",
          900: "#0B1736",
          950: "#070F24",
        },
        brand: {
          purple: "#6D28D9",
          violet: "#7C3AED",
          sky: "#38BDF8",
          ice: "#E0F2FE",
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Inter"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 10px 30px -10px rgba(11, 23, 54, 0.12)",
        glow: "0 14px 36px -8px rgba(109, 40, 217, 0.35)",
      },
      keyframes: {
        floatSlow: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" },
        },
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(14px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "float-slow": "floatSlow 5s ease-in-out infinite",
        "fade-up": "fadeUp 0.5s ease-out forwards",
      },
    },
  },
  plugins: [],
};
