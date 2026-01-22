import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../utils/theme';
import { useLanguage } from '../../utils/i18n';
import AddUserModal from '../../components/AddUserModal';
import { usersApi } from '../../utils/api';

export default function ManagerDashboard() {
    const router = useRouter();
    const { colors, isDark } = useTheme();
    const { t, isRTL } = useLanguage();

    const [drivers, setDrivers] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isAddModalVisible, setAddModalVisible] = useState(false);

    const fetchDrivers = useCallback(async () => {
        try {
            setIsLoading(true);
            const result = await usersApi.getDrivers();
            if (result.success) {
                setDrivers(result.data || []);
            }
        } catch (error) {
            console.error('Error fetching drivers:', error);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchDrivers();
    }, [fetchDrivers]);

    const dynamicStyles = {
        container: { backgroundColor: colors.background },
        text: { color: colors.text },
        subText: { color: colors.subText },
        card: { backgroundColor: colors.card },
    };

    const renderDriver = ({ item }: { item: any }) => (
        <TouchableOpacity
            style={[styles.card, dynamicStyles.card]}
            onPress={() => item.is_available ? router.push(`/(manager)/driver/${item.id}?driverName=${item.name_ar}&driverUsername=${item.username}`) : Alert.alert('', isRTL ? 'المندوب غير متاح حالياً' : 'Driver unavailable')}
        >
            <View style={[styles.cardRow, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                <View style={[styles.driverInfo, { alignItems: isRTL ? 'flex-start' : 'flex-end' }]}>
                    <Text style={[styles.driverName, dynamicStyles.text]}>{item.name_ar || item.name}</Text>
                    <View style={[styles.statusRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                        <View style={[styles.statusDot, item.is_available ? styles.activeDot : styles.offlineDot]} />
                        <Text style={[styles.statusText, dynamicStyles.subText]}>{item.is_available ? (isRTL ? 'متاح' : 'Available') : (isRTL ? 'غير متاح' : 'Unavailable')}</Text>
                    </View>
                </View>
                <Image
                    source={{ uri: 'https://ui-avatars.com/api/?name=' + (item.name_ar || item.name) + '&background=random' }}
                    style={[styles.avatar, { marginLeft: isRTL ? 15 : 0, marginRight: isRTL ? 0 : 15 }]}
                />
            </View>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={[styles.container, dynamicStyles.container]}>
            <StatusBar style={isDark ? 'light' : 'light'} />

            {/* Gradient Header */}
            <LinearGradient
                colors={isDark ? ['#121212', '#2C2C2C'] : ['#624AF2', '#504DFF']}
                style={styles.header}
            >
                <View style={{ flexDirection: isRTL ? 'row' : 'row-reverse', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View>
                        <Text style={styles.headerTitle}>{isRTL ? 'إدارة المناديب' : 'Driver Management'}</Text>
                        <Text style={styles.subTitle}>{isRTL ? 'متابعة حية للأسطول' : 'Live Fleet Tracking'}</Text>
                    </View>
                    <TouchableOpacity onPress={() => router.push({ pathname: '/profile/settings', params: { role: 'Manager' } })}>
                        <Ionicons name="settings-sharp" size={26} color="white" />
                    </TouchableOpacity>
                </View>
            </LinearGradient>

            {isLoading ? (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <ActivityIndicator size="large" color="#504DFF" />
                    <Text style={[dynamicStyles.subText, { marginTop: 10 }]}>{isRTL ? 'جاري التحميل...' : 'Loading...'}</Text>
                </View>
            ) : (
                <FlatList
                    data={drivers}
                    keyExtractor={item => item.id?.toString()}
                    renderItem={renderDriver}
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={
                        <View style={{ padding: 30, alignItems: 'center' }}>
                            <Ionicons name="car-outline" size={50} color={colors.subText} />
                            <Text style={[dynamicStyles.subText, { marginTop: 10 }]}>{isRTL ? 'لا يوجد مناديب' : 'No drivers found'}</Text>
                        </View>
                    }
                />
            )}

            {/* FAB for Add Driver */}
            <TouchableOpacity
                style={[styles.fab, { backgroundColor: '#504DFF', left: isRTL ? 20 : undefined, right: isRTL ? undefined : 20 }]}
                onPress={() => setAddModalVisible(true)}
            >
                <Ionicons name="add" size={30} color="white" />
            </TouchableOpacity>

            {/* FAB for Orders Management */}
            <TouchableOpacity
                style={[styles.fab, { backgroundColor: '#FF6B35', left: isRTL ? 20 : undefined, right: isRTL ? undefined : 20, bottom: 100 }]}
                onPress={() => router.push('/(manager)/orders')}
            >
                <Ionicons name="list" size={26} color="white" />
            </TouchableOpacity>

            <AddUserModal
                visible={isAddModalVisible}
                onClose={() => setAddModalVisible(false)}
                onUserAdded={fetchDrivers}
                role="driver"
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        padding: 24,
        paddingTop: 40,
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
        marginBottom: 15,
        shadowColor: '#504DFF',
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 8,
    },
    headerTitle: {
        fontSize: 26,
        fontWeight: 'bold',
        color: '#fff',
        textAlign: 'center',
        marginBottom: 5,
    },
    subTitle: {
        fontSize: 16,
        color: 'rgba(255,255,255,0.8)',
        textAlign: 'center',
    },
    listContent: {
        padding: 16,
        paddingTop: 0,
    },
    card: {
        borderRadius: 20,
        padding: 20,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOpacity: 0.08,
        shadowRadius: 15,
        elevation: 3,
    },
    cardRow: {
        alignItems: 'center',
    },
    avatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
    },
    driverInfo: {
        flex: 1,
    },
    driverName: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 5,
    },
    statusRow: {
        alignItems: 'center',
    },
    statusText: {
        fontSize: 14,
        marginHorizontal: 6,
    },
    statusDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
    },
    activeDot: {
        backgroundColor: '#4CAF50',
    },
    offlineDot: {
        backgroundColor: '#9E9E9E',
    },
    activeOrderContainer: {
        marginTop: 15,
        paddingTop: 15,
        borderTopWidth: 1,
        justifyContent: 'space-between',
    },
    orderText: {
        color: '#504DFF',
        fontWeight: 'bold',
    },
    locationText: {
        fontSize: 12,
    },
    fab: {
        position: 'absolute',
        bottom: 30,
        width: 60,
        height: 60,
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 8,
        shadowColor: '#504DFF',
        shadowOpacity: 0.4,
        shadowRadius: 5,
    },
});
