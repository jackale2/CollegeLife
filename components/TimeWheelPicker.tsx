import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useAppTheme } from '../contexts/ThemeContext';

interface TimeWheelPickerProps {
    value: string; // HH:mm
    onChange: (time: string) => void;
}

export default function TimeWheelPicker({ value, onChange }: TimeWheelPickerProps) {
    const { colors, rtl } = useAppTheme();

    // Parse HH:mm
    const initialHours = value ? parseInt(value.split(':')[0], 10) : 9;
    const initialMins = value ? parseInt(value.split(':')[1], 10) : 0;

    const [selectedHour, setSelectedHour] = useState(initialHours % 12 || 12);
    const [selectedMin, setSelectedMin] = useState(initialMins);
    const [isPM, setIsPM] = useState(initialHours >= 12);

    useEffect(() => {
        let hrs = selectedHour;
        if (isPM && hrs !== 12) hrs += 12;
        if (!isPM && hrs === 12) hrs = 0;
        onChange(`${String(hrs).padStart(2, '0')}:${String(selectedMin).padStart(2, '0')}`);
    }, [selectedHour, selectedMin, isPM]);

    // Generate arrays
    const hours = Array.from({ length: 12 }, (_, i) => i + 1);
    const mins = ['00', '15', '30', '45'];

    const handleHourScroll = (e: any) => {
        const y = e.nativeEvent.contentOffset.y;
        const index = Math.round(y / 44);
        if (hours[index] !== undefined) setSelectedHour(hours[index]);
    };

    const handleMinScroll = (e: any) => {
        const y = e.nativeEvent.contentOffset.y;
        const index = Math.round(y / 44);
        if (mins[index] !== undefined) setSelectedMin(parseInt(mins[index], 10));
    };

    const initialHourIndex = hours.findIndex(h => h === (initialHours % 12 || 12));
    const initialMinIndex = mins.findIndex(m => parseInt(m, 10) === initialMins);

    return (
        <View style={[styles.container, { backgroundColor: colors.surfaceVariant }, rtl.row]}>
            {/* Hours */}
            <View style={styles.column}>
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    snapToInterval={44}
                    decelerationRate="fast"
                    contentContainerStyle={styles.scrollContent}
                    contentOffset={{ x: 0, y: Math.max(0, initialHourIndex) * 44 }}
                    onMomentumScrollEnd={handleHourScroll}
                >
                    <View style={{ height: 53 }} />
                    {hours.map(h => (
                        <TouchableOpacity key={h} style={styles.cell} onPress={() => setSelectedHour(h)}>
                            <Text style={[styles.text, { color: h === selectedHour ? colors.primary : colors.textTertiary }, h === selectedHour && styles.selected]}>
                                {String(h).padStart(2, '0')}
                            </Text>
                        </TouchableOpacity>
                    ))}
                    <View style={{ height: 53 }} />
                </ScrollView>
            </View>

            <Text style={[styles.colon, { color: colors.textTertiary }]}>:</Text>

            {/* Minutes */}
            <View style={styles.column}>
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    snapToInterval={44}
                    decelerationRate="fast"
                    contentContainerStyle={styles.scrollContent}
                    contentOffset={{ x: 0, y: Math.max(0, initialMinIndex) * 44 }}
                    onMomentumScrollEnd={handleMinScroll}
                >
                    <View style={{ height: 53 }} />
                    {mins.map(m => (
                        <TouchableOpacity key={m} style={styles.cell} onPress={() => setSelectedMin(parseInt(m, 10))}>
                            <Text style={[styles.text, { color: parseInt(m, 10) === selectedMin ? colors.primary : colors.textTertiary }, parseInt(m, 10) === selectedMin && styles.selected]}>
                                {m}
                            </Text>
                        </TouchableOpacity>
                    ))}
                    <View style={{ height: 53 }} />
                </ScrollView>
            </View>

            {/* AM / PM */}
            <View style={styles.ampmColumn}>
                <TouchableOpacity style={[styles.ampmCell, { backgroundColor: !isPM ? colors.primary : 'transparent' }]} onPress={() => setIsPM(false)}>
                    <Text style={[styles.ampmText, { color: !isPM ? '#FFF' : colors.textTertiary }]}>AM</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.ampmCell, { backgroundColor: isPM ? colors.primary : 'transparent' }]} onPress={() => setIsPM(true)}>
                    <Text style={[styles.ampmText, { color: isPM ? '#FFF' : colors.textTertiary }]}>PM</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        height: 150,
        borderRadius: 20,
        padding: 8,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
    },
    column: {
        height: '100%',
        width: 60,
    },
    scrollContent: {
        paddingVertical: 0,
    },
    cell: {
        height: 44,
        justifyContent: 'center',
        alignItems: 'center',
    },
    text: {
        fontSize: 22,
        fontWeight: '500',
    },
    selected: {
        fontSize: 26,
        fontWeight: '700',
    },
    colon: {
        fontSize: 24,
        fontWeight: '700',
        marginHorizontal: 8,
    },
    ampmColumn: {
        marginLeft: 16,
        gap: 8,
    },
    ampmCell: {
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 12,
        alignItems: 'center',
    },
    ampmText: {
        fontSize: 14,
        fontWeight: '700',
    },
});
