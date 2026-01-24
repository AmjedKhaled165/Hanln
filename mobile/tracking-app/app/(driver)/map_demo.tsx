import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, Dimensions, Alert, Platform } from 'react-native';

import TrackingMap from '../../components/TrackingMap';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import io from 'socket.io-client';

import { SOCKET_URL } from '../../utils/config';

const LOCATION_TASK_NAME = 'background-location-task';

// Initialize Socket
const socket = io(SOCKET_URL, {
  transports: ['websocket', 'polling'],
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
});


// Define Background Task (Native Only)
if (Platform.OS !== 'web') {
  TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }) => {
    if (error) {
      console.error("Location Task Error:", error);
      return;
    }
    if (data) {
      // @ts-ignore
      const { locations } = data;
      const location = locations[0];
      if (location) {
        console.log('Background Location:', location.coords);
        socket.emit('sendLocation', {
          orderId: 'order-123', // Hardcoded for demo/testing
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          heading: location.coords.heading,
        });
      }
    }
  });
}

export default function DriverApp() {
  const [location, setLocation] = useState<{ latitude: number; longitude: number; heading?: number } | null>(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    (async () => {
      // 1. Request Permissions
      let { status: fgStatus } = await Location.requestForegroundPermissionsAsync();
      if (fgStatus !== 'granted') {
        // @ts-ignore
        setErrorMsg('Permission to access location was denied');
        return;
      }

      // 3. Start Background Tracking (Native Only)
      if (Platform.OS !== 'web') {
        const { status: bgStatus } = await Location.requestBackgroundPermissionsAsync();
        if (bgStatus !== 'granted') {
          console.log('Background permission not granted');
        }

        await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
          accuracy: Location.Accuracy.High,
          timeInterval: 10000,
          distanceInterval: 10,
          showsBackgroundLocationIndicator: true,
          foregroundService: {
            notificationTitle: "Delivery Tracking",
            notificationBody: "Sharing your location with admin...",
          },
        });
      } else {
        // Simple foreground poll for web
        console.log("Starting web location polling...");
        const updateWebLocation = async () => {
          try {
            const current = await Location.getCurrentPositionAsync({});
            setLocation({
              latitude: current.coords.latitude,
              longitude: current.coords.longitude,
              heading: current.coords.heading || 0,
            });
            socket.emit('sendLocation', {
              orderId: 'order-123',
              latitude: current.coords.latitude,
              longitude: current.coords.longitude,
              heading: current.coords.heading,
            });
          } catch (e) {
            console.error("Web location error:", e);
          }
        };

        // Initial update
        updateWebLocation();

        // Poll every 5 seconds
        const interval = setInterval(updateWebLocation, 5000);
        return () => clearInterval(interval);
      }
    })();

    // Socket Connection Status
    if (socket.connected) {
      console.log('Socket already connected');
      setIsConnected(true);
    }

    socket.on('connect', () => {
      console.log('Socket Connected');
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('Socket Disconnected');
      setIsConnected(false);
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
    };
  }, []);

  return (
    <View style={styles.container}>
      <TrackingMap
        style={styles.map}
        location={location}
        isConnected={isConnected}
      />

      <View style={styles.overlay}>
        <Text style={styles.statusText}>
          System: {isConnected ? 'Connected 🟢' : 'Disconnected 🔴'}
        </Text>
        <Text style={styles.coordText}>
          {location ? `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}` : 'Locating...'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  map: {
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height,
  },
  overlay: {
    position: 'absolute',
    bottom: 40,
    left: 20,
    right: 20,
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    elevation: 5,
  },
  statusText: {
    fontWeight: 'bold',
    fontSize: 16,
  },
  coordText: {
    color: '#666',
  },
});
