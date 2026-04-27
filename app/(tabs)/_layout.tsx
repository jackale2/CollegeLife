import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Platform, Animated } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { useAppTheme } from '../../contexts/ThemeContext';

type TabName = 'dashboard' | 'subjects' | 'schedule' | 'exams' | 'planner';

const TAB_ICONS: Record<TabName, { active: keyof typeof Ionicons.glyphMap; inactive: keyof typeof Ionicons.glyphMap }> = {
    dashboard: { active: 'grid', inactive: 'grid-outline' },
    subjects: { active: 'book', inactive: 'book-outline' },
    schedule: { active: 'time', inactive: 'time-outline' },
    exams: { active: 'calendar', inactive: 'calendar-outline' },
    planner: { active: 'checkbox', inactive: 'checkbox-outline' },
};

function TabIcon({ name, label, focused }: { name: TabName; label: string; focused: boolean }) {
    const { colors } = useAppTheme();
    const icons = TAB_ICONS[name];
    const scaleAnim = useRef(new Animated.Value(focused ? 1.15 : 1)).current;

    useEffect(() => {
        Animated.spring(scaleAnim, {
            toValue: focused ? 1.15 : 1,
            friction: 5,
            tension: 50,
            useNativeDriver: true,
        }).start();
    }, [focused, scaleAnim]);

    return (
        <View style={styles.tabIconContainer}>
            {focused && <View style={[styles.activeIndicator, { backgroundColor: colors.primary + '14' }]} />}
            <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
                <Ionicons
                    name={focused ? icons.active : icons.inactive}
                    size={22}
                    color={focused ? colors.primary : colors.tabBarInactive}
                />
            </Animated.View>
            <Text
                style={[
                    styles.tabLabel,
                    { color: focused ? colors.primary : colors.tabBarInactive },
                    focused && styles.tabLabelActive,
                ]}
                numberOfLines={1}
            >
                {label}
            </Text>
        </View>
    );
}

export default function TabLayout() {
    const { colors, isDark, t } = useAppTheme();

    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarShowLabel: false,
                tabBarBackground: () => (
                    <BlurView
                        tint={isDark ? "dark" : "light"}
                        intensity={85}
                        style={StyleSheet.absoluteFill}
                    />
                ),
                tabBarStyle: {
                    position: 'absolute',
                    backgroundColor: isDark ? 'rgba(15, 23, 42, 0.7)' : 'rgba(255, 255, 255, 0.7)',
                    borderTopWidth: 1,
                    borderTopColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)',
                    height: Platform.OS === 'ios' ? 88 : 68,
                    paddingTop: 8,
                    paddingBottom: Platform.OS === 'ios' ? 28 : 8,
                    elevation: 0,
                },
            }}
        >
            <Tabs.Screen
                name="dashboard"
                options={{
                    tabBarIcon: ({ focused }) => (
                        <TabIcon name="dashboard" label={t('dashboard')} focused={focused} />
                    ),
                }}
            />
            <Tabs.Screen
                name="subjects"
                options={{
                    tabBarIcon: ({ focused }) => (
                        <TabIcon name="subjects" label={t('subjects')} focused={focused} />
                    ),
                }}
            />
            <Tabs.Screen
                name="schedule"
                options={{
                    tabBarIcon: ({ focused }) => (
                        <TabIcon name="schedule" label={t('schedule')} focused={focused} />
                    ),
                }}
            />
            <Tabs.Screen
                name="exams"
                options={{
                    tabBarIcon: ({ focused }) => (
                        <TabIcon name="exams" label={t('exams')} focused={focused} />
                    ),
                }}
            />
            <Tabs.Screen
                name="planner"
                options={{
                    tabBarIcon: ({ focused }) => (
                        <TabIcon name="planner" label={t('planner')} focused={focused} />
                    ),
                }}
            />
        </Tabs>
    );
}

const styles = StyleSheet.create({
    tabIconContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 16,
        paddingVertical: 4,
        position: 'relative',
        minWidth: 64,
    },
    activeIndicator: {
        position: 'absolute',
        top: 0,
        left: 4,
        right: 4,
        bottom: 0,
        borderRadius: 12,
    },
    tabLabel: {
        fontSize: 10,
        fontWeight: '500',
        marginTop: 4,
        letterSpacing: 0.2,
    },
    tabLabelActive: {
        fontWeight: '700',
    },
});
