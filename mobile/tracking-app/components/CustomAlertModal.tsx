import React from 'react';
import { View, Text, Modal, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../utils/theme';
import { useLanguage } from '../utils/i18n';

interface CustomAlertModalProps {
    visible: boolean;
    title: string;
    message: string;
    type?: 'success' | 'error' | 'warning' | 'info';
    onClose: () => void;
    onConfirm?: () => void;
    showCancel?: boolean;
    confirmText?: string;
    cancelText?: string;
}

export default function CustomAlertModal({
    visible,
    title,
    message,
    type = 'info',
    onClose,
    onConfirm,
    showCancel = false,
    confirmText,
    cancelText
}: CustomAlertModalProps) {
    const { colors, isDark } = useTheme();
    const { isRTL } = useLanguage();

    if (!visible) return null;

    const getIcon = () => {
        switch (type) {
            case 'success': return { name: 'checkmark-circle', color: '#4CAF50' };
            case 'error': return { name: 'alert-circle', color: '#F44336' };
            case 'warning': return { name: 'warning', color: '#FFC107' };
            default: return { name: 'information-circle', color: '#2196F3' };
        }
    };

    const icon = getIcon();

    return (
        <Modal
            transparent
            visible={visible}
            animationType="fade"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <View style={[styles.container, { backgroundColor: colors.card }]}>
                    <View style={styles.iconContainer}>
                        <Ionicons name={icon.name as any} size={48} color={icon.color} />
                    </View>

                    <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
                    <Text style={[styles.message, { color: colors.subText }]}>{message}</Text>

                    <View style={[styles.buttonRow, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                        {showCancel && (
                            <TouchableOpacity
                                style={[styles.button, styles.cancelButton, { borderColor: colors.border }]}
                                onPress={onClose}
                            >
                                <Text style={[styles.buttonText, { color: colors.text }]}>
                                    {cancelText || (isRTL ? 'إلغاء' : 'Cancel')}
                                </Text>
                            </TouchableOpacity>
                        )}

                        <TouchableOpacity
                            style={[styles.button, styles.confirmButton, { backgroundColor: icon.color }]}
                            onPress={onConfirm || onClose}
                        >
                            <Text style={styles.confirmButtonText}>
                                {confirmText || (isRTL ? 'موافق' : 'OK')}
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    container: {
        width: '100%',
        maxWidth: 340,
        borderRadius: 20,
        padding: 24,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOpacity: 0.25,
        shadowRadius: 10,
        elevation: 10,
    },
    iconContainer: {
        marginBottom: 16,
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 8,
        textAlign: 'center',
    },
    message: {
        fontSize: 16,
        marginBottom: 24,
        textAlign: 'center',
        lineHeight: 22,
    },
    buttonRow: {
        width: '100%',
        gap: 12,
        justifyContent: 'center',
    },
    button: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    cancelButton: {
        borderWidth: 1,
        backgroundColor: 'transparent',
    },
    confirmButton: {
        // color handled inline
    },
    buttonText: {
        fontSize: 16,
        fontWeight: '600',
    },
    confirmButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: '600',
    },
});
