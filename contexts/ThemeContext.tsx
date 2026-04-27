import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { useColorScheme, I18nManager, TextStyle, ViewStyle } from 'react-native';
import { getSettings, saveSettings } from '../services/storage';
import { AppSettings } from '../types';
import { setLanguage, t as translate, isRTL as checkRTL, getDateLocale } from '../services/i18n';

// RTL style helpers
export interface RTLStyles {
    textAlign: TextStyle;
    writingDirection: TextStyle;
    row: ViewStyle;
    rowReverse: ViewStyle;
    textInput: TextStyle;
    selfStart: ViewStyle;
    selfEnd: ViewStyle;
    iconFlip: ViewStyle;
}

// Refined calm & modern color palette
export const LightTheme = {
    dark: false,
    colors: {
        primary: '#1E40AF', // Deep Blue
        primaryLight: '#DBEAFE',
        accent: '#10B981', // Emerald
        background: '#F8FAFC',
        surface: '#FFFFFF',
        surfaceVariant: '#F1F5F9',
        text: '#0F172A',
        textSecondary: '#475569',
        textTertiary: '#94A3B8',
        border: '#E2E8F0',
        borderLight: '#F1F5F9',
        success: '#10B981',
        successBackground: 'rgba(16, 185, 129, 0.1)',
        danger: '#EF4444',
        dangerBackground: 'rgba(239, 68, 68, 0.1)',
        warning: '#F59E0B',
        warningBackground: 'rgba(245, 158, 11, 0.1)',
        card: '#FFFFFF',
        notification: '#EF4444',
        tabBar: '#FFFFFF',
        tabBarInactive: '#94A3B8',
        gradient: ['#1E40AF', '#3B82F6'],
        shadow: 'rgba(15, 23, 42, 0.05)',
    },
};

export const DarkTheme = {
    dark: true,
    colors: {
        primary: '#3B82F6',
        primaryLight: '#1E3A8A',
        accent: '#34D399',
        background: '#020617',
        surface: '#0F172A',
        surfaceVariant: '#1E293B',
        text: '#F8FAFC',
        textSecondary: '#94A3B8',
        textTertiary: '#64748B',
        border: '#334155',
        borderLight: '#1E293B',
        success: '#34D399',
        successBackground: 'rgba(52, 211, 153, 0.15)',
        danger: '#F87171',
        dangerBackground: 'rgba(248, 113, 113, 0.15)',
        warning: '#FBBF24',
        warningBackground: 'rgba(251, 191, 36, 0.15)',
        card: '#0F172A',
        notification: '#F87171',
        tabBar: '#020617',
        tabBarInactive: '#475569',
        gradient: ['#1E3A8A', '#020617'],
        shadow: 'rgba(0, 0, 0, 0.3)',
    },
};

export type ThemeColors = typeof LightTheme.colors;

interface ThemeContextType {
    isDark: boolean;
    colors: ThemeColors;
    toggleTheme: () => void;
    settings: AppSettings;
    updateSettings: (settings: Partial<AppSettings>) => void;
    t: typeof translate;
    isRTL: boolean;
    dateLocale: string;
    rtl: RTLStyles;
}

const defaultRTL: RTLStyles = {
    textAlign: { textAlign: 'left' },
    writingDirection: { writingDirection: 'ltr' },
    row: {},
    rowReverse: {},
    textInput: { textAlign: 'left', writingDirection: 'ltr' },
    selfStart: { alignSelf: 'flex-start' },
    selfEnd: { alignSelf: 'flex-end' },
    iconFlip: { transform: [{ scaleX: 1 }] },
};

const ThemeContext = createContext<ThemeContextType>({
    isDark: false,
    colors: LightTheme.colors,
    toggleTheme: () => { },
    settings: { darkMode: false, language: 'en', notificationsEnabled: true, studentName: '', studentEmail: '', onboardingComplete: false },
    updateSettings: () => { },
    t: translate,
    isRTL: false,
    dateLocale: 'en-US',
    rtl: defaultRTL,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const systemScheme = useColorScheme();
    const [settings, setSettings] = useState<AppSettings>({
        darkMode: false,
        language: 'en',
        notificationsEnabled: true,
        studentName: '',
        studentEmail: '',
        onboardingComplete: false,
    });
    const [loaded, setLoaded] = useState(false);

    useEffect(() => {
        (async () => {
            const saved = await getSettings();
            setSettings(saved);
            // Sync language on load
            const lang = (saved.language === 'ar' ? 'ar' : 'en') as 'en' | 'ar';
            setLanguage(lang);
            setLoaded(true);
        })();
    }, []);

    const toggleTheme = useCallback(() => {
        setSettings(prev => {
            const updated = { ...prev, darkMode: !prev.darkMode };
            saveSettings(updated);
            return updated;
        });
    }, []);

    const updateSettings = useCallback((partial: Partial<AppSettings>) => {
        setSettings(prev => {
            const updated = { ...prev, ...partial };
            // Sync language when it changes
            if (partial.language) {
                const lang = (partial.language === 'ar' ? 'ar' : 'en') as 'en' | 'ar';
                setLanguage(lang);
                // Prevent native RTL layout flipping, we only want text alignment
                if (I18nManager.isRTL || I18nManager.doLeftAndRightSwapInRTL) {
                    I18nManager.allowRTL(false);
                    I18nManager.forceRTL(false);
                }
            }
            saveSettings(updated);
            return updated;
        });
    }, []);

    const isDark = settings.darkMode;
    const colors = isDark ? DarkTheme.colors : LightTheme.colors;
    const isRtl = settings.language === 'ar';
    const dateLocale = getDateLocale();

    const rtlStyles: RTLStyles = useMemo(() => ({
        textAlign: { textAlign: isRtl ? 'right' : 'left' },
        writingDirection: { writingDirection: isRtl ? 'rtl' : 'ltr' },
        row: {}, // Removed native flipping based on user request
        rowReverse: {},
        textInput: { textAlign: isRtl ? 'right' : 'left', writingDirection: isRtl ? 'rtl' : 'ltr' },
        selfStart: { alignSelf: isRtl ? 'flex-end' : 'flex-start' },
        selfEnd: { alignSelf: isRtl ? 'flex-start' : 'flex-end' },
        iconFlip: { transform: [{ scaleX: isRtl ? -1 : 1 }] },
    }), [isRtl]);

    const value = useMemo(
        () => ({ isDark, colors, toggleTheme, settings, updateSettings, t: translate, isRTL: isRtl, dateLocale, rtl: rtlStyles }),
        [isDark, colors, toggleTheme, settings, updateSettings, isRtl, dateLocale, rtlStyles]
    );

    if (!loaded) return null;

    return (
        <ThemeContext.Provider value={value}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useAppTheme() {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error('useAppTheme must be used within a ThemeProvider');
    }
    return context;
}
