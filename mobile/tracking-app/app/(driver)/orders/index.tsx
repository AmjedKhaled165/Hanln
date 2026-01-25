import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Alert, ActivityIndicator, RefreshControl } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import io, { Socket } from 'socket.io-client';
import { useTheme } from '../../../utils/theme';
import { useLanguage } from '../../../utils/i18n';
import { ordersApi } from '../../../utils/api';
import { SessionManager } from '../../../utils/session';
import { SOCKET_URL } from '../../../utils/config';


interface OrderItem {
    id: number;
    name_ar: string;
    name?: string;
    quantity: number;
    notes?: string;
    note?: string;
    unit_price?: number | null;
    price?: number | null;
}

interface Order {
    id: number;
    customer_name: string;
    customer_phone: string;
    delivery_address: string;
    delivery_fee: number;
    status: string;
    items: OrderItem[];
    created_at: string;
    total_amount?: number;
}

export default function CourierOrdersScreen() {
    const router = useRouter();
    const { colors, isDark } = useTheme();
    const { isRTL } = useLanguage();

    const [orders, setOrders] = useState<Order[]>([]);
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
    const [itemPrices, setItemPrices] = useState<{ [key: number]: string }>({});
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [validationError, setValidationError] = useState<string | null>(null);

    const dynamicStyles = {
        container: { backgroundColor: colors.background },
        text: { color: colors.text },
        subText: { color: colors.subText },
        card: { backgroundColor: colors.card },
        input: {
            backgroundColor: isDark ? '#2C2C2C' : '#f5f5f5',
            borderColor: colors.border,
            color: colors.text
        },
    };

    const socketRef = useRef<Socket | null>(null);

    const fetchOrders = async () => {
        try {
            const result = await ordersApi.getCourierOrders();
            if (result.success) {
                setOrders(result.data || []);
            }
        } catch (error) {
            console.error('Error fetching orders:', error);
        } finally {
            setIsLoading(false);
            setRefreshing(false);
        }
    };

    // Socket connection for real-time updates
    useEffect(() => {
        const setupSocket = async () => {
            const session = await SessionManager.getSession();
            if (!session?.userId) return;

            const socket = io(SOCKET_URL, {
                transports: ['websocket', 'polling'],
                reconnection: true,
                reconnectionAttempts: Infinity,
                reconnectionDelay: 1000,
            });

            socketRef.current = socket;

            socket.on('connect', () => {
                console.log('✅ Courier orders socket connected');
            });

            // Listen for order cancellation
            socket.on(`courier-${session.userId}`, (data: any) => {
                console.log('📦 Received courier notification:', data);
                if (data.action === 'order_cancelled' || data.action === 'order_removed' || data.action === 'order_deleted') {
                    // Remove the cancelled order from the list
                    setOrders(prev => prev.filter(order => order.id !== data.orderId));
                    // Close details if viewing cancelled order
                    setSelectedOrder(prev => prev?.id === data.orderId ? null : prev);
                    Alert.alert(
                        isRTL ? 'تنبيه' : 'Notice',
                        isRTL ? 'تم إلغاء طلب من قائمتك' : 'An order was cancelled from your list'
                    );
                } else if (data.action === 'new_assignment') {
                    // New order assigned, refresh the list
                    fetchOrders();
                }
            });

            socket.on('disconnect', () => {
                console.log('❌ Courier orders socket disconnected');
            });
        };

        setupSocket();

        return () => {
            if (socketRef.current) {
                socketRef.current.disconnect();
            }
        };
    }, []);

    useFocusEffect(
        useCallback(() => {
            fetchOrders();

            // Auto-refresh every 10 seconds
            const intervalId = setInterval(() => {
                fetchOrders();
            }, 10000);

            return () => clearInterval(intervalId);
        }, [])
    );

    const onRefresh = () => {
        setRefreshing(true);
        fetchOrders();
    };

    const openOrderDetails = (order: Order) => {
        setSelectedOrder(order);
        // Initialize prices from existing data
        const prices: { [key: number]: string } = {};
        order.items.forEach(item => {
            prices[item.id] = (item.unit_price || item.price)?.toString() || '';
        });
        setItemPrices(prices);
    };

    const updateItemPrice = (itemId: number, price: string) => {
        setItemPrices({ ...itemPrices, [itemId]: price });
    };

    // حساب مجموع المنتجات فقط (بدون التوصيل)
    const calculateSubtotal = () => {
        if (!selectedOrder) return 0;
        return selectedOrder.items.reduce((sum, item) => {
            const unitPrice = parseFloat(itemPrices[item.id] || '0') || 0;
            return sum + (unitPrice * item.quantity);
        }, 0);
    };

    // حساب الإجمالي الكلي (مع التوصيل)
    const calculateTotal = () => {
        const subtotal = calculateSubtotal();
        const deliveryFee = parseFloat(String(selectedOrder?.delivery_fee || 0)) || 0;
        return subtotal + deliveryFee;
    };

    // حساب إجمالي منتج واحد
    const calculateItemTotal = (itemId: number, quantity: number) => {
        const unitPrice = parseFloat(itemPrices[itemId] || '0') || 0;
        return unitPrice * quantity;
    };

    // استلام الطلب - تغيير الحالة من assigned إلى picked_up
    const handlePickupOrder = async () => {
        if (!selectedOrder) return;

        setIsSubmitting(true);
        try {
            console.log('📦 Picking up order:', selectedOrder.id);
            const result = await ordersApi.updateOrderStatus(selectedOrder.id, 'picked_up');
            console.log('📦 Pickup result:', result);

            if (result.success) {
                // Update the selected order status locally - show invoice immediately
                setSelectedOrder({ ...selectedOrder, status: 'picked_up' });
                fetchOrders();
            } else {
                console.error('❌ Pickup failed:', result.message);
            }
        } catch (error: any) {
            console.error('❌ Error picking up order:', error);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleCompleteOrder = async () => {
        if (!selectedOrder) return;

        console.log('🚀 Starting handleCompleteOrder...');
        console.log('📦 Selected order:', selectedOrder.id);
        console.log('💰 Item prices:', itemPrices);

        // Validate all prices filled
        const missingPrices = selectedOrder.items.some(item =>
            !itemPrices[item.id] || parseFloat(itemPrices[item.id]) <= 0
        );

        if (missingPrices) {
            console.log('❌ Missing prices detected');
            // Show validation error in-app (set a state for this)
            setValidationError(isRTL ? 'يرجى إدخال أسعار جميع المنتجات' : 'Please enter prices for all items');
            return;
        }

        setValidationError(null);
        setIsSubmitting(true);
        try {
            // Update item prices
            const items = selectedOrder.items.map(item => ({
                id: item.id,
                price: parseFloat(itemPrices[item.id])
            }));
            console.log('📝 Items to update:', items);

            const updateResult = await ordersApi.updateOrderItems(selectedOrder.id, items);
            console.log('📝 Update items result:', updateResult);

            // Complete the order
            const total = calculateTotal();
            console.log('💵 Total amount:', total);

            const result = await ordersApi.completeOrder(selectedOrder.id, total);
            console.log('✅ Complete order result:', result);

            if (result.success) {
                console.log('🎉 Order completed successfully!');
                // Go back to order list
                setSelectedOrder(null);
                fetchOrders();
            } else {
                console.log('❌ Order completion failed:', result);
            }
        } catch (error: any) {
            console.error('❌ Error completing order:', error);
        } finally {
            setIsSubmitting(false);
        }
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'pending':
                return { color: '#FF9800', text: isRTL ? 'جديد' : 'New', bgColor: '#FFF3E0' };
            case 'assigned':
                return { color: '#2196F3', text: isRTL ? 'مُسند إليك' : 'Assigned', bgColor: '#E3F2FD' };
            case 'picked_up':
                return { color: '#9C27B0', text: isRTL ? 'تم الاستلام' : 'Picked Up', bgColor: '#F3E5F5' };
            case 'in_progress':
                return { color: '#2196F3', text: isRTL ? 'قيد التوصيل' : 'In Progress', bgColor: '#E3F2FD' };
            case 'delivered':
            case 'completed':
                return { color: '#4CAF50', text: isRTL ? 'تم التسليم' : 'Completed', bgColor: '#E8F5E9' };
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

    // Order Details Modal
    if (selectedOrder) {
        const status = getStatusBadge(selectedOrder.status);
        return (
            <SafeAreaView style={[styles.container, dynamicStyles.container]}>
                {/* Header */}
                <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
                    <TouchableOpacity onPress={() => setSelectedOrder(null)} style={styles.backBtn}>
                        <Ionicons name={isRTL ? "arrow-forward" : "arrow-back"} size={24} color={colors.text} />
                    </TouchableOpacity>
                    <Text style={[styles.headerTitle, dynamicStyles.text]}>
                        {isRTL ? `طلب #${selectedOrder.id}` : `Order #${selectedOrder.id}`}
                    </Text>
                    <View style={[styles.statusBadge, { backgroundColor: status.bgColor }]}>
                        <Text style={{ color: status.color, fontWeight: 'bold', fontSize: 12 }}>{status.text}</Text>
                    </View>
                </View>

                <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                    {/* Customer Info */}
                    <View style={[styles.card, dynamicStyles.card]}>
                        <Text style={[styles.sectionTitle, dynamicStyles.text]}>
                            {isRTL ? 'بيانات العميل' : 'Customer Info'}
                        </Text>
                        <View style={[styles.infoRow, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                            <Ionicons name="person-outline" size={20} color="#504DFF" />
                            <Text style={[styles.infoText, dynamicStyles.text, { marginHorizontal: 10 }]}>
                                {selectedOrder.customer_name}
                            </Text>
                        </View>
                        <View style={[styles.infoRow, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                            <Ionicons name="call-outline" size={20} color="#504DFF" />
                            <Text style={[styles.infoText, dynamicStyles.text, { marginHorizontal: 10 }]}>
                                {selectedOrder.customer_phone}
                            </Text>
                        </View>
                        <View style={[styles.infoRow, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                            <Ionicons name="location-outline" size={20} color="#504DFF" />
                            <Text style={[styles.infoText, dynamicStyles.text, { marginHorizontal: 10, flex: 1 }]}>
                                {selectedOrder.delivery_address}
                            </Text>
                        </View>
                    </View>

                    {/* Pickup Button - Show only for pending/assigned orders */}
                    {['pending', 'assigned'].includes(selectedOrder.status) && (
                        <View style={[styles.card, dynamicStyles.card]}>
                            <View style={{ alignItems: 'center', paddingVertical: 20 }}>
                                <Ionicons name="cube-outline" size={60} color="#FF9800" />
                                <Text style={[styles.sectionTitle, dynamicStyles.text, { marginTop: 15, textAlign: 'center' }]}>
                                    {isRTL ? 'اضغط لاستلام الطلب' : 'Press to pickup order'}
                                </Text>
                                <Text style={[dynamicStyles.subText, { textAlign: 'center', marginTop: 5 }]}>
                                    {isRTL ? 'بعد الاستلام يمكنك إدخال أسعار المنتجات' : 'After pickup you can enter product prices'}
                                </Text>
                            </View>
                            <TouchableOpacity
                                style={[styles.pickupBtn, isSubmitting && styles.btnDisabled]}
                                onPress={handlePickupOrder}
                                disabled={isSubmitting}
                            >
                                {isSubmitting ? (
                                    <ActivityIndicator color="white" />
                                ) : (
                                    <>
                                        <Ionicons name="hand-left" size={24} color="white" style={{ marginHorizontal: 10 }} />
                                        <Text style={styles.pickupBtnText}>
                                            {isRTL ? 'استلام الطلب' : 'Pickup Order'}
                                        </Text>
                                    </>
                                )}
                            </TouchableOpacity>
                        </View>
                    )}

                    {/* Order Items - Invoice Style - Show only after pickup */}
                    {selectedOrder.status === 'picked_up' && (
                        <View style={[styles.card, dynamicStyles.card]}>
                            <View style={[styles.invoiceHeader, { borderBottomColor: colors.border }]}>
                                <Text style={[styles.sectionTitle, dynamicStyles.text]}>
                                    {isRTL ? '🧾 فاتورة الطلب' : '🧾 Order Invoice'}
                                </Text>
                            </View>

                            {/* Table Header */}
                            <View style={[styles.tableHeader, { backgroundColor: isDark ? '#333' : '#f0f0f0' }]}>
                                <Text style={[styles.tableHeaderText, { flex: 2, textAlign: isRTL ? 'right' : 'left' }]}>
                                    {isRTL ? 'المنتج' : 'Product'}
                                </Text>
                                <Text style={[styles.tableHeaderText, { flex: 1, textAlign: 'center' }]}>
                                    {isRTL ? 'الكمية' : 'Qty'}
                                </Text>
                                <Text style={[styles.tableHeaderText, { flex: 1, textAlign: 'center' }]}>
                                    {isRTL ? 'سعر الوحدة' : 'Unit Price'}
                                </Text>
                                <Text style={[styles.tableHeaderText, { flex: 1, textAlign: isRTL ? 'left' : 'right' }]}>
                                    {isRTL ? 'الإجمالي' : 'Total'}
                                </Text>
                            </View>

                            {/* Table Rows */}
                            {selectedOrder.items.map((item, index) => (
                                <View key={item.id} style={[styles.tableRow, { borderBottomColor: colors.border }]}>
                                    {/* Product Name */}
                                    <View style={{ flex: 2 }}>
                                        <Text style={[styles.productName, dynamicStyles.text, { textAlign: isRTL ? 'right' : 'left' }]}>
                                            {index + 1}. {item.name_ar || item.name}
                                        </Text>
                                        {(item.notes || item.note) && (
                                            <Text style={[styles.itemNote, dynamicStyles.subText, { textAlign: isRTL ? 'right' : 'left' }]}>
                                                ({item.notes || item.note})
                                            </Text>
                                        )}
                                    </View>

                                    {/* Quantity */}
                                    <View style={[styles.qtyBadge, { backgroundColor: isDark ? '#1E3A5F' : '#E3F2FD' }]}>
                                        <Text style={[styles.qtyText, { color: isDark ? '#90CAF9' : '#1565C0' }]}>
                                            {item.quantity}
                                        </Text>
                                    </View>

                                    {/* Unit Price Input */}
                                    <View style={{ flex: 1, alignItems: 'center' }}>
                                        <TextInput
                                            style={[styles.unitPriceInput, dynamicStyles.input]}
                                            placeholder="0"
                                            placeholderTextColor={colors.subText}
                                            value={itemPrices[item.id] || ''}
                                            onChangeText={(val) => updateItemPrice(item.id, val)}
                                            keyboardType="numeric"
                                            editable={['pending', 'assigned', 'picked_up'].includes(selectedOrder.status)}
                                        />
                                    </View>

                                    {/* Item Total (auto calculated) */}
                                    <Text style={[styles.itemTotalText, { flex: 1, textAlign: isRTL ? 'left' : 'right', color: '#504DFF', fontWeight: 'bold' }]}>
                                        {calculateItemTotal(item.id, item.quantity)} {isRTL ? 'ج' : ''}
                                    </Text>
                                </View>
                            ))}

                            {/* Invoice Footer */}
                            <View style={[styles.invoiceFooter, { borderTopColor: colors.border }]}>
                                {/* Subtotal */}
                                <View style={[styles.invoiceLine, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                                    <Text style={[styles.invoiceLineLabel, dynamicStyles.subText]}>
                                        {isRTL ? 'مجموع المنتجات:' : 'Subtotal:'}
                                    </Text>
                                    <Text style={[styles.invoiceLineValue, dynamicStyles.text]}>
                                        {calculateSubtotal()} {isRTL ? 'جنيه' : 'EGP'}
                                    </Text>
                                </View>

                                {/* Delivery Fee */}
                                <View style={[styles.invoiceLine, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                                    <Text style={[styles.invoiceLineLabel, dynamicStyles.subText]}>
                                        {isRTL ? 'رسوم التوصيل:' : 'Delivery Fee:'}
                                    </Text>
                                    <Text style={[styles.invoiceLineValue, dynamicStyles.text]}>
                                        {selectedOrder.delivery_fee} {isRTL ? 'جنيه' : 'EGP'}
                                    </Text>
                                </View>

                                {/* Divider */}
                                <View style={[styles.invoiceDivider, { backgroundColor: colors.border }]} />

                                {/* Grand Total */}
                                <View style={[styles.invoiceLine, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                                    <Text style={[styles.grandTotalLabel, dynamicStyles.text]}>
                                        {isRTL ? '💰 الإجمالي الكلي:' : '💰 Grand Total:'}
                                    </Text>
                                    <Text style={styles.grandTotalValue}>
                                        {calculateTotal()} {isRTL ? 'جنيه' : 'EGP'}
                                    </Text>
                                </View>
                            </View>
                        </View>
                    )}

                    {/* Validation Error Message */}
                    {validationError && (
                        <View style={styles.errorBanner}>
                            <Ionicons name="warning" size={20} color="#FF4444" />
                            <Text style={styles.errorText}>{validationError}</Text>
                        </View>
                    )}

                    {/* Complete Button - Only show after pickup */}
                    {selectedOrder.status === 'picked_up' && (
                        <TouchableOpacity
                            style={[styles.completeBtn, isSubmitting && styles.btnDisabled]}
                            onPress={handleCompleteOrder}
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? (
                                <ActivityIndicator color="white" />
                            ) : (
                                <>
                                    <Ionicons name="checkmark-circle" size={24} color="white" style={{ marginHorizontal: 10 }} />
                                    <Text style={styles.completeBtnText}>
                                        {isRTL ? 'تم التسليم' : 'Complete Delivery'}
                                    </Text>
                                </>
                            )}
                        </TouchableOpacity>
                    )}

                    {(selectedOrder.status === 'completed' || selectedOrder.status === 'delivered') && (
                        <View style={[styles.completedBanner, dynamicStyles.card]}>
                            <Ionicons name="checkmark-circle" size={40} color="#4CAF50" />
                            <Text style={{ color: '#4CAF50', fontSize: 18, fontWeight: 'bold', marginTop: 10 }}>
                                {isRTL ? 'تم تسليم الطلب بنجاح' : 'Order Completed Successfully'}
                            </Text>
                            <Text style={[dynamicStyles.subText, { marginTop: 5 }]}>
                                {isRTL ? 'الإجمالي: ' : 'Total: '}{selectedOrder.total_amount || calculateTotal()} {isRTL ? 'جنيه' : 'EGP'}
                            </Text>
                        </View>
                    )}

                    <View style={{ height: 40 }} />
                </ScrollView>
            </SafeAreaView>
        );
    }

    // Orders List
    return (
        <SafeAreaView style={[styles.container, dynamicStyles.container]}>
            {/* Header */}
            <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Ionicons name={isRTL ? "arrow-forward" : "arrow-back"} size={24} color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.headerTitle, dynamicStyles.text]}>
                    {isRTL ? 'طلباتي' : 'My Orders'}
                </Text>
                <View style={{ width: 40 }} />
            </View>

            {isLoading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#504DFF" />
                </View>
            ) : orders.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <Ionicons name="receipt-outline" size={80} color={colors.subText} />
                    <Text style={[styles.emptyText, dynamicStyles.subText]}>
                        {isRTL ? 'لا توجد طلبات حالياً' : 'No orders yet'}
                    </Text>
                </View>
            ) : (
                <ScrollView
                    style={styles.content}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                    }
                >
                    {orders.map(order => {
                        const status = getStatusBadge(order.status);
                        return (
                            <TouchableOpacity
                                key={order.id}
                                style={[styles.orderCard, dynamicStyles.card]}
                                onPress={() => openOrderDetails(order)}
                            >
                                <View style={[styles.orderHeader, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                                    <Text style={[styles.orderNumber, dynamicStyles.text]}>
                                        {isRTL ? `طلب #${order.id}` : `Order #${order.id}`}
                                    </Text>
                                    <View style={[styles.statusBadge, { backgroundColor: status.bgColor }]}>
                                        <Text style={{ color: status.color, fontWeight: 'bold', fontSize: 12 }}>{status.text}</Text>
                                    </View>
                                </View>

                                <View style={[styles.orderInfo, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                                    <Ionicons name="person-outline" size={16} color={colors.subText} />
                                    <Text style={[styles.orderInfoText, dynamicStyles.subText]}>
                                        {order.customer_name}
                                    </Text>
                                </View>

                                <View style={[styles.orderInfo, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                                    <Ionicons name="location-outline" size={16} color={colors.subText} />
                                    <Text style={[styles.orderInfoText, dynamicStyles.subText]} numberOfLines={1}>
                                        {order.delivery_address}
                                    </Text>
                                </View>

                                <View style={[styles.orderFooter, { borderTopColor: colors.border, flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                                    <Text style={[styles.orderDate, dynamicStyles.subText]}>
                                        {formatDate(order.created_at)}
                                    </Text>
                                    <Text style={[styles.itemCount, dynamicStyles.text]}>
                                        {order.items.length} {isRTL ? 'منتجات' : 'items'}
                                    </Text>
                                </View>
                            </TouchableOpacity>
                        );
                    })}
                    <View style={{ height: 20 }} />
                </ScrollView>
            )}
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
    orderHeader: { justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    orderNumber: { fontSize: 16, fontWeight: 'bold' },
    statusBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
    orderInfo: { alignItems: 'center', marginBottom: 8 },
    orderInfoText: { fontSize: 14, marginHorizontal: 8, flex: 1 },
    orderFooter: { borderTopWidth: 1, marginTop: 12, paddingTop: 12, justifyContent: 'space-between', alignItems: 'center' },
    orderDate: { fontSize: 12 },
    itemCount: { fontWeight: '600' },
    card: {
        borderRadius: 16,
        padding: 20,
        marginBottom: 15,
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 5,
        elevation: 2,
    },
    sectionTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 15 },
    infoRow: { alignItems: 'center', marginBottom: 10 },
    infoText: { fontSize: 15 },
    itemRow: { borderWidth: 1, borderRadius: 12, padding: 15, marginBottom: 12, borderStyle: 'dashed' },
    itemInfo: { justifyContent: 'space-between', alignItems: 'center' },
    itemName: { fontSize: 16, fontWeight: '600' },
    itemQty: { fontSize: 14 },
    itemNote: { fontSize: 13, fontStyle: 'italic', marginTop: 5 },
    priceRow: { alignItems: 'center', marginTop: 12 },
    priceLabel: { fontSize: 14 },
    priceInput: {
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 15,
        paddingVertical: 8,
        fontSize: 16,
        width: 100,
        textAlign: 'center',
        marginHorizontal: 10,
    },
    currency: { fontSize: 14, fontWeight: '600' },
    totalRow: { borderTopWidth: 1, paddingTop: 12, justifyContent: 'space-between', alignItems: 'center' },
    totalLabel: { fontSize: 14 },
    totalValue: { fontSize: 14, fontWeight: '600' },
    grandTotalRow: { marginTop: 12, justifyContent: 'space-between', alignItems: 'center' },
    grandTotalLabel: { fontSize: 18, fontWeight: 'bold' },
    grandTotalValue: { fontSize: 22, fontWeight: 'bold', color: '#504DFF' },
    completeBtn: {
        backgroundColor: '#4CAF50',
        borderRadius: 12,
        padding: 18,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 10,
    },
    pickupBtn: {
        backgroundColor: '#FF9800',
        borderRadius: 12,
        padding: 18,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 10,
    },
    pickupBtnText: { color: 'white', fontSize: 18, fontWeight: 'bold' },
    btnDisabled: { opacity: 0.7 },
    completeBtnText: { color: 'white', fontSize: 18, fontWeight: 'bold' },
    completedBanner: {
        alignItems: 'center',
        padding: 30,
        borderRadius: 16,
        borderWidth: 2,
        borderColor: '#4CAF50',
    },
    // Invoice Styles
    invoiceHeader: {
        borderBottomWidth: 2,
        paddingBottom: 10,
        marginBottom: 15
    },
    tableHeader: {
        flexDirection: 'row',
        paddingVertical: 10,
        paddingHorizontal: 8,
        borderRadius: 8,
        marginBottom: 5,
    },
    tableHeaderText: {
        fontSize: 12,
        fontWeight: 'bold',
        color: '#666'
    },
    tableRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderStyle: 'dashed',
    },
    productName: {
        fontSize: 14,
        fontWeight: '600'
    },
    qtyBadge: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    qtyText: {
        fontSize: 16,
        fontWeight: 'bold',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 8,
        overflow: 'hidden',
    },
    unitPriceInput: {
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 8,
        paddingVertical: 6,
        fontSize: 14,
        width: 60,
        textAlign: 'center',
    },
    itemTotalText: {
        fontSize: 14
    },
    invoiceFooter: {
        borderTopWidth: 2,
        marginTop: 15,
        paddingTop: 15
    },
    invoiceLine: {
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    invoiceLineLabel: {
        fontSize: 14
    },
    invoiceLineValue: {
        fontSize: 14,
        fontWeight: '600'
    },
    invoiceDivider: {
        height: 2,
        marginVertical: 10
    },
    errorBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFEBEE',
        padding: 12,
        borderRadius: 8,
        marginHorizontal: 15,
        marginBottom: 10,
    },
    errorText: {
        color: '#FF4444',
        marginLeft: 10,
        fontSize: 14,
        fontWeight: '500',
    },
});
