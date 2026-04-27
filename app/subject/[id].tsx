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
    StatusBar,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../contexts/ThemeContext';
import { Subject, Exam, Note, calculateTotal, getPassStatus, generateId } from '../../types';
import { getSubjects, saveSubjects, getExams } from '../../services/storage';
import GradeSection from '../../components/GradeSection';
import { triggerHaptic } from '../../services/haptics';

export default function SubjectDetailScreen() {
    const { colors, isDark, t, isRTL, rtl, dateLocale } = useAppTheme();
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const [subject, setSubject] = useState<Subject | null>(null);
    const [exams, setExams] = useState<Exam[]>([]);
    const [allSubjects, setAllSubjects] = useState<Subject[]>([]);
    const [gradeModal, setGradeModal] = useState(false);
    const [noteModal, setNoteModal] = useState(false);
    const [gradeFM, setGradeFM] = useState('');
    const [gradeSM, setGradeSM] = useState('');
    const [gradeFinal, setGradeFinal] = useState('');
    const [noteTitle, setNoteTitle] = useState('');
    const [editSubjectModal, setEditSubjectModal] = useState(false);
    const [editName, setEditName] = useState('');
    const [editProfessor, setEditProfessor] = useState('');
    const [noteContent, setNoteContent] = useState('');

    const loadData = useCallback(async () => {
        const [subjects, allExams] = await Promise.all([getSubjects(), getExams()]);
        setAllSubjects(subjects);
        const found = subjects.find(s => s.id === id);
        if (found) {
            setSubject(found);
            setGradeFM(found.grades.firstMonth?.toString() ?? '');
            setGradeSM(found.grades.secondMonth?.toString() ?? '');
            setGradeFinal(found.grades.finalExam?.toString() ?? '');
        }
        setExams(allExams.filter(e => e.subjectId === id));
    }, [id]);

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [loadData])
    );

    const handleSaveGrades = useCallback(async () => {
        if (!subject) return;
        const fm = gradeFM.trim() ? Math.min(parseFloat(gradeFM), 25) : null;
        const sm = gradeSM.trim() ? Math.min(parseFloat(gradeSM), 25) : null;
        const fe = gradeFinal.trim() ? Math.min(parseFloat(gradeFinal), 50) : null;

        const updated = allSubjects.map(s =>
            s.id === subject.id
                ? { ...s, grades: { firstMonth: fm, secondMonth: sm, finalExam: fe } }
                : s
        );
        setAllSubjects(updated);
        setSubject(updated.find(s => s.id === subject.id) || null);
        await saveSubjects(updated);
        setGradeModal(false);
    }, [subject, allSubjects, gradeFM, gradeSM, gradeFinal]);

    const handleAddNote = useCallback(async () => {
        if (!subject || !noteTitle.trim()) {
            Alert.alert(t('error'), t('enterSubjectName'));
            return;
        }
        const note: Note = {
            id: generateId(),
            subjectId: subject.id,
            title: noteTitle.trim(),
            content: noteContent.trim(),
            createdAt: new Date().toISOString(),
        };
        const updated = allSubjects.map(s =>
            s.id === subject.id ? { ...s, notes: [...s.notes, note] } : s
        );
        setAllSubjects(updated);
        setSubject(updated.find(s => s.id === subject.id) || null);
        await saveSubjects(updated);
        setNoteTitle('');
        setNoteContent('');
        setNoteModal(false);
    }, [subject, allSubjects, noteTitle, noteContent, t]);

    const handleDeleteSubject = useCallback(() => {
        Alert.alert(t('deleteSubject'), t('deleteSubjectConfirm'), [
            { text: t('cancel'), style: 'cancel' },
            {
                text: t('delete'),
                style: 'destructive',
                onPress: async () => {
                    const updated = allSubjects.filter(s => s.id !== id);
                    await saveSubjects(updated);
                    router.back();
                },
            },
        ]);
    }, [allSubjects, id, router, t]);

    const handleDeleteNote = useCallback((noteId: string) => {
        Alert.alert(t('deleteNote'), t('deleteNoteConfirm'), [
            { text: t('cancel'), style: 'cancel' },
            {
                text: t('delete'),
                style: 'destructive',
                onPress: async () => {
                    if (!subject) return;
                    await triggerHaptic('warning');
                    const updated = allSubjects.map(s =>
                        s.id === subject.id
                            ? { ...s, notes: s.notes.filter(n => n.id !== noteId) }
                            : s
                    );
                    setAllSubjects(updated);
                    setSubject(updated.find(s => s.id === subject.id) || null);
                    await saveSubjects(updated);
                },
            },
        ]);
    }, [subject, allSubjects, t]);

    const handleEditSubject = useCallback(async () => {
        if (!subject || !editName.trim()) {
            Alert.alert(t('error'), t('enterSubjectName'));
            return;
        }
        await triggerHaptic('success');
        const updated = allSubjects.map(s =>
            s.id === subject.id
                ? { ...s, name: editName.trim(), professor: editProfessor.trim() }
                : s
        );
        setAllSubjects(updated);
        setSubject(updated.find(s => s.id === subject.id) || null);
        await saveSubjects(updated);
        setEditSubjectModal(false);
    }, [subject, allSubjects, editName, editProfessor, t]);

    const openEditSubject = useCallback(() => {
        if (!subject) return;
        setEditName(subject.name);
        setEditProfessor(subject.professor);
        setEditSubjectModal(true);
    }, [subject]);

    if (!subject) {
        return (
            <View style={[styles.container, { backgroundColor: colors.background }]}>
                <View style={styles.loadingCenter}>
                    <Text style={[{ color: colors.textSecondary }, rtl.textAlign, rtl.writingDirection]}>{t('loading')}</Text>
                </View>
            </View>
        );
    }

    const total = calculateTotal(subject.grades);
    const status = getPassStatus(total);

    return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
            {/* Edge-to-Edge Color Banner & Header */}
            <View style={[styles.banner, { backgroundColor: subject.color }]}>
                {/* Background Decor */}
                <View style={[styles.bannerDecor1, { backgroundColor: 'rgba(255,255,255,0.08)' }]} />
                <View style={[styles.bannerDecor2, { backgroundColor: 'rgba(255,255,255,0.06)' }]} />
                <View style={[styles.bannerDecor3, { backgroundColor: 'rgba(255,255,255,0.04)' }]} />

                {/* Navigation Bar overlay */}
                <View style={[styles.navOverlay, rtl.row]}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <Text style={{ fontSize: 22, color: '#fff' }}>{isRTL ? '→' : '←'}</Text>
                    </TouchableOpacity>
                    <View style={styles.headerCenter}>
                        <Text style={[styles.navTitle, rtl.textAlign, rtl.writingDirection]} numberOfLines={1}>
                            {subject.name}
                        </Text>
                        <Text style={[styles.navSub, rtl.textAlign, rtl.writingDirection]}>
                            {subject.professor}
                        </Text>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                        <TouchableOpacity onPress={openEditSubject} style={styles.deleteButton}>
                            <Ionicons name="create-outline" size={20} color="rgba(255,255,255,0.9)" />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={handleDeleteSubject} style={styles.deleteButton}>
                            <Ionicons name="trash-outline" size={20} color="rgba(255,255,255,0.9)" />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Banner Content (Bottom aligned) */}
                <View style={styles.bannerContent}>
                    <Text style={[styles.bannerTitle, rtl.textAlign, rtl.writingDirection]}>{subject.name}</Text>
                    <Text style={[styles.bannerSub, rtl.textAlign, rtl.writingDirection]}>{subject.professor}</Text>
                </View>
            </View>

            <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

                {/* Performance Section */}
                <View style={styles.section}>
                    <View style={[styles.sectionHeader, rtl.row]}>
                        <Text style={[styles.sectionTitle, { color: colors.text }, rtl.textAlign, rtl.writingDirection]}>{t('performanceOverview')}</Text>
                        <TouchableOpacity
                            style={[styles.editButton, { backgroundColor: `${colors.primary}10` }]}
                            onPress={() => setGradeModal(true)}
                        >
                            <Text style={[styles.editText, { color: colors.primary }, rtl.writingDirection]}>{t('editGrades')}</Text>
                        </TouchableOpacity>
                    </View>
                    <GradeSection subject={subject} />
                </View>

                {/* Exam Timeline */}
                <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 16 }, rtl.textAlign, rtl.writingDirection]}>
                        {t('examTimeline')}
                    </Text>

                    {exams.length === 0 ? (
                        <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
                            <Text style={[{ color: colors.textSecondary, textAlign: 'center', fontSize: 14 }, rtl.writingDirection]}>
                                {t('noExamsYet')}
                            </Text>
                        </View>
                    ) : (
                        <View style={styles.timeline}>
                            {/* Timeline line */}
                            <View style={[styles.timelineLine, { backgroundColor: isDark ? '#334155' : '#e2e8f0' }]} />

                            {exams.map((exam, index) => {
                                const examDate = new Date(exam.date);
                                const isPast = examDate < new Date();
                                return (
                                    <View key={exam.id} style={styles.timelineItem}>
                                        {/* Dot */}
                                        <View style={styles.timelineDotContainer}>
                                            <View
                                                style={[
                                                    styles.timelineDot,
                                                    {
                                                        backgroundColor: isPast ? colors.success : colors.primary,
                                                        borderColor: isDark ? colors.background : '#fff',
                                                    },
                                                ]}
                                            />
                                            <View
                                                style={[
                                                    styles.timelineDotRing,
                                                    { borderColor: isPast ? `${colors.success}20` : `${colors.primary}15` },
                                                ]}
                                            />
                                        </View>

                                        {/* Card */}
                                        <View
                                            style={[
                                                styles.timelineCard,
                                                {
                                                    backgroundColor: colors.surface,
                                                    borderColor: colors.borderLight,
                                                    opacity: isPast ? 0.6 : 1,
                                                },
                                            ]}
                                        >
                                            <Text style={[styles.timelineCardTitle, { color: colors.text }, rtl.textAlign, rtl.writingDirection]}>
                                                {exam.name}
                                            </Text>
                                            <View style={[styles.timelineCardDetails, rtl.row]}>
                                                <Text style={[styles.timelineDetail, { color: colors.textSecondary }, rtl.writingDirection]}>
                                                    📅 {examDate.toLocaleDateString(dateLocale, { month: 'short', day: 'numeric' })}
                                                </Text>
                                                <Text style={[styles.timelineDetail, { color: colors.textSecondary }]}>
                                                    🕐 {exam.time}
                                                </Text>
                                            </View>
                                            {exam.location && (
                                                <Text style={[styles.timelineDetail, { color: colors.textSecondary, marginTop: 4 }, rtl.textAlign, rtl.writingDirection]}>
                                                    📍 {exam.location}
                                                </Text>
                                            )}
                                        </View>
                                    </View>
                                );
                            })}
                        </View>
                    )}
                </View>

                {/* Notes Section */}
                <View style={styles.section}>
                    <View style={[styles.sectionHeader, rtl.row]}>
                        <Text style={[styles.sectionTitle, { color: colors.text }, rtl.textAlign, rtl.writingDirection]}>{t('courseNotes')}</Text>
                        <TouchableOpacity
                            style={[styles.editButton, { backgroundColor: `${colors.primary}10` }]}
                            onPress={() => setNoteModal(true)}
                        >
                            <Text style={[styles.editText, { color: colors.primary }, rtl.writingDirection]}>+ {t('addNote')}</Text>
                        </TouchableOpacity>
                    </View>

                    {subject.notes.length === 0 ? (
                        <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
                            <Text style={[{ color: colors.textSecondary, textAlign: 'center', fontSize: 14 }, rtl.writingDirection]}>
                                {t('noNotes')}
                            </Text>
                        </View>
                    ) : (
                        subject.notes.map((note, index) => (
                            <View
                                key={note.id}
                                style={[
                                    styles.noteCard,
                                    { backgroundColor: colors.surface, borderColor: colors.borderLight },
                                ]}
                            >
                                <View style={[styles.noteHeader, rtl.row]}>
                                    <Text style={[styles.noteTitle, { color: colors.text, flex: 1 }, rtl.textAlign, rtl.writingDirection]}>{note.title}</Text>
                                    <TouchableOpacity onPress={() => handleDeleteNote(note.id)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                                        <Ionicons name="trash-outline" size={16} color={colors.danger} />
                                    </TouchableOpacity>
                                </View>
                                {note.content ? (
                                    <Text style={[styles.noteText, { color: colors.textSecondary }, rtl.textAlign, rtl.writingDirection]} numberOfLines={3}>
                                        {note.content}
                                    </Text>
                                ) : null}
                                <Text style={[styles.noteDate, { color: colors.textTertiary }, rtl.textAlign]}>
                                    {new Date(note.createdAt).toLocaleDateString(dateLocale, {
                                        month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
                                    })}
                                </Text>
                            </View>
                        ))
                    )}
                </View>

                <View style={{ height: 40 }} />
            </ScrollView>

            {/* Grade Edit Modal */}
            <Modal visible={gradeModal} animationType="slide" transparent onRequestClose={() => setGradeModal(false)}>
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
                        <View style={[styles.modalHeader, rtl.row]}>
                            <Text style={[styles.modalTitle, { color: colors.text }, rtl.writingDirection]}>{t('editGrades')}</Text>
                            <TouchableOpacity onPress={() => setGradeModal(false)}>
                                <Text style={{ fontSize: 20, color: colors.textSecondary }}>✕</Text>
                            </TouchableOpacity>
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textSecondary }, rtl.textAlign, rtl.writingDirection]}>{t('firstMonthMax')}</Text>
                            <TextInput
                                style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }, rtl.textInput]}
                                placeholder="0-25"
                                placeholderTextColor={colors.textTertiary}
                                keyboardType="numeric"
                                value={gradeFM}
                                onChangeText={setGradeFM}
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textSecondary }, rtl.textAlign, rtl.writingDirection]}>{t('secondMonthMax')}</Text>
                            <TextInput
                                style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }, rtl.textInput]}
                                placeholder="0-25"
                                placeholderTextColor={colors.textTertiary}
                                keyboardType="numeric"
                                value={gradeSM}
                                onChangeText={setGradeSM}
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textSecondary }, rtl.textAlign, rtl.writingDirection]}>{t('finalExamMax')}</Text>
                            <TextInput
                                style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }, rtl.textInput]}
                                placeholder="0-50"
                                placeholderTextColor={colors.textTertiary}
                                keyboardType="numeric"
                                value={gradeFinal}
                                onChangeText={setGradeFinal}
                            />
                        </View>

                        <TouchableOpacity
                            style={[styles.submitButton, { backgroundColor: colors.primary }]}
                            onPress={handleSaveGrades}
                        >
                            <Text style={styles.submitText}>{t('saveGrades')}</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* Add Note Modal */}
            <Modal visible={noteModal} animationType="slide" transparent onRequestClose={() => setNoteModal(false)}>
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
                        <View style={[styles.modalHeader, rtl.row]}>
                            <Text style={[styles.modalTitle, { color: colors.text }, rtl.writingDirection]}>{t('newNote')}</Text>
                            <TouchableOpacity onPress={() => setNoteModal(false)}>
                                <Text style={{ fontSize: 20, color: colors.textSecondary }}>✕</Text>
                            </TouchableOpacity>
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textSecondary }, rtl.textAlign, rtl.writingDirection]}>{t('title')}</Text>
                            <TextInput
                                style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }, rtl.textInput]}
                                placeholder={t('noteTitlePlaceholder')}
                                placeholderTextColor={colors.textTertiary}
                                value={noteTitle}
                                onChangeText={setNoteTitle}
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textSecondary }, rtl.textAlign, rtl.writingDirection]}>{t('content')}</Text>
                            <TextInput
                                style={[
                                    styles.input,
                                    styles.textArea,
                                    { backgroundColor: colors.background, color: colors.text, borderColor: colors.border },
                                    rtl.textInput,
                                ]}
                                placeholder={t('noteContentPlaceholder')}
                                placeholderTextColor={colors.textTertiary}
                                multiline
                                numberOfLines={5}
                                textAlignVertical="top"
                                value={noteContent}
                                onChangeText={setNoteContent}
                            />
                        </View>

                        <TouchableOpacity
                            style={[styles.submitButton, { backgroundColor: colors.primary }]}
                            onPress={handleAddNote}
                        >
                            <Text style={styles.submitText}>{t('addNote')}</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* Edit Subject Modal */}
            <Modal visible={editSubjectModal} animationType="slide" transparent onRequestClose={() => setEditSubjectModal(false)}>
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
                        <View style={[styles.modalHeader, rtl.row]}>
                            <Text style={[styles.modalTitle, { color: colors.text }, rtl.writingDirection]}>{t('editSubject')}</Text>
                            <TouchableOpacity onPress={() => setEditSubjectModal(false)}>
                                <Text style={{ fontSize: 20, color: colors.textSecondary }}>✕</Text>
                            </TouchableOpacity>
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textSecondary }, rtl.textAlign, rtl.writingDirection]}>{t('subjectName')}</Text>
                            <TextInput
                                style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }, rtl.textInput]}
                                placeholder={t('subjectNamePlaceholder')}
                                placeholderTextColor={colors.textTertiary}
                                value={editName}
                                onChangeText={setEditName}
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textSecondary }, rtl.textAlign, rtl.writingDirection]}>{t('professor')}</Text>
                            <TextInput
                                style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }, rtl.textInput]}
                                placeholder={t('professorPlaceholder')}
                                placeholderTextColor={colors.textTertiary}
                                value={editProfessor}
                                onChangeText={setEditProfessor}
                            />
                        </View>

                        <TouchableOpacity
                            style={[styles.submitButton, { backgroundColor: colors.primary }]}
                            onPress={handleEditSubject}
                        >
                            <Text style={styles.submitText}>{t('saveChanges')}</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    loadingCenter: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    // Removed old header styles
    backButton: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
    headerCenter: { flex: 1, alignItems: 'center' },
    navTitle: { fontSize: 16, fontWeight: '700', color: '#fff' },
    navSub: { fontSize: 12, marginTop: 2, color: 'rgba(255,255,255,0.8)' },
    deleteButton: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
    scrollView: { flex: 1 },
    scrollContent: { paddingBottom: 24 },
    banner: {
        position: 'relative',
        overflow: 'hidden',
        minHeight: 220,
    },
    navOverlay: {
        paddingTop: Platform.OS === 'ios' ? 50 : (StatusBar.currentHeight || 24) + 10,
        paddingHorizontal: 16,
        paddingBottom: 10,
        flexDirection: 'row',
        alignItems: 'center',
        zIndex: 10,
    },
    bannerContent: {
        padding: 24,
        marginTop: 'auto', // Push to bottom of the banner
    },
    bannerDecor1: {
        position: 'absolute',
        right: -60,
        top: -40,
        width: 250,
        height: 250,
        borderRadius: 125,
    },
    bannerDecor2: {
        position: 'absolute',
        left: -80,
        bottom: -60,
        width: 200,
        height: 200,
        borderRadius: 100,
    },
    bannerDecor3: {
        position: 'absolute',
        right: 40,
        bottom: -20,
        width: 120,
        height: 120,
        borderRadius: 60,
    },
    bannerTitle: { fontSize: 24, fontWeight: '700', color: '#fff', textAlign: 'right' },
    bannerSub: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 4, textAlign: 'right' },
    section: { paddingHorizontal: 24, marginTop: 24 },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    sectionTitle: { fontSize: 18, fontWeight: '700' },
    editButton: {
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: 8,
    },
    editText: { fontSize: 14, fontWeight: '600' },
    emptyCard: {
        borderRadius: 12,
        borderWidth: 1,
        padding: 24,
        alignItems: 'center',
    },
    // Timeline
    timeline: {
        position: 'relative',
        paddingLeft: 16,
    },
    timelineLine: {
        position: 'absolute',
        left: 27,
        top: 8,
        bottom: 8,
        width: 2,
    },
    timelineItem: {
        flexDirection: 'row',
        marginBottom: 20,
        alignItems: 'flex-start',
    },
    timelineDotContainer: {
        width: 24,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 16,
    },
    timelineDot: {
        width: 14,
        height: 14,
        borderRadius: 7,
        borderWidth: 2,
        zIndex: 2,
    },
    timelineDotRing: {
        position: 'absolute',
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 4,
    },
    timelineCard: {
        flex: 1,
        marginLeft: 16,
        borderRadius: 12,
        borderWidth: 1,
        padding: 16,
    },
    timelineCardTitle: { fontSize: 15, fontWeight: '700', marginBottom: 8 },
    timelineCardDetails: { flexDirection: 'row', gap: 16 },
    timelineDetail: { fontSize: 13 },
    // Notes
    noteCard: {
        borderRadius: 12,
        borderWidth: 1,
        padding: 16,
        marginBottom: 12,
    },
    noteHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
    noteTitle: { fontSize: 15, fontWeight: '700' },
    noteText: { fontSize: 14, lineHeight: 20 },
    noteDate: { fontSize: 11, marginTop: 8 },
    // Modals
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
    textArea: { height: 120, textAlignVertical: 'top' },
    submitButton: { borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 8 },
    submitText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
