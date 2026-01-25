import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../utils/theme';
import { useLanguage } from '../../utils/i18n';
import AddUserModal from '../../components/AddUserModal';
import EditUserModal from '../../components/EditUserModal';
import { usersApi } from '../../utils/api';

export default function ManagersListScreen() {
    const router = useRouter();
    const { colors, isDark } = useTheme();
    const { t, isRTL } = useLanguage();

    const [managers, setManagers] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isAddModalVisible, setAddModalVisible] = useState(false);
    const [editingUser, setEditingUser] = useState<any>(null);

    const handleDelete = async (id: number, name: string) => {
        Alert.alert(
            isRTL ? 'حذف المسؤول' : 'Delete Manager',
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
                                fetchManagers();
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

    const fetchManagers = useCallback(async () => {
        try {
            setIsLoading(true);
            const result = await usersApi.getManagers();
            if (result.success) {
                setManagers(result.data || []);
            }
        } catch (error) {
            console.error('Error fetching managers:', error);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchManagers();
    }, [fetchManagers]);

    const dynamicStyles = {
        container: { backgroundColor: colors.background },
        text: { color: colors.text },
        subText: { color: colors.subText },
        card: { backgroundColor: colors.card },
        header: { backgroundColor: colors.card, borderBottomColor: colors.border },
    };

    const renderManager = ({ item }: { item: any }) => (
        <TouchableOpacity
            style={[styles.managerCard, dynamicStyles.card]}
            onPress={() => router.push({ pathname: '/(owner)/manager/[id]', params: { id: item.id, name: item.name_ar || item.name } })}
        >
            <View style={[styles.cardRow, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                <View style={[styles.managerInfo, { alignItems: isRTL ? 'flex-start' : 'flex-end' }]}>
                    <Text style={[styles.managerName, dynamicStyles.text]}>{item.name_ar || item.name}</Text>
                    <Text style={[styles.zoneText, dynamicStyles.subText]}>📍 {item.phone || 'N/A'}</Text>
                    <View style={[styles.statusRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                        <View style={[styles.statusDot, item.is_available ? styles.onlineDot : styles.offlineDot]} />
                        <Text style={[styles.statusText, dynamicStyles.subText]}>
                            {item.is_available ? (isRTL ? 'متصل الآن' : 'Online') : (isRTL ? 'غير متصل' : 'Offline')}
                        </Text>
                    </View>
                </View>
                <Image
                    source={{ uri: 'https://ui-avatars.com/api/?name=' + (item.name_ar || item.name) + '&background=random' }}
                    style={[styles.avatar, { marginLeft: isRTL ? 15 : 0, marginRight: isRTL ? 0 : 15 }]}
                />
            </View>
            <View style={[styles.actionRow, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                <TouchableOpacity onPress={() => setEditingUser(item)} style={styles.editButton}>
                    <Ionicons name="create-outline" size={18} color="#504DFF" />
                    <Text style={[styles.editButtonText, { color: '#504DFF' }]}>{isRTL ? 'تعديل' : 'Edit'}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleDelete(item.id, item.name_ar || item.name)} style={[styles.editButton, { backgroundColor: 'rgba(255, 59, 48, 0.1)', marginLeft: 10 }]}>
                    <Ionicons name="trash-outline" size={18} color="#FF3B30" />
                    <Text style={[styles.editButtonText, { color: '#FF3B30' }]}>{isRTL ? 'حذف' : 'Delete'}</Text>
                </TouchableOpacity>
            </View>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={[styles.container, dynamicStyles.container]}>

            <View style={[styles.header, dynamicStyles.header, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name={isRTL ? "arrow-back" : "arrow-forward"} size={24} color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.headerTitle, dynamicStyles.text]}>{isRTL ? 'قائمة المسؤولين' : 'Managers List'}</Text>
            </View>

            {isLoading ? (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <ActivityIndicator size="large" color="#504DFF" />
                    <Text style={[dynamicStyles.subText, { marginTop: 10 }]}>{isRTL ? 'جاري التحميل...' : 'Loading...'}</Text>
                </View>
            ) : (
                <FlatList
                    data={managers}
                    keyExtractor={item => item.id?.toString()}
                    renderItem={renderManager}
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={
                        <View style={{ padding: 30, alignItems: 'center' }}>
                            <Ionicons name="people-outline" size={50} color={colors.subText} />
                            <Text style={[dynamicStyles.subText, { marginTop: 10 }]}>{isRTL ? 'لا يوجد مسؤولين' : 'No managers found'}</Text>
                        </View>
                    }
                />
            )}

            {/* FAB for Add Manager */}
            <TouchableOpacity
                style={[styles.fab, { backgroundColor: '#504DFF', left: isRTL ? 20 : undefined, right: isRTL ? undefined : 20 }]}
                onPress={() => setAddModalVisible(true)}
            >
                <Ionicons name="add" size={30} color="white" />
            </TouchableOpacity>

            <AddUserModal
                visible={isAddModalVisible}
                onClose={() => setAddModalVisible(false)}
                onUserAdded={fetchManagers}
                role="manager"
            />

            <EditUserModal
                visible={!!editingUser}
                user={editingUser}
                onClose={() => setEditingUser(null)}
                onSave={fetchManagers}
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
    listContent: {
        padding: 16,
    },
    managerCard: {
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
        width: 45,
        height: 45,
        borderRadius: 22.5,
    },
    managerInfo: {
        flex: 1,
    },
    managerName: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    zoneText: {
        fontSize: 12,
        marginVertical: 3,
    },
    statusRow: {
        alignItems: 'center',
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
        justifyContent: 'flex-end',
    },
    editButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 6,
        backgroundColor: 'rgba(80, 77, 255, 0.1)',
    },
    editButtonText: {
        fontSize: 14,
        fontWeight: '500',
        marginLeft: 4,
    },
});
