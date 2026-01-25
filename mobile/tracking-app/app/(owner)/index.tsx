import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, RefreshControl, FlatList, Image } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../utils/theme';
import { useLanguage } from '../../utils/i18n';
import StatsCard from '../../components/StatsCard';
import { getAuthToken } from '../../utils/api';
import { API_BASE_URL } from '../../utils/config';

export default function OwnerDashboard() {
    const router = useRouter();
    const { colors, isDark } = useTheme();
    const { t, isRTL } = useLanguage();

    const [stats, setStats] = useState<any>(null);
    const [period, setPeriod] = useState<'today' | 'week' | 'month'>('today');
    const [isLoading, setIsLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchStats = async () => {
        try {
            const token = await getAuthToken();
            if (!token) return;

            const response = await fetch(`${API_BASE_URL}/analytics/owner/global?period=${period}`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            const result = await response.json();
            if (result.success) {
                setStats(result.data);
            }
        } catch (error) {
            console.error('Error fetching owner stats:', error);
        } finally {
            setIsLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        setIsLoading(true);
        fetchStats();

        // Auto-refresh every 10 seconds
        const intervalId = setInterval(() => {
            fetchStats();
        }, 10000);

        return () => clearInterval(intervalId);
    }, [period]);

    const onRefresh = () => {
        setRefreshing(true);
        fetchStats();
    };

    const dynamicStyles = {
        container: { backgroundColor: colors.background },
        text: { color: colors.text },
        subText: { color: colors.subText },
        card: { backgroundColor: colors.card },
        activeTab: { backgroundColor: 'white' },
        inactiveTab: { backgroundColor: 'rgba(255,255,255,0.2)' },
        activeTabText: { color: '#1A237E' },
        inactiveTabText: { color: 'white' }
    };

    const periods = [
        { key: 'today', label: isRTL ? 'اليوم' : 'Today' },
        { key: 'week', label: isRTL ? 'هذا الأسبوع' : 'This Week' },
        { key: 'month', label: isRTL ? 'هذا الشهر' : 'This Month' },
    ];

    const renderManager = ({ item }: { item: any }) => (
        <View style={[styles.card, dynamicStyles.card]}>
            <View style={[styles.cardHeader, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Image
                        source={{ uri: item.avatar || ('https://ui-avatars.com/api/?name=' + (item.manager_name || 'M') + '&background=random') }}
                        style={styles.avatar} // Ensure we add this style
                    />
                    <Text style={[styles.managerName, dynamicStyles.text]}>{item.manager_name || 'Unknown Manager'}</Text>
                </View>
                <View style={styles.badge}>
                    <Text style={styles.badgeText}>{item.driver_count || 0} Drivers</Text>
                </View>
            </View>

            <View style={styles.divider} />

            <View style={{ flexDirection: isRTL ? 'row' : 'row-reverse', justifyContent: 'space-between', marginTop: 10 }}>
                <View style={{ alignItems: 'center' }}>
                    <Text style={[styles.statLabel, dynamicStyles.subText]}>{isRTL ? 'الطلبات' : 'Orders'}</Text>
                    <Text style={[styles.statValue, dynamicStyles.text]}>{item.total_orders}</Text>
                </View>
                <View style={{ alignItems: 'center' }}>
                    <Text style={[styles.statLabel, dynamicStyles.subText]}>{isRTL ? 'أرباح التوصيل' : 'Delivery Rev'}</Text>
                    <Text style={[styles.statValue, { color: '#4CAF50' }]}>{parseFloat(item.delivery_fees || '0').toFixed(0)}</Text>
                </View>
                <View style={{ alignItems: 'center' }}>
                    <Text style={[styles.statLabel, dynamicStyles.subText]}>{isRTL ? 'المبيعات' : 'Sales'}</Text>
                    <Text style={[styles.statValue, { color: '#2196F3' }]}>{parseFloat(item.sales || '0').toFixed(0)}</Text>
                </View>
            </View>
        </View>
    );

    return (
        <SafeAreaView style={[styles.container, dynamicStyles.container]}>
            <StatusBar style="light" />

            <LinearGradient
                colors={isDark ? ['#121212', '#2C2C2C'] : ['#1A237E', '#3949AB']}
                style={styles.header}
            >
                <View style={{ flexDirection: isRTL ? 'row' : 'row-reverse', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                    <View>
                        <Text style={styles.headerTitle}>{isRTL ? 'لوحة المالك' : 'Owner Dashboard'}</Text>
                        <Text style={styles.subTitle}>{isRTL ? 'نظرة شاملة على النظام' : 'Global System Overview'}</Text>
                    </View>
                    <TouchableOpacity onPress={() => router.push({ pathname: '/profile/settings', params: { role: 'Owner' } })}>
                        <Ionicons name="settings-sharp" size={26} color="white" />
                    </TouchableOpacity>
                </View>

                {/* Period Toggles inside Header */}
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
            </LinearGradient>

            {isLoading && !stats ? (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <ActivityIndicator size="large" color="#3949AB" />
                </View>
            ) : (
                <FlatList
                    data={stats?.managers || []}
                    keyExtractor={item => item.id?.toString()}
                    renderItem={renderManager}
                    contentContainerStyle={styles.listContent}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                    ListHeaderComponent={
                        stats?.summary && (
                            <View style={styles.summaryContainer}>
                                <View style={{ flexDirection: isRTL ? 'row' : 'row-reverse', gap: 10, marginBottom: 10 }}>
                                    <StatsCard
                                        title={isRTL ? 'إجمالي الإيرادات' : 'Total Revenue'}
                                        value={`${parseFloat(stats.summary.total_delivery_fees || '0').toFixed(0)}`}
                                        icon="cash"
                                        color="#4CAF50"
                                    />
                                    <StatsCard
                                        title={isRTL ? 'المبيعات الكلية' : 'Total Sales'}
                                        value={`${parseFloat(stats.summary.total_sales || '0').toFixed(0)}`}
                                        icon="stats-chart"
                                        color="#2196F3"
                                    />
                                </View>
                                <View style={{ flexDirection: isRTL ? 'row' : 'row-reverse', gap: 10 }}>
                                    <StatsCard
                                        title={isRTL ? 'طلبات ناجحة' : 'Delivered'}
                                        value={stats.summary.delivered}
                                        icon="checkmark-done"
                                        color={colors.tint}
                                    />
                                    <StatsCard
                                        title={isRTL ? 'كل الطلبات' : 'Total Orders'}
                                        value={stats.summary.total_orders}
                                        icon="list"
                                        color="#FF9800"
                                    />
                                </View>

                                <View style={styles.quickActions}>
                                    <Text style={[styles.sectionTitle, dynamicStyles.text, { textAlign: isRTL ? 'left' : 'right' }]}>
                                        {isRTL ? 'أداء المناطق (المسؤولين)' : 'Area Performance (Managers)'}
                                    </Text>
                                    <View style={{ flexDirection: isRTL ? 'row' : 'row-reverse', gap: 10 }}>
                                        <TouchableOpacity
                                            style={[styles.actionButton, { backgroundColor: '#FF9800' }]}
                                            onPress={() => router.push('/(owner)/managers')}
                                        >
                                            <Ionicons name="people" size={20} color="white" />
                                            <Text style={styles.actionText}>{isRTL ? 'المسؤولين' : 'Managers'}</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={[styles.actionButton, { backgroundColor: '#4CAF50' }]}
                                            onPress={() => router.push('/(owner)/drivers')}
                                        >
                                            <Ionicons name="bicycle" size={20} color="white" />
                                            <Text style={styles.actionText}>{isRTL ? 'المناديب' : 'Drivers'}</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            </View>
                        )
                    }
                    ListEmptyComponent={
                        <View style={{ padding: 30, alignItems: 'center' }}>
                            <Text style={[dynamicStyles.subText]}>{isRTL ? 'لا يوجد بيانات' : 'No data available'}</Text>
                        </View>
                    }
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        padding: 24,
        paddingTop: 40,
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
        marginBottom: 15,
        shadowColor: '#1A237E',
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 8,
    },
    headerTitle: {
        fontSize: 26,
        fontWeight: 'bold',
        color: '#fff',
        textAlign: 'center',
        marginBottom: 5,
    },
    subTitle: {
        fontSize: 16,
        color: 'rgba(255,255,255,0.8)',
        textAlign: 'center',
    },
    toggleContainer: {
        justifyContent: 'center',
        gap: 10,
    },
    toggleButton: {
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 20,
    },
    toggleText: {
        fontWeight: '600',
        fontSize: 14,
    },
    listContent: {
        padding: 16,
        paddingTop: 0,
    },
    summaryContainer: {
        marginBottom: 20,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginTop: 5,
        flex: 1,
    },
    card: {
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    cardHeader: {
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    avatarPlaceholder: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
    },
    managerName: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    badge: {
        backgroundColor: '#E3F2FD',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
    },
    badgeText: {
        fontSize: 12,
        color: '#1976D2',
        fontWeight: '600',
    },
    divider: {
        height: 1,
        backgroundColor: '#EEEEEE',
        marginBottom: 12,
    },
    statLabel: {
        fontSize: 12,
        marginBottom: 4,
    },
    statValue: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    quickActions: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 15,
        marginBottom: 10,
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 20,
        gap: 6,
    },
    actionText: {
        color: 'white',
        fontWeight: '600',
        fontSize: 12,
    }
});
