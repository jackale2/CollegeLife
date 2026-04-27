import React, { useState, useCallback } from 'react';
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
    StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../contexts/ThemeContext';
import { Subject, SUBJECT_COLORS, generateId } from '../../types';
import { getSubjects, saveSubjects } from '../../services/storage';
import SubjectCard from '../../components/SubjectCard';
import FloatingLabelInput from '../../components/FloatingLabelInput';
import AnimatedEmptyState from '../../components/AnimatedEmptyState';

export default function SubjectsScreen() {
    const { colors, isDark, t, isRTL, rtl } = useAppTheme();
    const router = useRouter();
    const [subjects, setSubjects] = useState<Subject[]>([]);
    const [modalVisible, setModalVisible] = useState(false);
    const [name, setName] = useState('');
    const [professor, setProfessor] = useState('');
    const [selectedColor, setSelectedColor] = useState(SUBJECT_COLORS[0]);

    const loadSubjects = useCallback(async () => {
        const data = await getSubjects();
        setSubjects(data);
    }, []);

    useFocusEffect(
        useCallback(() => {
            loadSubjects();
        }, [loadSubjects])
    );

    const handleAddSubject = useCallback(async () => {
        if (!name.trim()) {
            Alert.alert(t('error'), t('enterSubjectName'));
            return;
        }
        const newSubject: Subject = {
            id: generateId(),
            name: name.trim(),
            professor: professor.trim(),
            color: selectedColor,
            notes: [],
            grades: { firstMonth: null, secondMonth: null, finalExam: null },
            createdAt: new Date().toISOString(),
        };
        const updated = [...subjects, newSubject];
        setSubjects(updated);
        await saveSubjects(updated);
        setName('');
        setProfessor('');
        setSelectedColor(SUBJECT_COLORS[0]);
        setModalVisible(false);
    }, [name, professor, selectedColor, subjects, t]);

    return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
            {/* Header */}
            <View style={[styles.header, { backgroundColor: isDark ? colors.background : colors.surface, borderBottomColor: colors.borderLight }]}>
                <View style={{ flex: 1, paddingRight: 60 }}>
                    <Text style={[styles.headerTitle, { color: colors.text }, rtl.textAlign, rtl.writingDirection]}>
                        {t('mySubjects')}
                    </Text>
                    <Text style={[styles.headerSub, { color: colors.textSecondary }, rtl.textAlign, rtl.writingDirection]}>
                        {subjects.length} {subjects.length === 1 ? t('subjectThisSemester') : t('subjectsThisSemester')}
                    </Text>
                </View>

                {/* Floating Action Button (placed dynamically inside the container so it floats properly) */}
                <TouchableOpacity
                    style={[styles.addBtn, { backgroundColor: colors.primary }]}
                    onPress={() => setModalVisible(true)}
                    activeOpacity={0.8}
                >
                    <Ionicons name="add" size={24} color="#FFFFFF" />
                </TouchableOpacity>
            </View>

            <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {subjects.length === 0 ? (
                    <AnimatedEmptyState type="subjects" message={`${t('noSubjectsYet')}\n${t('tapToAddSubject')}`} />
                ) : (
                    subjects.map(subject => (
                        <SubjectCard
                            key={subject.id}
                            subject={subject}
                            onPress={() => router.push(`/subject/${subject.id}`)}
                        />
                    ))
                )}
                <View style={{ height: 100 }} />
            </ScrollView>

            {/* Add Subject Modal */}
            <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={() => setModalVisible(false)}>
                <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
                        <View style={[styles.modalHeader, rtl.row]}>
                            <Text style={[styles.modalTitle, { color: colors.text }, rtl.writingDirection]}>{t('newSubject')}</Text>
                            <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.closeBtn}>
                                <Ionicons name="close" size={22} color={colors.textSecondary} />
                            </TouchableOpacity>
                        </View>

                        <FloatingLabelInput
                            label={t('subjectName')}
                            value={name}
                            onChangeText={setName}
                            leftIcon={<Ionicons name="book-outline" size={20} color={colors.textTertiary} />}
                        />

                        <FloatingLabelInput
                            label={t('professor')}
                            value={professor}
                            onChangeText={setProfessor}
                            leftIcon={<Ionicons name="person-outline" size={20} color={colors.textTertiary} />}
                        />

                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textSecondary }, rtl.textAlign, rtl.writingDirection]}>
                                {t('color')}
                            </Text>
                            <View style={styles.colorRow}>
                                {SUBJECT_COLORS.map(c => (
                                    <TouchableOpacity
                                        key={c}
                                        style={[
                                            styles.colorDot,
                                            { backgroundColor: c },
                                            selectedColor === c && styles.colorDotSelected,
                                            selectedColor === c && { borderColor: c },
                                        ]}
                                        onPress={() => setSelectedColor(c)}
                                    />
                                ))}
                            </View>
                        </View>

                        <TouchableOpacity
                            style={[styles.submitButton, { backgroundColor: colors.primary }]}
                            onPress={handleAddSubject}
                            activeOpacity={0.8}
                        >
                            <Text style={styles.submitText}>{t('addSubject')}</Text>
                        </TouchableOpacity>
                    </View>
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
        position: 'absolute',
        top: Platform.OS === 'ios' ? 56 : (StatusBar.currentHeight || 24) + 16,
        ...(Platform.OS === 'ios' ? { right: 24 } : { left: 24 }),
        // Note: isRTL handles layout flow, but we can hardcode for testing or use RTL aware styling
        // Assuming RTL lays out right-to-left naturally, we can use flex rules but since it's absolute
        // we'll place it logically. For Iraqi dialect (Arabic) which is RTL, place it on the left mentally.
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 5,
    },
    scrollView: { flex: 1 },
    scrollContent: { padding: 24 },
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
    colorRow: {
        flexDirection: 'row',
        gap: 12,
        flexWrap: 'wrap',
    },
    colorDot: {
        width: 36,
        height: 36,
        borderRadius: 12,
        borderWidth: 3,
        borderColor: 'transparent',
    },
    colorDotSelected: {
        borderWidth: 3,
        transform: [{ scale: 1.1 }],
    },
    submitButton: {
        borderRadius: 14,
        padding: 16,
        alignItems: 'center',
        marginTop: 8,
    },
    submitText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
