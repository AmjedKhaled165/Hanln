import React, { useState } from 'react';
import { View, Text, StyleSheet, Dimensions, ScrollView, TouchableOpacity } from 'react-native';
import { LineChart, BarChart } from 'react-native-chart-kit';
import { useTheme } from '../utils/theme';
import { useLanguage } from '../utils/i18n';
import { Ionicons } from '@expo/vector-icons';

interface Props {
    driverId: string;
    driverName: string;
    history: any[];
}

export default function DriverAnalytics({ driverId, driverName, history }: Props) {
    const { colors, isDark } = useTheme();
    const { t, isRTL } = useLanguage();
    const [timeframe, setTimeframe] = useState<'day' | 'week' | 'month'>('week');

    // Filter History for this driver
    const driverHistory = history.filter(h => h.driverId === driverId);

    // --- Calculation Logic ---
    const calculateStats = () => {
        let totalFees = 0;
        let totalOrders = 0;

        // Mocking Data for Charts based on "zero" request but showing structure
        // In a real app, calculate from 'driverHistory' dates
        const chartData = {
            labels: ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"],
            datasets: [{ data: [0, 0, 0, 0, 0, 0, 0] }] // Initial Zero Data
        };

        if (driverHistory.length > 0) {
            // Logic to populate chartData would go here
            driverHistory.forEach(order => {
                totalFees += order.deliveryFee || 0;
                totalOrders += 1;
            });
        }

        return { totalFees, totalOrders, chartData };
    };

    const { totalFees, totalOrders, chartData } = calculateStats();

    const screenWidth = Dimensions.get('window').width;

    const dynamicStyles = {
        card: { backgroundColor: colors.card, borderColor: colors.border },
        text: { color: colors.text },
        subText: { color: colors.subText },
        chartConfig: {
            backgroundGradientFrom: isDark ? "#1E2923" : "#ffffff",
            backgroundGradientTo: isDark ? "#08130D" : "#ffffff",
            color: (opacity = 1) => `rgba(${isDark ? '255, 255, 255' : '63, 81, 181'}, ${opacity})`,
            labelColor: (opacity = 1) => `rgba(${isDark ? '255, 255, 255' : '0, 0, 0'}, ${opacity})`,
        }
    };

    return (
        <ScrollView style={styles.container}>

            {/* Title Section */}
            <View style={[styles.section, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
                <Text style={[styles.title, dynamicStyles.text]}>{isRTL ? 'تقرير الأداء المالي' : 'Financial Performance'}</Text>
                <Text style={[styles.subtitle, dynamicStyles.subText]}>{driverName}</Text>
            </View>

            {/* Summary Cards */}
            <View style={[styles.summaryRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                <View style={[styles.summaryCard, dynamicStyles.card]}>
                    <Text style={[styles.summaryLabel, dynamicStyles.subText]}>{isRTL ? 'إجمالي الدخل (توصيل)' : 'Total Delivery Income'}</Text>
                    <Text style={[styles.summaryValue, { color: '#4CAF50' }]}>{totalFees} {isRTL ? 'ج.م' : 'EGP'}</Text>
                </View>
                <View style={[styles.summaryCard, dynamicStyles.card]}>
                    <Text style={[styles.summaryLabel, dynamicStyles.subText]}>{isRTL ? 'إجمالي الطلبات' : 'Total Orders'}</Text>
                    <Text style={[styles.summaryValue, dynamicStyles.text]}>{totalOrders}</Text>
                </View>
            </View>

            {/* Chart Section */}
            <View style={[styles.chartContainer, dynamicStyles.card]}>
                <View style={[styles.chartHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                    <Text style={[styles.sectionTitle, dynamicStyles.text]}>{isRTL ? 'النشاط الأسبوعي' : 'Weekly Activity'}</Text>
                </View>

                <LineChart
                    data={chartData}
                    width={screenWidth - 40}
                    height={220}
                    chartConfig={dynamicStyles.chartConfig}
                    bezier
                    style={styles.chart}
                />
            </View>

            {/* Detailed History List */}
            <View style={styles.historyContainer}>
                <Text style={[styles.sectionTitle, dynamicStyles.text, { textAlign: isRTL ? 'left' : 'left', alignSelf: isRTL ? 'flex-end' : 'flex-start', marginVertical: 10 }]}>
                    {isRTL ? 'سجل الطلبات' : 'Order History'}
                </Text>

                {driverHistory.length === 0 ? (
                    <View style={[styles.emptyState, dynamicStyles.card]}>
                        <Ionicons name="document-text-outline" size={50} color={colors.subText} />
                        <Text style={[styles.emptyText, dynamicStyles.subText]}>{isRTL ? 'لا توجد طلبات سابقة' : 'No order history available'}</Text>
                    </View>
                ) : (
                    driverHistory.map((order, index) => (
                        <View key={index} style={[styles.historyItem, dynamicStyles.card, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                            <View style={{ flex: 1 }}>
                                <Text style={[styles.orderId, dynamicStyles.text]}>#{order.id}</Text>
                                <Text style={[styles.orderDate, dynamicStyles.subText]}>{order.date}</Text>
                            </View>
                            <View style={{ alignItems: isRTL ? 'flex-start' : 'flex-end' }}>
                                <Text style={[styles.orderFee, { color: '#4CAF50' }]}>+ {order.deliveryFee} {isRTL ? 'ج.م' : 'EGP'}</Text>
                                <Text style={[styles.itemCount, dynamicStyles.subText]}>{order.items?.length || 0} {isRTL ? 'أصناف' : 'Items'}</Text>
                            </View>
                        </View>
                    ))
                )}
            </View>

            <View style={{ height: 50 }} />
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    section: { marginBottom: 20 },
    title: { fontSize: 22, fontWeight: 'bold' },
    subtitle: { fontSize: 16 },
    summaryRow: { justifyContent: 'space-between', marginBottom: 20 },
    summaryCard: { flex: 0.48, padding: 15, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
    summaryLabel: { fontSize: 12, marginBottom: 5, textAlign: 'center' },
    summaryValue: { fontSize: 20, fontWeight: 'bold' },
    chartContainer: { padding: 10, borderRadius: 16, borderWidth: 1, marginBottom: 20, alignItems: 'center' },
    chartHeader: { width: '100%', marginBottom: 10, justifyContent: 'space-between', paddingHorizontal: 10 },
    sectionTitle: { fontSize: 18, fontWeight: 'bold' },
    chart: { borderRadius: 16, marginVertical: 8 },
    historyContainer: {},
    historyItem: { padding: 15, borderRadius: 12, borderWidth: 1, marginBottom: 10, alignItems: 'center' },
    orderId: { fontWeight: 'bold', fontSize: 16 },
    orderDate: { fontSize: 12 },
    orderFee: { fontWeight: 'bold', fontSize: 16 },
    itemCount: { fontSize: 12 },
    emptyState: { padding: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderStyle: 'dashed' },
    emptyText: { marginTop: 10 },
});
