import { Platform } from 'react-native';

// Central configuration for API and Socket URLs
// ⚠️ UPDATE THIS WHEN TUNNEL URL CHANGES
export const BASE_URL = 'https://though-characteristic-sound-remember.trycloudflare.com';

// API Base URL
export const API_BASE_URL = `${BASE_URL}/api`;

// Socket URL
export const SOCKET_URL = BASE_URL;

// --- Map Service Area Configuration ---
// Focus: Delivery service area (from GeoJSON polygon)
export const MAP_CONSTANTS = {
    CENTER: { latitude: 27.268938, longitude: 31.307556 },
    BOUNDS: {
        north: 27.314152,
        south: 27.223724,
        east: 31.358423,
        west: 31.256689,
    },
    DEFAULT_ZOOM: 14,
    MIN_ZOOM: 13,
};
