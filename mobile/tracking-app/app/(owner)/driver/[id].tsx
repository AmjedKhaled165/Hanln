import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ScrollView, Dimensions, LayoutAnimation, Platform, UIManager, Alert, Linking } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import io from 'socket.io-client';
import TrackingMap from '@/components/TrackingMap';
import { useTheme } from '@/utils/theme';
import { useLanguage } from '@/utils/i18n';
import { usersApi } from '@/utils/api';
import { SOCKET_URL } from '@/utils/config';

// Enable LayoutAnimation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}


export default function DriverMonitorScreen() {
    const { id, driverName, driverUsername } = useLocalSearchParams();
    const router = useRouter();
    const { colors, isDark } = useTheme();
    const { t, isRTL } = useLanguage();

    const [location, setLocation] = useState<{ latitude: number; longitude: number; heading?: number; speed?: number } | null>(null);
    const [isConnected, setIsConnected] = useState(false);
    const [isMapExpanded, setIsMapExpanded] = useState(false);
    const [isDriverOnline, setIsDriverOnline] = useState(false);
    const [lastUpdate, setLastUpdate] = useState<string | null>(null);
    const [driverInfo, setDriverInfo] = useState<any>(null);

    // Fetch driver info for phone number
    useEffect(() => {
        const fetchDriverInfo = async () => {
            try {
                const result = await usersApi.getUserById(Number(id));
                if (result.success) {
                    setDriverInfo(result.data);
                }
            } catch (error) {
                console.error('Error fetching driver info:', error);
            }
        };
        fetchDriverInfo();
    }, [id]);

    // Handle phone call
    const handleCall = () => {
        const phone = driverInfo?.phone;
        if (phone) {
            Linking.openURL(`tel:${phone}`);
        } else {
            Alert.alert(isRTL ? 'تنبيه' : 'Notice', isRTL ? 'لا يوجد رقم هاتف لهذا المندوب' : 'No phone number available');
        }
    };

    // Handle WhatsApp
    const handleWhatsApp = () => {
        let phone = driverInfo?.phone;
        if (phone) {
            // Remove any non-digit characters and add country code if needed
            phone = phone.replace(/\D/g, '');
            if (!phone.startsWith('20') && !phone.startsWith('+20')) {
                phone = '20' + phone; // Egypt country code
            }
            const message = isRTL ? 'مرحبا، معك الإدارة من تطبيق حالاً' : 'Hello, this is management from Halan app';
            Linking.openURL(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`);
        } else {
            Alert.alert(isRTL ? 'تنبيه' : 'Notice', isRTL ? 'لا يوجد رقم هاتف لهذا المندوب' : 'No phone number available');
        }
    };

    const dynamicStyles = {
        container: { backgroundColor: colors.background },
        text: { color: colors.text },
        subText: { color: colors.subText },
        card: { backgroundColor: colors.card },
        topBar: { backgroundColor: colors.card, borderBottomColor: colors.border },
    };

    useEffect(() => {
        // We need a username to track. If passed in params, good. If not, wait for driverInfo.
        const targetUsername = driverUsername || driverInfo?.username;

        if (!targetUsername) {
            console.log('⏳ Waiting for driver username to start tracking...');
            return;
        }

        const socket = io(SOCKET_URL, {
            transports: ['websocket', 'polling'],
            reconnection: true,
            reconnectionAttempts: Infinity,
            reconnectionDelay: 1000,
        });

        socket.on('connect', () => {
            console.log('🔌 Connected to tracking server');
            setIsConnected(true);
            // Join the room to receive updates for this specific driver (use username, not id)
            console.log('👀 Joining driver tracking room:', targetUsername);
            socket.emit('join-driver-tracking', targetUsername);
        });

        socket.on('updateLocation', (data) => {
            console.log('📍 Received driver location:', data);
            setLocation({
                latitude: data.latitude,
                longitude: data.longitude,
                heading: data.heading || 0,
                speed: data.speed || 0,
            });
            setIsDriverOnline(true);
            setLastUpdate(data.timestamp || new Date().toISOString());
        });

        socket.on('driver-status-changed', (data) => {
            if (data.driverId === id || data.driverId === Number(id) || data.driverId === targetUsername) {
                setIsDriverOnline(data.status === 'online');
                if (data.status === 'offline') {
                    console.log('📍 Driver went offline');
                }
            }
        });

        socket.on('disconnect', () => {
            console.log('🔌 Disconnected from tracking server');
            setIsConnected(false);
        });

        return () => {
            socket.disconnect();
        };
    }, [id, driverUsername, driverInfo]);


    const toggleMapSize = () => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setIsMapExpanded(!isMapExpanded);
    };

    return (
        <View style={[styles.container, dynamicStyles.container]}>
            <SafeAreaView edges={['top']} style={{ flex: 1 }}>

                {/* Header / Top Bar */}
                <View style={[styles.topBar, dynamicStyles.topBar, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                    <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
                        <Ionicons name={isRTL ? "arrow-back" : "arrow-forward"} size={24} color={colors.text} />
                    </TouchableOpacity>
                    <Text style={[styles.screenTitle, dynamicStyles.text, { textAlign: isRTL ? 'left' : 'right' }]}>
                        {isRTL ? 'متابعة المندوب' : 'Track Driver'}: {driverName}
                    </Text>
                </View>

                {/* Map Container */}
                <View style={[styles.mapContainer, isMapExpanded ? styles.mapExpanded : styles.mapCollapsed]}>
                    <TrackingMap
                        style={StyleSheet.absoluteFill}
                        location={location}
                        isConnected={isConnected}
                    />

                    <TouchableOpacity style={styles.resizeButton} onPress={toggleMapSize}>
                        <Ionicons name={isMapExpanded ? "contract" : "expand"} size={20} color="white" />
                    </TouchableOpacity>

                    <View style={styles.mapStatusBadge}>
                        <View style={[styles.statusDot, isConnected ? styles.dotGreen : styles.dotRed]} />
                        <Text style={styles.mapStatusText}>{isConnected ? (isRTL ? 'متصل' : 'Connected') : (isRTL ? 'منقطع' : 'Disconnected')}</Text>
                    </View>
                </View>

                {/* Content Area */}
                {!isMapExpanded && (
                    <View style={styles.contentContainer}>
                        <ScrollView contentContainerStyle={styles.scrollContent}>
                            <View style={[styles.card, dynamicStyles.card]}>
                                <View style={[styles.cardHeader, { borderBottomColor: colors.border, flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                                    <Text style={[styles.cardTitle, dynamicStyles.text]}>{isRTL ? 'بيانات الطلب' : 'Order Data'} #{id}</Text>
                                    <Ionicons name="document-text-outline" size={20} color="#504DFF" />
                                </View>
                                <View style={[styles.infoRow, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                                    <Text style={[styles.infoLabel, dynamicStyles.subText]}>{isRTL ? 'السرعة الحالية:' : 'Current Speed:'}</Text>
                                    <Text style={[styles.infoValue, dynamicStyles.text]}>-- {isRTL ? 'كم/س' : 'km/h'}</Text>
                                </View>
                                <View style={[styles.infoRow, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                                    <Text style={[styles.infoLabel, dynamicStyles.subText]}>{isRTL ? 'المسافة المقطوعة:' : 'Distance Traveled:'}</Text>
                                    <Text style={[styles.infoValue, dynamicStyles.text]}>-- {isRTL ? 'كم' : 'km'}</Text>
                                </View>
                            </View>

                            <View style={[styles.card, dynamicStyles.card]}>
                                <View style={[styles.cardHeader, { borderBottomColor: colors.border, flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                                    <Text style={[styles.cardTitle, dynamicStyles.text]}>{isRTL ? 'تفاصيل الشحنة' : 'Shipment Details'}</Text>
                                    <Ionicons name="cube-outline" size={20} color="#FF9800" />
                                </View>
                                <Text style={[styles.placeholderText, dynamicStyles.subText, { textAlign: isRTL ? 'right' : 'left' }]}>
                                    {isRTL ? 'سيتم إضافة تفاصيل المنتجات هنا...' : 'Product details will be added here...'}
                                </Text>
                            </View>

                        </ScrollView>

                        <View style={[styles.footerActions, { backgroundColor: colors.card, borderTopColor: colors.border, flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                            <TouchableOpacity style={styles.callButton} onPress={handleCall}>
                                <Ionicons name="call" size={24} color="white" style={{ marginHorizontal: 10 }} />
                                <Text style={styles.actionButtonText}>{isRTL ? 'اتصال' : 'Call'}</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.whatsappButton} onPress={handleWhatsApp}>
                                <Ionicons name="logo-whatsapp" size={24} color="white" style={{ marginHorizontal: 10 }} />
                                <Text style={styles.actionButtonText}>{isRTL ? 'واتساب' : 'WhatsApp'}</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                )}
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    topBar: { alignItems: 'center', paddingHorizontal: 20, paddingVertical: 15, borderBottomWidth: 1 },
    backButton: { padding: 5 },
    screenTitle: { fontSize: 18, fontWeight: 'bold', flex: 1 },
    mapContainer: { overflow: 'hidden', position: 'relative', backgroundColor: '#ddd' },
    mapExpanded: { flex: 1, margin: 0, borderRadius: 0 },
    mapCollapsed: { height: 180, margin: 15, borderRadius: 20, elevation: 5, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10 },
    resizeButton: { position: 'absolute', bottom: 15, left: 15, backgroundColor: 'rgba(0,0,0,0.6)', width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', zIndex: 10 },
    mapStatusBadge: { position: 'absolute', top: 15, right: 15, backgroundColor: 'rgba(255,255,255,0.9)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, flexDirection: 'row-reverse', alignItems: 'center' },
    mapStatusText: { fontSize: 12, fontWeight: 'bold', color: '#333' },
    statusDot: { width: 8, height: 8, borderRadius: 4, marginLeft: 6 },
    dotGreen: { backgroundColor: '#4CAF50' },
    dotRed: { backgroundColor: '#F44336' },
    contentContainer: { flex: 1 },
    scrollContent: { padding: 15, paddingTop: 0 },
    card: { borderRadius: 16, padding: 20, marginBottom: 15, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 5, elevation: 2 },
    cardHeader: { alignItems: 'center', marginBottom: 15, borderBottomWidth: 1, paddingBottom: 10, justifyContent: 'space-between' },
    cardTitle: { fontSize: 16, fontWeight: 'bold' },
    infoRow: { justifyContent: 'space-between', marginBottom: 8 },
    infoLabel: { fontSize: 14 },
    infoValue: { fontWeight: '600', fontSize: 14 },
    placeholderText: { fontStyle: 'italic', marginTop: 10 },
    footerActions: { flexDirection: 'row-reverse', padding: 15, borderTopWidth: 1 },
    callButton: { flex: 1, backgroundColor: '#4CAF50', borderRadius: 12, height: 50, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginHorizontal: 5 },
    whatsappButton: { flex: 1, backgroundColor: '#25D366', borderRadius: 12, height: 50, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginHorizontal: 5 },
    actionButtonText: { color: 'white', fontWeight: 'bold', fontSize: 16 }
});
