import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../utils/theme';
import { useLanguage } from '../../utils/i18n';
import { useLocationStatus, locationService } from '../../utils/locationService';
import { SessionManager } from '../../utils/session';

// Mock Data
interface MockOrder {
  id: string;
  customer: string;
  address: string;
  time: string;
  status: string;
}
const MOCK_ORDERS: MockOrder[] = [];

export default function OrderListScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { t, isRTL } = useLanguage();

  // Monitor location tracking status (tracking is started on login)
  const { location, isTracking, isConnected } = useLocationStatus();

  // Try to start tracking if not active
  useEffect(() => {
    const startTrackingIfNeeded = async () => {
      if (!isTracking) {
        try {
          const session = await SessionManager.getSession();
          if (session?.username && session?.role === 'driver') {
            console.log('📍 Starting location tracking for:', session.username);
            await locationService.initialize(session.username);
            await locationService.startTracking();
          }
        } catch (error) {
          console.error('Failed to auto-start tracking:', error);
        }
      }
    };
    
    // Small delay to let the component mount
    const timer = setTimeout(startTrackingIfNeeded, 1000);
    return () => clearTimeout(timer);
  }, [isTracking]);

  // Manual start tracking function
  const handleStartTracking = async () => {
    try {
      const session = await SessionManager.getSession();
      if (session?.username) {
        await locationService.initialize(session.username);
        const started = await locationService.startTracking();
        if (started) {
          Alert.alert(isRTL ? 'نجح' : 'Success', isRTL ? 'تم بدء التتبع' : 'Tracking started');
        } else {
          Alert.alert(isRTL ? 'خطأ' : 'Error', isRTL ? 'فشل بدء التتبع - تأكد من السماح بالموقع' : 'Failed to start tracking - please allow location access');
        }
      }
    } catch (error) {
      console.error('Manual start tracking error:', error);
      Alert.alert(isRTL ? 'خطأ' : 'Error', isRTL ? 'حدث خطأ أثناء بدء التتبع' : 'Error starting tracking');
    }
  };

  const dynamicStyles = {
    container: { backgroundColor: colors.background },
    text: { color: colors.text },
    subText: { color: colors.subText },
    card: { backgroundColor: colors.card },
  };

  const renderItem = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={[styles.card, dynamicStyles.card]}
      onPress={() => router.push(`/(driver)/order/${item.id}`)}
    >
      <View style={[styles.cardHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
        <Text style={[styles.orderId, dynamicStyles.text]}>{t.orderId}{item.id}</Text>
        <View style={[styles.badge, item.status === 'Completed' ? styles.badgeSuccess : styles.badgePending]}>
          <Text style={styles.badgeText}>{item.status === 'Completed' ? t.completed : t.pending}</Text>
        </View>
      </View>

      <View style={[styles.cardBody, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
        <Text style={[styles.customerName, dynamicStyles.text]}>{item.customer}</Text>
        <Text style={[styles.address, dynamicStyles.subText, { textAlign: isRTL ? 'right' : 'left' }]}>{item.address}</Text>
        <Text style={[styles.time, dynamicStyles.subText]}>{item.time}</Text>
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
            <Text style={styles.headerTitle}>{t.currentOrders}</Text>
            <Text style={styles.subTitle}>{t.welcomeDriver}</Text>
          </View>
          <TouchableOpacity onPress={() => router.push({ pathname: '/profile/settings', params: { role: 'Driver', username: 'courier_01' } })}>
            <Ionicons name="settings-sharp" size={26} color="white" />
          </TouchableOpacity>
        </View>
        
        {/* Location Status Indicator - Tap to start if not tracking */}
        <TouchableOpacity 
          style={styles.locationStatus}
          onPress={!isTracking ? handleStartTracking : undefined}
          disabled={isTracking}
        >
          <View style={[styles.statusIndicator, isTracking ? styles.statusOnline : styles.statusOffline]} />
          <Text style={styles.statusText}>
            {isTracking 
              ? (isConnected ? (isRTL ? 'التتبع نشط' : 'Tracking Active') : (isRTL ? 'جاري الاتصال...' : 'Connecting...'))
              : (isRTL ? 'التتبع متوقف - اضغط للتفعيل' : 'Tracking Off - Tap to enable')
            }
          </Text>
        </TouchableOpacity>
      </LinearGradient>

      <View style={[styles.statsContainer, { padding: 15 }]}>
        <TouchableOpacity
          style={[styles.statsButton, { backgroundColor: '#FF9800', padding: 15, borderRadius: 12, flexDirection: isRTL ? 'row' : 'row-reverse', alignItems: 'center', justifyContent: 'center', marginBottom: 10 }]}
          onPress={() => router.push('/(driver)/orders')}
        >
          <Ionicons name="receipt" size={24} color="white" style={{ marginHorizontal: 8 }} />
          <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 16 }}>{isRTL ? 'عرض طلباتي' : 'View My Orders'}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.statsButton, { backgroundColor: colors.primary || '#504DFF', padding: 15, borderRadius: 12, flexDirection: isRTL ? 'row' : 'row-reverse', alignItems: 'center', justifyContent: 'center' }]}
          onPress={() => router.push('/(driver)/stats')}
        >
          <Ionicons name="stats-chart" size={24} color="white" style={{ marginHorizontal: 8 }} />
          <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 16 }}>{isRTL ? 'عرض تقرير الدخل والأداء' : 'View Performance & Income'}</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={MOCK_ORDERS}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={{ padding: 40, alignItems: 'center' }}>
            <Ionicons name="clipboard-outline" size={60} color={colors.subText} />
            <Text style={[dynamicStyles.subText, { marginTop: 15, fontSize: 16, textAlign: 'center' }]}>
              {isRTL ? 'لا توجد طلبات حالياً' : 'No orders available'}
            </Text>
          </View>
        }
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
  locationStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 15,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    alignSelf: 'center',
  },
  statusIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  statusOnline: {
    backgroundColor: '#4CAF50',
  },
  statusOffline: {
    backgroundColor: '#FF5722',
  },
  statusText: {
    color: 'white',
    fontSize: 13,
    fontWeight: '600',
  },
  statsContainer: {
    marginVertical: 10,
    alignItems: 'center',
  },
  statsButton: {
    width: '100%',
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 5,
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
    borderWidth: 0,
  },
  cardHeader: {
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  orderId: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  badgePending: {
    backgroundColor: '#FFF8E1',
  },
  badgeSuccess: {
    backgroundColor: '#E8F5E9',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#333',
  },
  cardBody: {
    width: '100%',
  },
  customerName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  address: {
    fontSize: 14,
    marginBottom: 8,
  },
  time: {
    fontSize: 12,
  },
});
