/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        qms: {
          blue: "#2563EB",
          "blue-light": "#EFF6FF",
          slate: "#0F172A",
          muted: "#64748B",
          border: "#E2E8F0",
          card: "#FFFFFF",
          bg: "#F1F5F9",
          critical: "#DC2626",
          "critical-bg": "#FEF2F2",
          "critical-border": "#FECACA",
          major: "#D97706",
          "major-bg": "#FFFBEB",
          "major-border": "#FDE68A",
          minor: "#16A34A",
          "minor-bg": "#F0FDF4",
          "minor-border": "#BBF7D0",
        },
      },
      animation: {
        "field-update": "fieldUpdate 1.6s ease-out forwards",
        "slide-up": "slideUp 0.3s ease-out",
        "fade-in": "fadeIn 0.25s ease-out",
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "typing": "typing 1.2s steps(3, end) infinite",
      },
      keyframes: {
        fieldUpdate: {
          "0%":   { backgroundColor: "#EFF6FF", borderColor: "#93C5FD" },
          "20%":  { backgroundColor: "#DBEAFE", borderColor: "#3B82F6" },
          "100%": { backgroundColor: "#F8FAFC", borderColor: "#E2E8F0" },
        },
        slideUp: {
          "0%":   { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        fadeIn: {
          "0%":   { opacity: "0" },
          "100%": { opacity: "1" },
        },
      },
      boxShadow: {
        card: "0 1px 3px 0 rgba(0,0,0,0.06), 0 1px 2px -1px rgba(0,0,0,0.04)",
        "card-hover": "0 4px 12px 0 rgba(0,0,0,0.08)",
        "panel": "0 2px 8px 0 rgba(15,23,42,0.06)",
      },
    },
  },
  plugins: [],
};
