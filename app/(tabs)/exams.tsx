import React, { useState, useCallback, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    TextInput,
    Modal,
    Alert,
    Platform,
    KeyboardAvoidingView,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../contexts/ThemeContext';
import { Subject, Exam, ExamType, generateId } from '../../types';
import { getSubjects, getExams, saveExams } from '../../services/storage';
import { scheduleExamNotification, cancelNotification } from '../../services/notifications';
import ExamCard from '../../components/ExamCard';
import FloatingLabelInput from '../../components/FloatingLabelInput';
import AnimatedCalendar from '../../components/AnimatedCalendar';
import TimeWheelPicker from '../../components/TimeWheelPicker';
import AnimatedEmptyState from '../../components/AnimatedEmptyState';
import SwipeableRow from '../../components/SwipeableRow';
import { triggerHaptic } from '../../services/haptics';

type FilterType = 'all' | 'upcoming' | 'this_week' | 'next_week';

const EXAM_TYPES: ExamType[] = ['first_month', 'second_month', 'final', 'quiz', 'midterm', 'project'];

export default function ExamsScreen() {
    const { colors, isDark, t, isRTL, rtl, dateLocale } = useAppTheme();
    const [subjects, setSubjects] = useState<Subject[]>([]);
    const [exams, setExams] = useState<Exam[]>([]);
    const [filter, setFilter] = useState<FilterType>('all');
    const [modalVisible, setModalVisible] = useState(false);
    const [editingExam, setEditingExam] = useState<Exam | null>(null);

    // New exam fields
    const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
    const [examType, setExamType] = useState<ExamType>('first_month');
    const [examDate, setExamDate] = useState('');
    const [examTime, setExamTime] = useState('');
    const [examLocation, setExamLocation] = useState('');

    const loadData = useCallback(async () => {
        const [s, e] = await Promise.all([getSubjects(), getExams()]);
        setSubjects(s);
        setExams(e);
    }, []);

    useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

    const filters: { key: FilterType; label: string }[] = [
        { key: 'all', label: t('all') },
        { key: 'upcoming', label: t('upcoming') },
        { key: 'this_week', label: t('thisWeek') },
        { key: 'next_week', label: t('nextWeek') },
    ];

    const filteredExams = useMemo(() => {
        const now = new Date();
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - now.getDay());
        startOfWeek.setHours(0, 0, 0, 0);
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 7);
        const endOfNextWeek = new Date(startOfWeek);
        endOfNextWeek.setDate(startOfWeek.getDate() + 14);

        let list = [...exams];
        switch (filter) {
            case 'upcoming':
                list = list.filter(e => new Date(e.date) >= now);
                break;
            case 'this_week':
                list = list.filter(e => {
                    const d = new Date(e.date);
                    return d >= startOfWeek && d < endOfWeek;
                });
                break;
            case 'next_week':
                list = list.filter(e => {
                    const d = new Date(e.date);
                    return d >= endOfWeek && d < endOfNextWeek;
                });
                break;
        }
        return list.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    }, [exams, filter]);

    // Group by month
    const groupedExams = useMemo(() => {
        const groups: Record<string, Exam[]> = {};
        filteredExams.forEach(exam => {
            const monthKey = new Date(exam.date).toLocaleDateString(dateLocale, { year: 'numeric', month: 'long' });
            if (!groups[monthKey]) groups[monthKey] = [];
            groups[monthKey].push(exam);
        });
        return groups;
    }, [filteredExams, dateLocale]);

    const handleAddExam = useCallback(async () => {
        if (!selectedSubject) {
            Alert.alert(t('error'), t('selectSubject'));
            return;
        }
        const newExam: Exam = {
            id: generateId(),
            subjectId: selectedSubject.id,
            subjectName: selectedSubject.name,
            name: `${selectedSubject.name}`,
            type: examType,
            date: examDate || new Date().toISOString().split('T')[0],
            time: examTime || '09:00',
            location: examLocation.trim(),
            reminderEnabled: false,
        };
        const updated = [...exams, newExam];
        setExams(updated);
        await saveExams(updated);
        resetModal();
    }, [selectedSubject, examType, examDate, examTime, examLocation, exams, t, subjects]);

    const resetModal = () => {
        setSelectedSubject(null);
        setExamType('first_month');
        setExamDate('');
        setExamTime('');
        setExamLocation('');
        setEditingExam(null);
        setModalVisible(false);
    };

    const openEditExam = useCallback((exam: Exam) => {
        const sub = subjects.find(s => s.id === exam.subjectId) || null;
        setEditingExam(exam);
        setSelectedSubject(sub);
        setExamType(exam.type);
        setExamDate(exam.date);
        setExamTime(exam.time);
        setExamLocation(exam.location);
        setModalVisible(true);
    }, [subjects]);

    const handleSaveEditExam = useCallback(async () => {
        if (!editingExam || !selectedSubject) return;
        await triggerHaptic('success');
        const updated = exams.map(e =>
            e.id === editingExam.id
                ? {
                    ...e,
                    subjectId: selectedSubject.id,
                    subjectName: selectedSubject.name,
                    name: selectedSubject.name,
                    type: examType,
                    date: examDate || e.date,
                    time: examTime || e.time,
                    location: examLocation.trim(),
                }
                : e
        );
        setExams(updated);
        await saveExams(updated);
        resetModal();
    }, [editingExam, selectedSubject, examType, examDate, examTime, examLocation, exams]);

    const handleToggleReminder = useCallback(async (exam: Exam) => {
        let updated: Exam[];
        if (exam.reminderEnabled && exam.notificationId) {
            await cancelNotification(exam.notificationId);
            updated = exams.map(e => e.id === exam.id ? { ...e, reminderEnabled: false, notificationId: undefined } : e);
        } else {
            const notifId = await scheduleExamNotification(exam);
            updated = exams.map(e => e.id === exam.id ? { ...e, reminderEnabled: true, notificationId: notifId || undefined } : e);
        }
        setExams(updated);
        await saveExams(updated);
    }, [exams]);

    const handleDeleteExam = useCallback(async (exam: Exam) => {
        Alert.alert(t('deleteExamTitle'), t('deleteExamConfirm'), [
            { text: t('cancel'), style: 'cancel' },
            {
                text: t('delete'),
                style: 'destructive',
                onPress: async () => {
                    if (exam.notificationId) await cancelNotification(exam.notificationId);
                    const updated = exams.filter(e => e.id !== exam.id);
                    setExams(updated);
                    await saveExams(updated);
                },
            },
        ]);
    }, [exams, t]);

    const examTypeLabel = (type: ExamType) => {
        const labels: Record<ExamType, string> = {
            first_month: t('firstMonth'),
            second_month: t('secondMonth'),
            final: t('final'),
            quiz: t('quiz'),
            midterm: t('midterm'),
            project: t('project'),
        };
        return labels[type];
    };

    return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
            {/* Header */}
            <View style={[styles.header, { backgroundColor: isDark ? colors.background : colors.surface, borderBottomColor: colors.borderLight }]}>
                <View style={{ flex: 1 }}>
                    <Text style={[styles.headerTitle, { color: colors.text }, rtl.textAlign, rtl.writingDirection]}>
                        {t('examSchedule')}
                    </Text>
                    <Text style={[styles.headerSub, { color: colors.textSecondary }, rtl.textAlign, rtl.writingDirection]}>
                        {exams.length} {exams.length === 1 ? t('exam') : t('examsCount')}
                    </Text>
                </View>
                <TouchableOpacity
                    style={[styles.addBtn, { backgroundColor: colors.primary }]}
                    onPress={() => setModalVisible(true)}
                    activeOpacity={0.8}
                >
                    <Ionicons name="add" size={22} color="#FFFFFF" />
                </TouchableOpacity>
            </View>

            {/* Filters */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll} contentContainerStyle={styles.filterContent}>
                {filters.map(f => (
                    <TouchableOpacity
                        key={f.key}
                        style={[
                            styles.filterChip,
                            filter === f.key
                                ? { backgroundColor: colors.primary }
                                : { backgroundColor: colors.surface, borderColor: colors.borderLight, borderWidth: 1 },
                        ]}
                        onPress={() => setFilter(f.key)}
                        activeOpacity={0.7}
                    >
                        <Text style={[
                            styles.filterText,
                            { color: filter === f.key ? '#FFFFFF' : colors.textSecondary },
                            rtl.writingDirection,
                        ]}>
                            {f.label}
                        </Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>

            <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {filteredExams.length === 0 ? (
                    <AnimatedEmptyState type="exams" message={`${t('noExamsFound')}\n${t('tapToAddExam')}`} />
                ) : (
                    Object.entries(groupedExams).map(([month, monthExams]) => (
                        <View key={month} style={styles.monthGroup}>
                            <Text style={[styles.monthLabel, { color: colors.textSecondary }, rtl.textAlign, rtl.writingDirection]}>
                                {month}
                            </Text>
                            {monthExams.map(exam => (
                                <SwipeableRow
                                    key={exam.id}
                                    onDelete={() => handleDeleteExam(exam)}
                                    onEdit={() => openEditExam(exam)}
                                >
                                    <ExamCard
                                        exam={exam}
                                        onToggleReminder={() => handleToggleReminder(exam)}
                                        onLongPress={() => handleDeleteExam(exam)}
                                    />
                                </SwipeableRow>
                            ))}
                        </View>
                    ))
                )}
                <View style={{ height: 100 }} />
            </ScrollView>

            {/* Add Exam Modal */}
            <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={resetModal}>
                <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalOverlay}>
                    <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end' }} keyboardShouldPersistTaps="handled">
                        <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
                            <View style={[styles.modalHeader, rtl.row]}>
                                <Text style={[styles.modalTitle, { color: colors.text }, rtl.writingDirection]}>{editingExam ? t('editExam') : t('newExam')}</Text>
                                <TouchableOpacity onPress={resetModal} style={styles.closeBtn}>
                                    <Ionicons name="close" size={22} color={colors.textSecondary} />
                                </TouchableOpacity>
                            </View>

                            {/* Subject selector */}
                            <View style={styles.inputGroup}>
                                <Text style={[styles.inputLabel, { color: colors.textSecondary }, rtl.textAlign, rtl.writingDirection]}>{t('subject')}</Text>
                                {subjects.length === 0 ? (
                                    <Text style={[styles.noSubjects, { color: colors.textTertiary }, rtl.writingDirection]}>{t('addSubjectsFirst')}</Text>
                                ) : (
                                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                        <View style={styles.chipRow}>
                                            {subjects.map(s => (
                                                <TouchableOpacity
                                                    key={s.id}
                                                    style={[
                                                        styles.selectChip,
                                                        selectedSubject?.id === s.id
                                                            ? { backgroundColor: s.color }
                                                            : { backgroundColor: colors.background, borderColor: colors.border, borderWidth: 1 },
                                                    ]}
                                                    onPress={() => setSelectedSubject(s)}
                                                >
                                                    <Text style={[styles.selectChipText, { color: selectedSubject?.id === s.id ? '#fff' : colors.text }, rtl.writingDirection]}>
                                                        {s.name}
                                                    </Text>
                                                </TouchableOpacity>
                                            ))}
                                        </View>
                                    </ScrollView>
                                )}
                            </View>

                            {/* Exam type */}
                            <View style={styles.inputGroup}>
                                <Text style={[styles.inputLabel, { color: colors.textSecondary }, rtl.textAlign, rtl.writingDirection]}>{t('examType')}</Text>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                    <View style={styles.chipRow}>
                                        {EXAM_TYPES.map(type => (
                                            <TouchableOpacity
                                                key={type}
                                                style={[
                                                    styles.selectChip,
                                                    examType === type
                                                        ? { backgroundColor: colors.primary }
                                                        : { backgroundColor: colors.background, borderColor: colors.border, borderWidth: 1 },
                                                ]}
                                                onPress={() => setExamType(type)}
                                            >
                                                <Text style={[styles.selectChipText, { color: examType === type ? '#fff' : colors.text }, rtl.writingDirection]}>
                                                    {examTypeLabel(type)}
                                                </Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </ScrollView>
                            </View>

                            {/* Date */}
                            <Text style={[styles.inputLabel, { color: colors.textSecondary, marginTop: 8, marginBottom: 8 }, rtl.textAlign, rtl.writingDirection]}>{t('date')}</Text>
                            <AnimatedCalendar
                                selectedDate={examDate}
                                onSelectDate={setExamDate}
                            />

                            {/* Time */}
                            <Text style={[styles.inputLabel, { color: colors.textSecondary, marginTop: 8, marginBottom: 8 }, rtl.textAlign, rtl.writingDirection]}>{t('time')}</Text>
                            <TimeWheelPicker
                                value={examTime}
                                onChange={setExamTime}
                            />

                            {/* Location */}
                            <FloatingLabelInput
                                label={t('location')}
                                value={examLocation}
                                onChangeText={setExamLocation}
                                leftIcon={<Ionicons name="location-outline" size={20} color={colors.textTertiary} />}
                            />

                            <TouchableOpacity
                                style={[styles.submitButton, { backgroundColor: colors.primary }]}
                                onPress={editingExam ? handleSaveEditExam : handleAddExam}
                                activeOpacity={0.8}
                            >
                                <Text style={styles.submitText}>{editingExam ? t('saveChanges') : t('addExam')}</Text>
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
        paddingTop: Platform.OS === 'ios' ? 64 : 52,
        paddingBottom: 16,
        paddingHorizontal: 24,
        borderBottomWidth: 1,
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
    },
    headerTitle: { fontSize: 22, fontWeight: '700' },
    headerSub: { fontSize: 13, marginTop: 4 },
    addBtn: {
        width: 40,
        height: 40,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    // Filters
    filterScroll: { flexGrow: 0 },
    filterContent: { paddingHorizontal: 24, paddingVertical: 16, gap: 8 },
    filterChip: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 10,
        marginRight: 8,
    },
    filterText: { fontSize: 13, fontWeight: '600' },
    // Scroll
    scrollView: { flex: 1 },
    scrollContent: { paddingHorizontal: 24 },
    monthGroup: { marginBottom: 8 },
    monthLabel: {
        fontSize: 12,
        fontWeight: '700',
        letterSpacing: 0.5,
        textTransform: 'uppercase',
        marginBottom: 12,
        marginTop: 8,
    },
    // Empty state
    emptyContainer: {
        alignItems: 'center',
        paddingTop: 80,
        paddingHorizontal: 40,
        gap: 12,
    },
    emptyIcon: {
        width: 72,
        height: 72,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    emptyTitle: { fontSize: 18, fontWeight: '700' },
    emptyText: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
    // Modal
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
    modalContent: {
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        paddingBottom: Platform.OS === 'ios' ? 40 : 24,
        maxHeight: '85%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    modalTitle: { fontSize: 20, fontWeight: '700' },
    closeBtn: {
        width: 36,
        height: 36,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    inputGroup: { marginBottom: 18 },
    inputLabel: { fontSize: 13, fontWeight: '600', marginBottom: 8, letterSpacing: 0.2 },
    input: { borderWidth: 1, borderRadius: 12, padding: 14, fontSize: 15 },
    noSubjects: { fontSize: 13, fontStyle: 'italic' },
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    selectChip: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 10,
    },
    selectChipText: { fontSize: 13, fontWeight: '600' },
    rowInputs: { flexDirection: 'row', gap: 12 },
    submitButton: {
        borderRadius: 14,
        padding: 16,
        alignItems: 'center',
        marginTop: 8,
    },
    submitText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
