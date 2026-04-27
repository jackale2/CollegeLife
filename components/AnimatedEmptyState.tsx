import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, Circle, Rect, Ellipse, Text as SvgText } from 'react-native-svg';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withRepeat,
    withTiming,
    withSequence,
    withSpring,
    Easing,
} from 'react-native-reanimated';
import { useAppTheme } from '../contexts/ThemeContext';

interface AnimatedEmptyStateProps {
    type: 'tasks' | 'exams' | 'subjects' | 'default';
    message: string;
}

export default function AnimatedEmptyState({ type, message }: AnimatedEmptyStateProps) {
    const { colors, rtl } = useAppTheme();

    // Animation values
    const floatY = useSharedValue(0);
    const scale = useSharedValue(0.9);

    useEffect(() => {
        // Floating animation
        floatY.value = withRepeat(
            withSequence(
                withTiming(-8, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
                withTiming(0, { duration: 1500, easing: Easing.inOut(Easing.ease) })
            ),
            -1,
            true
        );

        // Initial pop-in scale
        scale.value = withSpring(1, { damping: 12, stiffness: 100 });
    }, []);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [
            { translateY: floatY.value },
            { scale: scale.value }
        ],
    }));

    const renderIllustration = () => {
        switch (type) {
            case 'tasks':
                return (
                    <Animated.View style={animatedStyle}>
                        <Svg width={120} height={120} viewBox="0 0 120 120">
                            <Circle cx="60" cy="60" r="50" fill={colors.surfaceVariant} opacity={0.5} />
                            <Rect x="30" y="25" width="60" height="70" rx="8" fill={colors.background} stroke={colors.border} strokeWidth="3" />
                            <Path d="M40 45 h40 M40 60 h40 M40 75 h20" stroke={colors.borderLight} strokeWidth="4" strokeLinecap="round" />
                            <Rect x="35" y="40" width="8" height="8" rx="2" fill={colors.primaryLight} />
                            <Rect x="35" y="55" width="8" height="8" rx="2" fill={colors.borderLight} />
                            <Rect x="35" y="70" width="8" height="8" rx="2" fill={colors.borderLight} />
                            <Path d="M45 45 l5 -5 M55 55 l-5 5" stroke={colors.primary} strokeWidth="2" strokeLinecap="round" opacity={0.7} />
                            <Circle cx="20" cy="30" r="6" fill={colors.accent} opacity={0.6} />
                            <Circle cx="100" cy="90" r="4" fill={colors.primary} opacity={0.4} />
                        </Svg>
                    </Animated.View>
                );
            case 'exams':
                return (
                    <Animated.View style={animatedStyle}>
                        <Svg width={120} height={120} viewBox="0 0 120 120">
                            <Circle cx="60" cy="60" r="50" fill={colors.surfaceVariant} opacity={0.5} />
                            <Rect x="25" y="30" width="70" height="60" rx="6" fill={colors.background} stroke={colors.border} strokeWidth="3" />
                            <Rect x="35" y="20" width="50" height="20" rx="4" fill={colors.primary} />
                            <Path d="M45 30 h30" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity={0.8} />
                            <Path d="M40 60 h40 M40 75 h20" stroke={colors.borderLight} strokeWidth="4" strokeLinecap="round" />
                            <SvgText x="85" y="55" fill={colors.danger} fontSize="14" fontWeight="bold" textAnchor="middle">A+</SvgText>
                            <Circle cx="25" cy="85" r="5" fill={colors.warning} opacity={0.6} />
                            <Circle cx="100" cy="30" r="8" fill={colors.success} opacity={0.4} />
                        </Svg>
                    </Animated.View>
                );
            case 'subjects':
                return (
                    <Animated.View style={animatedStyle}>
                        <Svg width={120} height={120} viewBox="0 0 120 120">
                            <Circle cx="60" cy="60" r="50" fill={colors.surfaceVariant} opacity={0.5} />
                            <Path d="M20 80 L100 80 L95 65 L25 65 Z" fill={colors.primary} />
                            <Path d="M25 65 L95 65 L90 50 L30 50 Z" fill={colors.accent} opacity={0.8} />
                            <Path d="M30 50 L90 50 L85 35 L35 35 Z" fill={colors.success} opacity={0.6} />
                            <Path d="M70 35 V20 L75 25 L80 20 V35 Z" fill={colors.danger} />
                            <Circle cx="20" cy="40" r="4" fill={colors.primary} opacity={0.5} />
                            <Circle cx="100" cy="85" r="6" fill={colors.accent} opacity={0.4} />
                        </Svg>
                    </Animated.View>
                );
            default:
                return (
                    <Animated.View style={animatedStyle}>
                        <Svg width={120} height={120} viewBox="0 0 120 120">
                            <Circle cx="60" cy="60" r="50" fill={colors.surfaceVariant} opacity={0.5} />
                            <Circle cx="60" cy="60" r="30" fill={colors.background} stroke={colors.border} strokeWidth="3" />
                            <Path d="M50 50 L70 70 M70 50 L50 70" stroke={colors.textTertiary} strokeWidth="4" strokeLinecap="round" />
                        </Svg>
                    </Animated.View>
                );
        }
    };

    return (
        <View style={styles.container}>
            {renderIllustration()}
            <Text style={[styles.message, { color: colors.textTertiary }, rtl.textAlign]}>
                {message}
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        gap: 16,
    },
    message: {
        fontSize: 14,
        lineHeight: 20,
        textAlign: 'center',
    },
});
