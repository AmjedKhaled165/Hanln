import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { I18nManager } from 'react-native';

type Language = 'ar' | 'en';

export const translations = {
    ar: {
        // Profile
        profileTitle: 'الملف الشخصي',
        logout: 'تسجيل الخروج',
        confirmLogout: 'هل أنت متأكد من تسجيل الخروج؟',
        cancel: 'إلغاء',
        exit: 'خروج',
        owner: 'المالك',
        manager: 'مسؤول المنطقة',
        driver: 'مندوب توصيل',
        changeToEn: 'Change to English',
        changeToAr: 'تغيير للعربية',
        light: 'فاتح',
        dark: 'داكن',
        editData: 'تعديل البيانات',
        currentPassword: 'كلمة المرور الحالية (مطلوب)',
        // Inputs
        newUsername: 'اسم المستخدم الجديد',
        newName: 'الاسم (الظاهر)',
        newEmail: 'البريد الإلكتروني',
        newPassword: 'كلمة المرور الجديدة',
        confirmPassword: 'تأكيد كلمة المرور',
        save: 'حفظ',
        // Alerts & Errors
        alertv: 'تنبيه',
        nameRequired: 'الاسم مطلوب',
        passLength: 'كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل',
        error: 'خطأ',
        passMismatch: 'كلمة المرور الجديدة غير متطابقة',
        success: 'تم بنجاح',
        dataUpdated: 'تم تحديث البيانات بنجاح!',
        ok: 'موافق',
        saveError: 'حدث خطأ أثناء الحفظ',
        // Auth - Login
        loginTitle: 'تسجيل الدخول',
        appTagline: 'رفيقك في التوصيل السريع',
        loginPlaceholder: 'اسم المستخدم أو البريد الإلكتروني',
        passwordPlaceholder: 'كلمة المرور',
        forgotPassword: 'نسيت كلمة المرور؟',
        loginBtn: 'دخــول',
        noAccount: 'ليس لديك حساب؟',
        createAccount: 'أنشئ حساب جديد',
        loginErrorTitle: 'خطأ في الدخول',
        loginErrorMsg: 'بيانات الدخول غير صحيحة',
        // Auth - Signup
        signupTitle: 'حساب جديد',
        signupSubtitle: 'انضم لفريق هـــالاً وابدأ رحلتك',
        chooseType: 'اختر نوع الحساب',
        provider: 'مقدم خدمة',
        customer: 'عميل',
        serviceType: 'نوع الخدمة (مثال: جزار، خضري...)',
        serviceTypePlaceholder: 'نوع الخدمة',
        namePlaceholder: 'الاسم الثلاثي',
        providerNamePlaceholder: 'اسم مقدم الخدمة',
        emailPlaceholder: 'البريد الإلكتروني',
        usernamePlaceholder: 'اسم المستخدم (للدخول)',
        signupBtn: 'إنشاء حساب',
        haveAccount: 'لديك حساب بالفعل؟',
        loginLink: 'تسجيل الدخول',
        fillAll: 'يرجى ملء جميع البيانات',
        enterServiceType: 'يرجى كتابة نوع الخدمة',
        // Dashboard - Owner
        ownerDashboard: 'لوحة المالك',
        fullAdmin: 'إدارة كاملة للنظام',
        teamManagement: 'إدارة الفريق',
        drivers: 'المناديب',
        manageDrivers: 'متابعة وتوجيه المناديب',
        managers: 'المسؤولين',
        manageManagers: 'إدارة مشرفين المناطق',
        overview: 'نظرة عامة',
        mActiveDrivers: 'مندوب نشط',
        mManagers: 'مسؤولين',
        todayOrders: 'طلب اليوم',
        // Driver
        currentOrders: 'الطلبات الحالية',
        welcomeDriver: 'مرحباً، محمد (المندوب)',
        orderId: 'طلب رقم',
        pending: 'قيد الانتظار',
        completed: 'مكتمل',
    },
    en: {
        // Profile
        profileTitle: 'Profile',
        logout: 'Logout',
        confirmLogout: 'Are you sure you want to logout?',
        cancel: 'Cancel',
        exit: 'Logout',
        owner: 'Owner',
        manager: 'Area Manager',
        driver: 'Delivery Driver',
        changeToEn: 'Change to English',
        changeToAr: 'Switch to Arabic',
        light: 'Light',
        dark: 'Dark',
        editData: 'Edit Profile',
        currentPassword: 'Current Password (Required)',
        // Inputs
        newUsername: 'New Username',
        newName: 'Display Name',
        newEmail: 'Email Address',
        newPassword: 'New Password',
        confirmPassword: 'Confirm New Password',
        save: 'Save',
        // Alerts & Errors
        alertv: 'Alert',
        nameRequired: 'Name is required',
        passLength: 'New password must be at least 6 characters',
        error: 'Error',
        passMismatch: 'New passwords do not match',
        success: 'Success',
        dataUpdated: 'Profile updated successfully!',
        ok: 'OK',
        saveError: 'Error occurred while saving',
        // Auth - Login
        loginTitle: 'Login',
        appTagline: 'Your Partner in Fast Delivery',
        loginPlaceholder: 'Username or Email',
        passwordPlaceholder: 'Password',
        forgotPassword: 'Forgot Password?',
        loginBtn: 'Login',
        noAccount: 'Don\'t have an account?',
        createAccount: 'Create New Account',
        loginErrorTitle: 'Login Error',
        loginErrorMsg: 'Invalid credentials',
        // Auth - Signup
        signupTitle: 'New Account',
        signupSubtitle: 'Join Halan Team & Start Journey',
        chooseType: 'Choose Account Type',
        provider: 'Service Provider',
        customer: 'Customer',
        serviceType: 'Service Type (e.g., Butcher)',
        serviceTypePlaceholder: 'Service Type',
        namePlaceholder: 'Full Name',
        providerNamePlaceholder: 'Provider Name',
        emailPlaceholder: 'Email Address',
        usernamePlaceholder: 'Username (Login)',
        signupBtn: 'Sign Up',
        haveAccount: 'Already have an account?',
        loginLink: 'Login',
        fillAll: 'Please fill all fields',
        enterServiceType: 'Please enter service type',
        // Dashboard - Owner
        ownerDashboard: 'Owner Dashboard',
        fullAdmin: 'Full System Administration',
        teamManagement: 'Team Management',
        drivers: 'Drivers',
        manageDrivers: 'Track & Direct Couriers',
        managers: 'Managers',
        manageManagers: 'Manage Area Supervisors',
        overview: 'Overview',
        mActiveDrivers: 'Active Drivers',
        mManagers: 'Managers',
        todayOrders: 'Orders Today',
        // Driver
        currentOrders: 'Current Orders',
        welcomeDriver: 'Welcome, Driver',
        orderId: 'Order #',
        pending: 'Pending',
        completed: 'Completed',
    }
};

interface LanguageContextType {
    language: Language;
    setLanguage: (lang: Language) => void;
    t: typeof translations.ar;
    isRTL: boolean;
}

const LanguageContext = createContext<LanguageContextType>({
    language: 'ar',
    setLanguage: () => { },
    t: translations.ar,
    isRTL: true,
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [language, setLanguageState] = useState<Language>('ar');

    useEffect(() => {
        const loadLanguage = async () => {
            const savedLang = await AsyncStorage.getItem('app_language');
            if (savedLang) {
                setLanguageState(savedLang as Language);
            }
        };
        loadLanguage();
    }, []);

    const setLanguage = async (lang: Language) => {
        setLanguageState(lang);
        await AsyncStorage.setItem('app_language', lang);
        // Note: For full RTL support on React Native, you often need to restart the app after changing I18nManager.isRTL
        // For this web/demo hybrid, we will just handle text direction manually or via flex-direction reversals if needed.
    };

    const t = translations[language];
    const isRTL = language === 'ar';

    return (
        <LanguageContext.Provider value={{ language, setLanguage, t, isRTL }}>
            {children}
        </LanguageContext.Provider>
    );
};

export const useLanguage = () => useContext(LanguageContext);
