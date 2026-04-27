import React, { useState, useMemo, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../contexts/ThemeContext';

interface AnimatedCalendarProps {
    markedDates?: Record<string, { color: string }>;
    onSelectDate?: (date: string) => void;
    selectedDate?: string;
}

const { width } = Dimensions.get('window');

export default function AnimatedCalendar({ markedDates = {}, onSelectDate, selectedDate }: AnimatedCalendarProps) {
    const { colors, isDark, t, rtl, isRTL, dateLocale } = useAppTheme();
    const [currentDate, setCurrentDate] = useState(new Date());

    const animValue = useRef(new Animated.Value(1)).current;

    const changeMonth = (delta: number) => {
        Animated.timing(animValue, {
            toValue: 0,
            duration: 150,
            useNativeDriver: true,
        }).start(() => {
            const newDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + delta, 1);
            setCurrentDate(newDate);
            Animated.timing(animValue, {
                toValue: 1,
                duration: 250,
                useNativeDriver: true,
            }).start();
        });
    };

    const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
    const firstDayIndex = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();

    const days = useMemo(() => {
        const d = [];
        for (let i = 0; i < firstDayIndex; i++) d.push(null);
        for (let i = 1; i <= daysInMonth; i++) d.push(i);
        return d;
    }, [daysInMonth, firstDayIndex]);

    const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    if (isRTL) {
        weekDays.reverse();
    }

    const monthName = currentDate.toLocaleDateString(dateLocale, { month: 'long', year: 'numeric' });

    const renderDay = (day: number | null, index: number) => {
        if (!day) return <View key={`empty-${index}`} style={styles.dayCell} />;

        const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const isSelected = selectedDate === dateStr;
        const isToday = new Date().toISOString().split('T')[0] === dateStr;
        const marking = markedDates[dateStr];

        return (
            <TouchableOpacity
                key={index}
                activeOpacity={0.7}
                onPress={() => onSelectDate?.(dateStr)}
                style={[
                    styles.dayCell,
                    isSelected && { backgroundColor: colors.primary },
                    isToday && !isSelected && { borderWidth: 1, borderColor: colors.primary }
                ]}
            >
                <Text style={[
                    styles.dayText,
                    { color: isSelected ? '#FFFFFF' : isToday ? colors.primary : colors.text },
                    isSelected && { fontWeight: '700' }
                ]}>
                    {day}
                </Text>
                {marking && (
                    <View style={[styles.dot, { backgroundColor: isSelected ? '#FFF' : marking.color }]} />
                )}
            </TouchableOpacity>
        );
    };

    // Handle RTL calendar layout reversing
    const weeks: (number | null)[][] = [];
    let currentWeek: (number | null)[] = [];
    days.forEach((d, i) => {
        currentWeek.push(d);
        if ((i + 1) % 7 === 0 || i === days.length - 1) {
            // Fill rest of the week if incomplete
            while (currentWeek.length < 7) currentWeek.push(null);
            weeks.push(isRTL ? [...currentWeek].reverse() : currentWeek);
            currentWeek = [];
        }
    });

    return (
        <View style={[styles.container, { backgroundColor: colors.surface, shadowColor: colors.shadow }]}>
            {/* Header */}
            <View style={[styles.header, rtl.row]}>
                <TouchableOpacity onPress={() => changeMonth(isRTL ? 1 : -1)} style={styles.navBtn}>
                    <Ionicons name={isRTL ? "chevron-forward" : "chevron-back"} size={22} color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.monthText, { color: colors.text }]}>{monthName}</Text>
                <TouchableOpacity onPress={() => changeMonth(isRTL ? -1 : 1)} style={styles.navBtn}>
                    <Ionicons name={isRTL ? "chevron-back" : "chevron-forward"} size={22} color={colors.text} />
                </TouchableOpacity>
            </View>

            {/* Weekdays */}
            <View style={[styles.weekDaysRow, rtl.row]}>
                {weekDays.map((wd, i) => (
                    <Text key={i} style={[styles.weekDayText, { color: colors.textTertiary }]}>{wd}</Text>
                ))}
            </View>

            {/* Calendar Grid */}
            <Animated.View style={{ opacity: animValue, transform: [{ scale: animValue.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1] }) }] }}>
                {weeks.map((week, wIndex) => (
                    <View key={wIndex} style={[styles.weekRow, rtl.row]}>
                        {week.map((day, dIndex) => renderDay(day, wIndex * 7 + dIndex))}
                    </View>
                ))}
            </Animated.View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        borderRadius: 20,
        padding: 16,
        marginBottom: 16,
        elevation: 2,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 1,
        shadowRadius: 12,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    navBtn: {
        padding: 8,
    },
    monthText: {
        fontSize: 16,
        fontWeight: '700',
    },
    weekDaysRow: {
        flexDirection: 'row',
        marginBottom: 8,
    },
    weekDayText: {
        flex: 1,
        textAlign: 'center',
        fontSize: 12,
        fontWeight: '600',
    },
    weekRow: {
        flexDirection: 'row',
        marginBottom: 4,
    },
    dayCell: {
        flex: 1,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 20,
        margin: 2,
    },
    dayText: {
        fontSize: 14,
        fontWeight: '500',
    },
    dot: {
        width: 4,
        height: 4,
        borderRadius: 2,
        marginTop: 2,
    },
});
