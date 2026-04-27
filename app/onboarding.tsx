import React, { useState, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Dimensions,
    FlatList,
    ViewToken,
} from 'react-native';
import { useRouter } from 'expo-router';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withSpring,
    withTiming,
    interpolateColor,
} from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useAppTheme } from '../contexts/ThemeContext';
import { saveSettings } from '../services/storage';

const { width, height } = Dimensions.get('window');

interface StepData {
    key: string;
    titleKey: string;
    descKey: string;
    colors: string[];
}

const steps: StepData[] = [
    {
        key: '1',
        titleKey: 'onboardingStep1Title',
        descKey: 'onboardingStep1Desc',
        colors: ['#3B82F6', '#1E40AF'],
    },
    {
        key: '2',
        titleKey: 'onboardingStep2Title',
        descKey: 'onboardingStep2Desc',
        colors: ['#10B981', '#059669'],
    },
    {
        key: '3',
        titleKey: 'onboardingStep3Title',
        descKey: 'onboardingStep3Desc',
        colors: ['#F59E0B', '#D97706'],
    },
];

function StepIllustration({ step, color }: { step: string; color: string }) {
    if (step === '1') {
        return (
            <Svg width={180} height={180} viewBox="0 0 180 180">
                <Circle cx="90" cy="90" r="80" fill={color} opacity={0.15} />
                <Rect x="45" y="40" width="90" height="100" rx="12" fill="#FFF" opacity={0.9} />
                <Path d="M60 65 h60 M60 80 h60 M60 95 h40" stroke={color} strokeWidth="4" strokeLinecap="round" />
                <Circle cx="55" cy="65" r="4" fill={color} />
                <Circle cx="55" cy="80" r="4" fill={color} opacity={0.6} />
                <Circle cx="55" cy="95" r="4" fill={color} opacity={0.3} />
                <Rect x="100" y="25" width="35" height="30" rx="6" fill={color} />
                <Path d="M110 35 l5 8 l12 -12" stroke="#FFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
        );
    }
    if (step === '2') {
        return (
            <Svg width={180} height={180} viewBox="0 0 180 180">
                <Circle cx="90" cy="90" r="80" fill={color} opacity={0.15} />
                <Rect x="30" y="50" width="120" height="80" rx="10" fill="#FFF" opacity={0.9} />
                <Path d="M30 70 h120" stroke={color} strokeWidth="2" opacity={0.3} />
                {[0, 1, 2, 3, 4].map(i => (
                    <React.Fragment key={i}>
                        <Rect x={38 + i * 22} y="78" width={18} height={40} rx="4" fill={color} opacity={0.15 + i * 0.15} />
                    </React.Fragment>
                ))}
                <Circle cx="140" cy="40" r="20" fill={color} opacity={0.2} />
                <Path d="M133 40 h14 M140 33 v14" stroke={color} strokeWidth="3" strokeLinecap="round" />
            </Svg>
        );
    }
    return (
        <Svg width={180} height={180} viewBox="0 0 180 180">
            <Circle cx="90" cy="90" r="80" fill={color} opacity={0.15} />
            <Circle cx="90" cy="80" r="35" fill="#FFF" opacity={0.9} />
            <Path d="M75 75 l10 12 l20 -20" stroke={color} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            <Rect x="55" y="125" width="70" height="20" rx="10" fill={color} opacity={0.3} />
            <Circle cx="45" cy="50" r="8" fill={color} opacity={0.3} />
            <Circle cx="140" cy="120" r="6" fill={color} opacity={0.4} />
        </Svg>
    );
}

export default function OnboardingScreen() {
    const { colors, t, settings, updateSettings, rtl, isRTL } = useAppTheme();
    const router = useRouter();
    const [currentIndex, setCurrentIndex] = useState(0);
    const flatListRef = useRef<FlatList>(null);
    const dotScale = useSharedValue(1);

    const handleNext = () => {
        if (currentIndex < steps.length - 1) {
            flatListRef.current?.scrollToIndex({ index: currentIndex + 1, animated: true });
        } else {
            handleFinish();
        }
    };

    const handleSkip = () => handleFinish();

    const handleFinish = async () => {
        await updateSettings({ ...settings, onboardingComplete: true });
        router.replace('/(tabs)/dashboard');
    };

    const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
        if (viewableItems.length > 0 && viewableItems[0].index !== null) {
            setCurrentIndex(viewableItems[0].index);
            dotScale.value = withSpring(1.3, { damping: 10 });
            setTimeout(() => { dotScale.value = withSpring(1); }, 200);
        }
    }).current;

    const viewabilityConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;

    const isLast = currentIndex === steps.length - 1;

    const renderStep = ({ item }: { item: StepData }) => (
        <View style={[styles.stepContainer, { width }]}>
            <View style={styles.illustrationContainer}>
                <StepIllustration step={item.key} color={item.colors[0]} />
            </View>
            <Text style={[styles.stepTitle, { color: colors.text }]}>
                {t(item.titleKey as any)}
            </Text>
            <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>
                {t(item.descKey as any)}
            </Text>
        </View>
    );

    return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
            {/* Skip button */}
            {!isLast && (
                <TouchableOpacity style={styles.skipButton} onPress={handleSkip} activeOpacity={0.7}>
                    <Text style={[styles.skipText, { color: colors.textTertiary }]}>{t('skip')}</Text>
                </TouchableOpacity>
            )}

            {/* Welcome header */}
            <View style={styles.headerContainer}>
                <Text style={[styles.welcomeTitle, { color: colors.text }]}>{t('welcome')}</Text>
                <Text style={[styles.welcomeSubtitle, { color: colors.textSecondary }]}>
                    {t('welcomeSubtitle')}
                </Text>
            </View>

            {/* Steps carousel */}
            <FlatList
                ref={flatListRef}
                data={steps}
                renderItem={renderStep}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onViewableItemsChanged={onViewableItemsChanged}
                viewabilityConfig={viewabilityConfig}
                keyExtractor={item => item.key}
                bounces={false}
            />

            {/* Dots */}
            <View style={styles.dotsContainer}>
                {steps.map((_, i) => (
                    <View
                        key={i}
                        style={[
                            styles.dot,
                            {
                                backgroundColor: i === currentIndex ? colors.primary : colors.borderLight,
                                width: i === currentIndex ? 24 : 8,
                            },
                        ]}
                    />
                ))}
            </View>

            {/* Action button */}
            <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: colors.primary }]}
                onPress={handleNext}
                activeOpacity={0.8}
            >
                <Text style={styles.actionButtonText}>
                    {isLast ? t('getStarted') : t('next')}
                </Text>
            </TouchableOpacity>

            <View style={{ height: 40 }} />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingTop: 60,
    },
    skipButton: {
        position: 'absolute',
        top: 56,
        right: 24,
        zIndex: 10,
        padding: 8,
    },
    skipText: {
        fontSize: 15,
        fontWeight: '600',
    },
    headerContainer: {
        alignItems: 'center',
        paddingHorizontal: 32,
        marginBottom: 16,
    },
    welcomeTitle: {
        fontSize: 26,
        fontWeight: '800',
        textAlign: 'center',
        marginBottom: 8,
    },
    welcomeSubtitle: {
        fontSize: 15,
        textAlign: 'center',
        lineHeight: 22,
    },
    stepContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 40,
        paddingVertical: 20,
    },
    illustrationContainer: {
        marginBottom: 32,
    },
    stepTitle: {
        fontSize: 22,
        fontWeight: '700',
        textAlign: 'center',
        marginBottom: 12,
    },
    stepDesc: {
        fontSize: 15,
        textAlign: 'center',
        lineHeight: 24,
    },
    dotsContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 8,
        marginBottom: 32,
    },
    dot: {
        height: 8,
        borderRadius: 4,
    },
    actionButton: {
        marginHorizontal: 32,
        paddingVertical: 16,
        borderRadius: 16,
        alignItems: 'center',
    },
    actionButtonText: {
        color: '#FFF',
        fontSize: 17,
        fontWeight: '700',
    },
});
