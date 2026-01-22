/// API Constants
class ApiConstants {
  // Base URL - Use localhost for web, 10.0.2.2 for Android emulator
  static const String baseUrl = 'http://localhost:3000/api';
  
  // WebSocket URL
  static const String wsUrl = 'http://localhost:3000';
  
  // Auth endpoints
  static const String login = '/auth/login';
  static const String refreshToken = '/auth/refresh';
  static const String me = '/auth/me';
  static const String changePassword = '/auth/change-password';
  
  // User endpoints
  static const String users = '/users';
  static const String availableCouriers = '/users/couriers/available';
  
  // Order endpoints
  static const String orders = '/orders';
  
  // Tracking endpoints
  static const String tracking = '/tracking';
  static const String updateLocation = '/tracking/location';
  
  // Analytics endpoints
  static const String analyticsDashboard = '/analytics/dashboard';
  static const String analyticsOrders = '/analytics/orders';
  static const String analyticsCouriers = '/analytics/couriers';
  static const String analyticsRevenue = '/analytics/revenue';
  static const String analyticsCustomers = '/analytics/customers';
}

/// App Constants
class AppConstants {
  // Storage keys
  static const String authTokenKey = 'auth_token';
  static const String userDataKey = 'user_data';
  static const String selectedRoleKey = 'selected_role';
  
  // Order statuses
  static const List<String> orderStatuses = [
    'pending',
    'assigned',
    'picked_up',
    'out_for_delivery',
    'delivered',
    'cancelled',
  ];
  
  // User roles
  static const List<String> userRoles = ['owner', 'supervisor', 'courier'];
}

/// Arabic translations for order statuses
class StatusLabels {
  static String getArabic(String status) {
    switch (status) {
      case 'pending':
        return 'في انتظار التعيين';
      case 'assigned':
        return 'تم تعيين السائق';
      case 'picked_up':
        return 'تم استلام الطلب';
      case 'out_for_delivery':
        return 'الطلب في الطريق';
      case 'delivered':
        return 'تم التوصيل';
      case 'cancelled':
        return 'تم الإلغاء';
      default:
        return status;
    }
  }
}

/// Arabic translations for user roles
class RoleLabels {
  static String getArabic(String role) {
    switch (role) {
      case 'owner':
        return 'المالك';
      case 'supervisor':
        return 'المشرف';
      case 'courier':
        return 'السائق';
      default:
        return role;
    }
  }
}
