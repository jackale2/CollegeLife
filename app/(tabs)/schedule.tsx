import React, { useState, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Modal,
    Alert,
    StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useAppTheme } from '../../contexts/ThemeContext';
import { ScheduleItem, Subject, generateId } from '../../types';
import { getSchedule, saveSchedule, getSubjects } from '../../services/storage';
import FloatingLabelInput from '../../components/FloatingLabelInput';
import TimeWheelPicker from '../../components/TimeWheelPicker';
import AnimatedEmptyState from '../../components/AnimatedEmptyState';
import SwipeableRow from '../../components/SwipeableRow';
import { triggerHaptic } from '../../services/haptics';

const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;
const HOURS = Array.from({ length: 15 }, (_, i) => i + 7); // 7am - 9pm

export default function ScheduleScreen() {
    const { colors, isDark, t, rtl, isRTL } = useAppTheme();
    const [schedule, setSchedule] = useState<ScheduleItem[]>([]);
    const [subjects, setSubjects] = useState<Subject[]>([]);
    const [selectedDay, setSelectedDay] = useState(new Date().getDay());
    const [modalVisible, setModalVisible] = useState(false);
    const [editingItem, setEditingItem] = useState<ScheduleItem | null>(null);

    // Modal form state
    const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
    const [room, setRoom] = useState('');
    const [startTime, setStartTime] = useState('09:00');
    const [endTime, setEndTime] = useState('10:00');

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [])
    );

    const loadData = async () => {
        const [s, sub] = await Promise.all([getSchedule(), getSubjects()]);
        setSchedule(s);
        setSubjects(sub);
    };

    const dayClasses = schedule
        .filter(c => c.day === selectedDay)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));

    const resetModal = () => {
        setSelectedSubject(null);
        setRoom('');
        setStartTime('09:00');
        setEndTime('10:00');
        setEditingItem(null);
        setModalVisible(false);
    };

    const handleSave = async () => {
        if (!selectedSubject) {
            Alert.alert(t('error'), t('selectSubject'));
            return;
        }
        await triggerHaptic('success');

        if (editingItem) {
            const updated = schedule.map(c =>
                c.id === editingItem.id
                    ? {
                        ...c,
                        subjectId: selectedSubject.id,
                        subjectName: selectedSubject.name,
                        room: room.trim(),
                        startTime,
                        endTime,
                        color: selectedSubject.color,
                    }
                    : c
            );
            setSchedule(updated);
            await saveSchedule(updated);
        } else {
            const newItem: ScheduleItem = {
                id: generateId(),
                subjectId: selectedSubject.id,
                subjectName: selectedSubject.name,
                day: selectedDay,
                startTime,
                endTime,
                room: room.trim(),
                color: selectedSubject.color,
            };
            const updated = [...schedule, newItem];
            setSchedule(updated);
            await saveSchedule(updated);
        }
        resetModal();
    };

    const handleEdit = (item: ScheduleItem) => {
        const sub = subjects.find(s => s.id === item.subjectId) || null;
        setEditingItem(item);
        setSelectedSubject(sub);
        setRoom(item.room);
        setStartTime(item.startTime);
        setEndTime(item.endTime);
        setModalVisible(true);
    };

    const handleDelete = (item: ScheduleItem) => {
        Alert.alert(t('deleteClass'), t('deleteClassConfirm'), [
            { text: t('cancel'), style: 'cancel' },
            {
                text: t('delete'),
                style: 'destructive',
                onPress: async () => {
                    await triggerHaptic('warning');
                    const updated = schedule.filter(c => c.id !== item.id);
                    setSchedule(updated);
                    await saveSchedule(updated);
                },
            },
        ]);
    };

    const formatTime = (time: string) => {
        const [h, m] = time.split(':').map(Number);
        const ampm = h >= 12 ? 'PM' : 'AM';
        const hr = h % 12 || 12;
        return `${hr}:${m.toString().padStart(2, '0')} ${ampm}`;
    };

    return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={[styles.header, { paddingTop: (StatusBar.currentHeight || 24) + 16 }]}>
                <Text style={[styles.title, { color: colors.text }, rtl.textAlign]}>{t('weeklySchedule')}</Text>
            </View>

            {/* Day selector */}
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.daySelector}
            >
                {DAY_KEYS.map((dayKey, index) => {
                    const isSelected = selectedDay === index;
                    const dayCount = schedule.filter(c => c.day === index).length;
                    return (
                        <TouchableOpacity
                            key={dayKey}
                            style={[
                                styles.dayChip,
                                {
                                    backgroundColor: isSelected ? colors.primary : colors.surface,
                                    borderColor: isSelected ? colors.primary : colors.borderLight,
                                },
                            ]}
                            onPress={() => setSelectedDay(index)}
                            activeOpacity={0.7}
                        >
                            <Text
                                style={[
                                    styles.dayChipText,
                                    { color: isSelected ? '#FFF' : colors.text },
                                ]}
                            >
                                {t(dayKey as any)}
                            </Text>
                            {dayCount > 0 && (
                                <View
                                    style={[
                                        styles.dayBadge,
                                        { backgroundColor: isSelected ? 'rgba(255,255,255,0.3)' : colors.primaryLight },
                                    ]}
                                >
                                    <Text style={[styles.dayBadgeText, { color: isSelected ? '#FFF' : colors.primary }]}>
                                        {dayCount}
                                    </Text>
                                </View>
                            )}
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>

            {/* Classes list */}
            <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
                {dayClasses.length === 0 ? (
                    <AnimatedEmptyState type="default" message={t('noClassesYet') + '\n' + t('tapToAddClass')} />
                ) : (
                    dayClasses.map(item => (
                        <SwipeableRow
                            key={item.id}
                            onDelete={() => handleDelete(item)}
                            onEdit={() => handleEdit(item)}
                        >
                            <View style={[styles.classCard, { backgroundColor: colors.surface }]}>
                                <View style={[styles.classColorBar, { backgroundColor: item.color }]} />
                                <View style={styles.classContent}>
                                    <View style={[styles.classHeader, rtl.row]}>
                                        <Text style={[styles.className, { color: colors.text }, rtl.textAlign]} numberOfLines={1}>
                                            {item.subjectName}
                                        </Text>
                                        <View style={[styles.timeChip, { backgroundColor: item.color + '18' }]}>
                                            <Text style={[styles.timeChipText, { color: item.color }]}>
                                                {formatTime(item.startTime)} - {formatTime(item.endTime)}
                                            </Text>
                                        </View>
                                    </View>
                                    {item.room ? (
                                        <View style={[styles.roomRow, rtl.row]}>
                                            <Ionicons name="location-outline" size={14} color={colors.textTertiary} />
                                            <Text style={[styles.roomText, { color: colors.textSecondary }]}>{item.room}</Text>
                                        </View>
                                    ) : null}
                                </View>
                            </View>
                        </SwipeableRow>
                    ))
                )}
            </ScrollView>

            {/* FAB */}
            <TouchableOpacity
                style={[styles.fab, { backgroundColor: colors.primary }]}
                onPress={() => setModalVisible(true)}
                activeOpacity={0.8}
            >
                <Ionicons name="add" size={28} color="#FFF" />
            </TouchableOpacity>

            {/* Add/Edit Modal */}
            <Modal visible={modalVisible} animationType="slide" transparent>
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
                        <View style={[styles.modalHeader, rtl.row]}>
                            <Text style={[styles.modalTitle, { color: colors.text }]}>
                                {editingItem ? t('editClass') : t('addClass')}
                            </Text>
                            <TouchableOpacity onPress={resetModal}>
                                <Ionicons name="close" size={24} color={colors.textTertiary} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView showsVerticalScrollIndicator={false}>
                            {/* Subject picker */}
                            <Text style={[styles.label, { color: colors.textSecondary }]}>{t('subject')}</Text>
                            {subjects.length === 0 ? (
                                <Text style={[styles.noSubjects, { color: colors.textTertiary }]}>{t('addSubjectsFirst')}</Text>
                            ) : (
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.subjectPicker}>
                                    {subjects.map(sub => (
                                        <TouchableOpacity
                                            key={sub.id}
                                            style={[
                                                styles.subjectOption,
                                                {
                                                    backgroundColor: selectedSubject?.id === sub.id ? sub.color : colors.surface,
                                                    borderColor: selectedSubject?.id === sub.id ? sub.color : colors.borderLight,
                                                },
                                            ]}
                                            onPress={() => setSelectedSubject(sub)}
                                        >
                                            <Text
                                                style={[
                                                    styles.subjectOptionText,
                                                    { color: selectedSubject?.id === sub.id ? '#FFF' : colors.text },
                                                ]}
                                                numberOfLines={1}
                                            >
                                                {sub.name}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>
                            )}

                            <FloatingLabelInput
                                label={t('room')}
                                value={room}
                                onChangeText={setRoom}
                                placeholder={t('roomPlaceholder')}
                            />

                            <Text style={[styles.label, { color: colors.textSecondary }]}>{t('startTime')}</Text>
                            <TimeWheelPicker value={startTime} onChange={setStartTime} />

                            <View style={{ height: 16 }} />
                            <Text style={[styles.label, { color: colors.textSecondary }]}>{t('endTime')}</Text>
                            <TimeWheelPicker value={endTime} onChange={setEndTime} />

                            <TouchableOpacity
                                style={[styles.saveButton, { backgroundColor: colors.primary }]}
                                onPress={handleSave}
                                activeOpacity={0.8}
                            >
                                <Text style={styles.saveButtonText}>
                                    {editingItem ? t('saveChanges') : t('addClass')}
                                </Text>
                            </TouchableOpacity>

                            <View style={{ height: 40 }} />
                        </ScrollView>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        paddingHorizontal: 20,
        paddingBottom: 12,
    },
    title: {
        fontSize: 28,
        fontWeight: '800',
    },
    daySelector: {
        paddingHorizontal: 16,
        paddingBottom: 16,
        gap: 8,
    },
    dayChip: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 12,
        borderWidth: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    dayChipText: {
        fontSize: 13,
        fontWeight: '700',
    },
    dayBadge: {
        width: 18,
        height: 18,
        borderRadius: 9,
        alignItems: 'center',
        justifyContent: 'center',
    },
    dayBadgeText: {
        fontSize: 10,
        fontWeight: '700',
    },
    content: {
        flex: 1,
    },
    contentContainer: {
        padding: 20,
        paddingBottom: 100,
    },
    classCard: {
        borderRadius: 16,
        overflow: 'hidden',
        marginBottom: 12,
        flexDirection: 'row',
        elevation: 2,
        shadowColor: 'rgba(0,0,0,0.06)',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 1,
        shadowRadius: 12,
    },
    classColorBar: {
        width: 5,
    },
    classContent: {
        flex: 1,
        padding: 16,
        gap: 8,
    },
    classHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    className: {
        fontSize: 16,
        fontWeight: '700',
        flex: 1,
    },
    timeChip: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
        marginLeft: 8,
    },
    timeChipText: {
        fontSize: 11,
        fontWeight: '700',
    },
    roomRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    roomText: {
        fontSize: 13,
        fontWeight: '500',
    },
    fab: {
        position: 'absolute',
        bottom: 24,
        right: 20,
        width: 56,
        height: 56,
        borderRadius: 28,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        maxHeight: '85%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '700',
    },
    label: {
        fontSize: 13,
        fontWeight: '600',
        marginBottom: 8,
        marginTop: 8,
    },
    noSubjects: {
        fontSize: 13,
        marginBottom: 16,
    },
    subjectPicker: {
        marginBottom: 16,
    },
    subjectOption: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 12,
        borderWidth: 1,
        marginRight: 8,
    },
    subjectOptionText: {
        fontSize: 13,
        fontWeight: '600',
    },
    saveButton: {
        paddingVertical: 16,
        borderRadius: 16,
        alignItems: 'center',
        marginTop: 24,
    },
    saveButtonText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '700',
    },
});
