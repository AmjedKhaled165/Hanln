import { Stack } from 'expo-router';
import React from 'react';

export default function ManagerLayout() {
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
