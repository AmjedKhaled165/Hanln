import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, Modal, StyleSheet, ActivityIndicator, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../utils/theme';
import { useLanguage } from '../utils/i18n';
import { usersApi } from '../utils/api';

interface User {
    id: number;
    username: string;
    name_ar: string;
    email?: string; // Added email
    phone?: string;
    role: string;
    supervisor_id?: number;
    is_active?: boolean;
}

interface EditUserModalProps {
    visible: boolean;
    user: User | null;
    onClose: () => void;
    onSave: () => void;
}

export default function EditUserModal({ visible, user, onClose, onSave }: EditUserModalProps) {
    const { colors, isDark } = useTheme();
    const { isRTL } = useLanguage();

    const [name, setName] = useState('');
    const [email, setEmail] = useState(''); // Added email state
    const [username, setUsername] = useState('');
    const [phone, setPhone] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [isActive, setIsActive] = useState(true);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Initialize form when user changes
    useEffect(() => {
        if (user) {
            setName(user.name_ar || '');
            setEmail(user.email || ''); // Set email
            setUsername(user.username || '');
            setPhone(user.phone || '');
            setNewPassword('');
            setIsActive(user.is_active !== false);
            setError(null);
        }
    }, [user]);

    const handleSave = async () => {
        if (!user) return;

        if (!name.trim()) {
            setError(isRTL ? 'الاسم مطلوب' : 'Name is required');
            return;
        }

        setIsLoading(true);
        setError(null);

        try {
            const updateData: any = {
                name_ar: name.trim(),
                email: email.trim() || null, // Include email
                phone: phone.trim() || null,
                is_active: isActive,
            };

            // Only include password if user entered a new one
            if (newPassword.trim()) {
                if (newPassword.length < 4) {
                    setError(isRTL ? 'كلمة المرور يجب أن تكون 4 أحرف على الأقل' : 'Password must be at least 4 characters');
                    setIsLoading(false);
                    return;
                }
                updateData.password = newPassword.trim();
            }

            console.log('📝 Updating user:', user.id, updateData);
            const result = await usersApi.updateUser(user.id, updateData);
            console.log('📝 Update result:', result);

            if (result.success) {
                onSave();
                onClose();
            } else {
                setError(result.message || (isRTL ? 'فشل تحديث البيانات' : 'Failed to update'));
            }
        } catch (err: any) {
            console.error('❌ Update error:', err);
            setError(err.message || (isRTL ? 'حدث خطأ أثناء الحفظ' : 'An error occurred'));
        } finally {
            setIsLoading(false);
        }
    };

    if (!user) return null;

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <View style={[styles.container, { backgroundColor: colors.card }]}>
                    {/* Header */}
                    <View style={[styles.header, { borderBottomColor: colors.border, flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                        <Text style={[styles.title, { color: colors.text }]}>
                            {isRTL ? 'تعديل بيانات المستخدم' : 'Edit User'}
                        </Text>
                        <TouchableOpacity onPress={onClose}>
                            <Ionicons name="close" size={24} color={colors.text} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={styles.form} showsVerticalScrollIndicator={false}>
                        {/* Username (read-only) */}
                        <Text style={[styles.label, { color: colors.subText, textAlign: isRTL ? 'right' : 'left' }]}>
                            {isRTL ? 'اسم المستخدم (للتسجيل)' : 'Username'}
                        </Text>
                        <TextInput
                            style={[styles.input, styles.readOnlyInput, { backgroundColor: isDark ? '#333' : '#f0f0f0', color: colors.subText, textAlign: isRTL ? 'right' : 'left' }]}
                            value={username}
                            editable={false}
                        />

                        {/* Name */}
                        <Text style={[styles.label, { color: colors.subText, textAlign: isRTL ? 'right' : 'left' }]}>
                            {isRTL ? 'الاسم' : 'Name'} *
                        </Text>
                        <TextInput
                            style={[styles.input, { backgroundColor: isDark ? '#333' : '#f5f5f5', color: colors.text, textAlign: isRTL ? 'right' : 'left' }]}
                            value={name}
                            onChangeText={setName}
                            placeholder={isRTL ? 'أدخل الاسم' : 'Enter name'}
                            placeholderTextColor={colors.subText}
                        />

                        {/* Email */}
                        <Text style={[styles.label, { color: colors.subText, textAlign: isRTL ? 'right' : 'left' }]}>
                            {isRTL ? 'البريد الإلكتروني' : 'Email'}
                        </Text>
                        <TextInput
                            style={[styles.input, { backgroundColor: isDark ? '#333' : '#f5f5f5', color: colors.text, textAlign: isRTL ? 'right' : 'left' }]}
                            value={email}
                            onChangeText={setEmail}
                            placeholder={isRTL ? 'example@halan.com' : 'example@halan.com'}
                            placeholderTextColor={colors.subText}
                            keyboardType="email-address"
                            autoCapitalize="none"
                        />

                        {/* Phone */}
                        <Text style={[styles.label, { color: colors.subText, textAlign: isRTL ? 'right' : 'left' }]}>
                            {isRTL ? 'رقم الهاتف' : 'Phone'}
                        </Text>
                        <TextInput
                            style={[styles.input, { backgroundColor: isDark ? '#333' : '#f5f5f5', color: colors.text, textAlign: isRTL ? 'right' : 'left' }]}
                            value={phone}
                            onChangeText={setPhone}
                            placeholder={isRTL ? '01xxxxxxxxx' : '01xxxxxxxxx'}
                            placeholderTextColor={colors.subText}
                            keyboardType="phone-pad"
                        />

                        {/* New Password */}
                        <Text style={[styles.label, { color: colors.subText, textAlign: isRTL ? 'right' : 'left' }]}>
                            {isRTL ? 'كلمة مرور جديدة (اختياري)' : 'New Password (optional)'}
                        </Text>
                        <TextInput
                            style={[styles.input, { backgroundColor: isDark ? '#333' : '#f5f5f5', color: colors.text, textAlign: isRTL ? 'right' : 'left' }]}
                            value={newPassword}
                            onChangeText={setNewPassword}
                            placeholder={isRTL ? 'اتركه فارغاً للإبقاء على الحالية' : 'Leave empty to keep current'}
                            placeholderTextColor={colors.subText}
                            secureTextEntry
                        />
                        <Text style={[styles.hint, { color: colors.subText, textAlign: isRTL ? 'right' : 'left' }]}>
                            {isRTL ? '💡 أدخل كلمة مرور جديدة فقط إذا كنت تريد تغييرها' : '💡 Enter new password only if you want to change it'}
                        </Text>

                        {/* Active Toggle */}
                        <TouchableOpacity
                            style={[styles.toggleRow, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}
                            onPress={() => setIsActive(!isActive)}
                        >
                            <Text style={[styles.toggleLabel, { color: colors.text }]}>
                                {isRTL ? 'الحساب مفعل' : 'Account Active'}
                            </Text>
                            <View style={[styles.toggle, isActive ? styles.toggleActive : styles.toggleInactive]}>
                                <View style={[styles.toggleThumb, isActive ? styles.thumbActive : styles.thumbInactive]} />
                            </View>
                        </TouchableOpacity>

                        {/* Error Message */}
                        {error && (
                            <View style={styles.errorContainer}>
                                <Ionicons name="warning" size={18} color="#FF4444" />
                                <Text style={styles.errorText}>{error}</Text>
                            </View>
                        )}
                    </ScrollView>

                    {/* Buttons */}
                    <View style={[styles.buttons, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                        <TouchableOpacity
                            style={[styles.button, styles.cancelButton, { borderColor: colors.border }]}
                            onPress={onClose}
                            disabled={isLoading}
                        >
                            <Text style={[styles.buttonText, { color: colors.text }]}>
                                {isRTL ? 'إلغاء' : 'Cancel'}
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.button, styles.saveButton]}
                            onPress={handleSave}
                            disabled={isLoading}
                        >
                            {isLoading ? (
                                <ActivityIndicator color="white" />
                            ) : (
                                <Text style={styles.saveButtonText}>
                                    {isRTL ? 'حفظ التغييرات' : 'Save Changes'}
                                </Text>
                            )}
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
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        justifyContent: 'flex-end',
    },
    container: {
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        maxHeight: '85%',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        borderBottomWidth: 1,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    form: {
        padding: 20,
    },
    label: {
        fontSize: 14,
        marginBottom: 6,
        fontWeight: '500',
    },
    input: {
        borderRadius: 10,
        padding: 14,
        marginBottom: 16,
        fontSize: 16,
    },
    readOnlyInput: {
        opacity: 0.7,
    },
    hint: {
        fontSize: 12,
        marginTop: -10,
        marginBottom: 16,
    },
    toggleRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        marginBottom: 16,
    },
    toggleLabel: {
        fontSize: 16,
        fontWeight: '500',
    },
    toggle: {
        width: 50,
        height: 28,
        borderRadius: 14,
        justifyContent: 'center',
        padding: 2,
    },
    toggleActive: {
        backgroundColor: '#4CAF50',
    },
    toggleInactive: {
        backgroundColor: '#ccc',
    },
    toggleThumb: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: 'white',
    },
    thumbActive: {
        alignSelf: 'flex-end',
    },
    thumbInactive: {
        alignSelf: 'flex-start',
    },
    errorContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFEBEE',
        padding: 12,
        borderRadius: 8,
        marginBottom: 16,
    },
    errorText: {
        color: '#FF4444',
        marginLeft: 8,
        fontSize: 14,
    },
    buttons: {
        flexDirection: 'row',
        padding: 20,
        gap: 12,
    },
    button: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 12,
        alignItems: 'center',
    },
    cancelButton: {
        borderWidth: 1,
    },
    saveButton: {
        backgroundColor: '#504DFF',
    },
    buttonText: {
        fontSize: 16,
        fontWeight: '600',
    },
    saveButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: '600',
    },
});
