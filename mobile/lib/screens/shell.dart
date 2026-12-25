import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'skills.dart';
import 'exams.dart';
import 'more.dart';

class Shell extends StatelessWidget {
  final int tab;
  const Shell({super.key, required this.tab});

  static const _routes = ['/exams', '/skills', '/more'];

  @override
  Widget build(BuildContext context) {
    final pages = [const ExamsTab(), const SkillsTab(), const MoreTab()];
    return Scaffold(
      body: SafeArea(child: pages[tab]),
      bottomNavigationBar: NavigationBar(
        selectedIndex: tab,
        onDestinationSelected: (i) => context.go(_routes[i]),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.menu_book_outlined), selectedIcon: Icon(Icons.menu_book), label: 'Exams'),
          NavigationDestination(icon: Icon(Icons.psychology_outlined), selectedIcon: Icon(Icons.psychology), label: 'Skills'),
          NavigationDestination(icon: Icon(Icons.grid_view_outlined), selectedIcon: Icon(Icons.grid_view_rounded), label: 'More'),
        ],
      ),
    );
  }
}

class TabHeader extends StatelessWidget {
  final String title;
  const TabHeader(this.title, {super.key});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Row(children: [
      CircleAvatar(radius: 18, backgroundColor: cs.primary, child: Text('Z', style: TextStyle(color: cs.onPrimary, fontWeight: FontWeight.w800))),
      const SizedBox(width: 12),
      Text(title, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
    ]);
  }
}
