import React from 'react';
import { View, StyleSheet, TouchableOpacity, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import DriverAnalytics from '../../components/DriverAnalytics';
import { useTheme } from '../../utils/theme';
import { useLanguage } from '../../utils/i18n';
import { ORDERS_HISTORY, USERS_DB } from '../../utils/mockData';
import { SessionManager } from '../../utils/session'; // Assuming we can get current user

export default function MyStatsScreen() {
    const router = useRouter();
    const { colors, isDark } = useTheme();
    const { t, isRTL } = useLanguage();

    const [currentUser, setCurrentUser] = React.useState<any>(USERS_DB.driver[0]);

    React.useEffect(() => {
        const fetchSession = async () => {
            const session = await SessionManager.getSession();
            if (session?.username) {
                const found = USERS_DB.driver.find(d => d.user === session.username);
                if (found) setCurrentUser(found);
            }
        };
        fetchSession();
    }, []);

    const dynamicStyles = {
        container: { backgroundColor: colors.background },
        header: { borderBottomColor: colors.border, backgroundColor: colors.card },
        text: { color: colors.text }
    };

    return (
        <SafeAreaView style={[styles.container, dynamicStyles.container]}>
            <View style={[styles.header, dynamicStyles.header, { flexDirection: isRTL ? 'row' : 'row-reverse' }]}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name={isRTL ? "arrow-back" : "arrow-forward"} size={24} color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.headerTitle, dynamicStyles.text]}>{isRTL ? 'إحصائياتي' : 'My Stats'}</Text>
            </View>

            <View style={styles.content}>
                <DriverAnalytics
                    driverId={currentUser.id}
                    driverName={currentUser.name}
                    history={ORDERS_HISTORY}
                />
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: { padding: 15, alignItems: 'center', borderBottomWidth: 1, elevation: 2 },
    backButton: { padding: 5 },
    headerTitle: { fontSize: 18, fontWeight: 'bold', marginHorizontal: 15 },
    content: { flex: 1, padding: 15 }
});
