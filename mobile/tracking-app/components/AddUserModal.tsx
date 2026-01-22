import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TextInput, TouchableOpacity, Alert, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../utils/theme';
import { useLanguage } from '../utils/i18n';
import { usersApi } from '../utils/api';

interface AddUserModalProps {
    visible: boolean;
    onClose: () => void;
    onUserAdded: () => void;
    role: 'manager' | 'driver';
    supervisorId?: number; // For assigning driver to a supervisor
}

export default function AddUserModal({ visible, onClose, onUserAdded, role, supervisorId }: AddUserModalProps) {
    const { colors, isDark } = useTheme();
    const { t, isRTL } = useLanguage();

    const [name, setName] = useState('');
    const [username, setUsername] = useState('');
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleSave = async () => {
        if (!name || !username || !password) {
            Alert.alert(t.alertv || 'تنبيه', t.fillAll || 'يرجى ملء جميع الحقول المطلوبة');
            return;
        }

        setIsLoading(true);
        try {
            await usersApi.createUser({
                username: username,
                password: password,
                name_ar: name,
                phone: phone || undefined,
                role: role === 'manager' ? 'supervisor' : 'courier',
                supervisor_id: supervisorId,
            });

            Alert.alert(t.success || 'نجاح', isRTL ? 'تم إضافة المستخدم بنجاح' : 'User added successfully');

            // Reset Form
            setName('');
            setUsername('');
            setPhone('');
            setPassword('');

            onUserAdded();
            onClose();
        } catch (error: any) {
            Alert.alert(t.error || 'خطأ', error.message || 'فشل في إضافة المستخدم');
        } finally {
            setIsLoading(false);
        }
    };

    const dynamicStyles = {
        modalContent: { backgroundColor: colors.card, borderColor: colors.border },
        text: { color: colors.text },
        input: { backgroundColor: isDark ? '#2C2C2C' : '#f9f9f9', borderColor: colors.border, color: colors.text }
    };

    return (
        <Modal
            animationType="slide"
            transparent={true}
            visible={visible}
            onRequestClose={onClose}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                style={styles.centeredView}
            >
                <View style={[styles.modalView, dynamicStyles.modalContent]}>
                    <View style={[styles.modalHeader, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                        <TouchableOpacity onPress={onClose} disabled={isLoading}>
                            <Ionicons name="close" size={24} color={colors.text} />
                        </TouchableOpacity>
                        <Text style={[styles.modalTitle, dynamicStyles.text]}>
                            {isRTL ? (role === 'manager' ? 'إضافة مسؤول جديد' : 'إضافة مندوب جديد') : (role === 'manager' ? 'Add New Manager' : 'Add New Driver')}
                        </Text>
                    </View>

                    <ScrollView style={{ width: '100%' }}>
                        <TextInput
                            style={[styles.input, dynamicStyles.input, { textAlign: isRTL ? 'right' : 'left' }]}
                            placeholder={isRTL ? "الاسم الكامل *" : "Full Name *"}
                            value={name}
                            onChangeText={setName}
                            placeholderTextColor={colors.subText}
                            editable={!isLoading}
                        />
                        <TextInput
                            style={[styles.input, dynamicStyles.input, { textAlign: isRTL ? 'right' : 'left' }]}
                            placeholder={isRTL ? "اسم المستخدم (للدخول) *" : "Username *"}
                            value={username}
                            onChangeText={setUsername}
                            autoCapitalize="none"
                            placeholderTextColor={colors.subText}
                            editable={!isLoading}
                        />
                        <TextInput
                            style={[styles.input, dynamicStyles.input, { textAlign: isRTL ? 'right' : 'left' }]}
                            placeholder={isRTL ? "رقم الهاتف" : "Phone Number"}
                            value={phone}
                            onChangeText={setPhone}
                            keyboardType="phone-pad"
                            placeholderTextColor={colors.subText}
                            editable={!isLoading}
                        />
                        <TextInput
                            style={[styles.input, dynamicStyles.input, { textAlign: isRTL ? 'right' : 'left' }]}
                            placeholder={isRTL ? "كلمة المرور *" : "Password *"}
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry
                            placeholderTextColor={colors.subText}
                            editable={!isLoading}
                        />

                        <TouchableOpacity
                            style={[styles.saveButton, isLoading && { opacity: 0.7 }]}
                            onPress={handleSave}
                            disabled={isLoading}
                        >
                            {isLoading ? (
                                <ActivityIndicator color="white" />
                            ) : (
                                <Text style={styles.saveButtonText}>{isRTL ? 'حفظ' : 'Save'}</Text>
                            )}
                        </TouchableOpacity>
                    </ScrollView>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    centeredView: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: 'rgba(0,0,0,0.5)'
    },
    modalView: {
        width: '90%',
        margin: 20,
        borderRadius: 20,
        padding: 25,
        alignItems: "center",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 5,
        borderWidth: 1,
    },
    modalHeader: {
        width: '100%',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    input: {
        width: '100%',
        padding: 15,
        borderWidth: 1,
        borderRadius: 10,
        marginBottom: 15,
    },
    saveButton: {
        backgroundColor: '#504DFF',
        borderRadius: 10,
        padding: 15,
        elevation: 2,
        marginTop: 10,
        width: '100%',
        alignItems: 'center'
    },
    saveButtonText: {
        color: "white",
        fontWeight: "bold",
        fontSize: 16
    }
});
