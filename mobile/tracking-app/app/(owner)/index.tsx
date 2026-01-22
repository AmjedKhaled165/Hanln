import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../utils/theme';
import { useLanguage } from '../../utils/i18n';
import { analyticsApi, usersApi, ordersApi } from '../../utils/api';

export default function OwnerDashboard() {
    const router = useRouter();
    const { colors, isDark } = useTheme();
    const { t, isRTL } = useLanguage();

    const [stats, setStats] = useState({
        activeDrivers: 0,
        totalManagers: 0,
        todayOrders: 0,
        totalOrders: 0,
        pendingOrders: 0,
        completedOrders: 0,
        revenueToday: 0,
    });
    const [isLoading, setIsLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchStats = async () => {
        try {
            console.log('📊 Fetching dashboard stats...');
            
            // Fetch dashboard analytics
            const dashboardResult = await analyticsApi.getDashboard();
            console.log('📊 Dashboard result:', JSON.stringify(dashboardResult));
            
            // Fetch users count
            const driversResult = await usersApi.getDrivers();
            console.log('📊 Drivers result:', JSON.stringify(driversResult));
            
            const managersResult = await usersApi.getManagers();
            console.log('📊 Managers result:', JSON.stringify(managersResult));
            
            if (dashboardResult?.success && dashboardResult?.data) {
                const data = dashboardResult.data;
                
                // Parse couriers data (from API dashboard)
                const availableCouriers = parseInt(data.couriers?.available) || 0;
                
                // Parse drivers from users API
                const driversCount = driversResult?.data?.filter((d: any) => d.is_available)?.length || availableCouriers;
                
                // Parse managers from users API
                const managersCount = managersResult?.data?.length || 0;
                
                // Parse orders data
                const byStatus = data.orders?.by_status || {};
                const pendingCount = parseInt(byStatus.pending) || 0;
                const completedCount = parseInt(byStatus.completed) || 0;
                const deliveredCount = parseInt(byStatus.delivered) || 0;
                const cancelledCount = parseInt(byStatus.cancelled) || 0;
                const inProgressCount = parseInt(byStatus.in_progress) || 0;
                const pickedUpCount = parseInt(byStatus.picked_up) || 0;
                
                const totalOrdersCount = pendingCount + completedCount + deliveredCount + cancelledCount + inProgressCount + pickedUpCount;
                
                const newStats = {
                    activeDrivers: driversCount,
                    totalManagers: managersCount,
                    todayOrders: parseInt(data.orders?.today) || 0,
                    totalOrders: totalOrdersCount,
                    pendingOrders: pendingCount,
                    completedOrders: completedCount + deliveredCount,
                    revenueToday: parseFloat(data.revenue_today) || 0,
                };
                console.log('📊 Setting stats:', JSON.stringify(newStats));
                setStats(newStats);
            } else {
                console.error('📊 Dashboard fetch failed:', dashboardResult);
            }
        } catch (error) {
            console.error('📊 Error fetching stats:', error);
        } finally {
            setIsLoading(false);
            setRefreshing(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            fetchStats();
        }, [])
    );

    const onRefresh = () => {
        setRefreshing(true);
        fetchStats();
    };

    const menuItems = [
        {
            id: 'drivers',
            title: t.drivers,
            subtitle: t.manageDrivers,
            icon: 'bicycle',
            color: '#4CAF50',
            route: '/(owner)/drivers'
        },
        {
            id: 'managers',
            title: t.managers,
            subtitle: t.manageManagers,
            icon: 'people',
            color: '#FF9800',
            route: '/(owner)/managers'
        },
    ];

    const dynamicStyles = {
        container: { backgroundColor: colors.background },
        text: { color: colors.text },
        subText: { color: colors.subText },
        card: { backgroundColor: colors.card },
    };

    return (
        <SafeAreaView style={[styles.container, dynamicStyles.container]}>
            <StatusBar style={isDark ? 'light' : 'light'} />

            {/* Header */}
            <LinearGradient
                colors={isDark ? ['#121212', '#2C2C2C'] : ['#1A237E', '#3949AB']}
                style={styles.header}
            >
                <View style={{ flexDirection: isRTL ? 'row' : 'row-reverse', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View>
                        <Text style={styles.headerTitle}>{t.ownerDashboard}</Text>
                        <Text style={styles.headerSubtitle}>{t.fullAdmin}</Text>
                    </View>
                    <TouchableOpacity onPress={() => router.push({ pathname: '/profile/settings', params: { role: 'Owner', username: 'owner_admin' } })}>
                        <Ionicons name="settings-sharp" size={26} color="white" />
                    </TouchableOpacity>
                </View>
            </LinearGradient>

            {/* Menu Grid */}
            <ScrollView 
                contentContainerStyle={styles.grid}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                }
            >
                <Text style={[styles.sectionTitle, dynamicStyles.text, { textAlign: isRTL ? 'left' : 'right' }]}>{t.teamManagement}</Text>

                {menuItems.map((item) => (
                    <TouchableOpacity
                        key={item.id}
                        style={[styles.card, dynamicStyles.card, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}
                        onPress={() => router.push(item.route as any)}
                    >
                        <View style={[styles.iconContainer, { backgroundColor: item.color + '20', marginLeft: isRTL ? 0 : 15, marginRight: isRTL ? 15 : 0 }]}>
                            <Ionicons name={item.icon as any} size={32} color={item.color} />
                        </View>
                        <View style={[styles.textContainer, { alignItems: isRTL ? 'flex-start' : 'flex-end' }]}>
                            <Text style={[styles.cardTitle, dynamicStyles.text]}>{item.title}</Text>
                            <Text style={[styles.cardSubtitle, dynamicStyles.subText]}>{item.subtitle}</Text>
                        </View>
                        <Ionicons name={isRTL ? "chevron-forward" : "chevron-back"} size={24} color={colors.icon} />
                    </TouchableOpacity>
                ))}

                {/* Orders Management Card */}
                <TouchableOpacity
                    style={[styles.card, dynamicStyles.card, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}
                    onPress={() => router.push('/(owner)/orders' as any)}
                >
                    <View style={[styles.iconContainer, { backgroundColor: '#504DFF20', marginLeft: isRTL ? 0 : 15, marginRight: isRTL ? 15 : 0 }]}>
                        <Ionicons name="receipt" size={32} color="#504DFF" />
                    </View>
                    <View style={[styles.textContainer, { alignItems: isRTL ? 'flex-start' : 'flex-end' }]}>
                        <Text style={[styles.cardTitle, dynamicStyles.text]}>{isRTL ? 'إدارة الطلبات' : 'Orders Management'}</Text>
                        <Text style={[styles.cardSubtitle, dynamicStyles.subText]}>{isRTL ? 'عرض وإدارة جميع الطلبات' : 'View and manage all orders'}</Text>
                    </View>
                    <Ionicons name={isRTL ? "chevron-forward" : "chevron-back"} size={24} color={colors.icon} />
                </TouchableOpacity>

                {/* Stats Summary */}
                <Text style={[styles.sectionTitle, dynamicStyles.text, { marginTop: 30, textAlign: isRTL ? 'left' : 'right' }]}>{t.overview}</Text>
                
                {isLoading ? (
                    <View style={{ padding: 30, alignItems: 'center' }}>
                        <ActivityIndicator size="large" color="#504DFF" />
                    </View>
                ) : (
                    <>
                        <View style={[styles.statsContainer, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                            <View style={[styles.statCard, dynamicStyles.card]}>
                                <Text style={styles.statNumber}>{stats.activeDrivers}</Text>
                                <Text style={[styles.statLabel, dynamicStyles.subText]}>{t.mActiveDrivers}</Text>
                            </View>
                            <View style={[styles.statCard, dynamicStyles.card]}>
                                <Text style={styles.statNumber}>{stats.totalManagers}</Text>
                                <Text style={[styles.statLabel, dynamicStyles.subText]}>{t.mManagers}</Text>
                            </View>
                            <View style={[styles.statCard, dynamicStyles.card]}>
                                <Text style={styles.statNumber}>{stats.todayOrders}</Text>
                                <Text style={[styles.statLabel, dynamicStyles.subText]}>{t.todayOrders}</Text>
                            </View>
                        </View>

                        {/* Additional Stats Row */}
                        <View style={[styles.statsContainer, { flexDirection: isRTL ? 'row' : 'row-reverse', marginTop: 15 }]}>
                            <View style={[styles.statCard, dynamicStyles.card]}>
                                <Text style={[styles.statNumber, { color: '#FF9800' }]}>{stats.pendingOrders}</Text>
                                <Text style={[styles.statLabel, dynamicStyles.subText]}>{isRTL ? 'قيد الانتظار' : 'Pending'}</Text>
                            </View>
                            <View style={[styles.statCard, dynamicStyles.card]}>
                                <Text style={[styles.statNumber, { color: '#4CAF50' }]}>{stats.completedOrders}</Text>
                                <Text style={[styles.statLabel, dynamicStyles.subText]}>{isRTL ? 'مكتمل' : 'Completed'}</Text>
                            </View>
                            <View style={[styles.statCard, dynamicStyles.card]}>
                                <Text style={[styles.statNumber, { color: '#2196F3' }]}>{stats.totalOrders}</Text>
                                <Text style={[styles.statLabel, dynamicStyles.subText]}>{isRTL ? 'إجمالي الطلبات' : 'Total Orders'}</Text>
                            </View>
                        </View>

                        {/* Revenue Card */}
                        <View style={[styles.revenueCard, dynamicStyles.card, { marginTop: 20 }]}>
                            <View style={{ flexDirection: isRTL ? 'row' : 'row-reverse', justifyContent: 'space-between', alignItems: 'center' }}>
                                <View style={{ alignItems: isRTL ? 'flex-start' : 'flex-end' }}>
                                    <Text style={[styles.revenueLabel, dynamicStyles.subText]}>{isRTL ? 'إيرادات اليوم' : "Today's Revenue"}</Text>
                                    <Text style={styles.revenueValue}>{stats.revenueToday} {isRTL ? 'جنيه' : 'EGP'}</Text>
                                </View>
                                <View style={[styles.iconContainer, { backgroundColor: '#4CAF5020' }]}>
                                    <Ionicons name="cash" size={32} color="#4CAF50" />
                                </View>
                            </View>
                        </View>
                    </>
                )}

            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        padding: 30,
        paddingTop: 50,
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
        marginBottom: 20,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#fff',
        textAlign: 'center',
    },
    headerSubtitle: {
        fontSize: 16,
        color: 'rgba(255,255,255,0.8)',
        textAlign: 'center',
        marginTop: 5,
    },
    grid: {
        padding: 20,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 15,
    },
    card: {
        borderRadius: 20,
        padding: 20,
        marginBottom: 15,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 3,
    },
    iconContainer: {
        width: 60,
        height: 60,
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
    },
    textContainer: {
        flex: 1,
    },
    cardTitle: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    cardSubtitle: {
        fontSize: 14,
        marginTop: 4,
    },
    statsContainer: {
        justifyContent: 'space-between',
    },
    statCard: {
        borderRadius: 15,
        padding: 15,
        alignItems: 'center',
        width: '30%',
        shadowColor: '#000',
        shadowOpacity: 0.03,
        shadowRadius: 5,
        elevation: 2,
    },
    statNumber: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#504DFF',
    },
    statLabel: {
        fontSize: 12,
        marginTop: 5,
    },
    revenueCard: {
        borderRadius: 20,
        padding: 20,
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 3,
    },
    revenueLabel: {
        fontSize: 14,
    },
    revenueValue: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#4CAF50',
        marginTop: 5,
    },
});
