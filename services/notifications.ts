import { Platform } from 'react-native';
import { Exam } from '../types';

// Lazy-load expo-notifications to avoid crashing in Expo Go
// (Push notifications were removed from Expo Go in SDK 53)
let Notifications: typeof import('expo-notifications') | null = null;

async function getNotifications() {
    if (!Notifications) {
        try {
            Notifications = require('expo-notifications');
        } catch {
            console.warn('expo-notifications is not available');
            return null;
        }
    }
    return Notifications;
}

export function initNotificationHandler() {
    try {
        const N = require('expo-notifications');
        N.setNotificationHandler({
            handleNotification: async () => ({
                shouldShowAlert: true,
                shouldPlaySound: true,
                shouldSetBadge: true,
                shouldShowBanner: true,
                shouldShowList: true,
            }),
        });
    } catch {
        // Silently fail in Expo Go
    }
}

export async function requestPermissions(): Promise<boolean> {
    const N = await getNotifications();
    if (!N) return false;

    try {
        const { status: existingStatus } = await N.getPermissionsAsync();
        let finalStatus = existingStatus;

        if (existingStatus !== 'granted') {
            const { status } = await N.requestPermissionsAsync();
            finalStatus = status;
        }

        if (finalStatus !== 'granted') {
            return false;
        }

        if (Platform.OS === 'android') {
            await N.setNotificationChannelAsync('exams', {
                name: 'Exam Reminders',
                importance: N.AndroidImportance.HIGH,
                vibrationPattern: [0, 250, 250, 250],
                lightColor: '#1e3b8a',
            });
        }

        return true;
    } catch {
        return false;
    }
}

export async function scheduleExamNotification(exam: Exam): Promise<string | null> {
    const N = await getNotifications();
    if (!N) return null;

    try {
        const hasPermission = await requestPermissions();
        if (!hasPermission) return null;

        const examDate = new Date(exam.date);
        const triggerDate = new Date(examDate);
        triggerDate.setHours(triggerDate.getHours() - 1);

        if (triggerDate <= new Date()) {
            return null;
        }

        const notificationId = await N.scheduleNotificationAsync({
            content: {
                title: `📚 Exam Reminder: ${exam.name}`,
                body: `${exam.subjectName} - ${exam.type.replace('_', ' ').toUpperCase()} in 1 hour!\n📍 ${exam.location}`,
                data: { examId: exam.id },
                sound: true,
            },
            trigger: {
                type: N.SchedulableTriggerInputTypes.DATE,
                date: triggerDate,
                channelId: Platform.OS === 'android' ? 'exams' : undefined,
            },
        });

        return notificationId;
    } catch {
        return null;
    }
}

export async function cancelNotification(notificationId: string): Promise<void> {
    const N = await getNotifications();
    if (!N) return;
    try {
        await N.cancelScheduledNotificationAsync(notificationId);
    } catch { }
}

export async function cancelAllNotifications(): Promise<void> {
    const N = await getNotifications();
    if (!N) return;
    try {
        await N.cancelAllScheduledNotificationsAsync();
    } catch { }
}
