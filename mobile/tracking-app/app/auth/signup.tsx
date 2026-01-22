import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SessionManager } from '../../utils/session';
import { useTheme } from '../../utils/theme';
import { useLanguage } from '../../utils/i18n';

export default function SignupScreen() {
    const router = useRouter();
    const { colors, isDark, toggleTheme } = useTheme();
    const { t, language, setLanguage, isRTL } = useLanguage();

    // Form State
    const [name, setName] = useState('');
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    // User Type Toggle
    const [userType, setUserType] = useState<'customer' | 'provider'>('customer');
    const [serviceType, setServiceType] = useState('');

    const toggleLanguage = () => setLanguage(language === 'ar' ? 'en' : 'ar');

    const handleSignup = () => {
        if (!name || !username || !email || !password) {
            Alert.alert(t.alertv, t.fillAll);
            return;
        }
        if (userType === 'provider' && !serviceType) {
            Alert.alert(t.alertv, t.enterServiceType);
            return;
        }
        if (password.length < 6) {
            Alert.alert(t.alertv, t.passLength);
            return;
        }

        const systemRole = userType === 'customer' ? 'customer' : 'driver';

        Alert.alert(t.success, t.success, [
            {
                text: t.ok, onPress: () => {
                    SessionManager.login({ username, name, role: systemRole as any });
                    if (systemRole === 'driver') router.replace('/(driver)');
                    else router.replace('/(tabs)');
                }
            }
        ]);
    };

    const dynamicStyles = {
        card: { backgroundColor: colors.card },
        text: { color: colors.text },
        subText: { color: colors.subText },
        input: { backgroundColor: isDark ? '#2C2C2C' : '#f9f9f9', borderColor: colors.border },
    };

    return (
        <View style={styles.container}>
            <StatusBar style="light" />
            <LinearGradient
                colors={isDark ? ['#1A1A2E', '#16213E'] : ['#624AF2', '#504DFF']}
                style={StyleSheet.absoluteFill}
            />

            {/* Top Toggles */}
            <View style={[styles.topToggles, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                <TouchableOpacity style={styles.toggleBtn} onPress={toggleLanguage}>
                    <Ionicons name="globe-outline" size={20} color="white" />
                    <Text style={styles.toggleText}>{language === 'ar' ? 'EN' : 'عربي'}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.toggleBtn} onPress={toggleTheme}>
                    <Ionicons name={isDark ? "sunny" : "moon"} size={20} color={isDark ? "#FFD700" : "white"} />
                </TouchableOpacity>
            </View>

            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
                <ScrollView contentContainerStyle={styles.scrollContent}>

                    {/* Header */}
                    <View style={styles.headerContainer}>
                        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                            <Ionicons name={isRTL ? "arrow-forward" : "arrow-back"} size={24} color="white" />
                        </TouchableOpacity>
                        <Text style={styles.mainTitle}>{t.signupTitle}</Text>
                        <Text style={styles.subTitle}>{t.signupSubtitle}</Text>
                    </View>

                    {/* Form Card */}
                    <View style={[styles.card, dynamicStyles.card]}>

                        {/* User Type Selection */}
                        <Text style={[styles.sectionLabel, dynamicStyles.text]}>{t.chooseType}</Text>
                        <View style={[styles.roleContainer, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                            <TouchableOpacity
                                style={[styles.roleBtn, userType === 'provider' && styles.roleBtnActive]}
                                onPress={() => setUserType('provider')}
                            >
                                <Ionicons name="briefcase" size={28} color={userType === 'provider' ? 'white' : colors.subText} />
                                <Text style={[styles.roleText, userType === 'provider' && styles.roleTextActive]}>{t.provider}</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.roleBtn, userType === 'customer' && styles.roleBtnActive]}
                                onPress={() => setUserType('customer')}
                            >
                                <Ionicons name="person" size={28} color={userType === 'customer' ? 'white' : colors.subText} />
                                <Text style={[styles.roleText, userType === 'customer' && styles.roleTextActive]}>{t.customer}</Text>
                            </TouchableOpacity>
                        </View>

                        {/* Inputs */}
                        <View style={styles.inputContainer}>

                            {userType === 'provider' && (
                                <View style={[styles.inputWrapper, dynamicStyles.input, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                                    <Ionicons name="construct-outline" size={20} color={colors.subText} style={styles.inputIcon} />
                                    <TextInput
                                        style={[styles.input, { textAlign: isRTL ? 'right' : 'left', color: colors.text }]}
                                        placeholder={t.serviceTypePlaceholder}
                                        value={serviceType}
                                        onChangeText={setServiceType}
                                        placeholderTextColor={colors.subText}
                                    />
                                </View>
                            )}

                            <View style={[styles.inputWrapper, dynamicStyles.input, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                                <Ionicons name="person-outline" size={20} color={colors.subText} style={styles.inputIcon} />
                                <TextInput
                                    style={[styles.input, { textAlign: isRTL ? 'right' : 'left', color: colors.text }]}
                                    placeholder={userType === 'customer' ? t.namePlaceholder : t.providerNamePlaceholder}
                                    value={name}
                                    onChangeText={setName}
                                    placeholderTextColor={colors.subText}
                                />
                            </View>

                            <View style={[styles.inputWrapper, dynamicStyles.input, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                                <Ionicons name="mail-outline" size={20} color={colors.subText} style={styles.inputIcon} />
                                <TextInput
                                    style={[styles.input, { textAlign: isRTL ? 'right' : 'left', color: colors.text }]}
                                    placeholder={t.emailPlaceholder}
                                    value={email}
                                    onChangeText={setEmail}
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                    placeholderTextColor={colors.subText}
                                />
                            </View>

                            <View style={[styles.inputWrapper, dynamicStyles.input, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                                <Ionicons name="at-outline" size={20} color={colors.subText} style={styles.inputIcon} />
                                <TextInput
                                    style={[styles.input, { textAlign: isRTL ? 'right' : 'left', color: colors.text }]}
                                    placeholder={t.usernamePlaceholder}
                                    value={username}
                                    onChangeText={setUsername}
                                    autoCapitalize="none"
                                    placeholderTextColor={colors.subText}
                                />
                            </View>

                            <View style={[styles.inputWrapper, dynamicStyles.input, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                                <Ionicons name="lock-closed-outline" size={20} color={colors.subText} style={styles.inputIcon} />
                                <TextInput
                                    style={[styles.input, { textAlign: isRTL ? 'right' : 'left', color: colors.text }]}
                                    placeholder={t.passwordPlaceholder}
                                    value={password}
                                    onChangeText={setPassword}
                                    secureTextEntry
                                    placeholderTextColor={colors.subText}
                                />
                            </View>

                        </View>

                        <TouchableOpacity style={styles.signupButton} onPress={handleSignup}>
                            <Text style={styles.signupButtonText}>{t.signupBtn}</Text>
                        </TouchableOpacity>

                        <View style={[styles.footerRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                            <Text style={[styles.footerText, dynamicStyles.subText]}>{t.haveAccount}</Text>
                            <TouchableOpacity onPress={() => router.back()}>
                                <Text style={styles.linkText}>{t.loginLink}</Text>
                            </TouchableOpacity>
                        </View>

                    </View>

                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    scrollContent: { padding: 20, paddingTop: 100 },
    topToggles: {
        position: 'absolute',
        top: 50,
        left: 20,
        right: 20,
        zIndex: 10,
        justifyContent: 'space-between',
    },
    toggleBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.2)',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 20,
        gap: 6,
    },
    toggleText: { color: 'white', fontWeight: '600' },
    headerContainer: { marginBottom: 30 },
    backButton: { position: 'absolute', top: 0, left: 0, zIndex: 10, padding: 10 },
    mainTitle: { fontSize: 32, fontWeight: 'bold', color: '#fff', textAlign: 'center', marginBottom: 5 },
    subTitle: { fontSize: 16, color: 'rgba(255,255,255,0.9)', textAlign: 'center' },
    card: { borderRadius: 25, padding: 24, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10, elevation: 5 },
    sectionLabel: { fontSize: 16, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' },
    roleContainer: { justifyContent: 'center', marginBottom: 20, gap: 15 },
    roleBtn: {
        flex: 1, alignItems: 'center', padding: 15, borderRadius: 15,
        backgroundColor: '#f5f5f5', borderWidth: 2, borderColor: 'transparent',
    },
    roleBtnActive: { backgroundColor: '#504DFF', borderColor: '#504DFF', shadowColor: '#504DFF', shadowOpacity: 0.3, shadowRadius: 5, elevation: 3 },
    roleText: { marginTop: 8, fontSize: 14, color: '#666', fontWeight: '600' },
    roleTextActive: { color: 'white' },
    inputContainer: { width: '100%', marginBottom: 20 },
    inputWrapper: { alignItems: 'center', borderRadius: 12, marginBottom: 15, paddingHorizontal: 15, height: 55, borderWidth: 1 },
    inputIcon: { marginHorizontal: 10 },
    input: { flex: 1, fontSize: 14, height: '100%' },
    signupButton: {
        backgroundColor: '#FF9800', borderRadius: 15, width: '100%', height: 55,
        justifyContent: 'center', alignItems: 'center', marginBottom: 20,
        shadowColor: '#FF9800', shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
    },
    signupButtonText: { color: 'white', fontSize: 18, fontWeight: 'bold' },
    footerRow: { justifyContent: 'center', alignItems: 'center', gap: 5 },
    footerText: { fontSize: 14 },
    linkText: { color: '#504DFF', fontWeight: 'bold', fontSize: 14 },
});
