import { useEffect, useRef, useState } from 'react';
import * as Location from 'expo-location';
import io, { Socket } from 'socket.io-client';
import { SessionManager } from './session';
import { AppState, Platform } from 'react-native';

const SOCKET_URL = 'https://though-characteristic-sound-remember.trycloudflare.com';

// Location data interface
interface LocationData {
    latitude: number;
    longitude: number;
    heading?: number;
    speed?: number;
    timestamp?: number;
    accuracy?: number;
}

// Location tracking service for couriers
class LocationTrackingService {
    private socket: Socket | null = null;
    private locationSubscription: Location.LocationSubscription | null = null;
    private webWatchId: number | null = null; // For web geolocation
    private isTracking: boolean = false;
    private courierId: string | null = null;
    private listeners: ((location: LocationData) => void)[] = [];

    async initialize(courierId: string) {
        this.courierId = courierId;

        // Initialize socket connection
        this.socket = io(SOCKET_URL, {
            transports: ['websocket', 'polling'],
            reconnection: true,
            reconnectionAttempts: Infinity,
            reconnectionDelay: 1000,
        });

        this.socket.on('connect', () => {
            console.log('🔌 Location service connected');
            if (this.courierId) {
                this.socket?.emit('driver-online', this.courierId);
            }
        });

        this.socket.on('disconnect', () => {
            console.log('🔌 Location service disconnected');
        });

        // Handle app state changes
        AppState.addEventListener('change', this.handleAppStateChange);
    }

    private handleAppStateChange = (nextAppState: string) => {
        if (nextAppState === 'active' && this.isTracking) {
            // App came to foreground, ensure socket is connected
            if (this.socket && !this.socket.connected) {
                this.socket.connect();
            }
        }
    };

    async startTracking(): Promise<boolean> {
        try {
            // Use browser Geolocation API for web
            if (Platform.OS === 'web') {
                return this.startWebTracking();
            }

            // Request permissions for native
            const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();
            if (foregroundStatus !== 'granted') {
                console.error('Foreground location permission not granted');
                return false;
            }

            // Try to get background permission (optional)
            const { status: backgroundStatus } = await Location.requestBackgroundPermissionsAsync();
            if (backgroundStatus === 'granted') {
                console.log('✅ Background location permission granted');
            }

            // Start watching position
            this.locationSubscription = await Location.watchPositionAsync(
                {
                    accuracy: Location.Accuracy.BestForNavigation,
                    timeInterval: 2000, // Update every 2 seconds
                    distanceInterval: 5, // Or every 5 meters
                },
                (location) => {
                    this.handleLocationUpdate(location);
                }
            );

            this.isTracking = true;
            console.log('📍 Location tracking started');
            return true;
        } catch (error) {
            console.error('Error starting location tracking:', error);
            return false;
        }
    }

    // Web-specific tracking using browser Geolocation API
    private startWebTracking(): boolean {
        if (!navigator.geolocation) {
            console.error('Geolocation is not supported by this browser');
            return false;
        }

        // Get initial position
        navigator.geolocation.getCurrentPosition(
            (position) => {
                this.handleWebLocationUpdate(position);
            },
            (error) => {
                console.error('Error getting initial location:', error);
            },
            { enableHighAccuracy: true }
        );

        // Watch position changes
        this.webWatchId = navigator.geolocation.watchPosition(
            (position) => {
                this.handleWebLocationUpdate(position);
            },
            (error) => {
                console.error('Error watching location:', error);
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 2000
            }
        );

        this.isTracking = true;
        console.log('📍 Web location tracking started');
        return true;
    }

    private handleWebLocationUpdate(position: GeolocationPosition) {
        const locationData: LocationData = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            heading: position.coords.heading || 0,
            speed: position.coords.speed || 0,
            accuracy: position.coords.accuracy || 0,
        };

        // Send to server via socket
        if (this.socket?.connected && this.courierId) {
            console.log('📍 Sending web location:', locationData);
            this.socket.emit('sendLocation', {
                courierId: this.courierId,
                ...locationData,
            });
        }

        // Notify listeners
        this.listeners.forEach(listener => listener(locationData));
    }

    private handleLocationUpdate(location: Location.LocationObject) {
        const locationData: LocationData = {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            heading: location.coords.heading || 0,
            speed: location.coords.speed || 0,
            accuracy: location.coords.accuracy || 0,
        };

        // Send to server via socket
        if (this.socket?.connected && this.courierId) {
            this.socket.emit('sendLocation', {
                courierId: this.courierId,
                ...locationData,
            });
        }

        // Notify listeners
        this.listeners.forEach(listener => listener(locationData));
    }

    stopTracking() {
        // Stop native tracking
        if (this.locationSubscription) {
            this.locationSubscription.remove();
            this.locationSubscription = null;
        }
        // Stop web tracking
        if (this.webWatchId !== null && Platform.OS === 'web') {
            navigator.geolocation.clearWatch(this.webWatchId);
            this.webWatchId = null;
        }
        this.isTracking = false;
        console.log('📍 Location tracking stopped');
    }

    disconnect() {
        this.stopTracking();
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
        }
    }

    addListener(callback: (location: LocationData) => void) {
        this.listeners.push(callback);
        return () => {
            this.listeners = this.listeners.filter(l => l !== callback);
        };
    }

    isConnected(): boolean {
        return this.socket?.connected || false;
    }

    getTrackingStatus(): boolean {
        return this.isTracking;
    }
}

// Singleton instance
export const locationService = new LocationTrackingService();

// React Hook for components that need to START tracking (used by login)
export function useLocationTracking(courierId?: string) {
    const [location, setLocation] = useState<LocationData | null>(null);
    const [isTracking, setIsTracking] = useState(false);
    const [isConnected, setIsConnected] = useState(false);

    useEffect(() => {
        if (!courierId) return;

        const initializeTracking = async () => {
            await locationService.initialize(courierId);
            const started = await locationService.startTracking();
            setIsTracking(started);
        };

        initializeTracking();

        // Add listener for location updates
        const removeListener = locationService.addListener((loc) => {
            setLocation(loc);
            setIsConnected(locationService.isConnected());
        });

        // Check connection status periodically
        const interval = setInterval(() => {
            setIsConnected(locationService.isConnected());
            setIsTracking(locationService.getTrackingStatus());
        }, 5000);

        return () => {
            removeListener();
            clearInterval(interval);
        };
    }, [courierId]);

    return { location, isTracking, isConnected };
}

// React Hook for components that just need to MONITOR tracking status (used by driver screens)
export function useLocationStatus() {
    const [location, setLocation] = useState<LocationData | null>(null);
    const [isTracking, setIsTracking] = useState(false);
    const [isConnected, setIsConnected] = useState(false);

    useEffect(() => {
        // Just monitor existing tracking, don't start new one
        setIsTracking(locationService.getTrackingStatus());
        setIsConnected(locationService.isConnected());

        // Add listener for location updates
        const removeListener = locationService.addListener((loc) => {
            setLocation(loc);
            setIsConnected(locationService.isConnected());
        });

        // Check connection status periodically
        const interval = setInterval(() => {
            setIsConnected(locationService.isConnected());
            setIsTracking(locationService.getTrackingStatus());
        }, 5000);

        return () => {
            removeListener();
            clearInterval(interval);
        };
    }, []);

    return { location, isTracking, isConnected };
}
