import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withRepeat,
    withTiming,
    Easing,
} from 'react-native-reanimated';
import { useAppTheme } from '../contexts/ThemeContext';

interface SkeletonProps {
    width?: number | string;
    height?: number;
    borderRadius?: number;
    style?: any;
}

function SkeletonBlock({ width = '100%', height = 16, borderRadius = 8, style }: SkeletonProps) {
    const { colors, isDark } = useAppTheme();
    const opacity = useSharedValue(0.3);

    useEffect(() => {
        opacity.value = withRepeat(
            withTiming(0.7, { duration: 800, easing: Easing.inOut(Easing.ease) }),
            -1,
            true
        );
    }, []);

    const animStyle = useAnimatedStyle(() => ({
        opacity: opacity.value,
    }));

    return (
        <Animated.View
            style={[
                {
                    width: width as any,
                    height,
                    borderRadius,
                    backgroundColor: isDark ? '#334155' : '#E2E8F0',
                },
                animStyle,
                style,
            ]}
        />
    );
}

export function CardSkeleton() {
    const { colors } = useAppTheme();
    return (
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
            <View style={styles.cardHeader}>
                <SkeletonBlock width={80} height={24} borderRadius={10} />
                <SkeletonBlock width={60} height={24} borderRadius={10} />
            </View>
            <SkeletonBlock width="70%" height={20} style={{ marginBottom: 12 }} />
            <SkeletonBlock width="50%" height={14} />
        </View>
    );
}

export function ListItemSkeleton() {
    const { colors } = useAppTheme();
    return (
        <View style={[styles.listItem, { backgroundColor: colors.surface }]}>
            <SkeletonBlock width={24} height={24} borderRadius={6} />
            <View style={styles.listContent}>
                <SkeletonBlock width="60%" height={16} style={{ marginBottom: 6 }} />
                <SkeletonBlock width="40%" height={12} />
            </View>
        </View>
    );
}

export function DashboardSkeleton() {
    return (
        <View style={styles.dashboardContainer}>
            <SkeletonBlock width="50%" height={28} style={{ marginBottom: 4 }} />
            <SkeletonBlock width="30%" height={14} style={{ marginBottom: 24 }} />
            <CardSkeleton />
            <CardSkeleton />
            <View style={{ marginTop: 8 }}>
                <SkeletonBlock width="40%" height={18} style={{ marginBottom: 12 }} />
                <ListItemSkeleton />
                <ListItemSkeleton />
                <ListItemSkeleton />
            </View>
        </View>
    );
}

export default SkeletonBlock;

const styles = StyleSheet.create({
    card: {
        borderRadius: 20,
        padding: 16,
        marginBottom: 16,
        gap: 8,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    listItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 10,
        paddingHorizontal: 4,
    },
    listContent: {
        flex: 1,
    },
    dashboardContainer: {
        padding: 20,
    },
});
