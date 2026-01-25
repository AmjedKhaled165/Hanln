import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, Alert, ActivityIndicator, Switch } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../utils/theme';
import { useLanguage } from '../../utils/i18n';
import AddUserModal from '../../components/AddUserModal';
import EditUserModal from '../../components/EditUserModal';
import { usersApi } from '../../utils/api';

export default function OwnerDriversScreen() {
    const router = useRouter();
    const { colors, isDark } = useTheme();
    const { t, isRTL } = useLanguage();

    const [drivers, setDrivers] = useState<any[]>([]);
    const [managers, setManagers] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isAddModalVisible, setAddModalVisible] = useState(false);
    const [editingUser, setEditingUser] = useState<any>(null);

    const handleDelete = async (id: number, name: string) => {
        Alert.alert(
            isRTL ? 'حذف المندوب' : 'Delete Courier',
            isRTL ? `هل أنت متأكد من حذف ${name}؟ لا يمكن التراجع عن هذا الإجراء.` : `Are you sure you want to delete ${name}? This action cannot be undone.`,
            [
                { text: isRTL ? 'إلغاء' : 'Cancel', style: 'cancel' },
                {
                    text: isRTL ? 'حذف' : 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            const result = await usersApi.deleteUser(id);
                            if (result.success) {
                                fetchData();
                            } else {
                                Alert.alert(isRTL ? 'خطأ' : 'Error', result.message || 'Failed to delete');
                            }
                        } catch (error: any) {
                            Alert.alert(isRTL ? 'خطأ' : 'Error', error.message || 'Failed to delete');
                        }
                    }
                }
            ]
        );
    };

    const fetchData = useCallback(async () => {
        try {
            setIsLoading(true);
            console.log('Fetching drivers...');
            // Fetch all drivers (owner sees all)
            const driversResult = await usersApi.getDrivers();
            console.log('Drivers result:', driversResult);
            const managersResult = await usersApi.getManagers();
            console.log('Managers result:', managersResult);

            if (driversResult.success) {
                setDrivers(driversResult.data || []);
            }
            if (managersResult.success) {
                setManagers(managersResult.data || []);
            }
        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleToggleAvailability = async (driverId: number, currentStatus: boolean) => {
        try {
            await usersApi.toggleAvailability(driverId, !currentStatus);
            setDrivers(prev => prev.map(d =>
                d.id === driverId ? { ...d, is_available: !currentStatus } : d
            ));
        } catch (error) {
            Alert.alert(isRTL ? 'خطأ' : 'Error', isRTL ? 'فشل تغيير الحالة' : 'Failed to update status');
        }
    };

    const getManagerName = (supervisorId: number | null) => {
        if (!supervisorId) return isRTL ? 'غير معين' : 'Unassigned';
        const manager = managers.find(m => m.id === supervisorId);
        return manager?.name_ar || manager?.name || (isRTL ? 'غير معين' : 'Unassigned');
    };

    const dynamicStyles = {
        container: { backgroundColor: colors.background },
        text: { color: colors.text },
        subText: { color: colors.subText },
        card: { backgroundColor: colors.card },
        header: { backgroundColor: colors.card, borderBottomColor: colors.border },
    };

    const renderDriver = ({ item }: { item: any }) => (
        <TouchableOpacity
            style={[styles.driverCard, dynamicStyles.card]}
            onPress={() => router.push({ pathname: '/(owner)/driver/[id]', params: { id: item.id, driverName: item.name_ar, driverUsername: item.username } })}
        >
            <View style={[styles.cardRow, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                <View style={[styles.driverInfo, { alignItems: isRTL ? 'flex-start' : 'flex-end' }]}>
                    <Text style={[styles.driverName, dynamicStyles.text]}>{item.name_ar || item.name}</Text>
                    <Text style={[styles.managerText, dynamicStyles.subText]}>
                        {isRTL ? 'المسؤول: ' : 'Manager: '}{getManagerName(item.supervisor_id)}
                    </Text>
                    <View style={[styles.statusRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                        <View style={[styles.statusDot, item.is_available ? styles.onlineDot : styles.offlineDot]} />
                        <Text style={[styles.statusText, dynamicStyles.subText]}>
                            {item.is_available ? (isRTL ? 'متاح' : 'Available') : (isRTL ? 'غير متاح' : 'Unavailable')}
                        </Text>
                    </View>
                </View>
                <Image
                    source={{ uri: 'https://ui-avatars.com/api/?name=' + (item.name_ar || item.name) + '&background=random' }}
                    style={[styles.avatar, { marginLeft: isRTL ? 15 : 0, marginRight: isRTL ? 0 : 15 }]}
                />
            </View>
            <View style={[styles.actionRow, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                <Switch
                    value={item.is_available}
                    onValueChange={() => handleToggleAvailability(item.id, item.is_available)}
                    trackColor={{ false: '#767577', true: '#81b0ff' }}
                    thumbColor={item.is_available ? '#4CAF50' : '#f4f3f4'}
                />
                <TouchableOpacity onPress={() => setEditingUser(item)} style={{ marginHorizontal: 10 }}>
                    <Ionicons name="create-outline" size={22} color="#504DFF" />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleDelete(item.id, item.name_ar || item.name)} style={{ marginHorizontal: 10 }}>
                    <Ionicons name="trash-outline" size={22} color="#FF3B30" />
                </TouchableOpacity>
                <Ionicons name="stats-chart" size={20} color={colors.subText} style={{ marginHorizontal: 10 }} />
            </View>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={[styles.container, dynamicStyles.container]}>
            <View style={[styles.header, dynamicStyles.header, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name={isRTL ? "arrow-back" : "arrow-forward"} size={24} color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.headerTitle, dynamicStyles.text]}>{isRTL ? 'قائمة المناديب' : 'Drivers List'}</Text>
            </View>

            {/* Stats Summary */}
            <View style={[styles.statsContainer, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                <View style={[styles.statCard, dynamicStyles.card]}>
                    <Text style={styles.statNumber}>{drivers.length}</Text>
                    <Text style={[styles.statLabel, dynamicStyles.subText]}>{isRTL ? 'إجمالي المناديب' : 'Total Drivers'}</Text>
                </View>
                <View style={[styles.statCard, dynamicStyles.card]}>
                    <Text style={[styles.statNumber, { color: '#4CAF50' }]}>{drivers.filter(d => d.is_available).length}</Text>
                    <Text style={[styles.statLabel, dynamicStyles.subText]}>{isRTL ? 'متاح' : 'Available'}</Text>
                </View>
                <View style={[styles.statCard, dynamicStyles.card]}>
                    <Text style={[styles.statNumber, { color: '#FF9800' }]}>{drivers.filter(d => !d.supervisor_id).length}</Text>
                    <Text style={[styles.statLabel, dynamicStyles.subText]}>{isRTL ? 'غير معين' : 'Unassigned'}</Text>
                </View>
            </View>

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

            <AddUserModal
                visible={isAddModalVisible}
                onClose={() => setAddModalVisible(false)}
                onUserAdded={fetchData}
                role="driver"
            />

            <EditUserModal
                visible={!!editingUser}
                user={editingUser}
                onClose={() => setEditingUser(null)}
                onSave={fetchData}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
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
    header: {
        padding: 20,
        alignItems: 'center',
        borderBottomWidth: 1,
    },
    backButton: {
        padding: 5,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        flex: 1,
        textAlign: 'center',
        marginRight: -30,
    },
    statsContainer: {
        padding: 16,
        justifyContent: 'space-between',
    },
    statCard: {
        flex: 1,
        padding: 15,
        marginHorizontal: 5,
        borderRadius: 15,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 5,
        elevation: 2,
    },
    statNumber: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#504DFF',
    },
    statLabel: {
        fontSize: 11,
        marginTop: 5,
        textAlign: 'center',
    },
    listContent: {
        padding: 16,
    },
    driverCard: {
        borderRadius: 15,
        padding: 15,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 5,
        elevation: 2,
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
        fontSize: 16,
        fontWeight: 'bold',
    },
    managerText: {
        fontSize: 12,
        marginVertical: 3,
    },
    statusRow: {
        alignItems: 'center',
        marginTop: 5,
    },
    statusDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginHorizontal: 6,
    },
    onlineDot: { backgroundColor: '#4CAF50' },
    offlineDot: { backgroundColor: '#9E9E9E' },
    statusText: {
        fontSize: 12,
    },
    actionRow: {
        marginTop: 10,
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: '#eee',
        alignItems: 'center',
        justifyContent: 'space-between',
    }
});
