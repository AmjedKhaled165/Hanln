import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../features/auth/screens/login_screen.dart';
import '../../features/auth/screens/splash_screen.dart';
import '../../features/owner/screens/owner_dashboard.dart';
import '../../features/supervisor/screens/supervisor_dashboard.dart';
import '../../features/courier/screens/courier_dashboard.dart';
import '../../features/auth/providers/auth_provider.dart';

/// App router provider
final appRouterProvider = Provider<GoRouter>((ref) {
  final authState = ref.watch(authStateProvider);
  
  return GoRouter(
    initialLocation: '/',
    debugLogDiagnostics: true,
    
    // Redirect logic based on auth state
    redirect: (context, state) {
      final isLoggedIn = authState.isLoggedIn;
      final isLoggingIn = state.matchedLocation == '/login';
      final isSplash = state.matchedLocation == '/';
      
      // Show splash first
      if (isSplash && !authState.isInitialized) {
        return null;
      }
      
      // Not logged in, redirect to login
      if (!isLoggedIn && !isLoggingIn && authState.isInitialized) {
        return '/login';
      }
      
      // Logged in, redirect from login to appropriate dashboard
      if (isLoggedIn && (isLoggingIn || isSplash)) {
        switch (authState.user?.role) {
          case 'owner':
            return '/owner';
          case 'supervisor':
            return '/supervisor';
          case 'courier':
            return '/courier';
          default:
            return '/login';
        }
      }
      
      return null;
    },
    
    routes: [
      // Splash screen
      GoRoute(
        path: '/',
        name: 'splash',
        builder: (context, state) => const SplashScreen(),
      ),
      
      // Login
      GoRoute(
        path: '/login',
        name: 'login',
        builder: (context, state) => const LoginScreen(),
      ),
      
      // Owner routes
      ShellRoute(
        builder: (context, state, child) => OwnerShell(child: child),
        routes: [
          GoRoute(
            path: '/owner',
            name: 'owner-dashboard',
            builder: (context, state) => const OwnerDashboard(),
            routes: [
              GoRoute(
                path: 'personnel',
                name: 'owner-personnel',
                builder: (context, state) => const Placeholder(), // PersonnelScreen
              ),
              GoRoute(
                path: 'orders',
                name: 'owner-orders',
                builder: (context, state) => const Placeholder(), // OrdersScreen
              ),
              GoRoute(
                path: 'analytics',
                name: 'owner-analytics',
                builder: (context, state) => const Placeholder(), // AnalyticsScreen
              ),
            ],
          ),
        ],
      ),
      
      // Supervisor routes
      ShellRoute(
        builder: (context, state, child) => SupervisorShell(child: child),
        routes: [
          GoRoute(
            path: '/supervisor',
            name: 'supervisor-dashboard',
            builder: (context, state) => const SupervisorDashboard(),
            routes: [
              GoRoute(
                path: 'orders/new',
                name: 'supervisor-new-order',
                builder: (context, state) => const Placeholder(), // CreateOrderScreen
              ),
              GoRoute(
                path: 'orders/:id',
                name: 'supervisor-order-detail',
                builder: (context, state) {
                  final orderId = state.pathParameters['id'];
                  return Placeholder(); // OrderDetailScreen
                },
              ),
              GoRoute(
                path: 'couriers',
                name: 'supervisor-couriers',
                builder: (context, state) => const Placeholder(), // CouriersScreen
              ),
            ],
          ),
        ],
      ),
      
      // Courier routes
      ShellRoute(
        builder: (context, state, child) => CourierShell(child: child),
        routes: [
          GoRoute(
            path: '/courier',
            name: 'courier-dashboard',
            builder: (context, state) => const CourierDashboard(),
            routes: [
              GoRoute(
                path: 'delivery/:id',
                name: 'courier-delivery',
                builder: (context, state) {
                  final orderId = state.pathParameters['id'];
                  return Placeholder(); // DeliveryDetailScreen
                },
              ),
            ],
          ),
        ],
      ),
    ],
    
    // Error page
    errorBuilder: (context, state) => Scaffold(
      body: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.error_outline, size: 64, color: Colors.red),
            const SizedBox(height: 16),
            Text(
              'الصفحة غير موجودة',
              style: Theme.of(context).textTheme.headlineSmall,
            ),
            const SizedBox(height: 8),
            Text('${state.error}'),
            const SizedBox(height: 24),
            ElevatedButton(
              onPressed: () => context.go('/'),
              child: const Text('العودة للرئيسية'),
            ),
          ],
        ),
      ),
    ),
  );
});

/// Shell widgets for each role
class OwnerShell extends StatelessWidget {
  final Widget child;
  const OwnerShell({super.key, required this.child});
  
  @override
  Widget build(BuildContext context) {
    return child; // Add bottom nav or drawer later
  }
}

class SupervisorShell extends StatelessWidget {
  final Widget child;
  const SupervisorShell({super.key, required this.child});
  
  @override
  Widget build(BuildContext context) {
    return child;
  }
}

class CourierShell extends StatelessWidget {
  final Widget child;
  const CourierShell({super.key, required this.child});
  
  @override
  Widget build(BuildContext context) {
    return child;
  }
}
