import React, { useState, useCallback, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    RefreshControl,
    Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { useAppTheme } from '../../contexts/ThemeContext';
import { Subject, Exam, StudyTask, calculateTotal, getPassStatus, calculateGPA, getGPALabel } from '../../types';
import { getSubjects, getExams, getTasks, saveTasks } from '../../services/storage';
import TaskItem from '../../components/TaskItem';
import AnimatedEmptyState from '../../components/AnimatedEmptyState';
import { DashboardSkeleton } from '../../components/LoadingSkeleton';

export default function DashboardScreen() {
    const { colors, isDark, t, isRTL, rtl, dateLocale } = useAppTheme();
    const router = useRouter();
    const [subjects, setSubjects] = useState<Subject[]>([]);
    const [exams, setExams] = useState<Exam[]>([]);
    const [tasks, setTasks] = useState<StudyTask[]>([]);
    const [refreshing, setRefreshing] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    const loadData = useCallback(async () => {
        const [s, e, tk] = await Promise.all([getSubjects(), getExams(), getTasks()]);
        setSubjects(s);
        setExams(e);
        setTasks(tk);
        setIsLoading(false);
    }, []);

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [loadData])
    );

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await loadData();
        setRefreshing(false);
    }, [loadData]);

    // Greeting
    const greeting = useMemo(() => {
        const hour = new Date().getHours();
        if (hour < 12) return t('goodMorning');
        if (hour < 17) return t('goodAfternoon');
        return t('goodEvening');
    }, [t]);

    const today = new Date();
    const dateStr = today.toLocaleDateString(dateLocale, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
    });

    // Upcoming exams (next 3)
    const upcomingExams = useMemo(() => {
        const now = new Date();
        return exams
            .filter(e => new Date(e.date) >= now)
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
            .slice(0, 3);
    }, [exams]);

    // Today's tasks
    const todayStr = today.toISOString().split('T')[0];
    const todayTasks = useMemo(() => tasks.filter(t => t.date === todayStr), [tasks, todayStr]);
    const completedCount = todayTasks.filter(t => t.completed).length;

    // Performance
    const stats = useMemo(() => {
        const total = subjects.length;
        let passed = 0, failed = 0, sum = 0, graded = 0;
        subjects.forEach(s => {
            const t = calculateTotal(s.grades);
            if (t !== null) {
                graded++;
                sum += t;
                if (t >= 50) passed++;
                else failed++;
            }
        });
        return { total, passed, failed, avg: graded > 0 ? Math.round(sum / graded) : null };
    }, [subjects]);

    const handleToggleTask = useCallback(async (task: StudyTask) => {
        const updated = tasks.map(t =>
            t.id === task.id ? { ...t, completed: !t.completed, progress: t.completed ? 0 : 100 } : t
        );
        setTasks(updated);
        await saveTasks(updated);
    }, [tasks]);

    const getDaysLeft = (dateStr: string) => {
        const diff = Math.ceil((new Date(dateStr).getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        return Math.max(0, diff);
    };

    // Progress ring
    const progressPct = todayTasks.length > 0 ? (completedCount / todayTasks.length) * 100 : 0;
    const ringSize = 52;
    const ringStroke = 5;
    const ringRadius = (ringSize - ringStroke) / 2;
    const ringCircumference = 2 * Math.PI * ringRadius;
    const ringOffset = ringCircumference - (progressPct / 100) * ringCircumference;

    if (isLoading) {
        return (
            <View style={[styles.container, { backgroundColor: colors.background }]}>
                <DashboardSkeleton />
            </View>
        );
    }

    return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
                }
            >
                {/* Header */}
                <View style={styles.header}>
                    <View style={{ flex: 1 }}>
                        <Text style={[styles.greeting, { color: colors.textSecondary }, rtl.textAlign, rtl.writingDirection]}>
                            {greeting} 👋
                        </Text>
                        <Text style={[styles.dateText, { color: colors.text }, rtl.textAlign, rtl.writingDirection]}>
                            {dateStr}
                        </Text>
                    </View>
                    <TouchableOpacity
                        onPress={() => router.push('/settings')}
                        style={[styles.settingsBtn, { backgroundColor: colors.surface }]}
                    >
                        <Ionicons name="settings-outline" size={20} color={colors.textSecondary} />
                    </TouchableOpacity>
                </View>

                {/* Upcoming Exams */}
                <View style={styles.section}>
                    <View style={[styles.sectionHeader, rtl.row]}>
                        <Text style={[styles.sectionTitle, { color: colors.text }, rtl.textAlign, rtl.writingDirection]}>
                            {t('upcomingExams')}
                        </Text>
                        {exams.length > 0 && (
                            <TouchableOpacity onPress={() => router.push('/(tabs)/exams')}>
                                <Text style={[styles.seeAll, { color: colors.primary }, rtl.writingDirection]}>
                                    {t('seeAll')}
                                </Text>
                            </TouchableOpacity>
                        )}
                    </View>
                    {upcomingExams.length === 0 ? (
                        <AnimatedEmptyState type="exams" message={t('noUpcomingExams')} />
                    ) : (
                        upcomingExams.map(exam => {
                            const days = getDaysLeft(exam.date);
                            const isUrgent = days <= 2;
                            const isNear = days <= 5;
                            return (
                                <TouchableOpacity
                                    key={exam.id}
                                    activeOpacity={0.7}
                                    onPress={() => router.push('/(tabs)/exams')}
                                    style={[styles.examCard, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}
                                >
                                    <View style={[styles.examRow, rtl.row]}>
                                        <View style={[styles.examIcon, { backgroundColor: isUrgent ? colors.dangerBackground : isNear ? colors.warningBackground : colors.primaryLight }]}>
                                            <Ionicons
                                                name="document-text-outline"
                                                size={18}
                                                color={isUrgent ? colors.danger : isNear ? colors.warning : colors.primary}
                                            />
                                        </View>
                                        <View style={styles.examInfo}>
                                            <Text style={[styles.examName, { color: colors.text }, rtl.textAlign, rtl.writingDirection]} numberOfLines={1}>
                                                {exam.subjectName}
                                            </Text>
                                            <Text style={[styles.examSub, { color: colors.textSecondary }, rtl.textAlign, rtl.writingDirection]}>
                                                {new Date(exam.date).toLocaleDateString(dateLocale, { month: 'short', day: 'numeric' })} • {exam.time}
                                            </Text>
                                        </View>
                                        <View style={[styles.daysChip, {
                                            backgroundColor: isUrgent ? colors.dangerBackground : isNear ? colors.warningBackground : colors.primaryLight
                                        }]}>
                                            <Text style={[styles.daysChipText, {
                                                color: isUrgent ? colors.danger : isNear ? colors.warning : colors.primary
                                            }]}>
                                                {days} {days === 1 ? t('dayLeft') : t('daysLeft')}
                                            </Text>
                                        </View>
                                    </View>
                                </TouchableOpacity>
                            );
                        })
                    )}
                </View>

                {/* Study Tasks Today */}
                <View style={styles.section}>
                    <View style={[styles.sectionHeader, rtl.row]}>
                        <Text style={[styles.sectionTitle, { color: colors.text }, rtl.textAlign, rtl.writingDirection]}>
                            {t('studyTasksToday')}
                        </Text>
                        {todayTasks.length > 0 && (
                            <View style={[styles.progressMini, rtl.row]}>
                                <Svg width={ringSize} height={ringSize}>
                                    <Circle
                                        cx={ringSize / 2} cy={ringSize / 2} r={ringRadius}
                                        stroke={isDark ? colors.surfaceVariant : colors.borderLight}
                                        strokeWidth={ringStroke} fill="transparent"
                                    />
                                    <Circle
                                        cx={ringSize / 2} cy={ringSize / 2} r={ringRadius}
                                        stroke={colors.accent}
                                        strokeWidth={ringStroke} fill="transparent"
                                        strokeDasharray={ringCircumference}
                                        strokeDashoffset={ringOffset}
                                        strokeLinecap="round"
                                        transform={`rotate(-90, ${ringSize / 2}, ${ringSize / 2})`}
                                    />
                                </Svg>
                                <Text style={[styles.progressText, { color: colors.textSecondary }]}>
                                    {completedCount}/{todayTasks.length}
                                </Text>
                            </View>
                        )}
                    </View>
                    {todayTasks.length === 0 ? (
                        <AnimatedEmptyState type="tasks" message={t('noTasks')} />
                    ) : (
                        <View style={[styles.taskList, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
                            {todayTasks.slice(0, 5).map((task, i) => (
                                <View key={task.id}>
                                    {i > 0 && <View style={[styles.taskDivider, { backgroundColor: colors.borderLight }]} />}
                                    <TaskItem
                                        task={task}
                                        onToggle={handleToggleTask}
                                        variant="dashboard"
                                    />
                                </View>
                            ))}
                        </View>
                    )}
                    <TouchableOpacity
                        style={[styles.addTaskBtn, rtl.row]}
                        onPress={() => router.push('/(tabs)/planner')}
                        activeOpacity={0.7}
                    >
                        <Ionicons name="add-circle-outline" size={16} color={colors.primary} />
                        <Text style={[styles.addTaskText, { color: colors.primary }, rtl.writingDirection]}>{t('addNewTask')}</Text>
                    </TouchableOpacity>
                </View>

                {/* Performance Overview */}
                <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 16 }, rtl.textAlign, rtl.writingDirection]}>
                        {t('performanceOverview')}
                    </Text>
                    <View style={styles.statsGrid}>
                        <View style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
                            <Text style={[styles.statValue, { color: colors.primary }]}>{stats.total}</Text>
                            <Text style={[styles.statLabel, { color: colors.textSecondary }, rtl.writingDirection]}>{t('totalSubjects')}</Text>
                        </View>
                        <View style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
                            <Text style={[styles.statValue, { color: colors.text }]}>
                                {stats.avg !== null ? `${stats.avg}%` : '--'}
                            </Text>
                            <Text style={[styles.statLabel, { color: colors.textSecondary }, rtl.writingDirection]}>{t('averageGrade')}</Text>
                        </View>
                    </View>
                    <View style={styles.statsGrid}>
                        <View style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
                            <Text style={[styles.statValue, { color: colors.success }]}>{stats.passed}</Text>
                            <Text style={[styles.statLabel, { color: colors.textSecondary }, rtl.writingDirection]}>{t('pass')}</Text>
                        </View>
                        <View style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
                            <Text style={[styles.statValue, { color: colors.danger }]}>{stats.failed}</Text>
                            <Text style={[styles.statLabel, { color: colors.textSecondary }, rtl.writingDirection]}>{t('fail')}</Text>
                        </View>
                    </View>
                </View>

                {/* GPA Overview */}
                {(() => {
                    const gpa = calculateGPA(subjects);
                    if (gpa === null) return null;
                    const label = getGPALabel(gpa);
                    const gpaColor = gpa >= 3.5 ? colors.success : gpa >= 2.5 ? colors.primary : gpa >= 1.5 ? colors.warning : colors.danger;
                    return (
                        <View style={styles.section}>
                            <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 16 }, rtl.textAlign, rtl.writingDirection]}>
                                {t('gpaCalculator')}
                            </Text>
                            <View style={[styles.gpaCard, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
                                <View style={styles.gpaContent}>
                                    <Text style={[styles.gpaValue, { color: gpaColor }]}>{gpa.toFixed(2)}</Text>
                                    <Text style={[styles.gpaScale, { color: colors.textTertiary }]}>/ 4.00</Text>
                                </View>
                                <View style={[styles.gpaLabelBadge, { backgroundColor: gpaColor + '18' }]}>
                                    <Text style={[styles.gpaLabelText, { color: gpaColor }]}>{t(label as any)}</Text>
                                </View>
                            </View>
                        </View>
                    );
                })()}

                {/* Semester Countdown */}
                {(() => {
                    const futureExams = exams.filter(e => new Date(e.date) > new Date());
                    if (futureExams.length === 0) return null;
                    const lastExam = futureExams.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
                    const daysLeft = Math.ceil((new Date(lastExam.date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
                    return (
                        <View style={styles.section}>
                            <View style={[styles.countdownCard, { backgroundColor: colors.primary + '10', borderColor: colors.primary + '30' }]}>
                                <Ionicons name="hourglass-outline" size={24} color={colors.primary} />
                                <View style={{ flex: 1, marginLeft: 12 }}>
                                    <Text style={[styles.countdownLabel, { color: colors.textSecondary }, rtl.textAlign]}>{t('semesterCountdownLabel')}</Text>
                                    <Text style={[styles.countdownValue, { color: colors.text }, rtl.textAlign]}>
                                        {daysLeft} {t('daysUntilFinalsLabel')}
                                    </Text>
                                </View>
                            </View>
                        </View>
                    );
                })()}

                {/* Daily Study Tip */}
                {(() => {
                    const tipIndex = (new Date().getDate() % 8) + 1;
                    const tipKey = `studyTip${tipIndex}` as any;
                    return (
                        <View style={styles.section}>
                            <View style={[styles.tipCard, { backgroundColor: colors.warningBackground, borderColor: colors.warning + '30' }]}>
                                <View style={styles.tipHeader}>
                                    <Ionicons name="bulb-outline" size={20} color={colors.warning} />
                                    <Text style={[styles.tipTitle, { color: colors.warning }]}>{t('dailyTip')}</Text>
                                </View>
                                <Text style={[styles.tipText, { color: colors.text }, rtl.textAlign, rtl.writingDirection]}>{t(tipKey)}</Text>
                            </View>
                        </View>
                    );
                })()}

                {/* Quick Actions */}
                <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 16 }, rtl.textAlign, rtl.writingDirection]}>
                        {t('quickActions')}
                    </Text>
                    <View style={[styles.quickActions, rtl.row]}>
                        <TouchableOpacity
                            style={[styles.quickAction, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}
                            onPress={() => router.push('/(tabs)/exams')}
                            activeOpacity={0.7}
                        >
                            <View style={[styles.quickActionIcon, { backgroundColor: colors.primaryLight }]}>
                                <Ionicons name="calendar-outline" size={20} color={colors.primary} />
                            </View>
                            <Text style={[styles.quickActionText, { color: colors.text }, rtl.writingDirection]}>{t('addExamQuick')}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.quickAction, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}
                            onPress={() => router.push('/(tabs)/planner')}
                            activeOpacity={0.7}
                        >
                            <View style={[styles.quickActionIcon, { backgroundColor: colors.successBackground }]}>
                                <Ionicons name="checkbox-outline" size={20} color={colors.success} />
                            </View>
                            <Text style={[styles.quickActionText, { color: colors.text }, rtl.writingDirection]}>{t('addTaskQuick')}</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                <View style={{ height: 100 }} />
            </ScrollView>

            {/* FAB */}
            <TouchableOpacity
                style={[styles.fab, { backgroundColor: colors.primary }]}
                onPress={() => router.push('/(tabs)/subjects')}
                activeOpacity={0.85}
            >
                <Ionicons name="add" size={26} color="#FFFFFF" />
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    scrollView: { flex: 1 },
    scrollContent: { paddingBottom: 24 },
    header: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        paddingHorizontal: 24,
        paddingTop: Platform.OS === 'ios' ? 64 : 52,
        paddingBottom: 8,
    },
    greeting: {
        fontSize: 14,
        fontWeight: '500',
        marginBottom: 4,
    },
    dateText: {
        fontSize: 20,
        fontWeight: '700',
        lineHeight: 28,
    },
    settingsBtn: {
        width: 40,
        height: 40,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 4,
    },
    section: {
        paddingHorizontal: 24,
        marginTop: 28,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 14,
    },
    sectionTitle: {
        fontSize: 17,
        fontWeight: '700',
        letterSpacing: -0.2,
    },
    seeAll: {
        fontSize: 13,
        fontWeight: '600',
    },
    // Empty state
    emptyCard: {
        borderRadius: 16,
        borderWidth: 1,
        padding: 28,
        alignItems: 'center',
        gap: 10,
    },
    emptyText: {
        fontSize: 13,
        textAlign: 'center',
        lineHeight: 18,
    },
    // Exam cards
    examCard: {
        borderRadius: 14,
        borderWidth: 1,
        padding: 14,
        marginBottom: 10,
    },
    examRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    examIcon: {
        width: 40,
        height: 40,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    examInfo: {
        flex: 1,
    },
    examName: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 2,
    },
    examSub: {
        fontSize: 12,
    },
    daysChip: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
    },
    daysChipText: {
        fontSize: 11,
        fontWeight: '700',
    },
    // Tasks
    taskList: {
        borderRadius: 16,
        borderWidth: 1,
        padding: 16,
    },
    taskDivider: {
        height: 1,
        marginVertical: 4,
    },
    progressMini: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    progressText: {
        fontSize: 13,
        fontWeight: '600',
    },
    addTaskBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        marginTop: 12,
        paddingVertical: 8,
    },
    addTaskText: {
        fontSize: 13,
        fontWeight: '600',
    },
    // Stats
    statsGrid: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 12,
    },
    statCard: {
        flex: 1,
        borderRadius: 14,
        borderWidth: 1,
        padding: 16,
        alignItems: 'center',
        gap: 6,
    },
    statValue: {
        fontSize: 24,
        fontWeight: '700',
    },
    statLabel: {
        fontSize: 10,
        fontWeight: '600',
        letterSpacing: 0.5,
        textTransform: 'uppercase',
        textAlign: 'center',
    },
    // Quick Actions
    quickActions: {
        flexDirection: 'row',
        gap: 12,
    },
    quickAction: {
        flex: 1,
        borderRadius: 14,
        borderWidth: 1,
        padding: 16,
        alignItems: 'center',
        gap: 10,
    },
    quickActionIcon: {
        width: 44,
        height: 44,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
    },
    quickActionText: {
        fontSize: 13,
        fontWeight: '600',
    },
    // GPA
    gpaCard: {
        borderRadius: 16,
        borderWidth: 1,
        padding: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    gpaContent: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 4,
    },
    gpaValue: {
        fontSize: 32,
        fontWeight: '800',
    },
    gpaScale: {
        fontSize: 14,
        fontWeight: '500',
    },
    gpaLabelBadge: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 10,
    },
    gpaLabelText: {
        fontSize: 12,
        fontWeight: '700',
    },
    // Countdown
    countdownCard: {
        borderRadius: 16,
        borderWidth: 1,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
    },
    countdownLabel: {
        fontSize: 12,
        fontWeight: '500',
        marginBottom: 2,
    },
    countdownValue: {
        fontSize: 16,
        fontWeight: '700',
    },
    // Tip
    tipCard: {
        borderRadius: 16,
        borderWidth: 1,
        padding: 16,
        gap: 10,
    },
    tipHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    tipTitle: {
        fontSize: 13,
        fontWeight: '700',
    },
    tipText: {
        fontSize: 14,
        lineHeight: 20,
        fontWeight: '500',
    },
    // FAB
    fab: {
        position: 'absolute',
        bottom: Platform.OS === 'ios' ? 100 : 80,
        right: 24,
        width: 52,
        height: 52,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: 'rgba(0,0,0,0.15)',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 1,
        shadowRadius: 12,
        elevation: 6,
    },
});
