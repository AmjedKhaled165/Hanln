import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { locationService } from './locationService';

const SESSION_KEY = 'user_session';
const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000;

export interface UserSession {
    id?: number;
    userId?: number; // Add alias if needed or just use id
    username: string;
    email?: string; // Added email field
    role: 'owner' | 'manager' | 'driver' | 'greengrocer' | 'butcher' | 'customer'; // Updated roles from signup
    name: string;
    avatar?: string;
    lastActive: number;
}

export const SessionManager = {
    // 1. Save Session (Login)
    login: async (user: Omit<UserSession, 'lastActive'>) => {
        const session: UserSession = {
            ...user,
            lastActive: Date.now(),
        };
        try {
            await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
        } catch (e) {
            console.error('Failed to save session', e);
        }
    },

    // 2. Check Session (App Launch)
    checkSession: async (): Promise<string | null> => {
        try {
            const data = await AsyncStorage.getItem(SESSION_KEY);
            if (!data) return null;

            // Verify we also have an auth token
            const { getAuthToken } = require('./api');
            const token = await getAuthToken();

            if (!token) {
                console.warn('SessionManager: Session exists but auth token is missing. Forcing logout.');
                await SessionManager.logout();
                return null;
            }

            const session: UserSession = JSON.parse(data);
            const now = Date.now();

            // Check if 14 days passed
            if (now - session.lastActive > FOURTEEN_DAYS_MS) {
                await SessionManager.logout(); // Expired
                return null;
            }

            // Update timestamp (User is active now)
            session.lastActive = now;
            await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));

            // Return route based on role
            if (session.role === 'driver') return '/(driver)';
            if (session.role === 'owner') return '/(owner)';
            return '/(manager)';

        } catch (e) {
            console.error('Failed to check session', e);
            return null;
        }
    },

    // 3. Get Session Data (For Profile)
    getSession: async (): Promise<UserSession | null> => {
        try {
            const data = await AsyncStorage.getItem(SESSION_KEY);
            return data ? JSON.parse(data) : null;
        } catch (e) {
            console.error('Failed to get session', e);
            return null;
        }
    },

    // 4. Update Session (For Profile Edits)
    updateSession: async (updates: Partial<Omit<UserSession, 'lastActive'>>) => {
        try {
            console.log('SessionManager: Updating session with', updates);
            const currentSession = await SessionManager.getSession();

            if (currentSession) {
                const newSession = { ...currentSession, ...updates };
                await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(newSession));
                console.log('SessionManager: Session updated successfully', newSession);
                return true;
            } else {
                console.warn('SessionManager: No active session found to update');
                return false;
            }
        } catch (e) {
            console.error('Failed to update session', e);
            return false;
        }
    },

    // 5. Logout
    logout: async () => {
        try {
            // Stop location tracking for couriers before logout
            locationService.disconnect();
            console.log('Location tracking stopped on logout');

            // Clear token from API and Storage
            const { authApi } = require('./api');
            authApi.logout();

            await AsyncStorage.removeItem(SESSION_KEY);
            router.replace('/auth/login');
        } catch (e) {
            console.error('Failed to logout', e);
            throw e; // Propagate error for UI handling
        }
    }
};
