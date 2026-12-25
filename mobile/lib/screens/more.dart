import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../api.dart';
import '../main.dart';
import 'shell.dart';

class MoreTab extends StatefulWidget {
  const MoreTab({super.key});
  @override
  State<MoreTab> createState() => _S();
}

class _S extends State<MoreTab> {
  Map? me;
  bool contact = false, sent = false;
  final msg = TextEditingController();

  @override
  void initState() {
    super.initState();
    Api.i.get('/me').then((v) => setState(() => me = v)).catchError((_) {});
  }

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final name = me?['name'] ?? 'Learner';
    final email = me?['email'] ?? '';
    return ListView(padding: const EdgeInsets.all(16), children: [
      const TabHeader('More'),
      const SizedBox(height: 16),
      Container(
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(color: cs.primaryContainer, borderRadius: BorderRadius.circular(16)),
        child: Row(children: [
          CircleAvatar(radius: 36, backgroundColor: const Color(0xFFE0A070), child: Text((email.isEmpty ? 'L' : email[0]).toUpperCase(), style: const TextStyle(fontSize: 30, color: Colors.white, fontWeight: FontWeight.w700))),
          const SizedBox(width: 16),
          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(name, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
            Text(email, overflow: TextOverflow.ellipsis, style: TextStyle(color: cs.onSurfaceVariant, fontWeight: FontWeight.w600)),
          ])),
        ]),
      ),
      const SizedBox(height: 16),
      _tile(context, Icons.settings, 'Settings', () {}),
      _tile(context, Icons.headset_mic, 'Contact us', () => setState(() => contact = !contact)),
      if (contact)
        Card(elevation: 0, color: cs.surfaceContainerHighest, child: Padding(padding: const EdgeInsets.all(12), child: Column(children: [
          TextField(controller: msg, maxLines: 4, onChanged: (_) => setState(() {}), decoration: const InputDecoration(hintText: 'How can we help?', border: OutlineInputBorder())),
          if (sent) const Padding(padding: EdgeInsets.only(top: 8), child: Text("Thanks — we'll get back to you.")),
          const SizedBox(height: 8),
          SizedBox(width: double.infinity, child: FilledButton(
            onPressed: msg.text.trim().isEmpty ? null : () async {
              await Api.i.post('/contact', {'name': name, 'email': email, 'message': msg.text});
              msg.clear();
              setState(() => sent = true);
            },
            child: const Text('Send'))),
        ]))),
      _tile(context, Icons.shield, 'Legal policies', () => context.push('/legal/privacy')),
      Card(elevation: 0, color: cs.surfaceContainerHighest, child: SwitchListTile(
        secondary: const Icon(Icons.dark_mode), title: const Text('Dark mode', style: TextStyle(fontWeight: FontWeight.w700)),
        value: themeMode.value == ThemeMode.dark,
        onChanged: (v) { themeMode.value = v ? ThemeMode.dark : ThemeMode.light; Api.i.setDark(v); setState(() {}); })),
      const SizedBox(height: 8),
      OutlinedButton(onPressed: () async { await Api.i.logout(); if (context.mounted) context.go('/login'); }, child: const Text('Log out')),
      const SizedBox(height: 24),
      const Center(child: Text('App Version: 0.1.0', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 17))),
      const SizedBox(height: 16),
      Container(
        padding: const EdgeInsets.all(16), decoration: BoxDecoration(color: cs.surfaceContainerHighest, borderRadius: BorderRadius.circular(16)),
        child: Text('Disclaimer\nZatGo Learn does not represent or is affiliated with any government entity.', textAlign: TextAlign.center, style: TextStyle(color: cs.onSurfaceVariant)),
      ),
    ]);
  }

  Widget _tile(BuildContext c, IconData i, String t, VoidCallback f) => Card(
      elevation: 0, color: Theme.of(c).colorScheme.surfaceContainerHighest,
      child: ListTile(leading: Icon(i), title: Text(t, style: const TextStyle(fontWeight: FontWeight.w700)), onTap: f));
}
