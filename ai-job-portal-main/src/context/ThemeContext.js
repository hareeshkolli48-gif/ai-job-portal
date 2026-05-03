import { createContext, useState } from "react";

export const ThemeContext = createContext();

export default function ThemeProvider({ children }) {
  const [dark, setDark] = useState(false);

  return (
    <ThemeContext.Provider value={{ dark, setDark }}>
      <div style={{
        background: dark ? "#111" : "#f5f6fa",
        color: dark ? "white" : "black",
        minHeight: "100vh"
      }}>
        {children}
      </div>
    </ThemeContext.Provider>
  );
}