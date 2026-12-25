import 'package:flutter/material.dart';
import '../api.dart';
import 'shell.dart';
import 'widgets.dart';

class ExamsTab extends StatefulWidget {
  const ExamsTab({super.key});
  @override
  State<ExamsTab> createState() => _S();
}

class _S extends State<ExamsTab> {
  List? exams;
  bool all = false;

  @override
  void initState() {
    super.initState();
    Api.i.get('/exams').then((v) => setState(() => exams = v)).catchError((_) {});
  }

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Padding(
      padding: const EdgeInsets.all(16),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        const TabHeader('Exams'),
        Promo('Prepare for competitive exams', 'State PSCs, bank exams, GATE and more.', 'Explore', () => setState(() => all = true)),
        Expanded(
          child: !all
              ? Center(
                  child: Column(mainAxisSize: MainAxisSize.min, children: [
                    Icon(Icons.edit_note_rounded, size: 110, color: cs.primary),
                    const Text('Start your exam preparation', textAlign: TextAlign.center, style: TextStyle(fontSize: 24, fontWeight: FontWeight.w800)),
                    const SizedBox(height: 8),
                    Text('Prepare for State PSCs, bank exams, GATE and more.', textAlign: TextAlign.center, style: TextStyle(color: cs.onSurfaceVariant, fontSize: 17)),
                    const SizedBox(height: 24),
                    SizedBox(width: double.infinity, height: 54, child: FilledButton(onPressed: () => setState(() => all = true), child: const Text('Explore all exams', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700)))),
                  ]),
                )
              : ListView(padding: const EdgeInsets.only(top: 16), children: [
                  for (final e in exams ?? [])
                    Card(elevation: 0, color: cs.surfaceContainerHighest, child: ListTile(leading: const Icon(Icons.menu_book), title: Text(e['title'], style: const TextStyle(fontWeight: FontWeight.w700)), subtitle: Text(e['category']))),
                ]),
        ),
      ]),
    );
  }
}
