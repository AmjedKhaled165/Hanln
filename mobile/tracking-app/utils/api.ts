import AsyncStorage from '@react-native-async-storage/async-storage';

// ⚠️ CHANGE THIS TO YOUR TUNNEL URL WHEN TESTING ON REAL DEVICE
// For local development: 'http://localhost:3000/api'
// For real device: Use Cloudflare URL
const API_BASE_URL = 'https://impression-toe-translations-organizing.trycloudflare.com/api';

// --- Auth Token Management ---
let authToken: string | null = null;

export const setAuthToken = (token: string | null) => {
    authToken = token;
    if (token) {
        AsyncStorage.setItem('authToken', token);
    } else {
        AsyncStorage.removeItem('authToken');
    }
};

export const getAuthToken = async () => {
    if (!authToken) {
        authToken = await AsyncStorage.getItem('authToken');
    }
    return authToken;
};

// --- API Helper ---
const apiRequest = async (endpoint: string, options: RequestInit = {}) => {
    const token = await getAuthToken();
    
    console.log(`🌐 API Request: ${API_BASE_URL}${endpoint}`);
    console.log(`🔑 Token: ${token ? 'Present' : 'Missing'}`);

    const headers: HeadersInit = {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
        ...options.headers,
    };

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers,
        });

        const data = await response.json();
        console.log(`📥 API Response [${response.status}]:`, endpoint);

        if (!response.ok) {
            throw new Error(data.message || 'حدث خطأ في الاتصال');
        }

        return data;
    } catch (error: any) {
        console.error(`❌ API Error:`, error.message);
        throw error;
    }
};

// --- Auth APIs ---
export const authApi = {
    login: async (username: string, password: string, role?: string) => {
        const body: any = { username, password };
        if (role) body.role = role;

        const result = await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify(body),
        });

        if (result.success && result.data.token) {
            setAuthToken(result.data.token);
        }

        return result;
    },

    logout: () => {
        setAuthToken(null);
    },

    getCurrentUser: () => apiRequest('/auth/me'),

    changePassword: (currentPassword: string, newPassword: string) =>
        apiRequest('/auth/change-password', {
            method: 'POST',
            body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
        }),
};

// --- Users APIs ---
export const usersApi = {
    // Get all users (filtered by role)
    getUsers: (role?: 'owner' | 'supervisor' | 'courier', activeOnly = true) => {
        let query = '?';
        if (role) query += `role=${role}&`;
        if (activeOnly) query += 'active_only=true';
        return apiRequest(`/users${query}`);
    },

    // Get managers (supervisors)
    getManagers: () => usersApi.getUsers('supervisor'),

    // Get drivers (couriers)
    getDrivers: (supervisorId?: number) => {
        let query = '?role=courier&active_only=true';
        if (supervisorId) query += `&supervisor_id=${supervisorId}`;
        return apiRequest(`/users${query}`);
    },

    // Get single user
    getUserById: (id: number) => apiRequest(`/users/${id}`),

    // Create new user (manager or driver)
    createUser: (userData: {
        username: string;
        password: string;
        name_ar: string;
        phone?: string;
        role: 'supervisor' | 'courier';
        supervisor_id?: number;
    }) =>
        apiRequest('/users', {
            method: 'POST',
            body: JSON.stringify(userData),
        }),

    // Update user
    updateUser: (id: number, userData: Partial<{
        name_ar: string;
        phone: string;
        supervisor_id: number;
        is_active: boolean;
        password: string;
    }>) =>
        apiRequest(`/users/${id}`, {
            method: 'PUT',
            body: JSON.stringify(userData),
        }),

    // Delete (deactivate) user
    deleteUser: (id: number) =>
        apiRequest(`/users/${id}`, { method: 'DELETE' }),

    // Toggle courier availability
    toggleAvailability: (id: number, isAvailable: boolean) =>
        apiRequest(`/users/${id}/availability`, {
            method: 'PATCH',
            body: JSON.stringify({ is_available: isAvailable }),
        }),

    // Get available couriers
    getAvailableCouriers: () => apiRequest('/users/couriers/available'),
};

// --- Analytics APIs ---
export const analyticsApi = {
    getDashboard: () => apiRequest('/analytics/dashboard'),
    getDriverStats: (driverId: number) => apiRequest(`/analytics/driver/${driverId}`),
};

// --- Orders APIs ---
export const ordersApi = {
    getOrders: (status?: string, driverId?: number) => {
        let query = '?';
        if (status) query += `status=${status}&`;
        if (driverId) query += `courier_id=${driverId}`;
        return apiRequest(`/orders${query}`);
    },
    getOrderById: (id: number) => apiRequest(`/orders/${id}`),
    
    // Create new order
    createOrder: (orderData: {
        courier_id: number;
        customer_name: string;
        customer_phone: string;
        delivery_address: string;
        delivery_fee: number;
        items: Array<{
            name: string;
            quantity: number;
            note?: string;
            price?: number | null;
        }>;
        status?: string;
    }) => apiRequest('/orders', {
        method: 'POST',
        body: JSON.stringify(orderData),
    }),

    // Update order status
    updateOrderStatus: (id: number, status: string) => 
        apiRequest(`/orders/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status }),
        }),

    // Update order item prices (by courier)
    updateOrderItems: (id: number, items: Array<{ id: number; price: number }>) =>
        apiRequest(`/orders/${id}/items`, {
            method: 'PATCH',
            body: JSON.stringify({ items }),
        }),

    // Get orders for courier
    getCourierOrders: () => apiRequest('/orders/my-orders'),

    // Complete order
    completeOrder: (id: number, totalAmount: number) =>
        apiRequest(`/orders/${id}/complete`, {
            method: 'POST',
            body: JSON.stringify({ total_amount: totalAmount }),
        }),

    // Update full order (manager)
    updateOrder: (id: number, orderData: any) =>
        apiRequest(`/orders/${id}`, {
            method: 'PUT',
            body: JSON.stringify(orderData),
        }),

    // Delete order
    deleteOrder: (id: number) =>
        apiRequest(`/orders/${id}`, {
            method: 'DELETE',
        }),
};
