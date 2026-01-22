import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../../utils/theme';
import { useLanguage } from '../../../utils/i18n';

import { usersApi } from '../../../utils/api';
import AddUserModal from '../../../components/AddUserModal';

export default function ManagerDetailsScreen() {
    const { id, name } = useLocalSearchParams();
    const router = useRouter();
    const { colors, isDark } = useTheme();
    const { t, isRTL } = useLanguage();

    // State
    const [allDrivers, setAllDrivers] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isAddModalVisible, setAddModalVisible] = useState(false);

    // Fetch drivers
    const fetchDrivers = async () => {
        try {
            setIsLoading(true);
            const result = await usersApi.getUsers('courier', false); // Get all couriers, even inactive if needed
            if (result.success) {
                setAllDrivers(result.data || []);
            }
        } catch (error) {
            console.error('Error fetching drivers:', error);
        } finally {
            setIsLoading(false);
        }
    };

    React.useEffect(() => {
        fetchDrivers();
    }, []);

    // Toggle assignment
    const toggleDriverAssignment = async (driverId: number, currentAssigned: boolean) => {
        // Optimistic update
        setAllDrivers(prev => prev.map(d =>
            d.id === driverId ? { ...d, supervisor_id: currentAssigned ? null : Number(id) } : d
        ));

        try {
            await usersApi.updateUser(driverId, {
                supervisor_id: currentAssigned ? (null as any) : Number(id)
            });
        } catch (error) {
            console.error('Error updating driver assignment:', error);
            // Revert on error
            fetchDrivers();
        }
    };

    const handleUserAdded = () => {
        fetchDrivers();
    };

    const dynamicStyles = {
        container: { backgroundColor: colors.background },
        text: { color: colors.text },
        subText: { color: colors.subText },
        card: { backgroundColor: colors.card },
        header: { backgroundColor: colors.card, borderBottomColor: colors.border },
    };

    return (
        <SafeAreaView style={[styles.container, dynamicStyles.container]}>
            {/* Header */}
            <View style={[styles.header, dynamicStyles.header, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name={isRTL ? "arrow-back" : "arrow-forward"} size={24} color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.headerTitle, dynamicStyles.text, { textAlign: isRTL ? 'left' : 'right' }]}>
                    {isRTL ? 'إدارة المسؤول' : 'Manage Manager'}: {name}
                </Text>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent}>

                {/* Stats Section */}
                <Text style={[styles.sectionTitle, dynamicStyles.text, { textAlign: isRTL ? 'left' : 'right' }]}>
                    {isRTL ? 'إحصائيات الأداء' : 'Performance Stats'}
                </Text>
                <View style={[styles.statsRow, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                    <View style={[styles.statCard, { backgroundColor: isDark ? '#1E3A5F' : '#E3F2FD' }]}>
                        <Text style={[styles.statLabel, { color: isDark ? '#64B5F6' : '#1565C0' }]}>{isRTL ? 'اليوم' : 'Today'}</Text>
                        <Text style={[styles.statValue, { color: isDark ? '#64B5F6' : '#1565C0' }]}>0</Text>
                        <Text style={[styles.statSub, dynamicStyles.subText]}>{isRTL ? 'طلب' : 'Orders'}</Text>
                    </View>
                    <View style={[styles.statCard, { backgroundColor: isDark ? '#1B3E2F' : '#E8F5E9' }]}>
                        <Text style={[styles.statLabel, { color: isDark ? '#81C784' : '#2E7D32' }]}>{isRTL ? 'أسبوع' : 'Week'}</Text>
                        <Text style={[styles.statValue, { color: isDark ? '#81C784' : '#2E7D32' }]}>0</Text>
                        <Text style={[styles.statSub, dynamicStyles.subText]}>{isRTL ? 'طلب' : 'Orders'}</Text>
                    </View>
                    <View style={[styles.statCard, { backgroundColor: isDark ? '#3E2C1B' : '#FFF3E0' }]}>
                        <Text style={[styles.statLabel, { color: isDark ? '#FFB74D' : '#EF6C00' }]}>{isRTL ? 'شهر' : 'Month'}</Text>
                        <Text style={[styles.statValue, { color: isDark ? '#FFB74D' : '#EF6C00' }]}>0</Text>
                        <Text style={[styles.statSub, dynamicStyles.subText]}>{isRTL ? 'طلب' : 'Orders'}</Text>
                    </View>
                </View>

                {/* Driver Assignment Section */}
                <Text style={[styles.sectionTitle, dynamicStyles.text, { marginTop: 30, textAlign: isRTL ? 'left' : 'right' }]}>
                    {isRTL ? 'تعيين المناديب' : 'Assign Drivers'}
                </Text>
                <Text style={[styles.sectionSubtitle, dynamicStyles.subText, { textAlign: isRTL ? 'left' : 'right' }]}>
                    {isRTL ? 'حدد المناديب التابعين لهذا المسؤول' : 'Select drivers for this manager'}
                </Text>

                <View style={[styles.driversList, dynamicStyles.card]}>
                    <View style={{ flexDirection: isRTL ? 'row' : 'row-reverse', justifyContent: 'space-between', marginBottom: 15, alignItems: 'center' }}>
                        <Text style={[styles.sectionTitle, dynamicStyles.text, { fontSize: 16, marginBottom: 0 }]}>
                            {isRTL ? 'قائمة المناديب' : 'Drivers List'}
                        </Text>
                    </View>

                    {allDrivers.map((driver) => {
                        const isAssigned = driver.supervisor_id === Number(id);
                        return (
                            <View key={driver.id} style={[styles.driverRow, { flexDirection: isRTL ? 'row' : 'row-reverse', borderBottomColor: colors.border }]}>
                                <TouchableOpacity
                                    style={[styles.driverInfo, { flexDirection: isRTL ? 'row' : 'row-reverse', flex: 1 }]}
                                    onPress={() => router.push({ pathname: '/(owner)/driver/[id]', params: { id: driver.id, name: driver.name_ar || driver.name } })}
                                >
                                    <Ionicons name="stats-chart" size={24} color="#504DFF" style={{ marginHorizontal: 5 }} />
                                    <Ionicons name="person-circle-outline" size={40} color={colors.icon} />
                                    <View>
                                        <Text style={[styles.driverName, dynamicStyles.text, { marginLeft: isRTL ? 0 : 10, marginRight: isRTL ? 10 : 0 }]}>{driver.name_ar || driver.name || driver.username}</Text>
                                        {driver.supervisor_id && driver.supervisor_id !== Number(id) && (
                                            <Text style={{ fontSize: 10, color: colors.subText, marginLeft: isRTL ? 0 : 10, marginRight: isRTL ? 10 : 0 }}>
                                                {isRTL ? 'معين لمدير آخر' : 'Assigned to other'}
                                            </Text>
                                        )}
                                    </View>
                                </TouchableOpacity>
                                <Switch
                                    value={isAssigned}
                                    onValueChange={() => toggleDriverAssignment(driver.id, isAssigned)}
                                    trackColor={{ false: colors.border, true: '#4CAF50' }}
                                    thumbColor={'white'}
                                />
                            </View>
                        );
                    })}
                </View>

                {/* Save Button */}
                <TouchableOpacity style={styles.saveButton} onPress={() => router.back()}>
                    <Text style={styles.saveButtonText}>{isRTL ? 'حفظ التغييرات' : 'Save Changes'}</Text>
                </TouchableOpacity>

                <View style={{ height: 80 }} />

            </ScrollView>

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
                onUserAdded={handleUserAdded}
                role="driver"
            />

        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: { padding: 20, alignItems: 'center', borderBottomWidth: 1 },
    backButton: { padding: 5 },
    headerTitle: { fontSize: 18, fontWeight: 'bold', flex: 1, marginHorizontal: 10 },
    scrollContent: { padding: 20 },
    sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 10 },
    sectionSubtitle: { fontSize: 14, marginBottom: 15 },
    statsRow: { justifyContent: 'space-between' },
    statCard: { width: '31%', padding: 15, borderRadius: 15, alignItems: 'center', elevation: 2 },
    statLabel: { fontSize: 14, fontWeight: '600', marginBottom: 5 },
    statValue: { fontSize: 24, fontWeight: 'bold' },
    statSub: { fontSize: 12 },
    driversList: { borderRadius: 15, padding: 10, elevation: 2 },
    driverRow: { alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 10, borderBottomWidth: 1 },
    driverInfo: { alignItems: 'center' },
    driverName: { fontSize: 16 },
    saveButton: { marginTop: 30, backgroundColor: '#504DFF', padding: 15, borderRadius: 12, alignItems: 'center', shadowColor: '#504DFF', shadowOpacity: 0.3, shadowRadius: 5, elevation: 4 },
    saveButtonText: { color: 'white', fontSize: 18, fontWeight: 'bold' },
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
