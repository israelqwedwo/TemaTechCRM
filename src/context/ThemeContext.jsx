/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext } from 'react';

// The portal is light-only (a dark mode was removed for design consistency). This stays as a
// tiny shim so any component that still calls useTheme() keeps working.
const ThemeContext = createContext({ theme: 'light', toggleTheme: () => {} });

export const ThemeProvider = ({ children }) => {
  if (typeof document !== 'undefined') document.documentElement.classList.remove('dark');
  return <ThemeContext.Provider value={{ theme: 'light', toggleTheme: () => {} }}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => useContext(ThemeContext);
