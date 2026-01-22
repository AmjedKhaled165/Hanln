import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'dart:convert';
import '../../../core/api/api_client.dart';
import '../../../core/constants/api_constants.dart';
import '../../../shared/models/user_model.dart';

/// Auth state
class AuthState {
  final User? user;
  final String? token;
  final bool isLoading;
  final String? error;
  final bool isInitialized;

  AuthState({
    this.user,
    this.token,
    this.isLoading = false,
    this.error,
    this.isInitialized = false,
  });

  bool get isLoggedIn => user != null && token != null;

  AuthState copyWith({
    User? user,
    String? token,
    bool? isLoading,
    String? error,
    bool? isInitialized,
  }) {
    return AuthState(
      user: user ?? this.user,
      token: token ?? this.token,
      isLoading: isLoading ?? this.isLoading,
      error: error,
      isInitialized: isInitialized ?? this.isInitialized,
    );
  }
}

/// Auth state notifier
class AuthNotifier extends StateNotifier<AuthState> {
  final ApiClient _apiClient;
  final FlutterSecureStorage _storage;

  AuthNotifier(this._apiClient, this._storage) : super(AuthState()) {
    _init();
  }

  /// Initialize auth state from storage
  Future<void> _init() async {
    try {
      final token = await _storage.read(key: AppConstants.authTokenKey);
      final userJson = await _storage.read(key: AppConstants.userDataKey);

      if (token != null && userJson != null) {
        final user = User.fromJson(json.decode(userJson));
        state = state.copyWith(
          token: token,
          user: user,
          isInitialized: true,
        );
      } else {
        state = state.copyWith(isInitialized: true);
      }
    } catch (e) {
      state = state.copyWith(isInitialized: true);
    }
  }

  /// Login
  Future<bool> login(String username, String password, {String? role}) async {
    state = state.copyWith(isLoading: true, error: null);

    try {
      final response = await _apiClient.post(
        ApiConstants.login,
        data: {
          'username': username,
          'password': password,
          if (role != null) 'role': role,
        },
      );

      final data = response.data;
      
      if (data['success'] == true) {
        final token = data['data']['token'];
        final user = User.fromJson(data['data']['user']);

        // Save to storage
        await _storage.write(key: AppConstants.authTokenKey, value: token);
        await _storage.write(
          key: AppConstants.userDataKey,
          value: json.encode(user.toJson()),
        );

        state = state.copyWith(
          user: user,
          token: token,
          isLoading: false,
        );

        return true;
      } else {
        state = state.copyWith(
          isLoading: false,
          error: data['message'] ?? 'فشل تسجيل الدخول',
        );
        return false;
      }
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: 'حدث خطأ أثناء تسجيل الدخول',
      );
      return false;
    }
  }

  /// Logout
  Future<void> logout() async {
    await _storage.delete(key: AppConstants.authTokenKey);
    await _storage.delete(key: AppConstants.userDataKey);
    state = AuthState(isInitialized: true);
  }

  /// Refresh user data
  Future<void> refreshUser() async {
    try {
      final response = await _apiClient.get(ApiConstants.me);
      final data = response.data;
      
      if (data['success'] == true) {
        final user = User.fromJson(data['data']);
        await _storage.write(
          key: AppConstants.userDataKey,
          value: json.encode(user.toJson()),
        );
        state = state.copyWith(user: user);
      }
    } catch (e) {
      // Ignore errors during refresh
    }
  }

  /// Change password
  Future<bool> changePassword(String currentPassword, String newPassword) async {
    state = state.copyWith(isLoading: true, error: null);

    try {
      final response = await _apiClient.post(
        ApiConstants.changePassword,
        data: {
          'current_password': currentPassword,
          'new_password': newPassword,
        },
      );

      final data = response.data;
      
      state = state.copyWith(isLoading: false);
      return data['success'] == true;
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: 'فشل تغيير كلمة المرور',
      );
      return false;
    }
  }
}

/// Auth state provider
final authStateProvider = StateNotifierProvider<AuthNotifier, AuthState>((ref) {
  final apiClient = ref.watch(apiClientProvider);
  final storage = ref.watch(secureStorageProvider);
  return AuthNotifier(apiClient, storage);
});
