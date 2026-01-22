import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../../utils/theme';
import { useLanguage } from '../../../utils/i18n';
import { ordersApi, usersApi } from '../../../utils/api';

interface OrderItem {
    id?: number;
    name: string;
    quantity: string;
    unit_price: string;
    note: string;
    isNew?: boolean;
    isDeleted?: boolean;
}

interface Courier {
    id: number;
    name_ar: string;
    username: string;
}

export default function EditOrderScreen() {
    const router = useRouter();
    const { orderId } = useLocalSearchParams();
    const { colors, isDark } = useTheme();
    const { isRTL } = useLanguage();

    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [order, setOrder] = useState<any>(null);
    const [couriers, setCouriers] = useState<Courier[]>([]);
    const [showCourierPicker, setShowCourierPicker] = useState(false);

    // Editable fields
    const [customerName, setCustomerName] = useState('');
    const [customerPhone, setCustomerPhone] = useState('');
    const [customerAddress, setCustomerAddress] = useState('');
    const [deliveryFee, setDeliveryFee] = useState('');
    const [selectedCourierId, setSelectedCourierId] = useState<number | null>(null);
    const [selectedCourierName, setSelectedCourierName] = useState('');
    const [items, setItems] = useState<OrderItem[]>([]);
    const [status, setStatus] = useState('');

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

    useEffect(() => {
        fetchOrderAndCouriers();
    }, [orderId]);

    const fetchOrderAndCouriers = async () => {
        try {
            // Fetch order
            const orderResult = await ordersApi.getOrderById(Number(orderId));
            if (orderResult.success) {
                const o = orderResult.data;
                setOrder(o);
                setCustomerName(o.customer_name || '');
                setCustomerPhone(o.customer_phone || '');
                setCustomerAddress(o.delivery_address || '');
                setDeliveryFee(String(o.delivery_fee || 0));
                setSelectedCourierId(o.courier_id);
                setSelectedCourierName(o.courier_name || '');
                setStatus(o.status || 'pending');
                setItems((o.items || []).map((item: any) => ({
                    id: item.id,
                    name: item.name_ar || item.name || '',
                    quantity: String(item.quantity || 1),
                    unit_price: String(item.unit_price || 0),
                    note: item.notes || '',
                    isNew: false,
                    isDeleted: false,
                })));
            }

            // Fetch couriers
            const couriersResult = await usersApi.getDrivers();
            if (couriersResult.success) {
                setCouriers(couriersResult.data || []);
            }
        } catch (error) {
            console.error('Error fetching data:', error);
            Alert.alert(isRTL ? 'خطأ' : 'Error', isRTL ? 'فشل تحميل الطلب' : 'Failed to load order');
        } finally {
            setIsLoading(false);
        }
    };

    const addItem = () => {
        setItems([...items, {
            name: '',
            quantity: '1',
            unit_price: '0',
            note: '',
            isNew: true,
            isDeleted: false,
        }]);
    };

    const removeItem = (index: number) => {
        const newItems = [...items];
        if (newItems[index].isNew) {
            // Remove new items completely
            newItems.splice(index, 1);
        } else {
            // Mark existing items as deleted
            newItems[index].isDeleted = true;
        }
        setItems(newItems);
    };

    const updateItem = (index: number, field: keyof OrderItem, value: string) => {
        const newItems = [...items];
        (newItems[index] as any)[field] = value;
        setItems(newItems);
    };

    const selectCourier = (courier: Courier) => {
        setSelectedCourierId(courier.id);
        setSelectedCourierName(courier.name_ar);
        setShowCourierPicker(false);
    };

    const calculateSubtotal = () => {
        return items
            .filter(item => !item.isDeleted)
            .reduce((sum, item) => {
                const price = parseFloat(item.unit_price || '0') || 0;
                const qty = parseInt(item.quantity || '1') || 1;
                return sum + (price * qty);
            }, 0);
    };

    const calculateTotal = () => {
        const subtotal = calculateSubtotal();
        const fee = parseFloat(deliveryFee || '0') || 0;
        return subtotal + fee;
    };

    const handleSave = async () => {
        if (!customerName.trim()) {
            Alert.alert(isRTL ? 'تنبيه' : 'Alert', isRTL ? 'اسم العميل مطلوب' : 'Customer name required');
            return;
        }

        const activeItems = items.filter(item => !item.isDeleted && item.name.trim());
        if (activeItems.length === 0) {
            Alert.alert(isRTL ? 'تنبيه' : 'Alert', isRTL ? 'يجب إضافة منتج واحد على الأقل' : 'At least one item required');
            return;
        }

        setIsSaving(true);
        try {
            // Update order
            const updateData = {
                customer_name: customerName,
                customer_phone: customerPhone,
                delivery_address: customerAddress,
                delivery_fee: parseFloat(deliveryFee) || 0,
                courier_id: selectedCourierId,
                status: status,
                subtotal: calculateSubtotal(),
                total: calculateTotal(),
                items: activeItems.map(item => ({
                    id: item.id,
                    name: item.name,
                    name_ar: item.name,
                    quantity: parseInt(item.quantity) || 1,
                    unit_price: parseFloat(item.unit_price) || 0,
                    notes: item.note,
                    isNew: item.isNew,
                })),
                deleted_items: items.filter(item => item.isDeleted && item.id).map(item => item.id),
            };

            const result = await ordersApi.updateOrder(Number(orderId), updateData);

            if (result.success) {
                Alert.alert(
                    isRTL ? 'تم بنجاح' : 'Success',
                    isRTL ? 'تم تحديث الطلب' : 'Order updated',
                    [{ text: isRTL ? 'حسناً' : 'OK', onPress: () => router.back() }]
                );
            } else {
                Alert.alert(isRTL ? 'خطأ' : 'Error', result.message || 'Failed');
            }
        } catch (error: any) {
            Alert.alert(isRTL ? 'خطأ' : 'Error', error.message || 'Something went wrong');
        } finally {
            setIsSaving(false);
        }
    };

    const statuses = [
        { key: 'pending', label: isRTL ? 'جديد' : 'New', color: '#FF9800' },
        { key: 'in_progress', label: isRTL ? 'قيد التوصيل' : 'In Progress', color: '#2196F3' },
        { key: 'completed', label: isRTL ? 'مكتمل' : 'Completed', color: '#4CAF50' },
        { key: 'cancelled', label: isRTL ? 'ملغي' : 'Cancelled', color: '#F44336' },
    ];

    if (isLoading) {
        return (
            <SafeAreaView style={[styles.container, dynamicStyles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color="#504DFF" />
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={[styles.container, dynamicStyles.container]}>
            {/* Header */}
            <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Ionicons name={isRTL ? "arrow-forward" : "arrow-back"} size={24} color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.headerTitle, dynamicStyles.text]}>
                    {isRTL ? `تعديل طلب #${orderId}` : `Edit Order #${orderId}`}
                </Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {/* Order Status */}
                <View style={[styles.card, dynamicStyles.card]}>
                    <Text style={[styles.sectionTitle, dynamicStyles.text]}>
                        {isRTL ? 'حالة الطلب' : 'Order Status'}
                    </Text>
                    <View style={styles.statusRow}>
                        {statuses.map(s => (
                            <TouchableOpacity
                                key={s.key}
                                style={[
                                    styles.statusBtn,
                                    { backgroundColor: status === s.key ? s.color : (isDark ? '#333' : '#f0f0f0') }
                                ]}
                                onPress={() => setStatus(s.key)}
                            >
                                <Text style={{ color: status === s.key ? 'white' : colors.text, fontWeight: '600', fontSize: 12 }}>
                                    {s.label}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                {/* Courier Selection */}
                <View style={[styles.card, dynamicStyles.card]}>
                    <Text style={[styles.sectionTitle, dynamicStyles.text]}>
                        {isRTL ? 'المندوب' : 'Courier'}
                    </Text>
                    <TouchableOpacity
                        style={[styles.courierSelector, dynamicStyles.input]}
                        onPress={() => setShowCourierPicker(!showCourierPicker)}
                    >
                        <Ionicons name="bicycle" size={20} color="#504DFF" />
                        <Text style={[styles.courierText, dynamicStyles.text]}>
                            {selectedCourierName || (isRTL ? 'اختر مندوب' : 'Select courier')}
                        </Text>
                        <Ionicons name={showCourierPicker ? "chevron-up" : "chevron-down"} size={20} color={colors.subText} />
                    </TouchableOpacity>

                    {showCourierPicker && (
                        <View style={[styles.courierList, { borderColor: colors.border }]}>
                            {couriers.map(courier => (
                                <TouchableOpacity
                                    key={courier.id}
                                    style={[
                                        styles.courierOption,
                                        { backgroundColor: selectedCourierId === courier.id ? '#E3F2FD' : 'transparent' }
                                    ]}
                                    onPress={() => selectCourier(courier)}
                                >
                                    <Text style={[dynamicStyles.text, { fontWeight: selectedCourierId === courier.id ? 'bold' : 'normal' }]}>
                                        {courier.name_ar}
                                    </Text>
                                    <Text style={dynamicStyles.subText}>@{courier.username}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    )}
                </View>

                {/* Customer Info */}
                <View style={[styles.card, dynamicStyles.card]}>
                    <Text style={[styles.sectionTitle, dynamicStyles.text]}>
                        {isRTL ? 'بيانات العميل' : 'Customer Info'}
                    </Text>

                    <Text style={[styles.label, dynamicStyles.subText]}>{isRTL ? 'الاسم' : 'Name'}</Text>
                    <TextInput
                        style={[styles.input, dynamicStyles.input, { textAlign: isRTL ? 'right' : 'left' }]}
                        value={customerName}
                        onChangeText={setCustomerName}
                        placeholder={isRTL ? 'اسم العميل' : 'Customer name'}
                        placeholderTextColor={colors.subText}
                    />

                    <Text style={[styles.label, dynamicStyles.subText]}>{isRTL ? 'الهاتف' : 'Phone'}</Text>
                    <TextInput
                        style={[styles.input, dynamicStyles.input, { textAlign: isRTL ? 'right' : 'left' }]}
                        value={customerPhone}
                        onChangeText={setCustomerPhone}
                        placeholder={isRTL ? 'رقم الهاتف' : 'Phone number'}
                        placeholderTextColor={colors.subText}
                        keyboardType="phone-pad"
                    />

                    <Text style={[styles.label, dynamicStyles.subText]}>{isRTL ? 'العنوان' : 'Address'}</Text>
                    <TextInput
                        style={[styles.input, styles.textArea, dynamicStyles.input, { textAlign: isRTL ? 'right' : 'left' }]}
                        value={customerAddress}
                        onChangeText={setCustomerAddress}
                        placeholder={isRTL ? 'العنوان' : 'Address'}
                        placeholderTextColor={colors.subText}
                        multiline
                    />
                </View>

                {/* Order Items */}
                <View style={[styles.card, dynamicStyles.card]}>
                    <View style={[styles.sectionHeader, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                        <Text style={[styles.sectionTitle, dynamicStyles.text]}>
                            {isRTL ? 'المنتجات' : 'Products'}
                        </Text>
                        <TouchableOpacity onPress={addItem} style={styles.addBtn}>
                            <Ionicons name="add-circle" size={28} color="#504DFF" />
                        </TouchableOpacity>
                    </View>

                    {items.filter(item => !item.isDeleted).map((item, index) => {
                        const realIndex = items.findIndex(i => i === item);
                        return (
                            <View key={realIndex} style={[styles.itemCard, { borderColor: colors.border }]}>
                                <View style={[styles.itemHeader, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                                    <Text style={[styles.itemNumber, dynamicStyles.text]}>
                                        {isRTL ? `منتج ${index + 1}` : `Item ${index + 1}`}
                                        {item.isNew && <Text style={{ color: '#4CAF50' }}> (جديد)</Text>}
                                    </Text>
                                    <TouchableOpacity onPress={() => removeItem(realIndex)}>
                                        <Ionicons name="trash-outline" size={20} color="#F44336" />
                                    </TouchableOpacity>
                                </View>

                                <TextInput
                                    style={[styles.input, dynamicStyles.input, { textAlign: isRTL ? 'right' : 'left' }]}
                                    value={item.name}
                                    onChangeText={(val) => updateItem(realIndex, 'name', val)}
                                    placeholder={isRTL ? 'اسم المنتج' : 'Product name'}
                                    placeholderTextColor={colors.subText}
                                />

                                <View style={[styles.row, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                                    <View style={{ flex: 1, marginHorizontal: 5 }}>
                                        <Text style={[styles.miniLabel, dynamicStyles.subText]}>{isRTL ? 'الكمية' : 'Qty'}</Text>
                                        <TextInput
                                            style={[styles.input, dynamicStyles.input, { textAlign: 'center' }]}
                                            value={item.quantity}
                                            onChangeText={(val) => updateItem(realIndex, 'quantity', val)}
                                            keyboardType="numeric"
                                        />
                                    </View>
                                    <View style={{ flex: 1, marginHorizontal: 5 }}>
                                        <Text style={[styles.miniLabel, dynamicStyles.subText]}>{isRTL ? 'السعر' : 'Price'}</Text>
                                        <TextInput
                                            style={[styles.input, dynamicStyles.input, { textAlign: 'center' }]}
                                            value={item.unit_price}
                                            onChangeText={(val) => updateItem(realIndex, 'unit_price', val)}
                                            keyboardType="numeric"
                                        />
                                    </View>
                                    <View style={{ flex: 1, marginHorizontal: 5, alignItems: 'center' }}>
                                        <Text style={[styles.miniLabel, dynamicStyles.subText]}>{isRTL ? 'الإجمالي' : 'Total'}</Text>
                                        <Text style={[styles.itemTotal, { color: '#504DFF' }]}>
                                            {(parseFloat(item.unit_price || '0') * parseInt(item.quantity || '1')).toFixed(0)}
                                        </Text>
                                    </View>
                                </View>
                            </View>
                        );
                    })}
                </View>

                {/* Delivery Fee & Totals */}
                <View style={[styles.card, dynamicStyles.card]}>
                    <Text style={[styles.sectionTitle, dynamicStyles.text]}>
                        {isRTL ? 'الإجماليات' : 'Totals'}
                    </Text>

                    <View style={[styles.totalRow, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                        <Text style={dynamicStyles.subText}>{isRTL ? 'مجموع المنتجات:' : 'Subtotal:'}</Text>
                        <Text style={dynamicStyles.text}>{calculateSubtotal().toFixed(0)} {isRTL ? 'جنيه' : 'EGP'}</Text>
                    </View>

                    <View style={[styles.totalRow, { flexDirection: isRTL ? 'row' : 'row-reverse', alignItems: 'center' }]}>
                        <Text style={dynamicStyles.subText}>{isRTL ? 'سعر التوصيل:' : 'Delivery Fee:'}</Text>
                        <TextInput
                            style={[styles.feeInput, dynamicStyles.input]}
                            value={deliveryFee}
                            onChangeText={setDeliveryFee}
                            keyboardType="numeric"
                        />
                    </View>

                    <View style={[styles.grandTotal, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                        <Text style={[styles.grandTotalLabel, dynamicStyles.text]}>
                            {isRTL ? 'الإجمالي الكلي:' : 'Grand Total:'}
                        </Text>
                        <Text style={styles.grandTotalValue}>
                            {calculateTotal().toFixed(0)} {isRTL ? 'جنيه' : 'EGP'}
                        </Text>
                    </View>
                </View>

                {/* Save Button */}
                <TouchableOpacity
                    style={[styles.saveBtn, isSaving && styles.saveBtnDisabled]}
                    onPress={handleSave}
                    disabled={isSaving}
                >
                    {isSaving ? (
                        <ActivityIndicator color="white" />
                    ) : (
                        <>
                            <Ionicons name="save" size={24} color="white" style={{ marginHorizontal: 10 }} />
                            <Text style={styles.saveBtnText}>{isRTL ? 'حفظ التعديلات' : 'Save Changes'}</Text>
                        </>
                    )}
                </TouchableOpacity>

                <View style={{ height: 40 }} />
            </ScrollView>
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
    sectionHeader: { justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
    label: { fontSize: 14, marginBottom: 5, marginTop: 10 },
    miniLabel: { fontSize: 12, marginBottom: 3, textAlign: 'center' },
    input: {
        borderWidth: 1,
        borderRadius: 10,
        paddingHorizontal: 15,
        paddingVertical: 12,
        fontSize: 16,
    },
    textArea: { minHeight: 80, textAlignVertical: 'top' },
    statusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    statusBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20 },
    courierSelector: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 10,
        paddingHorizontal: 15,
        paddingVertical: 12,
    },
    courierText: { flex: 1, marginHorizontal: 10, fontSize: 16 },
    courierList: { borderWidth: 1, borderRadius: 10, marginTop: 10, overflow: 'hidden' },
    courierOption: { padding: 12, borderBottomWidth: 1, borderBottomColor: '#eee' },
    addBtn: { padding: 5 },
    itemCard: { borderWidth: 1, borderRadius: 12, padding: 15, marginBottom: 15, borderStyle: 'dashed' },
    itemHeader: { justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
    itemNumber: { fontWeight: '600' },
    row: { marginTop: 10 },
    itemTotal: { fontSize: 18, fontWeight: 'bold', marginTop: 8 },
    totalRow: { justifyContent: 'space-between', marginBottom: 10 },
    feeInput: { width: 100, textAlign: 'center', borderWidth: 1, borderRadius: 8, padding: 8 },
    grandTotal: { justifyContent: 'space-between', alignItems: 'center', marginTop: 15, paddingTop: 15, borderTopWidth: 2, borderTopColor: '#504DFF' },
    grandTotalLabel: { fontSize: 18, fontWeight: 'bold' },
    grandTotalValue: { fontSize: 24, fontWeight: 'bold', color: '#504DFF' },
    saveBtn: {
        backgroundColor: '#4CAF50',
        borderRadius: 12,
        padding: 18,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
    },
    saveBtnDisabled: { opacity: 0.7 },
    saveBtnText: { color: 'white', fontSize: 18, fontWeight: 'bold' },
});
