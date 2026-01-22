import { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { SessionManager } from '../utils/session';

export default function Index() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const check = async () => {
            try {
                const route = await SessionManager.checkSession();
                if (route) {
                    router.replace(route as any);
                } else {
                    router.replace('/auth/login');
                }
            } catch (e) {
                console.error(e);
                router.replace('/auth/login');
            } finally {
                setIsLoading(false);
            }
        };
        check();
    }, []);

    return (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <ActivityIndicator size="large" color="#504DFF" />
        </View>
    );
}
