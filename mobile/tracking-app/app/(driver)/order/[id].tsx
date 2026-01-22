import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, ScrollView, TextInput, TouchableOpacity, Platform, Alert, KeyboardAvoidingView } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import io from 'socket.io-client';
import TrackingMap from '../../../components/TrackingMap';
import { useTheme } from '../../../utils/theme';
import { useLanguage } from '../../../utils/i18n';

// --- Tracking Logic Setup ---
const LOCATION_TASK_NAME = 'background-location-task';
const SOCKET_URL = Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
const socket = io(SOCKET_URL);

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

    const customer = { name: "م. أحمد محمد", phone: "01000000000", address: "أول أسيوط الجديدة، الحي الثالث، عمارة 5" };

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

    const handleWhatsApp = () => {
        let message = `*${isRTL ? 'فاتورة طلب رقم' : 'Invoice for Order #'} ${id}*\n\n`;
        message += `${isRTL ? 'العميل' : 'Customer'}: ${customer.name}\n`;
        message += `${isRTL ? 'العنوان' : 'Address'}: ${customer.address}\n\n`;
        message += `*${isRTL ? 'الطلبات' : 'Items'}:*\n`;
        items.forEach(item => { if (item.name) { const itemTotal = parseFloat(item.quantity) * parseFloat(item.price || '0'); message += `- ${item.name} (${item.quantity} x ${item.price}) = ${itemTotal} ${isRTL ? 'ج.م' : 'EGP'}\n`; } });
        message += `\n*${isRTL ? 'المجموع' : 'Subtotal'}:* ${subtotal} ${isRTL ? 'ج.م' : 'EGP'}\n`;
        message += `*${isRTL ? 'التوصيل' : 'Delivery'}:* ${deliveryFee} ${isRTL ? 'ج.م' : 'EGP'}\n`;
        message += `*${isRTL ? 'الإجمالي' : 'Total'}:* ${total} ${isRTL ? 'ج.م' : 'EGP'}\n`;
        Alert.alert("WhatsApp Mock", isRTL ? "تم إنشاء الفاتورة!" : "Invoice created!");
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

                    <TouchableOpacity style={styles.whatsappButton} onPress={handleWhatsApp}>
                        <Ionicons name="logo-whatsapp" size={24} color="white" style={{ marginHorizontal: 10 }} />
                        <Text style={styles.whatsappButtonText}>{isRTL ? 'إرسال الفاتورة عبر واتساب' : 'Send Invoice via WhatsApp'}</Text>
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
