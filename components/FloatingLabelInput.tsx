import React, { useState, useRef, useEffect } from 'react';
import { View, TextInput, Animated, StyleSheet, TextInputProps, TouchableWithoutFeedback } from 'react-native';
import { useAppTheme } from '../contexts/ThemeContext';

interface FloatingLabelInputProps extends TextInputProps {
    label: string;
    error?: string;
    leftIcon?: React.ReactNode;
}

export default function FloatingLabelInput({ label, error, leftIcon, style, value, ...props }: FloatingLabelInputProps) {
    const { colors, isDark, rtl } = useAppTheme();
    const [isFocused, setIsFocused] = useState(false);
    const anim = useRef(new Animated.Value(value ? 1 : 0)).current;
    const inputRef = useRef<TextInput>(null);

    useEffect(() => {
        Animated.timing(anim, {
            toValue: isFocused || value ? 1 : 0,
            duration: 150,
            useNativeDriver: false,
        }).start();
    }, [isFocused, value]);

    const handleFocus = (e: any) => {
        setIsFocused(true);
        props.onFocus?.(e);
    };

    const handleBlur = (e: any) => {
        setIsFocused(false);
        props.onBlur?.(e);
    };

    const top = anim.interpolate({
        inputRange: [0, 1],
        outputRange: [22, 6],
    });

    const fontSize = anim.interpolate({
        inputRange: [0, 1],
        outputRange: [15, 12],
    });

    const labelColor = anim.interpolate({
        inputRange: [0, 1],
        outputRange: [colors.textTertiary, colors.primary],
    });

    return (
        <TouchableWithoutFeedback onPress={() => inputRef.current?.focus()}>
            <View style={[styles.container, style]}>
                <View
                    style={[
                        styles.inputContainer,
                        {
                            backgroundColor: isDark ? colors.surfaceVariant : colors.surface,
                            borderColor: error ? colors.danger : isFocused ? colors.primary : colors.border,
                            borderWidth: isFocused ? 2 : 1,
                        },
                        rtl.row,
                    ]}
                >
                    {leftIcon && <View style={styles.iconContainer}>{leftIcon}</View>}

                    <View style={styles.textContainer}>
                        <Animated.Text
                            style={[
                                styles.label,
                                {
                                    color: error ? colors.danger : labelColor,
                                    top,
                                    fontSize,
                                },
                                rtl.textAlign,
                            ]}
                        >
                            {label}
                        </Animated.Text>

                        <TextInput
                            ref={inputRef}
                            style={[
                                styles.input,
                                { color: colors.text },
                                rtl.textInput
                            ]}
                            value={value}
                            onFocus={handleFocus}
                            onBlur={handleBlur}
                            placeholderTextColor="transparent"
                            {...props}
                        />
                    </View>
                </View>
                {error && <Animated.Text style={[styles.errorText, { color: colors.danger }, rtl.textAlign]}>{error}</Animated.Text>}
            </View>
        </TouchableWithoutFeedback>
    );
}

const styles = StyleSheet.create({
    container: {
        marginBottom: 16,
    },
    inputContainer: {
        borderRadius: 16,
        paddingHorizontal: 16,
        height: 72,
        alignItems: 'center',
    },
    iconContainer: {
        marginRight: 12,
    },
    textContainer: {
        flex: 1,
        height: '100%',
        justifyContent: 'flex-end',
        paddingBottom: 8,
    },
    label: {
        position: 'absolute',
        fontWeight: '500',
    },
    input: {
        fontSize: 16,
        padding: 0,
        margin: 0,
        fontWeight: '500',
        height: 28,
    },
    errorText: {
        fontSize: 12,
        marginTop: 4,
        marginLeft: 16,
        fontWeight: '500',
    },
});
