import React, { useState, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Switch,
    Alert,
    Platform,
    Modal,
    TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../contexts/ThemeContext';
import { clearAllData, exportAllData, importAllData } from '../services/storage';
import { cancelAllNotifications, requestPermissions } from '../services/notifications';
import { triggerHaptic } from '../services/haptics';

export default function SettingsScreen() {
    const { colors, isDark, toggleTheme, settings, updateSettings, t, isRTL, rtl } = useAppTheme();
    const router = useRouter();
    const [profileModal, setProfileModal] = useState(false);
    const [editName, setEditName] = useState(settings.studentName || '');
    const [editEmail, setEditEmail] = useState(settings.studentEmail || '');

    const handleToggleNotifications = useCallback(async (val: boolean) => {
        if (val) {
            await requestPermissions();
        }
        updateSettings({ notificationsEnabled: val });
        await triggerHaptic('light');
    }, [updateSettings]);

    const handleSaveProfile = useCallback(async () => {
        await triggerHaptic('success');
        updateSettings({ studentName: editName.trim(), studentEmail: editEmail.trim() });
        setProfileModal(false);
    }, [editName, editEmail, updateSettings]);

    const openProfileEdit = useCallback(() => {
        setEditName(settings.studentName || '');
        setEditEmail(settings.studentEmail || '');
        setProfileModal(true);
    }, [settings]);

    const handleExportData = useCallback(async () => {
        try {
            const data = await exportAllData();
            // For now we copy to clipboard
            Alert.alert(
                t('backupTitle'),
                t('backupMessage'),
                [{ text: t('ok') }]
            );
        } catch (e) {
            Alert.alert(t('error'), t('failedExport'));
        }
    }, [t]);

    const handleClearData = useCallback(() => {
        Alert.alert(
            t('clearAllData'),
            t('clearAllDataConfirm'),
            [
                { text: t('cancel'), style: 'cancel' },
                {
                    text: t('deleteAll'),
                    style: 'destructive',
                    onPress: async () => {
                        await clearAllData();
                        await cancelAllNotifications();
                        Alert.alert(t('done'), t('allDataCleared'));
                    },
                },
            ]
        );
    }, [t]);

    const SettingItem = ({
        icon,
        iconName,
        title,
        subtitle,
        right,
        onPress,
        danger = false,
    }: {
        icon: string;
        iconName?: keyof typeof Ionicons.glyphMap;
        title: string;
        subtitle?: string;
        right?: React.ReactNode;
        onPress?: () => void;
        danger?: boolean;
    }) => (
        <TouchableOpacity
            style={[styles.settingItem, { borderBottomColor: colors.borderLight }, rtl.row]}
            onPress={onPress}
            disabled={!onPress && !right}
            activeOpacity={onPress ? 0.6 : 1}
        >
            <View style={[styles.settingIcon, { backgroundColor: danger ? colors.dangerBackground : `${colors.primary}10` }]}>
                {iconName ? (
                    <Ionicons name={iconName} size={20} color={danger ? colors.danger : colors.primary} />
                ) : (
                    <Text style={{ fontSize: 20 }}>{icon}</Text>
                )}
            </View>
            <View style={styles.settingContent}>
                <Text style={[styles.settingTitle, { color: danger ? colors.danger : colors.text }, rtl.textAlign, rtl.writingDirection]}>
                    {title}
                </Text>
                {subtitle && (
                    <Text style={[styles.settingSubtitle, { color: colors.textSecondary }, rtl.textAlign, rtl.writingDirection]}>{subtitle}</Text>
                )}
            </View>
            {right || (
                <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={18} color={colors.textTertiary} />
            )}
        </TouchableOpacity>
    );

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
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name={isRTL ? 'arrow-forward' : 'arrow-back'} size={22} color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.headerTitle, { color: colors.text }, rtl.textAlign, rtl.writingDirection]}>{t('settings')}</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {/* Profile Card */}
                <TouchableOpacity
                    style={[styles.profileCard, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}
                    onPress={openProfileEdit}
                    activeOpacity={0.7}
                >
                    <View style={[styles.avatarLarge, { backgroundColor: `${colors.primary}15` }]}>
                        <Ionicons name="person" size={32} color={colors.primary} />
                    </View>
                    <Text style={[styles.profileName, { color: colors.text }, rtl.textAlign, rtl.writingDirection]}>
                        {settings.studentName || t('student')}
                    </Text>
                    <Text style={[styles.profileEmail, { color: colors.textSecondary }, rtl.textAlign, rtl.writingDirection]}>
                        {settings.studentEmail || 'student@university.edu'}
                    </Text>
                    <Text style={[styles.editProfileHint, { color: colors.primary }]}>{t('editProfile')}</Text>
                </TouchableOpacity>

                {/* Preferences */}
                <View style={styles.sectionGroup}>
                    <Text style={[styles.sectionHeaderText, { color: colors.textSecondary }, rtl.textAlign, rtl.writingDirection]}>{t('preferences')}</Text>
                    <View style={[styles.settingGroup, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
                        <SettingItem
                            icon=""
                            iconName="moon-outline"
                            title={t('darkMode')}
                            subtitle={t('darkModeSubtitle')}
                            right={
                                <Switch
                                    value={isDark}
                                    onValueChange={toggleTheme}
                                    trackColor={{ false: '#e2e8f0', true: `${colors.primary}60` }}
                                    thumbColor={isDark ? colors.primary : '#fff'}
                                />
                            }
                        />
                        <SettingItem
                            icon=""
                            iconName="notifications-outline"
                            title={t('notifications')}
                            subtitle={t('notificationsSubtitle')}
                            right={
                                <Switch
                                    value={settings.notificationsEnabled}
                                    onValueChange={handleToggleNotifications}
                                    trackColor={{ false: '#e2e8f0', true: `${colors.primary}60` }}
                                    thumbColor={settings.notificationsEnabled ? colors.primary : '#fff'}
                                />
                            }
                        />
                        <SettingItem
                            icon=""
                            iconName="language-outline"
                            title={t('language')}
                            subtitle={settings.language === 'en' ? 'English' : 'العربية'}
                            onPress={() =>
                                updateSettings({ language: settings.language === 'en' ? 'ar' : 'en' })
                            }
                        />
                    </View>
                </View>

                {/* Data & Storage */}
                <View style={styles.sectionGroup}>
                    <Text style={[styles.sectionHeaderText, { color: colors.textSecondary }, rtl.textAlign, rtl.writingDirection]}>{t('dataStorage')}</Text>
                    <View style={[styles.settingGroup, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
                        <SettingItem
                            icon=""
                            iconName="cloud-upload-outline"
                            title={t('backupData')}
                            subtitle={t('exportData')}
                            onPress={handleExportData}
                        />
                        <SettingItem
                            icon=""
                            iconName="cloud-download-outline"
                            title={t('restoreData')}
                            subtitle={t('importFromBackup')}
                            onPress={() => Alert.alert(t('restoreTitle'), t('restoreMessage'))}
                        />
                    </View>
                </View>

                {/* Danger Zone */}
                <View style={styles.sectionGroup}>
                    <Text style={[styles.sectionHeaderText, { color: colors.danger }, rtl.textAlign, rtl.writingDirection]}>{t('dangerZone')}</Text>
                    <View style={[styles.settingGroup, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
                        <SettingItem
                            icon=""
                            iconName="trash-outline"
                            title={t('clearAllData')}
                            subtitle={t('clearAllDataSubtitle')}
                            danger
                            onPress={handleClearData}
                        />
                    </View>
                </View>

                {/* App Info */}
                <View style={styles.appInfo}>
                    <Text style={[styles.appName, { color: colors.textTertiary }]}>{t('appName')}</Text>
                    <Text style={[styles.appVersion, { color: colors.textTertiary }]}>{t('version')}</Text>
                </View>

                <View style={{ height: 40 }} />
            </ScrollView>

            {/* Profile Edit Modal */}
            <Modal visible={profileModal} animationType="slide" transparent onRequestClose={() => setProfileModal(false)}>
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
                        <View style={[styles.modalHeader, rtl.row]}>
                            <Text style={[styles.modalTitle, { color: colors.text }, rtl.writingDirection]}>{t('editProfile')}</Text>
                            <TouchableOpacity onPress={() => setProfileModal(false)}>
                                <Ionicons name="close" size={22} color={colors.textSecondary} />
                            </TouchableOpacity>
                        </View>
                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textSecondary }, rtl.textAlign, rtl.writingDirection]}>{t('studentNameLabel')}</Text>
                            <TextInput
                                style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }, rtl.textInput]}
                                placeholder={t('studentNamePlaceholder')}
                                placeholderTextColor={colors.textTertiary}
                                value={editName}
                                onChangeText={setEditName}
                            />
                        </View>
                        <View style={styles.inputGroup}>
                            <Text style={[styles.inputLabel, { color: colors.textSecondary }, rtl.textAlign, rtl.writingDirection]}>{t('studentEmailLabel')}</Text>
                            <TextInput
                                style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }, rtl.textInput]}
                                placeholder={t('studentEmailPlaceholder')}
                                placeholderTextColor={colors.textTertiary}
                                value={editEmail}
                                onChangeText={setEditEmail}
                                keyboardType="email-address"
                                autoCapitalize="none"
                            />
                        </View>
                        <TouchableOpacity
                            style={[styles.saveButton, { backgroundColor: colors.primary }]}
                            onPress={handleSaveProfile}
                            activeOpacity={0.8}
                        >
                            <Text style={styles.saveButtonText}>{t('saveProfile')}</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: {
        paddingTop: Platform.OS === 'ios' ? 60 : 48,
        paddingBottom: 16,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    backButton: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
    headerTitle: { fontSize: 18, fontWeight: '700' },
    scrollView: { flex: 1 },
    scrollContent: { padding: 24 },
    profileCard: {
        borderRadius: 16,
        borderWidth: 1,
        padding: 24,
        alignItems: 'center',
        marginBottom: 32,
        gap: 8,
    },
    avatarLarge: {
        width: 72,
        height: 72,
        borderRadius: 36,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    profileName: { fontSize: 20, fontWeight: '700' },
    profileEmail: { fontSize: 14 },
    sectionGroup: { marginBottom: 24 },
    sectionHeaderText: {
        fontSize: 12,
        fontWeight: '700',
        letterSpacing: 1,
        marginBottom: 8,
        paddingHorizontal: 4,
    },
    settingGroup: {
        borderRadius: 12,
        borderWidth: 1,
        overflow: 'hidden',
    },
    settingItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        gap: 14,
        borderBottomWidth: 1,
    },
    settingIcon: {
        width: 40,
        height: 40,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    settingContent: { flex: 1 },
    settingTitle: { fontSize: 15, fontWeight: '600' },
    settingSubtitle: { fontSize: 12, marginTop: 2 },
    editProfileHint: { fontSize: 12, fontWeight: '600', marginTop: 4 },
    appInfo: { alignItems: 'center', marginTop: 24, gap: 4 },
    appName: { fontSize: 14, fontWeight: '600' },
    appVersion: { fontSize: 12 },
    // Modal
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
    saveButton: { borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 8 },
    saveButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
