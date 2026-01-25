import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, Switch, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SessionManager } from '../../utils/session';
import { useTheme } from '../../utils/theme';
import { useLanguage } from '../../utils/i18n';
import { authApi } from '../../utils/api';
import { locationService } from '../../utils/locationService';

const SAVED_CREDENTIALS_KEY = 'saved_login_credentials';

export default function LoginScreen() {
    const router = useRouter();
    const { colors, isDark, toggleTheme } = useTheme();
    const { t, isRTL, setLanguage, language } = useLanguage();

    const [identifier, setIdentifier] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [rememberMe, setRememberMe] = useState(true);

    // Load saved credentials on mount
    useEffect(() => {
        loadSavedCredentials();
    }, []);

    const loadSavedCredentials = async () => {
        try {
            const savedData = await AsyncStorage.getItem(SAVED_CREDENTIALS_KEY);
            if (savedData) {
                const { username, password: savedPassword, remember } = JSON.parse(savedData);
                if (remember) {
                    setIdentifier(username || '');
                    setPassword(savedPassword || '');
                    setRememberMe(true);
                }
            }
        } catch (error) {
            console.error('Error loading saved credentials:', error);
        }
    };

    const saveCredentials = async (username: string, pass: string) => {
        try {
            if (rememberMe) {
                await AsyncStorage.setItem(SAVED_CREDENTIALS_KEY, JSON.stringify({
                    username,
                    password: pass,
                    remember: true
                }));
            } else {
                await AsyncStorage.removeItem(SAVED_CREDENTIALS_KEY);
            }
        } catch (error) {
            console.error('Error saving credentials:', error);
        }
    };

    const handleLogin = async () => {
        if (!identifier || !password) {
            Alert.alert(isRTL ? 'تنبيه' : 'Alert', isRTL ? 'يرجى ملء جميع الحقول' : 'Please fill all fields');
            return;
        }

        setIsLoading(true);
        try {
            const result = await authApi.login(identifier, password);

            if (result.success && result.data?.user) {
                const user = result.data.user;

                // Save credentials if remember me is checked
                await saveCredentials(identifier, password);

                // Save session using login method
                // Map server roles to app roles: supervisor->manager, courier->driver
                let appRole: 'owner' | 'manager' | 'driver' = 'driver';
                if (user.role === 'owner') appRole = 'owner';
                else if (user.role === 'supervisor') appRole = 'manager';
                else if (user.role === 'courier') appRole = 'driver';

                await SessionManager.login({
                    userId: user.id,
                    username: user.username,
                    name: user.name_ar,
                    email: user.phone || '',
                    role: appRole,
                    avatar: undefined,
                });

                // Navigate based on role
                switch (user.role) {
                    case 'owner':
                        router.replace('/(owner)' as any);
                        break;
                    case 'supervisor':
                        router.replace('/(manager)' as any);
                        break;
                    case 'courier':
                        // Start location tracking for couriers on login
                        try {
                            await locationService.initialize(user.username);
                            await locationService.startTracking();
                            console.log('📍 Location tracking started for courier:', user.username);
                        } catch (trackingError) {
                            console.error('Failed to start location tracking:', trackingError);
                        }
                        router.replace('/(driver)' as any);
                        break;
                    default:
                        router.replace('/(owner)' as any);
                }
            }
        } catch (error: any) {
            // Show exact error message
            const msg = error.message || (isRTL ? 'اسم المستخدم أو كلمة المرور خطأ' : 'Incorrect username or password');
            Alert.alert(isRTL ? 'تنبيه' : 'Alert', msg);
        } finally {
            setIsLoading(false);
        }
    };

    const dynamicStyles = {
        container: { backgroundColor: colors.background },
        input: { backgroundColor: isDark ? '#2C2C2C' : '#f5f5f5', borderColor: colors.border, color: colors.text },
        text: { color: colors.text },
        subText: { color: colors.subText },
    };

    return (
        <SafeAreaView style={[styles.container, dynamicStyles.container]}>
            {/* Top Controls */}
            <View style={[styles.topControls, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                <TouchableOpacity onPress={() => setLanguage(language === 'ar' ? 'en' : 'ar')} style={styles.controlBtn}>
                    <Ionicons name="language" size={22} color={colors.text} />
                    <Text style={[styles.controlText, dynamicStyles.subText]}>{language === 'ar' ? 'EN' : 'عربي'}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={toggleTheme} style={styles.controlBtn}>
                    <Ionicons name={isDark ? "sunny" : "moon"} size={22} color={colors.text} />
                </TouchableOpacity>
            </View>

            <View style={styles.content}>
                {/* Logo/Title */}
                <View style={styles.logoContainer}>
                    <Image source={require('../../assets/images/logo.png')} style={styles.appLogo} />
                    <Text style={[styles.appName, { color: '#504DFF' }]}>حالاً</Text>
                    <Text style={[styles.appTagline, dynamicStyles.subText]}>{isRTL ? 'إدارة التوصيل' : 'Delivery Management'}</Text>
                </View>

                {/* Form */}
                <View style={styles.form}>
                    <View style={[styles.inputContainer, dynamicStyles.input, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                        <Ionicons name="person-outline" size={20} color={colors.subText} style={styles.inputIcon} />
                        <TextInput
                            style={[styles.input, { textAlign: isRTL ? 'right' : 'left', color: colors.text }]}
                            placeholder={isRTL ? "اسم المستخدم (أو الإيميل)" : "Username (or Email)"}
                            placeholderTextColor={colors.subText}
                            value={identifier}
                            onChangeText={setIdentifier}
                            autoCapitalize="none"
                            editable={!isLoading}
                        />
                    </View>
                    <Text style={{ textAlign: 'center', color: colors.subText, marginBottom: 15, fontSize: 12 }}>
                        {isRTL ? 'يمكنك الدخول باستخدام اسم المستخدم (مثل: owner_admin) أو الإيميل المسجل' : 'You can login using username (e.g. owner_admin) or registered email'}
                    </Text>

                    <View style={[styles.inputContainer, dynamicStyles.input, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                        <Ionicons name="lock-closed-outline" size={20} color={colors.subText} style={styles.inputIcon} />
                        <TextInput
                            style={[styles.input, { textAlign: isRTL ? 'right' : 'left', color: colors.text, flex: 1 }]}
                            placeholder={isRTL ? "كلمة المرور" : "Password"}
                            placeholderTextColor={colors.subText}
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry={!showPassword}
                            editable={!isLoading}
                        />
                        <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                            <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={20} color={colors.subText} />
                        </TouchableOpacity>
                    </View>

                    {/* Remember Me */}
                    <TouchableOpacity
                        style={[styles.rememberMeRow, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}
                        onPress={() => setRememberMe(!rememberMe)}
                    >
                        <View style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
                            {rememberMe && <Ionicons name="checkmark" size={14} color="white" />}
                        </View>
                        <Text style={[styles.rememberMeText, dynamicStyles.subText]}>
                            {isRTL ? 'تذكرني' : 'Remember me'}
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.loginButton, isLoading && { opacity: 0.7 }]}
                        onPress={handleLogin}
                        disabled={isLoading}
                    >
                        {isLoading ? (
                            <ActivityIndicator color="white" />
                        ) : (
                            <Text style={styles.loginButtonText}>{isRTL ? 'تسجيل الدخول' : 'Login'}</Text>
                        )}
                    </TouchableOpacity>
                </View>

                {/* Signup Link */}
                <TouchableOpacity onPress={() => router.push('/auth/signup')} style={styles.signupLink}>
                    <Text style={dynamicStyles.subText}>{isRTL ? "ليس لديك حساب؟" : "Don't have an account?"} </Text>
                    <Text style={{ color: '#504DFF', fontWeight: 'bold' }}>{isRTL ? 'إنشاء حساب' : 'Sign Up'}</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    topControls: {
        padding: 15,
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    controlBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 8,
        borderRadius: 8,
        backgroundColor: 'rgba(80, 77, 255, 0.1)',
    },
    controlText: { marginLeft: 5, fontWeight: '600' },
    content: { flex: 1, justifyContent: 'center', paddingHorizontal: 30 },
    logoContainer: { alignItems: 'center', marginBottom: 50 },
    appLogo: { width: 120, height: 120, resizeMode: 'contain', marginBottom: 10 },
    appName: { fontSize: 48, fontWeight: 'bold' },
    appTagline: { fontSize: 16, marginTop: 5 },
    form: { marginBottom: 30 },
    inputContainer: {
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 15,
        paddingVertical: 12,
        marginBottom: 15,
        alignItems: 'center',
    },
    inputIcon: { marginHorizontal: 10 },
    input: { flex: 1, fontSize: 16 },
    loginButton: {
        backgroundColor: '#504DFF',
        borderRadius: 12,
        padding: 16,
        alignItems: 'center',
        marginTop: 10,
        elevation: 3,
        shadowColor: '#504DFF',
        shadowOpacity: 0.3,
        shadowRadius: 5,
    },
    loginButtonText: { color: 'white', fontSize: 18, fontWeight: 'bold' },
    signupLink: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
    rememberMeRow: {
        alignItems: 'center',
        marginBottom: 15,
        marginTop: 5,
    },
    checkbox: {
        width: 22,
        height: 22,
        borderRadius: 6,
        borderWidth: 2,
        borderColor: '#504DFF',
        marginHorizontal: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    checkboxChecked: {
        backgroundColor: '#504DFF',
    },
    rememberMeText: {
        fontSize: 14,
    },
});
