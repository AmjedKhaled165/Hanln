import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, Text, ScrollView, RefreshControl, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../utils/theme';
import { useLanguage } from '../../utils/i18n';
import StatsCard from '../../components/StatsCard';
import { getAuthToken } from '../../utils/api';
import { API_BASE_URL } from '../../utils/config';

// Define stats interface based on backend response
interface DriverStats {
    total_orders: number;
    delivered: number;
    cancelled: number;
    total_earnings: number;
}

export default function MyStatsScreen() {
    const router = useRouter();
    const { colors, isDark } = useTheme();
    const { t, isRTL } = useLanguage();

    // State
    const [stats, setStats] = useState<DriverStats | null>(null);
    const [period, setPeriod] = useState<'today' | 'week' | 'month'>('today');
    const [isLoading, setIsLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchStats = async () => {
        try {
            const token = await getAuthToken();
            if (!token) return;

            const response = await fetch(`${API_BASE_URL}/analytics/driver/me?period=${period}`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            const result = await response.json();

            if (result.success) {
                setStats(result.data);
            } else {
                console.error('Failed to fetch stats:', result.message);
            }
        } catch (error) {
            console.error('Error fetching stats:', error);
        } finally {
            setIsLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        setIsLoading(true);
        fetchStats();
    }, [period]);

    const onRefresh = () => {
        setRefreshing(true);
        fetchStats();
    };

    const dynamicStyles = {
        container: { backgroundColor: colors.background },
        header: { borderBottomColor: colors.border, backgroundColor: colors.card },
        text: { color: colors.text },
        subText: { color: colors.subText },
        activeTab: { backgroundColor: colors.tint },
        inactiveTab: { backgroundColor: isDark ? '#333' : '#E0E0E0' },
        activeTabText: { color: 'white' },
        inactiveTabText: { color: colors.text }
    };

    const periods = [
        { key: 'today', label: isRTL ? 'اليوم' : 'Today' },
        { key: 'week', label: isRTL ? 'هذا الأسبوع' : 'This Week' },
        { key: 'month', label: isRTL ? 'هذا الشهر' : 'This Month' },
    ];

    return (
        <SafeAreaView style={[styles.container, dynamicStyles.container]}>
            {/* Header */}
            <View style={[styles.header, dynamicStyles.header, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name={isRTL ? (Platform.OS === 'ios' ? 'arrow-forward' : 'arrow-back') : (Platform.OS === 'ios' ? 'arrow-back' : 'arrow-forward')} size={24} color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.headerTitle, dynamicStyles.text]}>{isRTL ? 'أرباحي وإحصائياتي' : 'My Earnings & Stats'}</Text>
            </View>

            <ScrollView
                contentContainerStyle={styles.content}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            >
                {/* Period Toggles */}
                <View style={[styles.toggleContainer, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                    {periods.map((p) => (
                        <TouchableOpacity
                            key={p.key}
                            style={[
                                styles.toggleButton,
                                period === p.key ? dynamicStyles.activeTab : dynamicStyles.inactiveTab
                            ]}
                            onPress={() => setPeriod(p.key as any)}
                        >
                            <Text style={[
                                styles.toggleText,
                                period === p.key ? dynamicStyles.activeTabText : dynamicStyles.inactiveTabText
                            ]}>
                                {p.label}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {isLoading ? (
                    <ActivityIndicator size="large" color={colors.tint} style={{ marginTop: 50 }} />
                ) : stats ? (
                    <View style={styles.statsGrid}>
                        {/* Earnings Card - Highlighted */}
                        <StatsCard
                            title={isRTL ? 'إجمالي الأرباح' : 'Total Earnings'}
                            value={`${parseFloat(stats.total_earnings.toString()).toFixed(2)} ${isRTL ? 'ج.م' : 'EGP'}`}
                            icon="cash"
                            color="#4CAF50"
                            style={{ flexBasis: '100%', marginBottom: 20 }}
                        />

                        <View style={{ flexDirection: isRTL ? 'row' : 'row-reverse', gap: 12 }}>
                            <StatsCard
                                title={isRTL ? 'الطلبات المكتملة' : 'Delivered'}
                                value={stats.delivered}
                                icon="checkmark-circle"
                                color={colors.tint}
                            />
                            <StatsCard
                                title={isRTL ? 'الطلبات الملغاة' : 'Cancelled'}
                                value={stats.cancelled}
                                icon="close-circle"
                                color="#F44336"
                            />
                        </View>

                        <StatsCard
                            title={isRTL ? 'إجمالي الطلبات المسندة' : 'Total Assigned'}
                            value={stats.total_orders}
                            icon="bicycle"
                            color="#FF9800"
                            style={{ marginTop: 12 }}
                        />

                        <View style={styles.noteContainer}>
                            <Ionicons name="information-circle" size={20} color={colors.subText} />
                            <Text style={[styles.noteText, { color: colors.subText }]}>
                                {isRTL
                                    ? 'هذه الأرقام تمثل عمولتك/ربحك من التوصيل فقط ولا تشمل سعر المنتجات.'
                                    : 'These figures represent your delivery commission/earnings only and exclude product prices.'}
                            </Text>
                        </View>
                    </View>
                ) : (
                    <Text style={{ textAlign: 'center', marginTop: 50, color: colors.subText }}>
                        {isRTL ? 'لا توجد بيانات' : 'No data available'}
                    </Text>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

import { Platform } from 'react-native';

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: {
        paddingVertical: 15,
        paddingHorizontal: 20,
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottomWidth: 1,
    },
    backButton: { padding: 5 },
    headerTitle: { fontSize: 20, fontWeight: 'bold' },
    content: { padding: 20 },
    toggleContainer: {
        marginBottom: 24,
        gap: 10,
        justifyContent: 'center',
    },
    toggleButton: {
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 20,
        minWidth: 80,
        alignItems: 'center',
    },
    toggleText: {
        fontWeight: '600',
        fontSize: 14,
    },
    statsGrid: {
        gap: 0,
    },
    noteContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 24,
        padding: 12,
        backgroundColor: 'rgba(0,0,0,0.03)',
        borderRadius: 8,
        gap: 8,
    },
    noteText: {
        fontSize: 12,
        flex: 1,
        lineHeight: 18,
    }
});
