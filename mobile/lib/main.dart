import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'screens/auth/splash_screen.dart';
import 'config/app_theme.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Lock to portrait by default (landscape allowed for early years games)
  await SystemChrome.setPreferredOrientations([
    DeviceOrientation.portraitUp,
    DeviceOrientation.portraitDown,
  ]);

  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      statusBarIconBrightness: Brightness.light,
    ),
  );

  runApp(const MstariApp());
}

class MstariApp extends StatelessWidget {
  const MstariApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Mstari — The Blueprint for Your Future',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.defaultTheme,
      home: const SplashScreen(),
      // Route-based navigation for deep linking
      onGenerateRoute: AppRouter.generateRoute,
    );
  }
}

class AppRouter {
  static Route<dynamic> generateRoute(RouteSettings settings) {
    switch (settings.name) {
      case '/':
        return MaterialPageRoute(builder: (_) => const SplashScreen());
      case '/auth/login':
        return MaterialPageRoute(builder: (_) => const LoginScreen());
      case '/dashboard/student':
        return MaterialPageRoute(builder: (_) => const StudentDashboard());
      case '/dashboard/parent':
        return MaterialPageRoute(builder: (_) => const ParentDashboard());
      case '/dashboard/teacher':
        return MaterialPageRoute(builder: (_) => const TeacherDashboard());
      case '/early-years':
        return MaterialPageRoute(builder: (_) => const EarlyYearsHome());
      default:
        return MaterialPageRoute(builder: (_) => const SplashScreen());
    }
  }
}

// Lazy imports (real app would use proper routing package like go_router)
class LoginScreen extends StatelessWidget {
  const LoginScreen({super.key});
  @override Widget build(BuildContext context) => const Placeholder();
}
class StudentDashboard extends StatelessWidget {
  const StudentDashboard({super.key});
  @override Widget build(BuildContext context) => const Placeholder();
}
class ParentDashboard extends StatelessWidget {
  const ParentDashboard({super.key});
  @override Widget build(BuildContext context) => const Placeholder();
}
class TeacherDashboard extends StatelessWidget {
  const TeacherDashboard({super.key});
  @override Widget build(BuildContext context) => const Placeholder();
}
class EarlyYearsHome extends StatelessWidget {
  const EarlyYearsHome({super.key});
  @override Widget build(BuildContext context) => const Placeholder();
}
