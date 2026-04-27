import AsyncStorage from '@react-native-async-storage/async-storage';

export async function saveData<T>(key: string, value: T): Promise<void> {
    try {
        const jsonValue = JSON.stringify(value);
        await AsyncStorage.setItem(key, jsonValue);
    } catch (e) {
        console.error('Error saving data:', e);
        throw e;
    }
}

export async function getData<T>(key: string): Promise<T | null> {
    try {
        const jsonValue = await AsyncStorage.getItem(key);
        return jsonValue != null ? JSON.parse(jsonValue) as T : null;
    } catch (e) {
        console.error('Error reading data:', e);
        throw e;
    }
}

export async function removeData(key: string): Promise<void> {
    try {
        await AsyncStorage.removeItem(key);
    } catch (e) {
        console.error('Error removing data:', e);
        throw e;
    }
}

export async function clearAllData(): Promise<void> {
    try {
        await AsyncStorage.clear();
    } catch (e) {
        console.error('Error clearing data:', e);
        throw e;
    }
}

// Storage keys
export const STORAGE_KEYS = {
    SUBJECTS: '@collegelife_subjects',
    EXAMS: '@collegelife_exams',
    TASKS: '@collegelife_tasks',
    SETTINGS: '@collegelife_settings',
    SCHEDULE: '@collegelife_schedule',
} as const;

// Typed helpers
import { Subject, Exam, StudyTask, AppSettings, ScheduleItem } from '../types';

export async function getSubjects(): Promise<Subject[]> {
    return (await getData<Subject[]>(STORAGE_KEYS.SUBJECTS)) ?? [];
}

export async function saveSubjects(subjects: Subject[]): Promise<void> {
    await saveData(STORAGE_KEYS.SUBJECTS, subjects);
}

export async function getExams(): Promise<Exam[]> {
    return (await getData<Exam[]>(STORAGE_KEYS.EXAMS)) ?? [];
}

export async function saveExams(exams: Exam[]): Promise<void> {
    await saveData(STORAGE_KEYS.EXAMS, exams);
}

export async function getTasks(): Promise<StudyTask[]> {
    return (await getData<StudyTask[]>(STORAGE_KEYS.TASKS)) ?? [];
}

export async function saveTasks(tasks: StudyTask[]): Promise<void> {
    await saveData(STORAGE_KEYS.TASKS, tasks);
}

export async function getSchedule(): Promise<ScheduleItem[]> {
    return (await getData<ScheduleItem[]>(STORAGE_KEYS.SCHEDULE)) ?? [];
}

export async function saveSchedule(schedule: ScheduleItem[]): Promise<void> {
    await saveData(STORAGE_KEYS.SCHEDULE, schedule);
}

export async function getSettings(): Promise<AppSettings> {
    const defaults: AppSettings = {
        darkMode: false,
        language: 'en',
        notificationsEnabled: true,
        studentName: '',
        studentEmail: '',
        onboardingComplete: false,
    };
    const saved = await getData<Partial<AppSettings>>(STORAGE_KEYS.SETTINGS);
    return { ...defaults, ...saved };
}

export async function saveSettings(settings: AppSettings): Promise<void> {
    await saveData(STORAGE_KEYS.SETTINGS, settings);
}

export async function exportAllData(): Promise<string> {
    const subjects = await getSubjects();
    const exams = await getExams();
    const tasks = await getTasks();
    const settings = await getSettings();
    return JSON.stringify({ subjects, exams, tasks, settings }, null, 2);
}

export async function importAllData(jsonString: string): Promise<void> {
    try {
        const data = JSON.parse(jsonString);
        if (data.subjects) await saveSubjects(data.subjects);
        if (data.exams) await saveExams(data.exams);
        if (data.tasks) await saveTasks(data.tasks);
        if (data.settings) await saveSettings(data.settings);
    } catch (e) {
        console.error('Error importing data:', e);
        throw new Error('Invalid backup data format');
    }
}
