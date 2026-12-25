import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'api.dart';
import 'screens/onboarding.dart';
import 'screens/login.dart';
import 'screens/shell.dart';
import 'screens/course.dart';
import 'screens/player.dart';
import 'screens/category.dart';
import 'screens/legal.dart';

final themeMode = ValueNotifier<ThemeMode>(ThemeMode.light);

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Api.i.init();
  themeMode.value = Api.i.dark ? ThemeMode.dark : ThemeMode.light;
  runApp(const ZatGoApp());
}

final _router = GoRouter(
  initialLocation: '/skills',
  redirect: (context, state) {
    final loc = state.matchedLocation;
    if (!Api.i.accepted) return loc == '/onboarding' || loc.startsWith('/legal') ? null : '/onboarding';
    if (!Api.i.loggedIn) return loc == '/login' || loc.startsWith('/legal') ? null : '/login';
    if (loc == '/login' || loc == '/onboarding') return '/skills';
    return null;
  },
  routes: [
    GoRoute(path: '/onboarding', builder: (_, __) => const OnboardingScreen()),
    GoRoute(path: '/login', builder: (_, __) => const LoginScreen()),
    GoRoute(path: '/skills', builder: (_, __) => const Shell(tab: 1)),
    GoRoute(path: '/exams', builder: (_, __) => const Shell(tab: 0)),
    GoRoute(path: '/more', builder: (_, __) => const Shell(tab: 2)),
    GoRoute(path: '/category/:slug', builder: (_, s) => CategoryScreen(slug: s.pathParameters['slug']!)),
    GoRoute(path: '/course/:slug', builder: (_, s) => CourseScreen(slug: s.pathParameters['slug']!)),
    GoRoute(path: '/learn/:slug/:lessonId', builder: (_, s) => PlayerScreen(slug: s.pathParameters['slug']!, lessonId: s.pathParameters['lessonId']!)),
    GoRoute(path: '/legal/:slug', builder: (_, s) => LegalScreen(slug: s.pathParameters['slug']!)),
  ],
);

const _primary = Color(0xFF0060B5);

ThemeData _theme(Brightness b) => ThemeData(
      useMaterial3: true,
      colorScheme: ColorScheme.fromSeed(seedColor: _primary, brightness: b, primary: b == Brightness.dark ? const Color(0xFF4A9BE8) : _primary),
      fontFamily: 'Roboto',
    );

class ZatGoApp extends StatelessWidget {
  const ZatGoApp({super.key});
  @override
  Widget build(BuildContext context) => ValueListenableBuilder<ThemeMode>(
        valueListenable: themeMode,
        builder: (_, m, __) => MaterialApp.router(
          title: 'ZatGo Learn',
          debugShowCheckedModeBanner: false,
          theme: _theme(Brightness.light),
          darkTheme: _theme(Brightness.dark),
          themeMode: m,
          routerConfig: _router,
        ),
      );
}
