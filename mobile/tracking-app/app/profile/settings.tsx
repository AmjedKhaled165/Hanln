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
    const [avatar, setAvatar] = useState<string | null>(null);

    // Form State
    const [isEditing, setIsEditing] = useState(false);

    // Inputs
    const [oldPassword, setOldPassword] = useState('');
    const [newUsername, setNewUsername] = useState('');
    const [newName, setNewName] = useState('');
    const [newEmail, setNewEmail] = useState('');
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
            } else {
                setAvatar(result.assets[0].uri);
            }
        }
    };

    const handleUpdate = async () => {
        console.log('handleUpdate: Started');

        // 1. Validate Form
        if (newPassword && newPassword.length < 6) {
            if (Platform.OS === 'web') window.alert(t.passLength);
            else Alert.alert(t.alertv, t.passLength);
            return;
        }
        if (newPassword !== confirmPassword) {
            if (Platform.OS === 'web') window.alert(t.passMismatch);
            else Alert.alert(t.error, t.passMismatch);
            return;
        }

        try {
            console.log('handleUpdate: Calling SessionManager...');

            // Explicitly use the returned success boolean
            const success = await SessionManager.updateSession({
                username: newUsername || username,
                name: newName || name,
                email: newEmail || email,
                avatar: avatar || undefined
            });

            console.log('handleUpdate: Result ->', success);

            if (success) {
                const onSuccess = () => {
                    setIsEditing(false);
                    if (newUsername) setUsername(newUsername);
                    if (newName) setName(newName);
                    if (newEmail) setEmail(newEmail);
                    setOldPassword('');
                    setNewPassword('');
                    setNewName('');
                    setNewEmail('');
                    setNewUsername('');
                    setConfirmPassword('');
                };

                if (Platform.OS === 'web') {
                    window.alert(t.dataUpdated);
                    onSuccess();
                } else {
                    Alert.alert(t.success, t.dataUpdated, [
                        { text: t.ok, onPress: onSuccess }
                    ]);
                }
            } else {
                throw new Error('Update returned false');
            }

        } catch (error) {
            console.error('handleUpdate: Error', error);
            if (Platform.OS === 'web') window.alert(t.saveError + ' ' + (error as any).message);
            else Alert.alert(t.error, t.saveError);
        }
    };

    const handleLogout = () => {
        if (Platform.OS === 'web') {
            const confirm = window.confirm(t.confirmLogout);
            if (confirm) SessionManager.logout();
        } else {
            Alert.alert(t.logout, t.confirmLogout, [
                { text: t.cancel, style: 'cancel' },
                { text: t.exit, style: 'destructive', onPress: () => SessionManager.logout() }
            ]);
        }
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
