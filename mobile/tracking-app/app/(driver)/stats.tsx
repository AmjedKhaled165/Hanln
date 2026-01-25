import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, Text, ScrollView, RefreshControl, ActivityIndicator, Alert, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { BarChart } from 'react-native-chart-kit';
import { useTheme } from '../../utils/theme';
import { useLanguage } from '../../utils/i18n';
import StatsCard from '../../components/StatsCard';
import { getAuthToken } from '../../utils/api';
import { API_BASE_URL } from '../../utils/config';

const screenWidth = Dimensions.get('window').width - 40; // Account for padding


interface ChartDataPoint {
    date: string;
    orders: number;
    earnings: number;
}

// Define stats interface based on backend response
interface DriverStats {
    total_orders: number;
    delivered: number;
    cancelled: number;
    total_earnings: number;
    chartData?: ChartDataPoint[];
}

export default function MyStatsScreen() {
    const router = useRouter();
    const { colors, isDark } = useTheme();
    const { t, isRTL } = useLanguage();

    // State
    const [stats, setStats] = useState<DriverStats | null>(null);
    const [period, setPeriod] = useState<'today' | 'week' | 'month'>('week'); // Default to week for better chart viz
    const [metric, setMetric] = useState<'orders' | 'earnings'>('orders'); // Toggle between orders and earnings
    const [isLoading, setIsLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [selectedPoint, setSelectedPoint] = useState<ChartDataPoint | null>(null);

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
                {isLoading ? (
                    <ActivityIndicator size="large" color={colors.tint} style={{ marginTop: 50 }} />
                ) : stats ? (
                    <View style={styles.statsGrid}>
                        {/* Chart Section - Prominent & Interactive */}
                        <View style={[styles.chartCard, { backgroundColor: '#121212' }]}>
                            <View style={[styles.chartHeader, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                                <View>
                                    <Text style={[styles.chartTitle, { color: 'white', textAlign: isRTL ? 'right' : 'left' }]}>
                                        {metric === 'orders' ? (isRTL ? 'معدل الطلبات' : 'Orders Trend') : (isRTL ? 'معدل الأرباح' : 'Earnings Trend')}
                                    </Text>
                                    <Text style={[styles.chartSubtitle, { color: '#888', textAlign: isRTL ? 'right' : 'left' }]}>
                                        {metric === 'orders'
                                            ? `${stats.total_orders} ${isRTL ? 'طلب' : 'Orders'}`
                                            : `${parseFloat(stats.total_earnings.toString()).toFixed(2)} ${isRTL ? 'ج.م' : 'EGP'}`}
                                    </Text>
                                </View>
                                <View style={[styles.metricBadge, { backgroundColor: metric === 'orders' ? 'rgba(255, 152, 0, 0.2)' : 'rgba(76, 175, 80, 0.2)' }]}>
                                    <Ionicons
                                        name={metric === 'orders' ? "bicycle" : "cash"}
                                        size={20}
                                        color={metric === 'orders' ? '#FF9800' : '#4CAF50'}
                                    />
                                </View>
                            </View>

                            {stats.chartData && stats.chartData.length > 0 ? (
                                <View style={{ alignItems: 'center' }}>
                                    <BarChart
                                        data={{
                                            labels: stats.chartData.map(d => {
                                                const date = new Date(d.date);
                                                return isRTL ? `${date.getDate()}/${date.getMonth() + 1}` : `${date.getDate()}`;
                                            }),
                                            datasets: [{
                                                data: stats.chartData.map(d => metric === 'orders' ? d.orders : d.earnings)
                                            }]
                                        }}
                                        width={screenWidth - 40}
                                        height={220}
                                        yAxisLabel={metric === 'earnings' ? '' : ''}
                                        yAxisSuffix={metric === 'earnings' ? '' : ''} // Removed currency symbol to save space
                                        chartConfig={{
                                            backgroundColor: '#121212',
                                            backgroundGradientFrom: '#121212',
                                            backgroundGradientTo: '#121212',
                                            decimalPlaces: metric === 'orders' ? 0 : 1,
                                            color: (opacity = 1) => metric === 'orders'
                                                ? `rgba(255, 152, 0, ${opacity})`
                                                : `rgba(76, 175, 80, ${opacity})`,
                                            labelColor: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
                                            style: { borderRadius: 16 },
                                            propsForBackgroundLines: { stroke: '#333', strokeDasharray: "3" }, // Dotted lines
                                            barPercentage: 0.6,
                                            fillShadowGradient: metric === 'orders' ? '#FF9800' : '#4CAF50',
                                            fillShadowGradientOpacity: 0.6,
                                        }}
                                        style={styles.chart}
                                        showBarTops={false} // Clean look
                                        fromZero={true}
                                        withInnerLines={true}
                                        showValuesOnTopOfBars={true} // Show values directly
                                    />
                                </View>
                            ) : (
                                <View style={styles.noChartData}>
                                    <Text style={{ color: '#888' }}>{isRTL ? 'لا توجد بيانات للرسم البياني' : 'No chart data'}</Text>
                                </View>
                            )}

                            {/* Chart Controls */}
                            <View style={styles.controlsContainer}>
                                {/* Metric Selector */}
                                <View style={styles.segmentedControl}>
                                    <TouchableOpacity
                                        style={[styles.segmentBtn, metric === 'orders' && styles.segmentBtnActive]}
                                        onPress={() => setMetric('orders')}
                                    >
                                        <Text style={[styles.segmentText, metric === 'orders' && styles.segmentTextActive]}>
                                            {isRTL ? 'الطلبات' : 'Orders'}
                                        </Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.segmentBtn, metric === 'earnings' && styles.segmentBtnActive]}
                                        onPress={() => setMetric('earnings')}
                                    >
                                        <Text style={[styles.segmentText, metric === 'earnings' && styles.segmentTextActive]}>
                                            {isRTL ? 'الأرباح' : 'Earnings'}
                                        </Text>
                                    </TouchableOpacity>
                                </View>

                                {/* Period Selector */}
                                <View style={[styles.dateFilterRow, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                                    {periods.map((p) => (
                                        <TouchableOpacity
                                            key={p.key}
                                            style={[
                                                styles.filterChip,
                                                period === p.key ? styles.filterChipActive : styles.filterChipInactive
                                            ]}
                                            onPress={() => setPeriod(p.key as any)}
                                        >
                                            <Text style={[
                                                styles.filterText,
                                                period === p.key ? styles.filterTextActive : styles.filterTextInactive
                                            ]}>
                                                {p.label}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>
                        </View>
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
                            customIcon={require('../../assets/images/delivery_motorcycle.png')}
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
        marginBottom: 30, // Space for bottom scroll
    },
    noteContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 10,
        padding: 12,
        backgroundColor: 'rgba(0,0,0,0.03)',
        borderRadius: 8,
        gap: 8,
    },
    noteText: {
        fontSize: 12,
        flex: 1,
        lineHeight: 18,
    },
    chartCard: {
        borderRadius: 20,
        padding: 20,
        marginBottom: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 6,
    },
    chartHeader: {
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 15,
    },
    chartTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    chartSubtitle: {
        fontSize: 14,
        fontWeight: '600',
    },
    metricBadge: {
        padding: 10,
        borderRadius: 12,
    },
    chart: {
        borderRadius: 16,
        marginVertical: 8,
        paddingRight: 0,
    },
    noChartData: {
        height: 200,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#333',
        borderRadius: 16,
        borderStyle: 'dashed',
    },
    controlsContainer: {
        marginTop: 20,
        gap: 15,
    },
    segmentedControl: {
        flexDirection: 'row',
        backgroundColor: '#2C2C2C',
        borderRadius: 12,
        padding: 4,
    },
    segmentBtn: {
        flex: 1,
        paddingVertical: 10,
        alignItems: 'center',
        borderRadius: 8,
    },
    segmentBtnActive: {
        backgroundColor: '#504DFF',
    },
    segmentText: {
        color: '#888',
        fontWeight: '600',
        fontSize: 14,
    },
    segmentTextActive: {
        color: 'white',
        fontWeight: 'bold',
    },
    dateFilterRow: {
        justifyContent: 'center',
        gap: 8,
        flexWrap: 'wrap',
    },
    filterChip: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#333',
        backgroundColor: '#1E1E1E',
    },
    filterChipActive: {
        backgroundColor: 'rgba(80, 77, 255, 0.15)',
        borderColor: '#504DFF',
    },
    filterChipInactive: {
        backgroundColor: '#1E1E1E',
    },
    filterText: {
        fontSize: 12,
        fontWeight: '600',
    },
    filterTextActive: {
        color: '#504DFF',
    },
    filterTextInactive: {
        color: '#888',
    },
});
