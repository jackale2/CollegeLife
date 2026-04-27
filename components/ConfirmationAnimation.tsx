import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withSpring,
    withSequence,
    withTiming,
    runOnJS,
} from 'react-native-reanimated';
import { useAppTheme } from '../contexts/ThemeContext';

interface ConfirmationAnimationProps {
    visible: boolean;
    message: string;
    type?: 'success' | 'error' | 'warning';
    onFinish?: () => void;
}

export default function ConfirmationAnimation({
    visible,
    message,
    type = 'success',
    onFinish,
}: ConfirmationAnimationProps) {
    const { colors } = useAppTheme();
    const scale = useSharedValue(0);
    const opacity = useSharedValue(0);

    useEffect(() => {
        if (visible) {
            scale.value = withSequence(
                withSpring(1.1, { damping: 8, stiffness: 200 }),
                withSpring(1, { damping: 12, stiffness: 100 })
            );
            opacity.value = withTiming(1, { duration: 200 });

            const timeout = setTimeout(() => {
                opacity.value = withTiming(0, { duration: 300 });
                scale.value = withTiming(0.8, { duration: 300 });
                if (onFinish) {
                    setTimeout(() => runOnJS(onFinish)(), 350);
                }
            }, 1500);

            return () => clearTimeout(timeout);
        } else {
            scale.value = 0;
            opacity.value = 0;
        }
    }, [visible]);

    const animStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
        opacity: opacity.value,
    }));

    if (!visible) return null;

    const bgColor = type === 'success' ? colors.success : type === 'error' ? colors.danger : colors.warning;
    const icon = type === 'success' ? '✓' : type === 'error' ? '✕' : '!';

    return (
        <View style={styles.overlay} pointerEvents="none">
            <Animated.View style={[styles.container, { backgroundColor: bgColor }, animStyle]}>
                <Text style={styles.icon}>{icon}</Text>
                <Text style={styles.message}>{message}</Text>
            </Animated.View>
        </View>
    );
}

const styles = StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 999,
    },
    container: {
        width: 160,
        height: 160,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 20,
        elevation: 10,
    },
    icon: {
        fontSize: 48,
        fontWeight: '700',
        color: '#FFF',
    },
    message: {
        fontSize: 13,
        fontWeight: '600',
        color: 'rgba(255,255,255,0.9)',
        textAlign: 'center',
        paddingHorizontal: 16,
    },
});
