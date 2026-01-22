import { Stack } from 'expo-router';
import React from 'react';

export default function OwnerLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="drivers" />
      <Stack.Screen name="managers" />
      <Stack.Screen name="driver/[id]" />
      <Stack.Screen name="orders/index" />
    </Stack>
  );
}
