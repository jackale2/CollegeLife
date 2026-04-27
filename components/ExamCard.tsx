import React, { memo, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../contexts/ThemeContext';
import { Exam, EXAM_TYPE_COLORS } from '../types';

interface ExamCardProps {
    exam: Exam;
    onToggleReminder?: () => void;
    onLongPress?: () => void;
}

const ExamCard = memo(function ExamCard({ exam, onToggleReminder, onLongPress }: ExamCardProps) {
    const { colors, isDark, t, rtl, isRTL, dateLocale } = useAppTheme();

    const examDate = new Date(exam.date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const daysLeft = Math.ceil((examDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    const isPast = daysLeft < 0;
    const isUrgent = daysLeft <= 2 && daysLeft >= 0;
    const isNear = daysLeft <= 5 && daysLeft >= 0;

    const typeColor = EXAM_TYPE_COLORS[exam.type] || colors.primary;

    const typeLabel = useMemo(() => {
        const labels: Record<string, string> = {
            first_month: t('firstMonthLabel'),
            second_month: t('secondMonthLabel'),
            final: t('finalLabel'),
            quiz: t('quizLabel'),
            midterm: t('midtermLabel'),
            project: t('projectLabel'),
        };
        return labels[exam.type] || exam.type;
    }, [exam.type, t]);

    const daysConfig = isPast
        ? { label: t('examPassed'), color: colors.textTertiary, bg: isDark ? colors.surfaceVariant : colors.borderLight }
        : isUrgent
            ? { label: `${daysLeft} ${daysLeft === 1 ? t('dayLeftCount') : t('daysLeftCount')}`, color: colors.danger, bg: colors.dangerBackground }
            : isNear
                ? { label: `${daysLeft} ${t('daysLeftCount')}`, color: colors.warning, bg: colors.warningBackground }
                : { label: `${daysLeft} ${t('daysLeftCount')}`, color: colors.primary, bg: colors.primaryLight };

    return (
        <TouchableOpacity
            activeOpacity={0.8}
            onLongPress={onLongPress}
            style={[styles.card, { backgroundColor: colors.surface, opacity: isPast ? 0.6 : 1 }]}
        >
            <View style={[styles.topRow, rtl.row]}>
                {/* Type badge */}
                <View style={[styles.typeBadge, { backgroundColor: typeColor + '14' }]}>
                    <Text style={[styles.typeText, { color: typeColor }]}>{typeLabel}</Text>
                </View>
                {/* Days chip */}
                <View style={[styles.daysChip, { backgroundColor: daysConfig.bg }]}>
                    <Text style={[styles.daysText, { color: daysConfig.color }]}>{daysConfig.label}</Text>
                </View>
            </View>

            <Text style={[styles.subjectName, { color: colors.text }, rtl.textAlign, rtl.writingDirection]} numberOfLines={1}>
                {exam.subjectName}
            </Text>

            <View style={[styles.detailsRow, rtl.row]}>
                <View style={[styles.detail, rtl.row]}>
                    <Ionicons name="calendar-outline" size={16} color={colors.textTertiary} />
                    <Text style={[styles.detailText, { color: colors.textSecondary }, rtl.writingDirection]}>
                        {examDate.toLocaleDateString(dateLocale, { month: 'short', day: 'numeric' })}
                    </Text>
                </View>
                <View style={[styles.detail, rtl.row]}>
                    <Ionicons name="time-outline" size={16} color={colors.textTertiary} />
                    <Text style={[styles.detailText, { color: colors.textSecondary }]}>{exam.time}</Text>
                </View>
            </View>

            {exam.location ? (
                <View style={[styles.locationDetail, rtl.row]}>
                    <Ionicons name="location-outline" size={16} color={colors.textTertiary} />
                    <Text style={[styles.detailText, { color: colors.textSecondary }, rtl.writingDirection]} numberOfLines={1}>
                        {exam.location}
                    </Text>
                </View>
            ) : null}

            {/* Reminder toggle */}
            {!isPast && onToggleReminder && (
                <View style={[styles.divider, { backgroundColor: isDark ? colors.border : colors.borderLight }]} />
            )}
            {!isPast && onToggleReminder && (
                <TouchableOpacity
                    style={[styles.reminderBtn, rtl.row]}
                    onPress={onToggleReminder}
                    activeOpacity={0.6}
                >
                    <Ionicons
                        name={exam.reminderEnabled ? 'notifications' : 'notifications-outline'}
                        size={16}
                        color={exam.reminderEnabled ? colors.primary : colors.textTertiary}
                    />
                    <Text style={[styles.reminderText, { color: exam.reminderEnabled ? colors.primary : colors.textTertiary }]}>
                        {exam.reminderEnabled ? t('notifications') : t('notifications')}
                    </Text>
                </TouchableOpacity>
            )}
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
    topRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    typeBadge: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 10,
    },
    typeText: {
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 0.5,
        textTransform: 'uppercase',
    },
    daysChip: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 10,
    },
    daysText: {
        fontSize: 12,
        fontWeight: '700',
    },
    subjectName: {
        fontSize: 18,
        fontWeight: '700',
        marginBottom: 12,
        lineHeight: 24,
    },
    detailsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 20,
        marginBottom: 8,
    },
    detail: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    locationDetail: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 8,
    },
    detailText: {
        fontSize: 13,
        fontWeight: '600',
    },
    divider: {
        height: 1,
        width: '100%',
        marginVertical: 12,
    },
    reminderBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 4,
    },
    reminderText: {
        fontSize: 13,
        fontWeight: '600',
    },
});

export default ExamCard;
