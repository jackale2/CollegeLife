export interface Subject {
  id: string;
  name: string;
  professor: string;
  color: string;
  notes: Note[];
  grades: {
    firstMonth: number | null;
    secondMonth: number | null;
    finalExam: number | null;
  };
  createdAt: string;
}

export interface Exam {
  id: string;
  subjectId: string;
  subjectName: string;
  name: string;
  type: 'first_month' | 'second_month' | 'final' | 'quiz' | 'midterm' | 'project';
  date: string;
  time: string;
  location: string;
  reminderEnabled: boolean;
  notificationId?: string;
}

export interface StudyTask {
  id: string;
  subjectId: string;
  subjectName: string;
  title: string;
  date: string;
  time: string;
  completed: boolean;
  progress: number; // 0-100
}

export interface Note {
  id: string;
  subjectId: string;
  title: string;
  content: string;
  createdAt: string;
}

export interface ScheduleItem {
  id: string;
  subjectId: string;
  subjectName: string;
  day: number;
  startTime: string;
  endTime: string;
  room: string;
  color: string;
}

export interface AppSettings {
  darkMode: boolean;
  language: 'en' | 'ar';
  notificationsEnabled: boolean;
  studentName: string;
  studentEmail: string;
  onboardingComplete: boolean;
}

export type ExamType = Exam['type'];

export const EXAM_TYPE_LABELS: Record<ExamType, string> = {
  first_month: 'FIRST MONTH',
  second_month: 'SECOND MONTH',
  final: 'FINAL EXAM',
  quiz: 'QUIZ',
  midterm: 'MIDTERM',
  project: 'PROJECT',
};

export const EXAM_TYPE_COLORS: Record<ExamType, string> = {
  first_month: '#1E40AF', // Deep blue
  second_month: '#6366F1', // Indigo
  final: '#EF4444', // Red
  quiz: '#8B5CF6', // Violet
  midterm: '#3B82F6', // Light Blue
  project: '#10B981', // Emerald
};

export const SUBJECT_COLORS = [
  '#1E40AF', // Deep blue
  '#10B981', // Emerald
  '#6366F1', // Indigo
  '#F59E0B', // Amber
  '#EF4444', // Red
  '#0EA5E9', // Sky
  '#EC4899', // Pink
  '#8B5CF6', // Violet
];

export function calculateTotal(grades: Subject['grades']): number | null {
  const { firstMonth, secondMonth, finalExam } = grades;
  if (firstMonth === null && secondMonth === null && finalExam === null) return null;
  return (firstMonth ?? 0) + (secondMonth ?? 0) + (finalExam ?? 0);
}

export function getPassStatus(total: number | null): 'passing' | 'at_risk' | 'new' {
  if (total === null) return 'new';
  return total >= 50 ? 'passing' : 'at_risk';
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
}

export function calculateGPA(subjects: Subject[]): number | null {
  let totalPoints = 0;
  let gradedCount = 0;
  subjects.forEach(s => {
    const total = calculateTotal(s.grades);
    if (total !== null) {
      gradedCount++;
      if (total >= 90) totalPoints += 4.0;
      else if (total >= 80) totalPoints += 3.0 + ((total - 80) / 10);
      else if (total >= 70) totalPoints += 2.0 + ((total - 70) / 10);
      else if (total >= 60) totalPoints += 1.0 + ((total - 60) / 10);
      else totalPoints += (total / 60);
    }
  });
  if (gradedCount === 0) return null;
  return Math.round((totalPoints / gradedCount) * 100) / 100;
}

export function getGPALabel(gpa: number): string {
  if (gpa >= 3.5) return 'excellent';
  if (gpa >= 2.5) return 'good';
  if (gpa >= 1.5) return 'average';
  return 'needsImprovement';
}
