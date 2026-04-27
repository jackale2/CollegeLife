import React, { useState, useCallback, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    TextInput,
    Modal,
    Platform,
    Alert,
    KeyboardAvoidingView,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../contexts/ThemeContext';
import { StudyTask, Subject, generateId } from '../../types';
import { getTasks, saveTasks, getSubjects } from '../../services/storage';
import TaskItem from '../../components/TaskItem';
import FloatingLabelInput from '../../components/FloatingLabelInput';
import TimeWheelPicker from '../../components/TimeWheelPicker';
import AnimatedEmptyState from '../../components/AnimatedEmptyState';
import SwipeableRow from '../../components/SwipeableRow';
import { triggerHaptic } from '../../services/haptics';

export default function PlannerScreen() {
    const { colors, isDark, t, isRTL, dateLocale, rtl } = useAppTheme();
    const [tasks, setTasks] = useState<StudyTask[]>([]);
    const [subjects, setSubjects] = useState<Subject[]>([]);
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingTask, setEditingTask] = useState<StudyTask | null>(null);
    const [newTitle, setNewTitle] = useState('');
    const [newSubjectId, setNewSubjectId] = useState('');
    const [newTime, setNewTime] = useState('');

    const loadData = useCallback(async () => {
        const [loadedTasks, s] = await Promise.all([getTasks(), getSubjects()]);
        setTasks(loadedTasks);
        setSubjects(s);
    }, []);

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [loadData])
    );

    // Generate dates for the week scroller
    const weekDates = useMemo(() => {
        const today = new Date();
        const dates: { date: string; day: string; dayNum: number; isToday: boolean }[] = [];
        for (let i = -3; i <= 3; i++) {
            const d = new Date(today);
            d.setDate(d.getDate() + i);
            dates.push({
                date: d.toISOString().split('T')[0],
                day: d.toLocaleDateString(dateLocale, { weekday: 'short' }),
                dayNum: d.getDate(),
                isToday: i === 0,
            });
        }
        return dates;
    }, []);

    const dayTasks = useMemo(() => {
        return tasks.filter(tk => tk.date === selectedDate);
    }, [tasks, selectedDate]);

    const completedCount = dayTasks.filter(tk => tk.completed).length;
    const totalCount = dayTasks.length;
    const completionPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    // SVG ring
    const ringSize = 120;
    const ringStroke = 8;
    const ringRadius = (ringSize - ringStroke) / 2;
    const ringCirc = 2 * Math.PI * ringRadius;
    const ringOffset = ringCirc - (completionPercent / 100) * ringCirc;

    const handleToggleTask = useCallback(async (task: StudyTask) => {
        const updated = tasks.map(tk =>
            tk.id === task.id ? { ...tk, completed: !tk.completed, progress: !tk.completed ? 100 : 0 } : tk
        );
        setTasks(updated);
        await saveTasks(updated);
    }, [tasks]);

    const handleAddTask = useCallback(async () => {
        if (!newTitle.trim()) {
            Alert.alert(t('error'), t('enterTaskTitle'));
            return;
        }
        const subject = subjects.find(s => s.id === newSubjectId);
        const task: StudyTask = {
            id: generateId(),
            subjectId: newSubjectId || '',
            subjectName: subject?.name || 'General',
            title: newTitle.trim(),
            date: selectedDate,
            time: newTime || '09:00 AM',
            completed: false,
            progress: 0,
        };
        const updated = [...tasks, task];
        setTasks(updated);
        await saveTasks(updated);
        setNewTitle('');
        setNewSubjectId('');
        setNewTime('');
        setModalVisible(false);
    }, [newTitle, newSubjectId, newTime, selectedDate, subjects, tasks]);

    const openEditTask = useCallback((task: StudyTask) => {
        setEditingTask(task);
        setNewTitle(task.title);
        setNewSubjectId(task.subjectId);
        setNewTime(task.time);
        setModalVisible(true);
    }, []);

    const handleSaveEditTask = useCallback(async () => {
        if (!editingTask || !newTitle.trim()) {
            Alert.alert(t('error'), t('enterTaskTitle'));
            return;
        }
        await triggerHaptic('success');
        const subject = subjects.find(s => s.id === newSubjectId);
        const updated = tasks.map(tk =>
            tk.id === editingTask.id
                ? { ...tk, title: newTitle.trim(), subjectId: newSubjectId, subjectName: subject?.name || 'General', time: newTime || tk.time }
                : tk
        );
        setTasks(updated);
        await saveTasks(updated);
        resetModal();
    }, [editingTask, newTitle, newSubjectId, newTime, subjects, tasks, t]);

    const resetModal = () => {
        setEditingTask(null);
        setNewTitle('');
        setNewSubjectId('');
        setNewTime('');
        setModalVisible(false);
    };

    const handleDeleteTask = useCallback(async (task: StudyTask) => {
        Alert.alert(
            t('deleteTaskTitle'),
            t('deleteTaskConfirm'),
            [
                { text: t('cancel'), style: 'cancel' },
                {
                    text: t('delete'),
                    style: 'destructive',
                    onPress: async () => {
                        const updated = tasks.filter(tsk => tsk.id !== task.id);
                        setTasks(updated);
                        await saveTasks(updated);
                    },
                },
            ]
        );
    }, [tasks, t]);

    const formatHeader = () => {
        const d = new Date(selectedDate);
        return d.toLocaleDateString(dateLocale, { weekday: 'long', month: 'long', day: 'numeric' });
    };

    return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
            {/* Header */}
            <View
                style={[
                    styles.header,
                    {
                        backgroundColor: isDark ? colors.background : colors.surface,
                        borderBottomColor: isDark ? colors.border : '#f1f5f9',
                    },
                ]}
            >
                <Text style={[styles.headerTitle, { color: colors.text }, rtl.textAlign, rtl.writingDirection]}>{t('studyPlanner')}</Text>
                <Text style={[styles.headerSub, { color: colors.textSecondary }, rtl.textAlign, rtl.writingDirection]}>{t('dailyView')}</Text>
            </View>

            {/* Date Scroller */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dateArea}>
                <View style={styles.dateRow}>
                    {weekDates.map(d => (
                        <TouchableOpacity
                            key={d.date}
                            style={[
                                styles.dateItem,
                                {
                                    backgroundColor: selectedDate === d.date
                                        ? colors.primary
                                        : (isDark ? colors.surface : '#f8fafc'),
                                    borderColor: selectedDate === d.date
                                        ? colors.primary
                                        : (isDark ? colors.border : 'transparent'),
                                },
                            ]}
                            onPress={() => setSelectedDate(d.date)}
                        >
                            <Text
                                style={[
                                    styles.dateDayName,
                                    { color: selectedDate === d.date ? 'rgba(255,255,255,0.8)' : colors.textSecondary },
                                ]}
                            >
                                {d.day}
                            </Text>
                            <Text
                                style={[
                                    styles.dateDayNum,
                                    { color: selectedDate === d.date ? '#fff' : colors.text },
                                ]}
                            >
                                {d.dayNum}
                            </Text>
                            {d.isToday && (
                                <View
                                    style={[
                                        styles.todayDot,
                                        { backgroundColor: selectedDate === d.date ? '#fff' : colors.primary },
                                    ]}
                                />
                            )}
                        </TouchableOpacity>
                    ))}
                </View>
            </ScrollView>

            <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {/* Progress Card */}
                <View style={[styles.progressCard, { backgroundColor: isDark ? colors.surface : '#1e3b8a' }]}>
                    {/* Decorative */}
                    <View style={styles.decorCircle1} />
                    <View style={styles.decorCircle2} />

                    <View style={[styles.progressContent, rtl.row]}>
                        <View style={styles.ringContainer}>
                            <Svg width={ringSize} height={ringSize}>
                                <Circle
                                    cx={ringSize / 2}
                                    cy={ringSize / 2}
                                    r={ringRadius}
                                    stroke="rgba(255,255,255,0.15)"
                                    strokeWidth={ringStroke}
                                    fill="transparent"
                                />
                                <Circle
                                    cx={ringSize / 2}
                                    cy={ringSize / 2}
                                    r={ringRadius}
                                    stroke="#14B8A6"
                                    strokeWidth={ringStroke}
                                    fill="transparent"
                                    strokeDasharray={ringCirc}
                                    strokeDashoffset={ringOffset}
                                    strokeLinecap="round"
                                    transform={`rotate(-90, ${ringSize / 2}, ${ringSize / 2})`}
                                />
                            </Svg>
                            <View style={styles.ringText}>
                                <Text style={styles.ringPercent}>{completionPercent}%</Text>
                            </View>
                        </View>
                        <View style={styles.progressInfo}>
                            <Text style={[styles.progressTitle, rtl.textAlign, rtl.writingDirection]}>{t('todaysProgress')}</Text>
                            <Text style={[styles.progressDate, rtl.textAlign, rtl.writingDirection]}>{formatHeader()}</Text>
                            <Text style={[styles.progressCount, rtl.textAlign, rtl.writingDirection]}>
                                {completedCount} {t('of')} {totalCount} {t('tasksCompleted')}
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Section header */}
                <View style={[styles.sectionHeader, rtl.row]}>
                    <Text style={[styles.sectionTitle, { color: colors.text }, rtl.textAlign, rtl.writingDirection]}>{t('tasks')}</Text>
                    <TouchableOpacity onPress={() => setModalVisible(true)}>
                        <Text style={[styles.addLabel, { color: colors.primary }, rtl.textAlign]}>+ {t('add')}</Text>
                    </TouchableOpacity>
                </View>

                {dayTasks.length === 0 ? (
                    <AnimatedEmptyState type="tasks" message={`${t('noTasks')}\n${t('tapToAddTask')}`} />
                ) : (
                    dayTasks.map(task => (
                        <SwipeableRow
                            key={task.id}
                            onDelete={() => handleDeleteTask(task)}
                            onEdit={() => openEditTask(task)}
                        >
                            <TaskItem
                                task={task}
                                onToggle={handleToggleTask}
                                onLongPress={handleDeleteTask}
                                variant="planner"
                            />
                        </SwipeableRow>
                    ))
                )}
                <View style={{ height: 100 }} />
            </ScrollView>

            {/* Add Task Modal */}
            <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={() => setModalVisible(false)}>
                <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalOverlay}>
                    <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end' }} keyboardShouldPersistTaps="handled">
                        <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
                            <View style={[styles.modalHeader, rtl.row]}>
                                <Text style={[styles.modalTitle, { color: colors.text }, rtl.textAlign, rtl.writingDirection]}>{editingTask ? t('editTask') : t('newTask')}</Text>
                                <TouchableOpacity onPress={resetModal}>
                                    <Ionicons name="close" size={20} color={colors.textSecondary} />
                                </TouchableOpacity>
                            </View>

                            <FloatingLabelInput
                                label={t('taskTitle')}
                                value={newTitle}
                                onChangeText={setNewTitle}
                                leftIcon={<Ionicons name="list-outline" size={20} color={colors.textTertiary} />}
                            />

                            <View style={styles.inputGroup}>
                                <Text style={[styles.inputLabel, { color: colors.textSecondary }, rtl.textAlign, rtl.writingDirection]}>{t('subject')}</Text>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                    <View style={styles.subjectChips}>
                                        {subjects.map(s => (
                                            <TouchableOpacity
                                                key={s.id}
                                                style={[
                                                    styles.subjectChip,
                                                    {
                                                        backgroundColor: newSubjectId === s.id ? s.color : (isDark ? colors.surfaceVariant : '#f1f5f9'),
                                                        borderColor: newSubjectId === s.id ? s.color : colors.border,
                                                    },
                                                ]}
                                                onPress={() => setNewSubjectId(s.id)}
                                            >
                                                <Text style={{ fontSize: 12, fontWeight: '600', color: newSubjectId === s.id ? '#fff' : colors.textSecondary }}>
                                                    {s.name}
                                                </Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </ScrollView>
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={[styles.inputLabel, { color: colors.textSecondary }, rtl.textAlign, rtl.writingDirection]}>{t('time')}</Text>
                                <TimeWheelPicker
                                    value={newTime}
                                    onChange={setNewTime}
                                />
                            </View>

                            <TouchableOpacity
                                style={[styles.submitButton, { backgroundColor: colors.primary }]}
                                onPress={editingTask ? handleSaveEditTask : handleAddTask}
                            >
                                <Text style={styles.submitText}>{editingTask ? t('saveChanges') : t('addTask')}</Text>
                            </TouchableOpacity>
                        </View>
                    </ScrollView>
                </KeyboardAvoidingView>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: {
        paddingTop: Platform.OS === 'ios' ? 60 : 48,
        paddingBottom: 16,
        paddingHorizontal: 24,
        borderBottomWidth: 1,
    },
    headerTitle: { fontSize: 24, fontWeight: '700' },
    headerSub: { fontSize: 14, marginTop: 2 },
    dateArea: { maxHeight: 90, flexGrow: 0 },
    dateRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 24, paddingVertical: 12 },
    dateItem: {
        width: 50,
        paddingVertical: 10,
        borderRadius: 16,
        alignItems: 'center',
        gap: 4,
        borderWidth: 1,
    },
    dateDayName: { fontSize: 11, fontWeight: '500' },
    dateDayNum: { fontSize: 18, fontWeight: '700' },
    todayDot: { width: 5, height: 5, borderRadius: 2.5 },
    scrollView: { flex: 1 },
    scrollContent: { padding: 24 },
    progressCard: {
        borderRadius: 16,
        padding: 20,
        marginBottom: 24,
        position: 'relative',
        overflow: 'hidden',
    },
    decorCircle1: {
        position: 'absolute',
        right: -20,
        top: -20,
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: 'rgba(255,255,255,0.08)',
    },
    decorCircle2: {
        position: 'absolute',
        left: -20,
        bottom: -20,
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: 'rgba(255,255,255,0.05)',
    },
    progressContent: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 20,
    },
    ringContainer: {
        width: 120,
        height: 120,
        justifyContent: 'center',
        alignItems: 'center',
    },
    ringText: {
        position: 'absolute',
        alignItems: 'center',
    },
    ringPercent: { fontSize: 28, fontWeight: '700', color: '#fff' },
    progressInfo: { flex: 1, gap: 6 },
    progressTitle: { fontSize: 16, fontWeight: '700', color: '#fff' },
    progressDate: { fontSize: 12, color: 'rgba(255,255,255,0.7)' },
    progressCount: { fontSize: 12, color: 'rgba(255,255,255,0.6)', marginTop: 8 },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    sectionTitle: { fontSize: 18, fontWeight: '700' },
    addLabel: { fontSize: 14, fontWeight: '600' },
    emptyState: { alignItems: 'center', paddingTop: 40, gap: 12 },
    emptyTitle: { fontSize: 20, fontWeight: '700' },
    emptySubtitle: { fontSize: 14, textAlign: 'center' },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalContent: {
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
    modalTitle: { fontSize: 20, fontWeight: '700' },
    inputGroup: { marginBottom: 16 },
    inputLabel: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
    input: { borderWidth: 1, borderRadius: 12, padding: 14, fontSize: 16 },
    subjectChips: { flexDirection: 'row', gap: 8 },
    subjectChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 9999, borderWidth: 1 },
    submitButton: { borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 8 },
    submitText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
