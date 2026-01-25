import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, KeyboardAvoidingView, Platform, ScrollView, Image, Switch } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import * as ImagePicker from 'expo-image-picker';
import { SessionManager } from '../../utils/session';
import { useTheme } from '../../utils/theme';
import { useLanguage } from '../../utils/i18n';
import { usersApi, authApi } from '../../utils/api';
import CustomAlertModal from '../../components/CustomAlertModal';

export default function ProfileSettingsScreen() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const { colors, isDark, toggleTheme } = useTheme();
    const { t, language, setLanguage, isRTL } = useLanguage();

    // User Data
    const [role, setRole] = useState(params.role as string || 'driver');
    const [username, setUsername] = useState(params.username as string || 'user');
    const [name, setName] = useState(params.name as string || 'User Name');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [avatar, setAvatar] = useState<string | null>(null);
    const [userId, setUserId] = useState<number | null>(null);

    // Form State
    const [isEditing, setIsEditing] = useState(false);

    // Alert State
    const [alertConfig, setAlertConfig] = useState<{
        visible: boolean;
        title: string;
        message: string;
        type: 'success' | 'error' | 'warning' | 'info';
        onConfirm?: () => void;
        showCancel?: boolean;
        confirmText?: string;
        cancelText?: string;
    }>({
        visible: false,
        title: '',
        message: '',
        type: 'info'
    });

    const showAlert = (title: string, message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info', onConfirm?: () => void, showCancel = false, confirmText?: string, cancelText?: string) => {
        setAlertConfig({
            visible: true,
            title,
            message,
            type,
            onConfirm: () => {
                if (onConfirm) onConfirm();
                setAlertConfig(prev => ({ ...prev, visible: false }));
            },
            showCancel,
            confirmText,
            cancelText
        });
    };

    // Inputs
    const [oldPassword, setOldPassword] = useState('');
    const [newUsername, setNewUsername] = useState('');
    const [newName, setNewName] = useState('');
    const [newEmail, setNewEmail] = useState('');
    const [newPhone, setNewPhone] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    useEffect(() => {
        const loadSession = async () => {
            const session = await SessionManager.getSession();
            if (session) {
                if (session.avatar) setAvatar(session.avatar);
                if (session.name) setName(session.name);
                if (session.username) setUsername(session.username);
                if (session.email) setEmail(session.email);
                if (session.role) setRole(session.role);

                // Get userId and other details from session or fetch from API
                if (session.userId) {
                    setUserId(session.userId);
                }

                // Always fetch latest user data from API to ensure we have the most up-to-date info (especially email)
                try {
                    const userResult = await authApi.getCurrentUser();
                    if (userResult.success && userResult.data) {
                        const userData = userResult.data;

                        // Update local state with fresh data
                        setUserId(userData.id);
                        setName(userData.name_ar);
                        setUsername(userData.username);
                        if (userData.email) setEmail(userData.email);
                        if (userData.phone) setPhone(userData.phone);
                        if (userData.avatar) setAvatar(userData.avatar);
                        setRole(userData.role);

                        // Update session with fresh data
                        await SessionManager.updateSession({
                            userId: userData.id,
                            id: userData.id,
                            username: userData.username,
                            name: userData.name_ar,
                            email: userData.email,
                            avatar: userData.avatar,
                            role: userData.role as any
                        });
                    }
                } catch (e) {
                    console.log('Failed to fetch latest user data:', e);
                }
            }
        };
        loadSession();
    }, []);

    const pickImage = async () => {
        if (!isEditing) return;

        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: 'images',
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.3, // Low quality for storage
            base64: true, // Needed for Web
        });

        if (!result.canceled) {
            if (result.assets[0].base64) {
                const uri = `data:image/jpeg;base64,${result.assets[0].base64}`;
                setAvatar(uri);
            } else if (result.assets[0].uri) {
                setAvatar(result.assets[0].uri);
            }
        }
    };

    const handleUpdate = async () => {
        if (!isEditing) {
            setIsEditing(true);
            return;
        }

        // 1. Validate inputs
        if (!name.trim()) {
            showAlert(t.error, t.nameRequired, 'error');
            return;
        }

        console.log('handleUpdate: Started');
        console.log('handleUpdate: userId =', userId);

        // 2. Validate old password is required ONLY for password change
        if (newPassword && !oldPassword) {
            showAlert(t.error, t.currentPassword + ' ' + (isRTL ? 'مطلوب لتغيير كلمة المرور' : 'required to change password'), 'error');
            return;
        }

        if (newPassword && newPassword.length < 6) {
            showAlert(t.error, t.passLength || (isRTL ? 'كلمة المرور قصيرة جداً' : 'Password too short'), 'error');
            return;
        }

        if (newPassword !== confirmPassword) {
            showAlert(t.error, t.passMismatch || (isRTL ? 'كلمات المرور غير متطابقة' : 'Passwords do not match'), 'error');
            return;
        }

        try {
            console.log('handleUpdate: Calling backend API...');
            console.log('handleUpdate: Values:', { userId, newName, newUsername, newPassword: newPassword ? '***' : '' });

            // 3. Update user profile in database (username, name, email, password)
            if (userId && (newName || newUsername || newEmail || newPassword || avatar)) {
                const updateData: any = {};

                if (newName) updateData.name_ar = newName.trim();
                if (newUsername) updateData.username = newUsername.trim();
                if (newEmail) updateData.email = newEmail.trim();
                if (newPhone) updateData.phone = newPhone.trim();
                if (avatar) updateData.avatar = avatar; // Include avatar in update
                if (newPassword) updateData.password = newPassword;

                console.log('handleUpdate: Updating user with:', updateData);

                const result = await usersApi.updateUser(userId, updateData);
                console.log('handleUpdate: User update result ->', result);

                if (!result.success) {
                    throw new Error(result.message || 'Failed to update user');
                }

                // Update session with new data from backend result
                await SessionManager.updateSession({
                    name: result.data?.name_ar || newName || name,
                    username: result.data?.username || newUsername || username,
                    email: result.data?.email || newEmail || email,
                    avatar: result.data?.avatar || avatar,
                });
            } else {
                // Should not happen if validations are correct, but just in case
                await SessionManager.updateSession({
                    name: newName || name,
                    email: newEmail || email,
                    avatar: avatar || undefined
                });
            }

            console.log('handleUpdate: Success');

            const onSuccess = () => {
                setIsEditing(false);
                if (newUsername) setUsername(newUsername);
                if (newName) setName(newName);
                if (newEmail) setEmail(newEmail);
                if (newPhone) setPhone(newPhone);
                setOldPassword('');
                setNewPassword('');
                setNewName('');
                setNewEmail('');
                setNewPhone('');
                setNewUsername('');
                setConfirmPassword('');
            };

            showAlert(t.success, t.dataUpdated, 'success', onSuccess);

        } catch (error: any) {
            console.error('handleUpdate: Error', error);

            // Determine specific error context
            let errorTitle = isRTL ? 'فشل التحديث' : 'Update Failed';
            let errorMessage = error.message || t.saveError;

            if (newPassword) {
                errorTitle = isRTL ? 'فشل تغيير كلمة المرور' : 'Password Change Failed';
            } else if (avatar && avatar.length > 500) { // Large string implies base64/image
                errorTitle = isRTL ? 'فشل تحديث الصورة' : 'Photo Update Failed';
            }

            showAlert(t.error, isRTL ? `${errorTitle}: ${errorMessage}` : `${errorTitle}: ${errorMessage}`, 'error');
        }
    };

    const handleLogout = () => {
        showAlert(
            t.logout,
            t.confirmLogout,
            'warning',
            async () => {
                try {
                    await SessionManager.logout();
                } catch (error: any) {
                    showAlert(t.error, (isRTL ? 'فشل تسجيل الخروج: ' : 'Logout Failed: ') + (error.message || ''), 'error');
                }
            },
            true,
            t.exit,
            t.cancel
        );
    };

    // Toggle Language specifically with logging
    const toggleLanguage = () => {
        const newLang = language === 'ar' ? 'en' : 'ar';
        console.log('Toggling language to:', newLang);
        setLanguage(newLang);
    };

    // Dynamic Styles (re-calc on render)
    const dynamicStyles = {
        container: { backgroundColor: colors.background },
        text: { color: colors.text },
        subText: { color: colors.subText },
        card: { backgroundColor: colors.card },
        input: { backgroundColor: isDark ? '#2C2C2C' : '#f9f9f9', color: colors.text, borderColor: colors.border },
    };

    return (
        <SafeAreaView style={[styles.container, dynamicStyles.container]}>
            <StatusBar style={isDark ? 'light' : 'dark'} />
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
                <ScrollView contentContainerStyle={styles.scrollContent}>

                    {/* Header */}
                    <View style={[styles.header, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                        <TouchableOpacity onPress={handleLogout} style={[styles.logoutButton, { backgroundColor: colors.dangerBg }]}>
                            <Ionicons name="log-out-outline" size={24} color={colors.danger} />
                        </TouchableOpacity>
                        <Text style={[styles.headerTitle, dynamicStyles.text]}>{t.profileTitle}</Text>
                        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                            <Ionicons name={isRTL ? (Platform.OS === 'ios' ? 'arrow-forward' : 'arrow-back') : (Platform.OS === 'ios' ? 'arrow-back' : 'arrow-forward')} size={24} color={colors.text} />
                        </TouchableOpacity>
                    </View>

                    {/* Profile Card */}
                    <View style={[styles.profileCard, dynamicStyles.card]}>
                        <TouchableOpacity onPress={pickImage} disabled={!isEditing} style={styles.avatarWrapper}>
                            {avatar ? (
                                <Image source={{ uri: avatar }} style={styles.avatar} />
                            ) : (
                                <View style={[styles.avatar, styles.placeholderAvatar]}>
                                    <Text style={styles.avatarText}>{name ? name[0]?.toUpperCase() : username[0]?.toUpperCase()}</Text>
                                </View>
                            )}
                            {isEditing && (
                                <View style={styles.editBadge}>
                                    <Ionicons name="camera" size={16} color="white" />
                                </View>
                            )}
                        </TouchableOpacity>

                        <Text style={[styles.userName, dynamicStyles.text]}>{name || username}</Text>
                        <Text style={[styles.userRole, dynamicStyles.subText]}>{email}</Text>
                        <Text style={[styles.userRole, dynamicStyles.subText, { marginTop: 0 }]}>
                            {/* Role Label */}
                            {role === 'owner' ? t.owner : role === 'manager' ? t.manager : t.driver}
                        </Text>

                        {/* Toggles Row */}
                        <View style={[styles.togglesContainer, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                            {/* Language Toggle */}
                            <TouchableOpacity
                                style={[styles.toggleBtn, { backgroundColor: colors.tint }]}
                                onPress={toggleLanguage}
                            >
                                <Ionicons name="globe-outline" size={20} color={colors.icon} />
                                <Text style={[styles.toggleText, { color: colors.text }]}>{language === 'ar' ? 'EN' : 'عربي'}</Text>
                            </TouchableOpacity>

                            {/* Dark Mode Toggle */}
                            <TouchableOpacity
                                style={[styles.toggleBtn, { backgroundColor: colors.tint }]}
                                onPress={toggleTheme}
                            >
                                <Ionicons name={isDark ? "sunny" : "moon"} size={20} color={isDark ? "#FFD700" : colors.icon} />
                                <Text style={[styles.toggleText, { color: colors.text }]}>{isDark ? t.light : t.dark}</Text>
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Action Buttons */}
                    {!isEditing && (
                        <TouchableOpacity style={styles.editButton} onPress={() => setIsEditing(true)}>
                            <Text style={styles.editButtonText}>{t.editData}</Text>
                            <Ionicons name="create-outline" size={20} color="white" style={{ marginLeft: 10 }} />
                        </TouchableOpacity>
                    )}

                    {/* Collapsible Edit Form */}
                    {isEditing && (
                        <View style={[styles.formContainer, dynamicStyles.card]}>

                            {/* Old Password */}
                            <View style={styles.inputGroup}>
                                <Text style={[styles.label, dynamicStyles.subText, { textAlign: isRTL ? 'right' : 'left' }]}>{t.currentPassword}</Text>
                                <TextInput
                                    style={[dynamicStyles.input, { textAlign: isRTL ? 'right' : 'left' }]}
                                    secureTextEntry
                                    value={oldPassword}
                                    onChangeText={setOldPassword}
                                    placeholder="********"
                                    placeholderTextColor={colors.subText}
                                />
                            </View>

                            <View style={[styles.divider, { backgroundColor: colors.border }]} />

                            {/* New Name (Display Name) */}
                            <View style={styles.inputGroup}>
                                <Text style={[styles.label, dynamicStyles.subText, { textAlign: isRTL ? 'right' : 'left' }]}>{t.newName}</Text>
                                <TextInput
                                    style={[dynamicStyles.input, { textAlign: isRTL ? 'right' : 'left' }]}
                                    value={newName}
                                    onChangeText={setNewName}
                                    placeholder={name}
                                    placeholderTextColor={colors.subText}
                                />
                            </View>

                            {/* New Email */}
                            <View style={styles.inputGroup}>
                                <Text style={[styles.label, dynamicStyles.subText, { textAlign: isRTL ? 'right' : 'left' }]}>{t.newEmail}</Text>
                                <TextInput
                                    style={[dynamicStyles.input, { textAlign: isRTL ? 'right' : 'left' }]}
                                    value={newEmail}
                                    onChangeText={setNewEmail}
                                    placeholder={email}
                                    placeholderTextColor={colors.subText}
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                />
                            </View>

                            {/* New Phone */}
                            <View style={styles.inputGroup}>
                                <Text style={[styles.label, dynamicStyles.subText, { textAlign: isRTL ? 'right' : 'left' }]}>{isRTL ? 'رقم الهاتف الجديد' : 'New Phone'}</Text>
                                <TextInput
                                    style={[dynamicStyles.input, { textAlign: isRTL ? 'right' : 'left' }]}
                                    value={newPhone}
                                    onChangeText={setNewPhone}
                                    placeholder={phone || (isRTL ? 'رقم الهاتف' : 'Phone Number')}
                                    placeholderTextColor={colors.subText}
                                    keyboardType="phone-pad"
                                />
                            </View>

                            {/* New Username */}
                            <View style={styles.inputGroup}>
                                <Text style={[styles.label, dynamicStyles.subText, { textAlign: isRTL ? 'right' : 'left' }]}>{t.newUsername}</Text>
                                <TextInput
                                    style={[dynamicStyles.input, { textAlign: isRTL ? 'right' : 'left' }]}
                                    value={newUsername}
                                    onChangeText={setNewUsername}
                                    placeholder={username}
                                    placeholderTextColor={colors.subText}
                                    autoCapitalize="none"
                                />
                            </View>

                            {/* New Password */}
                            <View style={styles.inputGroup}>
                                <Text style={[styles.label, dynamicStyles.subText, { textAlign: isRTL ? 'right' : 'left' }]}>{t.newPassword}</Text>
                                <TextInput
                                    style={[dynamicStyles.input, { textAlign: isRTL ? 'right' : 'left' }]}
                                    secureTextEntry
                                    value={newPassword}
                                    onChangeText={setNewPassword}
                                    placeholder="********"
                                    placeholderTextColor={colors.subText}
                                />
                            </View>

                            {/* Confirm Password */}
                            <View style={styles.inputGroup}>
                                <Text style={[styles.label, dynamicStyles.subText, { textAlign: isRTL ? 'right' : 'left' }]}>{t.confirmPassword}</Text>
                                <TextInput
                                    style={[dynamicStyles.input, { textAlign: isRTL ? 'right' : 'left' }]}
                                    secureTextEntry
                                    value={confirmPassword}
                                    onChangeText={setConfirmPassword}
                                    placeholder="********"
                                    placeholderTextColor={colors.subText}
                                />
                            </View>

                            {/* Buttons */}
                            <View style={styles.actionRow}>
                                <TouchableOpacity style={[styles.saveButton, { backgroundColor: colors.tint }]} onPress={() => setIsEditing(false)}>
                                    <Text style={[styles.saveButtonText, { color: colors.text }]}>{t.cancel}</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.saveButton} onPress={handleUpdate}>
                                    <Text style={styles.saveButtonText}>{t.save}</Text>
                                </TouchableOpacity>
                            </View>

                        </View>
                    )}

                </ScrollView>
            </KeyboardAvoidingView>

            <CustomAlertModal
                visible={alertConfig.visible}
                title={alertConfig.title}
                message={alertConfig.message}
                type={alertConfig.type}
                onClose={() => setAlertConfig(prev => ({ ...prev, visible: false }))}
                onConfirm={alertConfig.onConfirm}
                showCancel={alertConfig.showCancel}
                confirmText={alertConfig.confirmText}
                cancelText={alertConfig.cancelText}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollContent: {
        padding: 20,
    },
    header: {
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    backButton: {
        padding: 5,
    },
    logoutButton: {
        padding: 8,
        borderRadius: 8,
    },
    profileCard: {
        borderRadius: 20,
        padding: 30,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 3,
        marginBottom: 20,
    },
    avatarWrapper: {
        position: 'relative',
        marginBottom: 15,
    },
    avatar: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: '#E8EAF6',
    },
    placeholderAvatar: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: {
        fontSize: 40,
        fontWeight: 'bold',
        color: '#3F51B5',
    },
    editBadge: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: '#4CAF50',
        width: 32,
        height: 32,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: 'white',
    },
    userName: {
        fontSize: 22,
        fontWeight: 'bold',
        marginBottom: 2,
    },
    userRole: {
        fontSize: 14,
        marginBottom: 15,
    },
    togglesContainer: {
        gap: 15,
        marginTop: 10,
    },
    toggleBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 15,
        paddingVertical: 10,
        borderRadius: 20,
        gap: 8,
    },
    toggleText: {
        fontSize: 14,
        fontWeight: '600',
    },
    editButton: {
        backgroundColor: '#504DFF',
        borderRadius: 15,
        height: 55,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#504DFF',
        shadowOpacity: 0.3,
        shadowRadius: 5,
        elevation: 3,
    },
    editButtonText: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
    },
    formContainer: {
        borderRadius: 20,
        padding: 20,
        marginTop: 10,
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 3,
    },
    inputGroup: {
        marginBottom: 15,
    },
    label: {
        fontSize: 14,
        marginBottom: 8,
        fontWeight: '600',
    },
    divider: {
        height: 1,
        marginVertical: 10,
    },
    actionRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 10,
        gap: 10,
    },
    saveButton: {
        backgroundColor: '#4CAF50',
        borderRadius: 12,
        height: 50,
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        marginHorizontal: 5,
    },
    saveButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
    },
});
