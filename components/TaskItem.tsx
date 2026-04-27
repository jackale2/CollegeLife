import React, { memo, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useAppTheme } from '../contexts/ThemeContext';
import { StudyTask } from '../types';

interface TaskItemProps {
    task: StudyTask;
    onToggle: (task: StudyTask) => void;
    onPress?: (task: StudyTask) => void;
    onLongPress?: (task: StudyTask) => void;
    variant?: 'planner' | 'dashboard';
}

const SUBJECT_COLORS: Record<string, { bg: string; text: string }> = {
    mathematics: { bg: 'rgba(20, 184, 166, 0.1)', text: '#14B8A6' },
    history: { bg: 'rgba(245, 158, 11, 0.1)', text: '#f59e0b' },
    chemistry: { bg: 'rgba(168, 85, 247, 0.1)', text: '#a855f7' },
    literature: { bg: 'rgba(244, 63, 94, 0.1)', text: '#f43f5e' },
    physics: { bg: 'rgba(59, 130, 246, 0.1)', text: '#3b82f6' },
    economics: { bg: 'rgba(16, 185, 129, 0.1)', text: '#10b981' },
    default: { bg: 'rgba(30, 59, 138, 0.1)', text: '#1e3b8a' },
};

const getSubjectColor = (name: string) => {
    const lower = name.toLowerCase();
    for (const key of Object.keys(SUBJECT_COLORS)) {
        if (lower.includes(key)) return SUBJECT_COLORS[key];
    }
    return SUBJECT_COLORS.default;
};

const TaskItem = memo(function TaskItem({ task, onToggle, onPress, onLongPress, variant = 'planner' }: TaskItemProps) {
    const { colors, t, rtl } = useAppTheme();
    const subjectColor = getSubjectColor(task.subjectName);

    const handleToggle = useCallback(() => {
        onToggle(task);
    }, [task, onToggle]);

    const getProgressLabel = () => {
        if (task.completed) return t('completed');
        if (task.progress > 0) return t('inProgress');
        return t('notStarted');
    };

    const getProgressColor = () => {
        if (task.completed) return '#14B8A6';
        if (task.progress > 0) return '#f59e0b';
        return colors.textTertiary;
    };

    const progressBarWidth = task.completed ? '100%' : `${task.progress}%`;

    if (variant === 'dashboard') {
        return (
            <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => onPress?.(task)}
                onLongPress={() => onLongPress?.(task)}
                style={[styles.dashboardItem, rtl.row]}
            >
                <TouchableOpacity onPress={handleToggle} style={styles.checkboxContainer}>
                    <View
                        style={[
                            styles.checkbox,
                            {
                                borderColor: task.completed ? colors.primary : colors.border,
                                backgroundColor: task.completed ? colors.primary : 'transparent',
                            },
                        ]}
                    >
                        {task.completed && (
                            <Text style={styles.checkmark}>✓</Text>
                        )}
                    </View>
                </TouchableOpacity>
                <View style={styles.dashboardContent}>
                    <Text
                        style={[
                            styles.dashboardTitle,
                            {
                                color: task.completed ? colors.textTertiary : colors.text,
                                textDecorationLine: task.completed ? 'line-through' : 'none',
                            },
                            rtl.textAlign,
                            rtl.writingDirection,
                        ]}
                        numberOfLines={1}
                    >
                        {task.title}
                    </Text>
                    <Text style={[styles.dashboardSubtitle, { color: task.completed ? colors.textTertiary : colors.textSecondary }, rtl.textAlign, rtl.writingDirection]}>
                        {task.subjectName} • {task.time}
                    </Text>
                </View>
            </TouchableOpacity>
        );
    }

    // Planner variant
    return (
        <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => onPress?.(task)}
            onLongPress={() => onLongPress?.(task)}
            style={[
                styles.plannerCard,
                {
                    backgroundColor: colors.surface,
                    borderColor: colors.borderLight,
                    opacity: task.completed ? 0.6 : 1,
                },
            ]}
        >
            <View style={[styles.plannerRow, rtl.row]}>
                <TouchableOpacity onPress={handleToggle} style={styles.checkboxContainer}>
                    <View
                        style={[
                            styles.plannerCheckbox,
                            {
                                borderColor: task.completed ? '#14B8A6' : colors.border,
                                backgroundColor: task.completed ? '#14B8A6' : 'transparent',
                            },
                        ]}
                    >
                        {task.completed && (
                            <Text style={styles.checkmark}>✓</Text>
                        )}
                    </View>
                </TouchableOpacity>

                <View style={styles.plannerContent}>
                    {/* Subject chip + time */}
                    <View style={[styles.chipRow, rtl.row]}>
                        <View style={[styles.subjectChip, { backgroundColor: subjectColor.bg }]}>
                            <Text style={[styles.chipText, { color: subjectColor.text }]}>
                                {task.subjectName.toUpperCase()}
                            </Text>
                        </View>
                        <View style={[styles.timeRow, rtl.row]}>
                            <Text style={{ fontSize: 12, color: colors.textTertiary }}>🕐</Text>
                            <Text style={[styles.timeText, { color: colors.textTertiary }]}>
                                {task.time}
                            </Text>
                        </View>
                    </View>

                    {/* Task title */}
                    <Text
                        style={[
                            styles.plannerTitle,
                            {
                                color: colors.text,
                                textDecorationLine: task.completed ? 'line-through' : 'none',
                            },
                            rtl.textAlign,
                            rtl.writingDirection,
                        ]}
                        numberOfLines={1}
                    >
                        {task.title}
                    </Text>

                    {/* Progress bar */}
                    <View style={[styles.progressRow, rtl.row]}>
                        <View style={[styles.progressBar, { backgroundColor: colors.surfaceVariant }]}>
                            <View
                                style={[
                                    styles.progressFill,
                                    {
                                        backgroundColor: getProgressColor(),
                                        width: progressBarWidth as any,
                                    },
                                ]}
                            />
                        </View>
                        <Text style={[styles.progressLabel, { color: getProgressColor() }, rtl.writingDirection]}>
                            {getProgressLabel()}
                        </Text>
                    </View>
                </View>
            </View>
        </TouchableOpacity>
    );
});

const styles = StyleSheet.create({
    // Dashboard variant
    dashboardItem: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
        paddingVertical: 8,
    },
    checkboxContainer: {
        paddingTop: 2,
    },
    checkbox: {
        width: 20,
        height: 20,
        borderRadius: 4,
        borderWidth: 1.5,
        justifyContent: 'center',
        alignItems: 'center',
    },
    checkmark: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: '700',
    },
    dashboardContent: {
        flex: 1,
    },
    dashboardTitle: {
        fontSize: 14,
        fontWeight: '500',
    },
    dashboardSubtitle: {
        fontSize: 10,
        marginTop: 2,
    },

    // Planner variant
    plannerCard: {
        borderRadius: 16,
        borderWidth: 1,
        padding: 16,
        marginBottom: 12,
        shadowColor: 'rgba(0,0,0,0.05)',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 1,
        shadowRadius: 8,
        elevation: 2,
    },
    plannerRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 16,
    },
    plannerCheckbox: {
        width: 24,
        height: 24,
        borderRadius: 8,
        borderWidth: 2,
        justifyContent: 'center',
        alignItems: 'center',
    },
    plannerContent: {
        flex: 1,
        gap: 4,
    },
    chipRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    subjectChip: {
        paddingHorizontal: 10,
        paddingVertical: 2,
        borderRadius: 9999,
    },
    chipText: {
        fontSize: 10,
        fontWeight: '700',
        letterSpacing: 0.5,
    },
    timeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    timeText: {
        fontSize: 12,
        fontWeight: '500',
    },
    plannerTitle: {
        fontSize: 16,
        fontWeight: '600',
        lineHeight: 22,
    },
    progressRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: 8,
    },
    progressBar: {
        flex: 1,
        height: 4,
        borderRadius: 2,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        borderRadius: 2,
    },
    progressLabel: {
        fontSize: 10,
        fontWeight: '500',
    },
});

export default TaskItem;
