import React, { useRef } from 'react';
import { View, Text, StyleSheet, Animated, TouchableOpacity } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';

interface SwipeableRowProps {
    children: React.ReactNode;
    onDelete: () => void;
    onEdit?: () => void;
    enabled?: boolean;
}

export default function SwipeableRow({ children, onDelete, onEdit, enabled = true }: SwipeableRowProps) {
    const swipeableRef = useRef<Swipeable>(null);

    const close = () => swipeableRef.current?.close();

    const renderRightActions = (
        progress: Animated.AnimatedInterpolation<number>,
        dragX: Animated.AnimatedInterpolation<number>
    ) => {
        const translateX = dragX.interpolate({
            inputRange: [-120, 0],
            outputRange: [0, 120],
            extrapolate: 'clamp',
        });

        return (
            <Animated.View style={[styles.actionsContainer, { transform: [{ translateX }] }]}>
                {onEdit && (
                    <TouchableOpacity
                        style={[styles.actionButton, styles.editButton]}
                        onPress={() => {
                            close();
                            onEdit();
                        }}
                        activeOpacity={0.7}
                    >
                        <Ionicons name="pencil" size={18} color="#FFF" />
                        <Text style={styles.actionText}>Edit</Text>
                    </TouchableOpacity>
                )}
                <TouchableOpacity
                    style={[styles.actionButton, styles.deleteButton]}
                    onPress={() => {
                        close();
                        onDelete();
                    }}
                    activeOpacity={0.7}
                >
                    <Ionicons name="trash" size={18} color="#FFF" />
                    <Text style={styles.actionText}>Delete</Text>
                </TouchableOpacity>
            </Animated.View>
        );
    };

    if (!enabled) return <>{children}</>;

    return (
        <Swipeable
            ref={swipeableRef}
            renderRightActions={renderRightActions}
            friction={2}
            rightThreshold={40}
            overshootRight={false}
        >
            {children}
        </Swipeable>
    );
}

const styles = StyleSheet.create({
    actionsContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    actionButton: {
        justifyContent: 'center',
        alignItems: 'center',
        width: 56,
        height: '100%',
        gap: 2,
    },
    editButton: {
        backgroundColor: '#3B82F6',
        borderTopLeftRadius: 12,
        borderBottomLeftRadius: 12,
    },
    deleteButton: {
        backgroundColor: '#EF4444',
        borderTopRightRadius: 12,
        borderBottomRightRadius: 12,
    },
    actionText: {
        color: '#FFF',
        fontSize: 10,
        fontWeight: '600',
    },
});
