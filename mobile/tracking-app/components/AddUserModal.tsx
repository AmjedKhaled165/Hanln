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
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    const validatePassword = (pass: string) => {
        const minLength = 8;
        const hasUpperCase = /[A-Z]/.test(pass);
        const hasLowerCase = /[a-z]/.test(pass);
        const hasNumber = /[0-9]/.test(pass);
        const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(pass);

        if (pass.length < minLength) return isRTL ? 'كلمة المرور يجب أن تكون 8 أحرف على الأقل' : 'Password must be at least 8 characters';
        if (!hasUpperCase) return isRTL ? 'كلمة المرور يجب أن تحتوي على حرف كبير واحد على الأقل' : 'Password must contain at least one uppercase letter';
        if (!hasLowerCase) return isRTL ? 'كلمة المرور يجب أن تحتوي على حرف صغير واحد على الأقل' : 'Password must contain at least one lowercase letter';
        if (!hasNumber) return isRTL ? 'كلمة المرور يجب أن تحتوي على رقم واحد على الأقل' : 'Password must contain at least one number';
        if (!hasSpecialChar) return isRTL ? 'كلمة المرور يجب أن تحتوي على رمز خاص (#, @, etc.)' : 'Password must contain at least one special character';

        return null;
    };

    const handleSave = async () => {
        if (!name || !username || !password) {
            Alert.alert(t.alertv || 'تنبيه', t.fillAll || 'يرجى ملء جميع الحقول المطلوبة');
            return;
        }

        const passwordError = validatePassword(password);
        if (passwordError) {
            Alert.alert(t.alertv || 'تنبيه', passwordError);
            return;
        }

        setIsLoading(true);
        try {
            await usersApi.createUser({
                username: username,
                password: password,
                name_ar: name,
                email: email && email.includes('@') ? email : `user${Date.now()}@halan.com`, // Fallback email
                phone: phone || undefined,
                role: role === 'manager' ? 'supervisor' : 'courier',
                supervisor_id: supervisorId,
            });

            Alert.alert(t.success || 'نجاح', isRTL ? 'تم إضافة المستخدم بنجاح' : 'User added successfully');

            // Reset Form
            setName('');
            setUsername('');
            setEmail('');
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
                            placeholder={isRTL ? "البريد الإلكتروني" : "Email"}
                            value={email}
                            onChangeText={setEmail}
                            autoCapitalize="none"
                            keyboardType="email-address"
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
                        <View style={[styles.inputContainer, dynamicStyles.input, { flexDirection: isRTL ? 'row' : 'row-reverse', alignItems: 'center', paddingVertical: 0 }]}>
                            <TextInput
                                style={[styles.inputField, { textAlign: isRTL ? 'right' : 'left', color: colors.text, flex: 1 }]}
                                placeholder={isRTL ? "كلمة المرور *" : "Password *"}
                                value={password}
                                onChangeText={setPassword}
                                secureTextEntry={!showPassword}
                                placeholderTextColor={colors.subText}
                                editable={!isLoading}
                            />
                            <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={{ padding: 10 }}>
                                <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={20} color={colors.subText} />
                            </TouchableOpacity>
                        </View>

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
        borderWidth: 1,
        borderRadius: 10,
        marginBottom: 15,
    },
    inputField: {
        fontSize: 16,
        padding: 15, // Padding inside input text
    },
    inputContainer: {
        width: '100%',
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
