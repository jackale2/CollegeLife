import React, { memo, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../contexts/ThemeContext';
import { Subject, calculateTotal, getPassStatus } from '../types';

interface SubjectCardProps {
    subject: Subject;
    onPress: () => void;
}

const SubjectCard = memo(function SubjectCard({ subject, onPress }: SubjectCardProps) {
    const { colors, isDark, t, rtl, isRTL } = useAppTheme();
    const total = calculateTotal(subject.grades);
    const status = getPassStatus(total);
    const percentage = total !== null ? Math.min(total, 100) : 0;

    const semesterScore = (subject.grades.firstMonth ?? 0) + (subject.grades.secondMonth ?? 0);
    const finalScore = subject.grades.finalExam ?? 0;

    // Animated progress bar
    const progressAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.timing(progressAnim, {
            toValue: percentage,
            duration: 900,
            useNativeDriver: false,
        }).start();
    }, [percentage]);

    const progressWidth = progressAnim.interpolate({
        inputRange: [0, 100],
        outputRange: ['0%', '100%'],
    });

    const statusConfig = {
        passing: {
            label: t('passing'),
            color: colors.success,
            bg: colors.successBackground,
            icon: 'checkmark-circle' as const,
        },
        at_risk: {
            label: t('atRisk'),
            color: colors.warning,
            bg: colors.warningBackground,
            icon: 'alert-circle' as const,
        },
        new: {
            label: t('new'),
            color: colors.primary,
            bg: colors.primaryLight,
            icon: 'sparkles' as const,
        },
    };

    const s = statusConfig[status];

    return (
        <TouchableOpacity activeOpacity={0.8} onPress={onPress} style={[styles.card, { backgroundColor: colors.surface }]}>
            <View style={styles.header}>
                <View style={[styles.iconContainer, { backgroundColor: subject.color + '1A' }]}>
                    <Ionicons name="book" size={20} color={subject.color} />
                </View>
                <View style={[styles.statusBadge, { backgroundColor: s.bg }]}>
                    <Ionicons name={s.icon} size={12} color={s.color} />
                    <Text style={[styles.statusText, { color: s.color }]}>{s.label}</Text>
                </View>
            </View>

            <View style={styles.content}>
                <View style={styles.nameContainer}>
                    <Text style={[styles.name, { color: colors.text }, rtl.textAlign, rtl.writingDirection]} numberOfLines={1}>
                        {subject.name}
                    </Text>
                    {subject.professor ? (
                        <Text style={[styles.professor, { color: colors.textSecondary }, rtl.textAlign, rtl.writingDirection]} numberOfLines={1}>
                            {subject.professor}
                        </Text>
                    ) : null}
                </View>

                {/* Grade and Semester breakdown */}
                <View style={[styles.gradeRow, rtl.row]}>
                    <Text style={[styles.gradeValue, { color: colors.text }]}>
                        {total !== null ? `${total}%` : '--'}
                    </Text>
                    <View style={styles.gradeTextContainer}>
                        <Text style={[styles.gradeLabel, { color: colors.textTertiary }, rtl.writingDirection]}>
                            {t('gradeProgress')}
                        </Text>
                        {total !== null && (
                            <Text style={[styles.semesterLabel, { color: colors.textSecondary }, rtl.writingDirection]}>
                                {t('semesterWork')}: {semesterScore}/50  •  {t('final')}: {finalScore}/50
                            </Text>
                        )}
                    </View>
                </View>

                {/* Animated Progress bar */}
                <View style={[styles.progressTrack, { backgroundColor: isDark ? colors.surfaceVariant : colors.borderLight }]}>
                    <Animated.View
                        style={[
                            styles.progressFill,
                            {
                                backgroundColor: status === 'passing' ? colors.success : status === 'at_risk' ? colors.warning : colors.primary,
                                width: progressWidth,
                            },
                        ]}
                    />
                </View>
            </View>
        </TouchableOpacity>
    );
});

const styles = StyleSheet.create({
    card: {
        borderRadius: 20,
        padding: 16,
        marginBottom: 16,
        shadowColor: 'rgba(0,0,0,0.06)',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 1,
        shadowRadius: 12,
        elevation: 2,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    iconContainer: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
    },
    content: {
        gap: 12,
    },
    nameContainer: {},
    name: {
        fontSize: 18,
        fontWeight: '700',
        lineHeight: 24,
    },
    professor: {
        fontSize: 13,
        marginTop: 4,
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        gap: 4,
    },
    statusText: {
        fontSize: 11,
        fontWeight: '700',
    },
    gradeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginTop: 4,
    },
    gradeValue: {
        fontSize: 28,
        fontWeight: '800',
    },
    gradeTextContainer: {
        flex: 1,
        justifyContent: 'center',
    },
    gradeLabel: {
        fontSize: 12,
        fontWeight: '600',
    },
    semesterLabel: {
        fontSize: 11,
        fontWeight: '400',
        marginTop: 2,
    },
    progressTrack: {
        height: 8,
        borderRadius: 4,
        overflow: 'hidden',
        marginTop: 4,
    },
    progressFill: {
        height: '100%',
        borderRadius: 4,
    },
});

export default SubjectCard;
