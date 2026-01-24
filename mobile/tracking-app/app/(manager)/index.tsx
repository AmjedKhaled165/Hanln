import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, Alert, ActivityIndicator, ScrollView, RefreshControl, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../utils/theme';
import { useLanguage } from '../../utils/i18n';
import AddUserModal from '../../components/AddUserModal';
import StatsCard from '../../components/StatsCard';
import { getAuthToken } from '../../utils/api';
import { API_BASE_URL } from '../../utils/config';

export default function ManagerDashboard() {
    const router = useRouter();
    const { colors, isDark } = useTheme();
    const { t, isRTL } = useLanguage();

    const [stats, setStats] = useState<any>(null);
    const [period, setPeriod] = useState<'today' | 'week' | 'month'>('today');
    const [isLoading, setIsLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    // Kept for adding drivers
    const [isAddModalVisible, setAddModalVisible] = useState(false);

    const fetchStats = async () => {
        try {
            const token = await getAuthToken();
            if (!token) return;

            const response = await fetch(`${API_BASE_URL}/analytics/manager/team?period=${period}`, {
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
            console.error('Error fetching manager stats:', error);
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
        text: { color: colors.text },
        subText: { color: colors.subText },
        card: { backgroundColor: colors.card },
        activeTab: { backgroundColor: 'white' },
        inactiveTab: { backgroundColor: 'rgba(255,255,255,0.2)' },
        activeTabText: { color: '#504DFF' },
        inactiveTabText: { color: 'white' }
    };

    const periods = [
        { key: 'today', label: isRTL ? 'اليوم' : 'Today' },
        { key: 'week', label: isRTL ? 'هذا الأسبوع' : 'This Week' },
        { key: 'month', label: isRTL ? 'هذا الشهر' : 'This Month' },
    ];

    const renderDriver = ({ item }: { item: any }) => (
        <TouchableOpacity
            style={[styles.card, dynamicStyles.card]}
            onPress={() => router.push({ pathname: '/(manager)/driver/[id]', params: { id: item.id, driverName: item.name_ar, driverUsername: item.username } })}
        >
            <View style={[styles.cardRow, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                <Image
                    source={{ uri: item.avatar || ('https://ui-avatars.com/api/?name=' + (item.name_ar || item.name) + '&background=random') }}
                    style={styles.avatar}
                />

                <View style={[styles.driverInfo, { alignItems: isRTL ? 'flex-start' : 'flex-end' }]}>
                    <Text style={[styles.driverName, dynamicStyles.text]}>{item.name_ar || item.name}</Text>
                    <View style={[styles.statsRow, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                        <Text style={[styles.statLabel, { color: colors.subText }]}>{isRTL ? 'الطلبات:' : 'Orders:'} <Text style={{ fontWeight: 'bold', color: colors.text }}>{item.delivered}</Text></Text>
                        <Text style={[styles.statLabel, { color: colors.subText }]}> | </Text>
                        <Text style={[styles.statLabel, { color: colors.subText }]}>{isRTL ? 'الأرباح:' : 'Rev:'} <Text style={{ color: '#4CAF50', fontWeight: 'bold' }}>{parseFloat(item.delivery_fees || '0').toFixed(0)}</Text></Text>
                    </View>
                </View>
                <Ionicons name={isRTL ? "chevron-back" : "chevron-forward"} size={20} color={colors.subText} />
            </View>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={[styles.container, dynamicStyles.container]}>
            <StatusBar style="light" />

            <LinearGradient
                colors={isDark ? ['#121212', '#2C2C2C'] : ['#624AF2', '#504DFF']}
                style={styles.header}
            >
                <View style={{ flexDirection: isRTL ? 'row' : 'row-reverse', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                    <View>
                        <Text style={styles.headerTitle}>{isRTL ? 'لوحة القيادة' : 'Dashboard'}</Text>
                        <Text style={styles.subTitle}>{isRTL ? 'إدارة الفريق والأداء' : 'Team Management & Performance'}</Text>
                    </View>
                    <TouchableOpacity onPress={() => router.push({ pathname: '/profile/settings', params: { role: 'Manager' } })}>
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
                    <ActivityIndicator size="large" color="#504DFF" />
                </View>
            ) : (
                <FlatList
                    data={stats?.drivers || []}
                    keyExtractor={item => item.id?.toString()}
                    renderItem={renderDriver}
                    contentContainerStyle={styles.listContent}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                    ListHeaderComponent={
                        stats?.summary && (
                            <View style={styles.summaryContainer}>
                                <View style={{ flexDirection: isRTL ? 'row' : 'row-reverse', gap: 10, marginBottom: 10 }}>
                                    <StatsCard
                                        title={isRTL ? 'إجمالي الدخل' : 'Total Revenue'}
                                        value={`${parseFloat(stats.summary.total_delivery_fees || '0').toFixed(0)}`}
                                        icon="cash"
                                        color="#4CAF50"
                                    />
                                    <StatsCard
                                        title={isRTL ? 'المبيعات' : 'Sales'}
                                        value={`${parseFloat(stats.summary.total_sales || '0').toFixed(0)}`}
                                        icon="cart"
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
                                        title={isRTL ? 'المناديب' : 'Drivers'}
                                        value={stats.summary.total_drivers}
                                        icon="people"
                                        color="#FF9800"
                                    />
                                </View>
                                <Text style={[styles.sectionTitle, dynamicStyles.text, { textAlign: isRTL ? 'left' : 'right' }]}>
                                    {isRTL ? 'أداء المناديب' : 'Driver Performance'}
                                </Text>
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

            {/* FABS */}
            <TouchableOpacity
                style={[styles.fab, { backgroundColor: '#504DFF', left: isRTL ? 20 : undefined, right: isRTL ? undefined : 20 }]}
                onPress={() => setAddModalVisible(true)}
            >
                <Ionicons name="add" size={30} color="white" />
            </TouchableOpacity>

            <TouchableOpacity
                style={[styles.fab, { backgroundColor: '#FF6B35', left: isRTL ? 20 : undefined, right: isRTL ? undefined : 20, bottom: 100 }]}
                onPress={() => router.push('/(manager)/orders')}
            >
                <Ionicons name="list" size={26} color="white" />
            </TouchableOpacity>

            <AddUserModal
                visible={isAddModalVisible}
                onClose={() => setAddModalVisible(false)}
                onUserAdded={onRefresh}
                role="driver"
            />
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
        shadowColor: '#504DFF',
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
        paddingBottom: 100, // Space for FABs
    },
    summaryContainer: {
        marginBottom: 20,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginTop: 15,
        marginBottom: 10,
    },
    card: {
        borderRadius: 20,
        padding: 15,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2,
    },
    cardRow: {
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    avatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
        marginHorizontal: 15,
    },
    driverInfo: {
        flex: 1,
    },
    driverName: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    statsRow: {
        alignItems: 'center',
    },
    statLabel: {
        fontSize: 13,
    },
    fab: {
        position: 'absolute',
        bottom: 30,
        width: 60,
        height: 60,
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 8,
        shadowColor: '#504DFF',
        shadowOpacity: 0.4,
        shadowRadius: 5,
    },
});
