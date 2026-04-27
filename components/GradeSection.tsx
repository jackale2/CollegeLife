import React, { memo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useAppTheme } from '../contexts/ThemeContext';
import { Subject, calculateTotal } from '../types';

interface GradeSectionProps {
    subject: Subject;
}

const GradeSection = memo(function GradeSection({ subject }: GradeSectionProps) {
    const { colors, isDark, t, rtl } = useAppTheme();
    const total = calculateTotal(subject.grades);
    const percentage = total !== null ? Math.min(total, 100) : 0;

    // SVG circle calculations
    const size = 160;
    const strokeWidth = 10;
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (percentage / 100) * circumference;

    const grades = [
        {
            label: t('firstMonthLabel'),
            value: subject.grades.firstMonth,
            isDashed: false,
        },
        {
            label: t('secondMonthLabel'),
            value: subject.grades.secondMonth,
            isDashed: false,
        },
        {
            label: t('finalLabel'),
            value: subject.grades.finalExam,
            isDashed: subject.grades.finalExam === null,
        },
    ];

    return (
        <View style={[styles.container, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
            {/* Circular Progress */}
            <View style={styles.progressContainer}>
                <Svg width={size} height={size} style={styles.svg}>
                    {/* Background Circle */}
                    <Circle
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        stroke={isDark ? '#1e293b' : '#f1f5f9'}
                        strokeWidth={strokeWidth}
                        fill="transparent"
                    />
                    {/* Progress Circle */}
                    <Circle
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        stroke={colors.primary}
                        strokeWidth={strokeWidth}
                        fill="transparent"
                        strokeDasharray={circumference}
                        strokeDashoffset={offset}
                        strokeLinecap="round"
                        transform={`rotate(-90, ${size / 2}, ${size / 2})`}
                    />
                </Svg>
                <View style={styles.percentageOverlay}>
                    <Text style={[styles.percentageText, { color: isDark ? '#FFFFFF' : colors.primary }]}>
                        {total !== null ? total : '--'}
                        <Text style={styles.percentSign}>%</Text>
                    </Text>
                    <Text style={[styles.avgLabel, { color: colors.textSecondary }, rtl.writingDirection]}>{t('currentAvg')}</Text>
                </View>
            </View>

            {/* Grade Inputs Grid */}
            <View style={styles.gradeGrid}>
                {grades.map((grade, index) => (
                    <View
                        key={index}
                        style={[
                            styles.gradeBox,
                            {
                                backgroundColor: isDark ? 'rgba(30, 41, 59, 0.5)' : colors.background,
                                borderColor: grade.isDashed
                                    ? (isDark ? '#475569' : '#cbd5e1')
                                    : (isDark ? '#334155' : '#e2e8f0'),
                                borderStyle: grade.isDashed ? 'dashed' : 'solid',
                            },
                        ]}
                    >
                        <Text style={[styles.gradeLabel, { color: colors.textSecondary }]}>
                            {grade.label}
                        </Text>
                        <Text
                            style={[
                                styles.gradeValue,
                                {
                                    color: grade.value !== null
                                        ? (isDark ? '#FFFFFF' : colors.text)
                                        : colors.textTertiary,
                                },
                            ]}
                        >
                            {grade.value !== null ? `${grade.value}%` : '-'}
                        </Text>
                    </View>
                ))}
            </View>
        </View>
    );
});

const styles = StyleSheet.create({
    container: {
        borderRadius: 12,
        padding: 24,
        borderWidth: 1,
        alignItems: 'center',
        gap: 24,
        shadowColor: 'rgba(0,0,0,0.08)',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 1,
        shadowRadius: 8,
        elevation: 2,
    },
    progressContainer: {
        width: 160,
        height: 160,
        justifyContent: 'center',
        alignItems: 'center',
    },
    svg: {
        position: 'absolute',
    },
    percentageOverlay: {
        alignItems: 'center',
    },
    percentageText: {
        fontSize: 40,
        fontWeight: '700',
    },
    percentSign: {
        fontSize: 20,
    },
    avgLabel: {
        fontSize: 12,
        fontWeight: '500',
        marginTop: 4,
    },
    gradeGrid: {
        flexDirection: 'row',
        gap: 12,
        width: '100%',
    },
    gradeBox: {
        flex: 1,
        padding: 12,
        borderRadius: 8,
        borderWidth: 1,
        alignItems: 'center',
        gap: 8,
    },
    gradeLabel: {
        fontSize: 10,
        fontWeight: '500',
        letterSpacing: 0.5,
        textAlign: 'center',
        textTransform: 'uppercase',
    },
    gradeValue: {
        fontSize: 20,
        fontWeight: '700',
    },
});

export default GradeSection;
