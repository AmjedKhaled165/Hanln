import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../../utils/theme';
import { useLanguage } from '../../../utils/i18n';
import { usersApi, ordersApi } from '../../../utils/api';

interface OrderItem {
    id: number;
    name: string;
    quantity: string;
    note: string;
}

export default function CreateOrderScreen() {
    const router = useRouter();
    const { driverId, driverName } = useLocalSearchParams();
    const { colors, isDark } = useTheme();
    const { isRTL } = useLanguage();

    const [customerName, setCustomerName] = useState('');
    const [customerPhone, setCustomerPhone] = useState('');
    const [customerAddress, setCustomerAddress] = useState('');
    const [deliveryFee, setDeliveryFee] = useState('');
    const [items, setItems] = useState<OrderItem[]>([
        { id: 1, name: '', quantity: '1', note: '' }
    ]);
    const [isLoading, setIsLoading] = useState(false);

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

    const addItem = () => {
        setItems([...items, { id: Date.now(), name: '', quantity: '1', note: '' }]);
    };

    const removeItem = (id: number) => {
        if (items.length > 1) {
            setItems(items.filter(item => item.id !== id));
        }
    };

    const updateItem = (id: number, field: keyof OrderItem, value: string) => {
        setItems(items.map(item =>
            item.id === id ? { ...item, [field]: value } : item
        ));
    };

    const handleSubmit = async () => {
        // Validation
        if (!customerName.trim()) {
            Alert.alert(isRTL ? 'تنبيه' : 'Alert', isRTL ? 'يرجى إدخال اسم العميل' : 'Please enter customer name');
            return;
        }
        if (!customerPhone.trim()) {
            Alert.alert(isRTL ? 'تنبيه' : 'Alert', isRTL ? 'يرجى إدخال رقم الهاتف' : 'Please enter phone number');
            return;
        }
        if (!customerAddress.trim()) {
            Alert.alert(isRTL ? 'تنبيه' : 'Alert', isRTL ? 'يرجى إدخال العنوان' : 'Please enter address');
            return;
        }
        if (!deliveryFee.trim()) {
            Alert.alert(isRTL ? 'تنبيه' : 'Alert', isRTL ? 'يرجى إدخال سعر التوصيل' : 'Please enter delivery fee');
            return;
        }

        const validItems = items.filter(item => item.name.trim());
        if (validItems.length === 0) {
            Alert.alert(isRTL ? 'تنبيه' : 'Alert', isRTL ? 'يرجى إضافة منتج واحد على الأقل' : 'Please add at least one item');
            return;
        }

        setIsLoading(true);
        try {
            const orderData = {
                courier_id: Number(driverId),
                customer_name: customerName,
                customer_phone: customerPhone,
                delivery_address: customerAddress,
                delivery_fee: parseFloat(deliveryFee),
                items: validItems.map(item => ({
                    name: item.name,
                    quantity: parseInt(item.quantity) || 1,
                    note: item.note,
                    price: null // سيحددها المندوب
                })),
                status: 'pending'
            };

            const result = await ordersApi.createOrder(orderData);

            if (result.success) {
                Alert.alert(
                    isRTL ? 'نجاح' : 'Success',
                    isRTL ? 'تم إرسال الطلب للمندوب بنجاح' : 'Order sent successfully',
                    [{
                        text: isRTL ? 'تم' : 'OK',
                        onPress: () => {
                            // Force navigation back to the driver details screen
                            // router.back() might not work if stack is weird, so we explicit navigate
                            // Cast to any to avoid strict typing issues with dynamic routes if needed
                            router.navigate({
                                pathname: '/(manager)/driver/[id]',
                                params: { id: driverId }
                            } as any);
                        }
                    }]
                );
            } else {
                Alert.alert(
                    isRTL ? 'فشل الإرسال' : 'Failed',
                    result.message || (isRTL ? 'حدث خطأ أثناء إرسال الطلب' : 'Failed to send order')
                );
            }
        } catch (error: any) {
            Alert.alert(
                isRTL ? 'خطأ' : 'Error',
                error.message || (isRTL ? 'حدث خطأ غير متوقع' : 'Unexpected error')
            );
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <SafeAreaView style={[styles.container, dynamicStyles.container]}>
            {/* Header */}
            <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Ionicons name={isRTL ? "arrow-forward" : "arrow-back"} size={24} color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.headerTitle, dynamicStyles.text]}>
                    {isRTL ? 'طلب جديد' : 'New Order'}
                </Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {/* Driver Info */}
                <View style={[styles.card, dynamicStyles.card]}>
                    <View style={[styles.driverBadge, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                        <Ionicons name="bicycle" size={24} color="#504DFF" />
                        <Text style={[styles.driverName, dynamicStyles.text, { marginHorizontal: 10 }]}>
                            {driverName}
                        </Text>
                    </View>
                </View>

                {/* Customer Info */}
                <View style={[styles.card, dynamicStyles.card]}>
                    <Text style={[styles.sectionTitle, dynamicStyles.text]}>
                        {isRTL ? 'بيانات العميل' : 'Customer Info'}
                    </Text>

                    <Text style={[styles.label, dynamicStyles.subText]}>
                        {isRTL ? 'اسم العميل' : 'Customer Name'}
                    </Text>
                    <TextInput
                        style={[styles.input, dynamicStyles.input, { textAlign: isRTL ? 'right' : 'left' }]}
                        placeholder={isRTL ? 'أدخل اسم العميل' : 'Enter customer name'}
                        placeholderTextColor={colors.subText}
                        value={customerName}
                        onChangeText={setCustomerName}
                    />

                    <Text style={[styles.label, dynamicStyles.subText]}>
                        {isRTL ? 'رقم الهاتف' : 'Phone Number'}
                    </Text>
                    <TextInput
                        style={[styles.input, dynamicStyles.input, { textAlign: isRTL ? 'right' : 'left' }]}
                        placeholder={isRTL ? 'أدخل رقم الهاتف' : 'Enter phone number'}
                        placeholderTextColor={colors.subText}
                        value={customerPhone}
                        onChangeText={setCustomerPhone}
                        keyboardType="phone-pad"
                    />

                    <Text style={[styles.label, dynamicStyles.subText]}>
                        {isRTL ? 'العنوان' : 'Address'}
                    </Text>
                    <TextInput
                        style={[styles.input, styles.textArea, dynamicStyles.input, { textAlign: isRTL ? 'right' : 'left' }]}
                        placeholder={isRTL ? 'أدخل العنوان بالتفصيل' : 'Enter detailed address'}
                        placeholderTextColor={colors.subText}
                        value={customerAddress}
                        onChangeText={setCustomerAddress}
                        multiline
                        numberOfLines={3}
                    />
                </View>

                {/* Order Items */}
                <View style={[styles.card, dynamicStyles.card]}>
                    <View style={[styles.sectionHeader, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                        <Text style={[styles.sectionTitle, dynamicStyles.text]}>
                            {isRTL ? '🛒 قائمة المشتريات' : '🛒 Shopping List'}
                        </Text>
                        <TouchableOpacity onPress={addItem} style={styles.addBtn}>
                            <Ionicons name="add-circle" size={28} color="#504DFF" />
                        </TouchableOpacity>
                    </View>

                    <View style={[styles.hintBox, { backgroundColor: isDark ? '#2a2a4a' : '#E3F2FD' }]}>
                        <Ionicons name="information-circle" size={20} color="#2196F3" />
                        <Text style={[styles.hintText, { color: isDark ? '#90CAF9' : '#1565C0' }]}>
                            {isRTL
                                ? '📝 أدخل اسم المنتج والكمية، والمندوب سيحدد السعر عند الشراء'
                                : '📝 Enter product name & quantity. Driver will set prices when shopping'}
                        </Text>
                    </View>

                    {items.map((item, index) => (
                        <View key={item.id} style={[styles.itemCard, { borderColor: colors.border }]}>
                            <View style={[styles.itemHeader, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                                <Text style={[styles.itemNumber, dynamicStyles.text]}>
                                    {isRTL ? `منتج ${index + 1}` : `Item ${index + 1}`}
                                </Text>
                                {items.length > 1 && (
                                    <TouchableOpacity onPress={() => removeItem(item.id)}>
                                        <Ionicons name="trash-outline" size={20} color="#F44336" />
                                    </TouchableOpacity>
                                )}
                            </View>

                            <TextInput
                                style={[styles.input, dynamicStyles.input, { textAlign: isRTL ? 'right' : 'left' }]}
                                placeholder={isRTL ? 'اسم المنتج (مثال: لبن، طماطم، عيش)' : 'Product name (e.g. milk, tomatoes)'}
                                placeholderTextColor={colors.subText}
                                value={item.name}
                                onChangeText={(val) => updateItem(item.id, 'name', val)}
                            />

                            <View style={[styles.row, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                                <View style={{ flex: 1, marginRight: isRTL ? 0 : 10, marginLeft: isRTL ? 10 : 0 }}>
                                    <Text style={[styles.miniLabel, dynamicStyles.subText]}>
                                        {isRTL ? '📦 الكمية/العدد' : '📦 Quantity'}
                                    </Text>
                                    <TextInput
                                        style={[styles.input, styles.qtyInput, dynamicStyles.input, { textAlign: 'center' }]}
                                        placeholder="1"
                                        placeholderTextColor={colors.subText}
                                        value={item.quantity}
                                        onChangeText={(val) => updateItem(item.id, 'quantity', val)}
                                        keyboardType="numeric"
                                    />
                                </View>
                                <View style={{ flex: 2 }}>
                                    <Text style={[styles.miniLabel, dynamicStyles.subText]}>
                                        {isRTL ? '📝 ملاحظات (اختياري)' : '📝 Note (optional)'}
                                    </Text>
                                    <TextInput
                                        style={[styles.input, dynamicStyles.input, { textAlign: isRTL ? 'right' : 'left' }]}
                                        placeholder={isRTL ? 'مثال: كبير، طازج...' : 'e.g. large, fresh...'}
                                        placeholderTextColor={colors.subText}
                                        value={item.note}
                                        onChangeText={(val) => updateItem(item.id, 'note', val)}
                                    />
                                </View>
                            </View>
                        </View>
                    ))}
                </View>

                {/* Delivery Fee */}
                <View style={[styles.card, dynamicStyles.card]}>
                    <Text style={[styles.sectionTitle, dynamicStyles.text]}>
                        {isRTL ? 'سعر التوصيل' : 'Delivery Fee'}
                    </Text>
                    <View style={[styles.feeRow, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                        <TextInput
                            style={[styles.input, styles.feeInput, dynamicStyles.input, { textAlign: 'center' }]}
                            placeholder="0"
                            placeholderTextColor={colors.subText}
                            value={deliveryFee}
                            onChangeText={setDeliveryFee}
                            keyboardType="numeric"
                        />
                        <Text style={[styles.currency, dynamicStyles.text]}>
                            {isRTL ? 'جنيه' : 'EGP'}
                        </Text>
                    </View>
                </View>

                {/* Submit Button */}
                <TouchableOpacity
                    style={[styles.submitBtn, isLoading && styles.submitBtnDisabled]}
                    onPress={handleSubmit}
                    disabled={isLoading}
                >
                    {isLoading ? (
                        <ActivityIndicator color="white" />
                    ) : (
                        <>
                            <Ionicons name="send" size={24} color="white" style={{ marginHorizontal: 10 }} />
                            <Text style={styles.submitBtnText}>
                                {isRTL ? 'إرسال الطلب للمندوب' : 'Send Order to Driver'}
                            </Text>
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
    driverBadge: {
        alignItems: 'center',
        justifyContent: 'center',
        padding: 10,
    },
    driverName: { fontSize: 18, fontWeight: 'bold' },
    sectionTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 15 },
    sectionHeader: {
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 5,
    },
    label: { fontSize: 14, marginBottom: 5, marginTop: 10 },
    miniLabel: { fontSize: 12, marginBottom: 3 },
    input: {
        borderWidth: 1,
        borderRadius: 10,
        paddingHorizontal: 15,
        paddingVertical: 12,
        fontSize: 16,
    },
    textArea: { minHeight: 80, textAlignVertical: 'top' },
    hint: { fontSize: 12, fontStyle: 'italic', marginBottom: 15 },
    hintBox: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderRadius: 10,
        marginBottom: 15
    },
    hintText: {
        fontSize: 13,
        marginLeft: 8,
        flex: 1
    },
    addBtn: { padding: 5 },
    itemCard: {
        borderWidth: 1,
        borderRadius: 12,
        padding: 15,
        marginBottom: 15,
        borderStyle: 'dashed',
    },
    itemHeader: {
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    itemNumber: { fontWeight: '600' },
    row: { marginTop: 10 },
    qtyInput: {
        backgroundColor: '#E3F2FD',
        borderColor: '#2196F3',
        fontWeight: 'bold',
        fontSize: 18,
    },
    feeRow: { alignItems: 'center' },
    feeInput: { width: 120 },
    currency: { fontSize: 18, fontWeight: 'bold', marginHorizontal: 15 },
    submitBtn: {
        backgroundColor: '#504DFF',
        borderRadius: 12,
        padding: 18,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 10,
    },
    submitBtnDisabled: { opacity: 0.7 },
    submitBtnText: { color: 'white', fontSize: 18, fontWeight: 'bold' },
});
