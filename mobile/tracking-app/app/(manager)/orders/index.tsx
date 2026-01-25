import React, { useState, useCallback, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, ActivityIndicator, RefreshControl } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import io, { Socket } from 'socket.io-client';
import { useTheme } from '../../../utils/theme';
import { useLanguage } from '../../../utils/i18n';
import { ordersApi, usersApi } from '../../../utils/api';
import { SOCKET_URL } from '../../../utils/config';
import ConfirmModal from '../../../components/ConfirmModal';


interface Order {
    id: number;
    order_number: string;
    customer_name: string;
    customer_phone: string;
    delivery_address: string;
    delivery_fee: number;
    subtotal: number;
    total: number;
    status: string;
    courier_id: number;
    courier_name?: string;
    items: any[];
    created_at: string;
}

export default function ManagerOrdersScreen() {
    const router = useRouter();
    const { colors, isDark } = useTheme();
    const { isRTL } = useLanguage();

    const [orders, setOrders] = useState<Order[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [filter, setFilter] = useState<string>('all');
    const [cancelModalVisible, setCancelModalVisible] = useState(false);
    const [orderToCancel, setOrderToCancel] = useState<number | null>(null);

    const dynamicStyles = {
        container: { backgroundColor: colors.background },
        text: { color: colors.text },
        subText: { color: colors.subText },
        card: { backgroundColor: colors.card },
    };

    const fetchOrders = async () => {
        try {
            console.log('📦 Fetching orders...');
            const result = await ordersApi.getOrders();
            console.log('📦 Orders result:', JSON.stringify(result, null, 2));
            if (result.success) {
                setOrders(result.data || []);
            } else {
                console.error('📦 Orders fetch failed:', result);
            }
        } catch (error) {
            console.error('📦 Error fetching orders:', error);
        } finally {
            setIsLoading(false);
            setRefreshing(false);
        }
    };

    const socketRef = useRef<Socket | null>(null);

    // Socket connection for real-time updates from couriers
    useEffect(() => {
        const socket = io(SOCKET_URL, {
            transports: ['websocket', 'polling'],
            reconnection: true,
            reconnectionAttempts: Infinity,
            reconnectionDelay: 1000,
        });

        socketRef.current = socket;

        socket.on('connect', () => {
            console.log('✅ Manager orders socket connected');
        });

        // Listen for order price updates
        socket.on('order-prices-updated', (data: any) => {
            console.log('💰 Order prices updated:', data);
            setOrders(prev => prev.map(order =>
                order.id === data.orderId
                    ? { ...order, subtotal: data.subtotal, total: data.total }
                    : order
            ));
        });

        // Listen for order completion
        socket.on('order-completed', (data: any) => {
            console.log('✅ Order completed event received:', data);
            setOrders(prev => prev.map(order =>
                order.id === data.orderId
                    ? { ...order, status: 'delivered', total: data.total }
                    : order
            ));
            // Show alert notification
            setTimeout(() => {
                Alert.alert(
                    isRTL ? '🎉 تم التسليم' : '🎉 Delivered',
                    isRTL ? `تم تسليم الطلب #${data.orderId} بواسطة المندوب بنجاح!\n💰 الإجمالي: ${data.total} جنيه`
                        : `Order #${data.orderId} delivered by courier!\n💰 Total: ${data.total}`,
                    [{ text: isRTL ? 'حسناً' : 'OK' }]
                );
            }, 100);
        });

        // Listen for order pickup (courier started delivery)
        socket.on('order-picked-up', (data: any) => {
            console.log('📦 Order picked up:', data);
            setOrders(prev => prev.map(order =>
                order.id === data.orderId
                    ? { ...order, status: 'picked_up' }
                    : order
            ));
            // Show alert notification
            setTimeout(() => {
                Alert.alert(
                    isRTL ? '🚚 جاري التوصيل' : '🚚 In Delivery',
                    isRTL ? `المندوب استلم الطلب #${data.orderId} وفي الطريق للتوصيل`
                        : `Courier picked up order #${data.orderId} and is on the way`,
                    [{ text: isRTL ? 'حسناً' : 'OK' }]
                );
            }, 100);
        });

        // Listen for new orders
        socket.on('new-order', (data: any) => {
            console.log('📦 New order:', data);
            fetchOrders(); // Refresh the list
        });

        socket.on('disconnect', () => {
            console.log('❌ Manager orders socket disconnected');
        });

        return () => {
            if (socketRef.current) {
                socketRef.current.disconnect();
            }
        };
    }, []);

    useFocusEffect(
        useCallback(() => {
            fetchOrders();
        }, [])
    );

    const onRefresh = () => {
        setRefreshing(true);
        fetchOrders();
    };

    const handleCancelOrder = (orderId: number) => {
        setOrderToCancel(orderId);
        setCancelModalVisible(true);
    };

    const confirmCancelOrder = async () => {
        if (!orderToCancel) return;

        try {
            console.log('🚫 Cancelling order:', orderToCancel);
            const result = await ordersApi.deleteOrder(orderToCancel);
            console.log('🚫 Cancel result:', result);
            if (result.success) {
                fetchOrders();
            }
        } catch (error: any) {
            console.error('🚫 Cancel error:', error);
        } finally {
            setCancelModalVisible(false);
            setOrderToCancel(null);
        }
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'pending':
                return { color: '#FF9800', text: isRTL ? 'جديد' : 'New', bgColor: '#FFF3E0' };
            case 'assigned':
                return { color: '#2196F3', text: isRTL ? 'مُسند' : 'Assigned', bgColor: '#E3F2FD' };
            case 'picked_up':
                return { color: '#9C27B0', text: isRTL ? 'تم الاستلام' : 'Picked Up', bgColor: '#F3E5F5' };
            case 'in_progress':
                return { color: '#2196F3', text: isRTL ? 'قيد التوصيل' : 'In Progress', bgColor: '#E3F2FD' };
            case 'delivered':
            case 'completed':
                return { color: '#4CAF50', text: isRTL ? 'مكتمل' : 'Completed', bgColor: '#E8F5E9' };
            case 'cancelled':
                return { color: '#F44336', text: isRTL ? 'ملغي' : 'Cancelled', bgColor: '#FFEBEE' };
            default:
                return { color: '#9E9E9E', text: status, bgColor: '#F5F5F5' };
        }
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('ar-EG', {
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const filteredOrders = orders.filter(order => {
        if (filter === 'all') return true;
        if (filter === 'completed') return order.status === 'completed' || order.status === 'delivered';
        if (filter === 'in_progress') return order.status === 'in_progress' || order.status === 'picked_up' || order.status === 'assigned';
        return order.status === filter;
    });

    const filters = [
        { key: 'all', label: isRTL ? 'الكل' : 'All' },
        { key: 'pending', label: isRTL ? 'جديد' : 'New' },
        { key: 'in_progress', label: isRTL ? 'قيد التوصيل' : 'In Progress' },
        { key: 'completed', label: isRTL ? 'مكتمل' : 'Completed' },
        { key: 'cancelled', label: isRTL ? 'ملغي' : 'Cancelled' },
    ];

    return (
        <SafeAreaView style={[styles.container, dynamicStyles.container]}>
            {/* Header */}
            <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Ionicons name={isRTL ? "arrow-forward" : "arrow-back"} size={24} color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.headerTitle, dynamicStyles.text]}>
                    {isRTL ? 'إدارة الطلبات' : 'Manage Orders'}
                </Text>
                <View style={{ width: 40 }} />
            </View>

            {/* Filters */}
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.filtersContainer}
                contentContainerStyle={styles.filtersContent}
            >
                {filters.map(f => (
                    <TouchableOpacity
                        key={f.key}
                        style={[
                            styles.filterBtn,
                            { backgroundColor: filter === f.key ? '#504DFF' : (isDark ? '#333' : '#f0f0f0') }
                        ]}
                        onPress={() => setFilter(f.key)}
                    >
                        <Text style={{ color: filter === f.key ? 'white' : colors.text, fontWeight: '600' }}>
                            {f.label}
                        </Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>

            {isLoading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#504DFF" />
                </View>
            ) : filteredOrders.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <Ionicons name="receipt-outline" size={80} color={colors.subText} />
                    <Text style={[styles.emptyText, dynamicStyles.subText]}>
                        {isRTL ? 'لا توجد طلبات' : 'No orders'}
                    </Text>
                </View>
            ) : (
                <ScrollView
                    style={styles.content}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                >
                    {filteredOrders.map(order => {
                        const status = getStatusBadge(order.status);
                        return (
                            <View key={order.id} style={[styles.orderCard, dynamicStyles.card]}>
                                {/* Order Header */}
                                <View style={[styles.orderHeader, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                                    <View>
                                        <Text style={[styles.orderNumber, dynamicStyles.text]}>
                                            {isRTL ? `طلب #${order.id}` : `Order #${order.id}`}
                                        </Text>
                                        <Text style={[styles.orderDate, dynamicStyles.subText]}>
                                            {formatDate(order.created_at)}
                                        </Text>
                                    </View>
                                    <View style={[styles.statusBadge, { backgroundColor: status.bgColor }]}>
                                        <Text style={{ color: status.color, fontWeight: 'bold', fontSize: 12 }}>
                                            {status.text}
                                        </Text>
                                    </View>
                                </View>

                                {/* Customer Info */}
                                <View style={[styles.infoSection, { borderColor: colors.border }]}>
                                    <View style={[styles.infoRow, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                                        <Ionicons name="person" size={20} color="#504DFF" />
                                        <Text style={[styles.infoText, dynamicStyles.text]}>{order.customer_name}</Text>
                                    </View>
                                    <View style={[styles.infoRow, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                                        <Ionicons name="call" size={20} color="#504DFF" />
                                        <Text style={[styles.infoText, dynamicStyles.text]}>{order.customer_phone}</Text>
                                    </View>
                                    <View style={[styles.infoRow, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                                        <Ionicons name="location" size={20} color="#504DFF" />
                                        <Text style={[styles.infoText, dynamicStyles.subText]} numberOfLines={2}>
                                            {order.delivery_address}
                                        </Text>
                                    </View>
                                    <View style={[styles.infoRow, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                                        <Ionicons name="bicycle" size={20} color="#FF9800" />
                                        <Text style={[styles.infoText, { color: '#FF9800', fontWeight: '600' }]}>
                                            {order.courier_name || (isRTL ? 'غير محدد' : 'Not assigned')}
                                        </Text>
                                    </View>
                                </View>

                                {/* Order Summary */}
                                <View style={[styles.summaryRow, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                                    <Text style={dynamicStyles.subText}>
                                        {order.items?.length || 0} {isRTL ? 'منتجات' : 'items'}
                                    </Text>
                                    <Text style={[styles.totalText, dynamicStyles.text]}>
                                        {parseFloat(String(order.total || 0)).toFixed(0)} {isRTL ? 'جنيه' : 'EGP'}
                                    </Text>
                                </View>

                                {/* Action Buttons */}
                                <View style={[styles.actionsRow, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                                    {/* Edit Button */}
                                    <TouchableOpacity
                                        style={[styles.actionBtn, styles.editBtn]}
                                        onPress={() => router.push({
                                            pathname: '/(manager)/orders/edit',
                                            params: { orderId: order.id }
                                        })}
                                    >
                                        <Ionicons name="create-outline" size={18} color="white" />
                                        <Text style={styles.actionBtnText}>{isRTL ? 'تعديل' : 'Edit'}</Text>
                                    </TouchableOpacity>

                                    {/* Cancel Button (only for non-completed/cancelled) */}
                                    {order.status !== 'completed' && order.status !== 'cancelled' && (
                                        <TouchableOpacity
                                            style={[styles.actionBtn, styles.cancelBtn]}
                                            onPress={() => handleCancelOrder(order.id)}
                                        >
                                            <Ionicons name="close-circle-outline" size={18} color="white" />
                                            <Text style={styles.actionBtnText}>{isRTL ? 'إلغاء' : 'Cancel'}</Text>
                                        </TouchableOpacity>
                                    )}
                                </View>
                            </View>
                        );
                    })}
                    <View style={{ height: 20 }} />
                </ScrollView>
            )}

            {/* Cancel Confirmation Modal */}
            <ConfirmModal
                visible={cancelModalVisible}
                title={isRTL ? 'إلغاء الطلب' : 'Cancel Order'}
                message={isRTL ? 'هل أنت متأكد من إلغاء هذا الطلب؟' : 'Are you sure you want to cancel this order?'}
                confirmText={isRTL ? 'نعم، إلغاء' : 'Yes, Cancel'}
                cancelText={isRTL ? 'لا' : 'No'}
                onConfirm={confirmCancelOrder}
                onCancel={() => { setCancelModalVisible(false); setOrderToCancel(null); }}
                isDestructive
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 15,
        paddingVertical: 15,
        borderBottomWidth: 1,
    },
    backBtn: { padding: 5 },
    headerTitle: { fontSize: 18, fontWeight: 'bold' },
    filtersContainer: { maxHeight: 50 },
    filtersContent: { paddingHorizontal: 15, paddingVertical: 10 },
    filterBtn: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        marginRight: 10,
    },
    content: { flex: 1, padding: 15 },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    emptyText: { fontSize: 18, marginTop: 20 },
    orderCard: {
        borderRadius: 16,
        padding: 18,
        marginBottom: 15,
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 5,
        elevation: 2,
    },
    orderHeader: { justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
    orderNumber: { fontSize: 16, fontWeight: 'bold' },
    orderDate: { fontSize: 12, marginTop: 2 },
    statusBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
    infoSection: { borderTopWidth: 1, borderBottomWidth: 1, paddingVertical: 12, marginBottom: 12, gap: 8 },
    infoRow: { alignItems: 'center', marginBottom: 2 },
    infoText: { fontSize: 15, marginHorizontal: 12, flex: 1 },
    summaryRow: { justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    totalText: { fontSize: 18, fontWeight: 'bold' },
    actionsRow: { justifyContent: 'flex-start', gap: 8 },
    actionBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 8,
    },
    actionBtnText: { color: 'white', fontWeight: '600', marginLeft: 5 },
    editBtn: { backgroundColor: '#504DFF' },
    cancelBtn: { backgroundColor: '#FF9800' },
    deleteBtn: { backgroundColor: '#F44336', paddingHorizontal: 10 },
});
