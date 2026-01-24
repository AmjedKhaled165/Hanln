import { Stack, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { SessionManager } from '../../utils/session';

export default function ManagerLayout() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkRole = async () => {
      try {
        const session = await SessionManager.getSession();
        if (!session || session.role !== 'manager') {
          // Redirect unauthorized users
          router.replace('/auth/login');
        }
      } catch (e) {
        router.replace('/auth/login');
      } finally {
        setIsLoading(false);
      }
    };
    checkRole();
  }, []);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#504DFF" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="driver/[id]" />
      <Stack.Screen name="orders/index" />
      <Stack.Screen name="orders/create" />
      <Stack.Screen name="orders/edit" />
    </Stack>
  );
}
