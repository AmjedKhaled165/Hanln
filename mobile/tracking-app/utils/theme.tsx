import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColorScheme } from 'react-native';

type Theme = 'light' | 'dark';

interface ThemeContextType {
    theme: Theme;
    isDark: boolean;
    toggleTheme: () => void;
    colors: typeof lightColors;
}

export const lightColors = {
    background: '#f8f9fa',
    card: '#ffffff',
    text: '#333333',
    subText: '#666666',
    border: '#e0e0e0',
    primary: '#504DFF',
    tint: '#f5f5f5',
    icon: '#666666',
    danger: '#FF3B30',
    dangerBg: '#FFEBEE',
};

export const darkColors = {
    background: '#050505', // Near Black (Luxury feel)
    card: '#18181B',       // Zinc 900 (Neutral Dark Gray)
    text: '#FFFFFF',       // Pure White
    subText: '#A1A1AA',    // Zinc 400 (Neutral Gray)
    border: '#27272A',     // Zinc 800
    primary: '#504DFF',    // Brand Blue (Vibrant)
    tint: '#504DFF',       // Active tint matches Brand Blue
    icon: '#D4D4D8',       // Zinc 300
    danger: '#FF453A',
    dangerBg: '#2C0B0E',
};

const ThemeContext = createContext<ThemeContextType>({
    theme: 'light',
    isDark: false,
    toggleTheme: () => { },
    colors: lightColors,
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const systemScheme = useColorScheme();
    const [theme, setTheme] = useState<Theme>('light');

    useEffect(() => {
        // Load saved theme
        const loadTheme = async () => {
            const savedTheme = await AsyncStorage.getItem('app_theme');
            if (savedTheme) {
                setTheme(savedTheme as Theme);
            } else if (systemScheme) {
                setTheme(systemScheme);
            }
        };
        loadTheme();
    }, []);

    const toggleTheme = async () => {
        const newTheme = theme === 'light' ? 'dark' : 'light';
        setTheme(newTheme);
        await AsyncStorage.setItem('app_theme', newTheme);
    };

    const isDark = theme === 'dark';
    const colors = isDark ? darkColors : lightColors;

    return (
        <ThemeContext.Provider value={{ theme, isDark, toggleTheme, colors }}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = () => useContext(ThemeContext);
