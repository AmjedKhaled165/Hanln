import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, ScrollView, TextInput, TouchableOpacity, Platform, Alert, KeyboardAvoidingView } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import * as Linking from 'expo-linking';
import * as TaskManager from 'expo-task-manager';
import io from 'socket.io-client';
import TrackingMap from '../../../components/TrackingMap';
import { useTheme } from '../../../utils/theme';
import { useLanguage } from '../../../utils/i18n';
import { ordersApi } from '../../../utils/api';
import { SessionManager } from '../../../utils/session';

import { SOCKET_URL } from '../../../utils/config';

// --- Tracking Logic Setup ---
const LOCATION_TASK_NAME = 'background-location-task';
const socket = io(SOCKET_URL, {
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
});


// Native Background Task
if (Platform.OS !== 'web') {
    TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }) => {
        if (error) return;
        if (data) {
            // @ts-ignore
            const { locations } = data;
            const location = locations[0];
            if (location) {
                socket.emit('sendLocation', {
                    orderId: 'order-123',
                    latitude: location.coords.latitude,
                    longitude: location.coords.longitude,
                    heading: location.coords.heading,
                });
            }
        }
    });
}

interface OrderItem { id: string; name: string; quantity: string; price: string; }

export default function OrderDetailScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { colors, isDark } = useTheme();
    const { t, isRTL } = useLanguage();

    const [location, setLocation] = useState<{ latitude: number; longitude: number; heading?: number } | null>(null);
    const [isConnected, setIsConnected] = useState(false);
    const [items, setItems] = useState<OrderItem[]>([{ id: '1', name: '', quantity: '1', price: '' }]);
    const [deliveryFee, setDeliveryFee] = useState('50');

    const [order, setOrder] = useState<any>(null);
    const [customer, setCustomer] = useState({ name: "", phone: "", address: "" });
    const [driverInfo, setDriverInfo] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        loadOrderDetails();
    }, [id]);

    const loadOrderDetails = async () => {
        try {
            setIsLoading(true);
            const [orderRes, session] = await Promise.all([
                ordersApi.getOrderById(Number(id)),
                SessionManager.getSession()
            ]);

            if (orderRes.success) {
                const o = orderRes.data;
                setOrder(o);
                setCustomer({
                    name: o.customer_name,
                    phone: o.customer_phone,
                    address: o.delivery_address
                });
                setDeliveryFee(o.delivery_fee.toString());

                if (o.items && o.items.length > 0) {
                    setItems(o.items.map((i: any) => ({
                        id: i.id.toString(),
                        name: i.name_ar,
                        quantity: i.quantity.toString(),
                        price: i.unit_price ? i.unit_price.toString() : ''
                    })));
                } else {
                    setItems([]);
                }
            }
            if (session) {
                setDriverInfo(session);
            }
        } catch (error) {
            console.error('Failed to load details', error);
            Alert.alert(isRTL ? 'خطأ' : 'Error', isRTL ? 'فشل تحميل بيانات الطلب' : 'Failed to load order');
        } finally {
            setIsLoading(false);
        }
    };

    const dynamicStyles = {
        container: { backgroundColor: colors.background },
        text: { color: colors.text },
        subText: { color: colors.subText },
        card: { backgroundColor: colors.card },
        input: { backgroundColor: isDark ? '#2C2C2C' : '#f9f9f9', borderColor: colors.border, color: colors.text },
    };

    useEffect(() => {
        (async () => {
            let { status: fgStatus } = await Location.requestForegroundPermissionsAsync();
            if (fgStatus !== 'granted') return;

            if (Platform.OS !== 'web') {
                await Location.requestBackgroundPermissionsAsync();
                await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
                    accuracy: Location.Accuracy.High,
                    timeInterval: 10000, distanceInterval: 10,
                    showsBackgroundLocationIndicator: true,
                    foregroundService: { notificationTitle: "Delivery Active", notificationBody: "Sharing location..." }
                });
            } else {
                const updateWebLocation = async () => {
                    try {
                        const current = await Location.getCurrentPositionAsync({});
                        setLocation({ latitude: current.coords.latitude, longitude: current.coords.longitude, heading: current.coords.heading || 0 });
                        socket.emit('sendLocation', { orderId: `order-${id}`, latitude: current.coords.latitude, longitude: current.coords.longitude, heading: current.coords.heading });
                    } catch (e) { }
                };
                updateWebLocation();
                const interval = setInterval(updateWebLocation, 5000);
                return () => clearInterval(interval);
            }
        })();

        if (socket.connected) setIsConnected(true);
        socket.on('connect', () => setIsConnected(true));
        socket.on('disconnect', () => setIsConnected(false));
        return () => { socket.off('connect'); socket.off('disconnect'); };
    }, [id]);

    const addItem = () => setItems([...items, { id: Date.now().toString(), name: '', quantity: '1', price: '' }]);
    const updateItem = (itemId: string, field: keyof OrderItem, value: string) => setItems(items.map(item => item.id === itemId ? { ...item, [field]: value } : item));
    const removeItem = (itemId: string) => setItems(items.filter(item => item.id !== itemId));

    const subtotal = items.reduce((sum, item) => sum + (parseFloat(item.quantity || '0') * parseFloat(item.price || '0')), 0);
    const total = subtotal + parseFloat(deliveryFee || '0');

    const handleCompleteDelivery = async () => {
        Alert.alert(
            isRTL ? 'تأكيد التسليم' : 'Confirm Delivery',
            isRTL ? 'هل أنت متأكد من تسليم الطلب وإرسال الفاتورة؟' : 'Are you sure you want to complete this order and send the invoice?',
            [
                { text: isRTL ? 'إلغاء' : 'Cancel', style: 'cancel' },
                {
                    text: isRTL ? 'تسليم وإرسال' : 'Deliver & Send',
                    style: 'default',
                    onPress: async () => {
                        try {
                            setIsLoading(true);

                            // 1. Update Order (Save Status AND Items/Prices)
                            // We use updateOrder instead of updateOrderStatus to ensure entered prices are saved
                            const updateData = {
                                status: 'delivered',
                                items: items.map(item => ({
                                    ...item,
                                    // Ensure numeric values for backend
                                    quantity: parseFloat(item.quantity) || 1,
                                    price: parseFloat(item.price || '0')
                                }))
                            };

                            await ordersApi.updateOrder(Number(id), updateData);

                            // 2. Generate Invoice Text
                            const now = new Date();
                            const timeString = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
                            const dateString = now.toLocaleDateString('en-US');

                            let message = `🧾 *${isRTL ? 'فاتورة طلب' : 'Order Invoice'} #${id}*\n`;
                            message += `📅 ${dateString} - ⏰ ${timeString}\n`;
                            message += `--------------------------------\n`;
                            message += `👤 *${isRTL ? 'العميل' : 'Customer'}:* ${customer.name}\n`;
                            message += `📞 ${customer.phone}\n`;
                            message += `📍 ${customer.address}\n`;
                            message += `--------------------------------\n`;
                            message += `🚲 *${isRTL ? 'المندوب' : 'Driver'}:* ${driverInfo?.name || driverInfo?.username}\n`;
                            if (driverInfo?.email) message += `📞 ${driverInfo.email}\n`;
                            message += `--------------------------------\n`;
                            message += `🛒 *${isRTL ? 'الطلبات' : 'Items'}:*\n`;

                            items.forEach(item => {
                                if (item.name) {
                                    const qty = parseFloat(item.quantity) || 1;
                                    const price = parseFloat(item.price || '0');
                                    const itemTotal = qty * price;
                                    message += `▪️ ${item.name}\n   ${qty} x ${price} = ${itemTotal} ${isRTL ? 'ج.م' : 'EGP'}\n`;
                                }
                            });

                            message += `--------------------------------\n`;
                            message += `💰 *${isRTL ? 'الإجمالي الفرعي' : 'Subtotal'}:* ${subtotal} ${isRTL ? 'ج.م' : 'EGP'}\n`;
                            message += `🚚 *${isRTL ? 'التوصيل' : 'Delivery'}:* ${deliveryFee} ${isRTL ? 'ج.م' : 'EGP'}\n`;
                            message += `💵 *${isRTL ? 'الإجمالي الكلي' : 'Total'}:* ${total} ${isRTL ? 'ج.م' : 'EGP'}\n`;
                            message += `--------------------------------\n`;
                            message += `✅ *${isRTL ? 'تم التسليم' : 'Delivered'}*\n`;
                            message += `شكراً لاستخدامكم حالا! 🚀`;

                            // 3. Open WhatsApp
                            let whatsappUrl = `whatsapp://send?text=${encodeURIComponent(message)}`;
                            if (customer.phone) {
                                let phone = customer.phone.replace(/\D/g, '');
                                if (phone.startsWith('0')) phone = '2' + phone;
                                whatsappUrl += `&phone=${phone}`;
                            }

                            console.log('Attempting to open WhatsApp:', whatsappUrl);

                            try {
                                const supported = await Linking.canOpenURL(whatsappUrl);
                                if (supported || Platform.OS === 'android') { // Android often returns false even if supported
                                    await Linking.openURL(whatsappUrl);
                                } else {
                                    throw new Error('WhatsApp not supported');
                                }
                            } catch (linkError) {
                                console.error('WhatsApp link error:', linkError);
                                // Fallback: Copy to clipboard
                                Alert.alert(
                                    isRTL ? 'فشل فتح واتساب' : 'WhatsApp Error',
                                    isRTL ? 'لم نتمكن من فتح واتساب تلقائياً. تم نسخ الفاتورة، يمكنك لصقها يدوياً.' : 'Could not open WhatsApp autoamtically. Invoice copied to clipboard.',
                                    [
                                        {
                                            text: isRTL ? 'نسخ الفاتورة' : 'Copy Invoice',
                                            onPress: () => {
                                                Clipboard.setString(message);
                                                Alert.alert(isRTL ? 'تم النسخ' : 'Copied', isRTL ? 'يمكنك الآن لصق الفاتورة في واتساب' : 'Invoice copied. You can paste it in WhatsApp.');
                                            }
                                        },
                                        { text: isRTL ? 'حسناً' : 'OK' }
                                    ]
                                );
                            }

                            router.back();

                        } catch (error: any) {
                            console.error('Delivery Error:', error);
                            Alert.alert(isRTL ? 'فشل التسليم' : 'Delivery Failed', error.message || 'Error completing order');
                        } finally {
                            setIsLoading(false);
                        }
                    }
                }
            ]
        );
    };

    return (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
            <SafeAreaView style={[styles.container, dynamicStyles.container]} edges={['top']}>
                <View style={styles.mapContainer}>
                    <TrackingMap style={styles.map} location={location} isConnected={isConnected} />
                    <View style={styles.mapOverlay}><Text style={styles.mapStatus}>{isConnected ? (isRTL ? 'متصل' : 'Connected') : (isRTL ? 'جاري الاتصال...' : 'Connecting...')}</Text></View>
                    <TouchableOpacity style={[styles.backButton, { backgroundColor: colors.card }]} onPress={() => router.back()}>
                        <Ionicons name={isRTL ? "arrow-forward" : "arrow-back"} size={24} color={colors.text} />
                    </TouchableOpacity>
                </View>

                <ScrollView contentContainerStyle={styles.scrollContent}>
                    <View style={[styles.section, dynamicStyles.card]}>
                        <Text style={[styles.label, dynamicStyles.subText, { textAlign: isRTL ? 'right' : 'left' }]}>{isRTL ? 'العميل' : 'Customer'}</Text>
                        <Text style={[styles.valueLarge, dynamicStyles.text, { textAlign: isRTL ? 'right' : 'left' }]}>{customer.name}</Text>
                        <Text style={[styles.value, dynamicStyles.subText, { textAlign: isRTL ? 'right' : 'left' }]}>{customer.address}</Text>
                        <Text style={[styles.value, dynamicStyles.subText, { textAlign: isRTL ? 'right' : 'left' }]}>{customer.phone}</Text>
                    </View>

                    <View style={[styles.section, dynamicStyles.card]}>
                        <View style={[styles.rowBetween, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                            <Text style={[styles.sectionTitle, dynamicStyles.text]}>{isRTL ? 'قائمة الطلبات' : 'Order Items'}</Text>
                            <TouchableOpacity onPress={addItem}><Text style={styles.addButtonText}>+ {isRTL ? 'إضافة' : 'Add'}</Text></TouchableOpacity>
                        </View>

                        {items.map((item) => (
                            <View key={item.id} style={[styles.itemRow, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                                <TouchableOpacity onPress={() => removeItem(item.id)} style={styles.removeBtn}><Ionicons name="trash-outline" size={20} color={colors.danger} /></TouchableOpacity>
                                <TextInput style={[styles.input, dynamicStyles.input, { flex: 1, marginHorizontal: 5 }]} placeholder={isRTL ? "السعر" : "Price"} keyboardType="numeric" value={item.price} onChangeText={(text) => updateItem(item.id, 'price', text)} placeholderTextColor={colors.subText} />
                                <TextInput style={[styles.input, dynamicStyles.input, { width: 50, marginHorizontal: 5 }]} placeholder={isRTL ? "عدد" : "Qty"} keyboardType="numeric" value={item.quantity} onChangeText={(text) => updateItem(item.id, 'quantity', text)} placeholderTextColor={colors.subText} />
                                <TextInput style={[styles.input, dynamicStyles.input, { flex: 2, textAlign: isRTL ? 'right' : 'left' }]} placeholder={isRTL ? "اسم الصنف" : "Item Name"} value={item.name} onChangeText={(text) => updateItem(item.id, 'name', text)} placeholderTextColor={colors.subText} />
                            </View>
                        ))}
                    </View>

                    <View style={[styles.section, dynamicStyles.card]}>
                        <View style={[styles.rowBetween, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                            <Text style={[styles.value, dynamicStyles.text]}>{subtotal.toFixed(2)} {isRTL ? 'ج.م' : 'EGP'}</Text>
                            <Text style={[styles.label, dynamicStyles.subText]}>{isRTL ? 'مجموع الطلبات' : 'Subtotal'}</Text>
                        </View>
                        <View style={[styles.rowBetween, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                            <Text style={[styles.value, dynamicStyles.text]}>{deliveryFee} {isRTL ? 'ج.م' : 'EGP'}</Text>
                            <Text style={[styles.label, dynamicStyles.subText]}>{isRTL ? 'رسوم التوصيل' : 'Delivery Fee'}</Text>
                        </View>
                        <View style={[styles.divider, { backgroundColor: colors.border }]} />
                        <View style={[styles.rowBetween, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                            <Text style={styles.totalValue}>{total.toFixed(2)} {isRTL ? 'ج.م' : 'EGP'}</Text>
                            <Text style={[styles.totalLabel, dynamicStyles.text]}>{isRTL ? 'الإجمالي الكلي' : 'Grand Total'}</Text>
                        </View>
                    </View>

                    <TouchableOpacity style={styles.whatsappButton} onPress={handleCompleteDelivery}>
                        <Ionicons name="checkmark-circle" size={24} color="white" style={{ marginHorizontal: 10 }} />
                        <Text style={styles.whatsappButtonText}>{isRTL ? 'تم التسليم وإرسال الفاتورة' : 'Complete & Send Invoice'}</Text>
                    </TouchableOpacity>

                    <View style={{ height: 40 }} />
                </ScrollView>
            </SafeAreaView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    mapContainer: { height: 200, width: '100%', position: 'relative' },
    map: { ...StyleSheet.absoluteFillObject },
    mapOverlay: { position: 'absolute', top: 10, right: 10, backgroundColor: 'rgba(255,255,255,0.8)', padding: 5, borderRadius: 5 },
    mapStatus: { fontSize: 12, fontWeight: 'bold' },
    backButton: { position: 'absolute', top: 10, left: 10, padding: 8, borderRadius: 20, elevation: 5 },
    scrollContent: { padding: 16 },
    section: { borderRadius: 12, padding: 16, marginBottom: 16, elevation: 2 },
    label: { fontSize: 14, marginBottom: 4 },
    sectionTitle: { fontSize: 16, fontWeight: 'bold' },
    valueLarge: { fontSize: 18, fontWeight: 'bold', marginBottom: 4 },
    value: { fontSize: 16 },
    rowBetween: { justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    addButtonText: { color: '#007AFF', fontWeight: 'bold' },
    itemRow: { alignItems: 'center', marginBottom: 10 },
    input: { borderWidth: 1, borderRadius: 8, padding: 8, textAlign: 'center', fontSize: 14 },
    removeBtn: { padding: 5 },
    divider: { height: 1, marginVertical: 10 },
    totalLabel: { fontSize: 18, fontWeight: 'bold' },
    totalValue: { fontSize: 20, fontWeight: 'bold', color: '#4CAF50' },
    whatsappButton: { backgroundColor: '#25D366', borderRadius: 12, padding: 16, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', elevation: 5 },
    whatsappButtonText: { color: 'white', fontWeight: 'bold', fontSize: 18 },
});
