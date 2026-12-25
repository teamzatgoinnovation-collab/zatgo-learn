import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../api.dart';
import 'widgets.dart';

class CourseScreen extends StatefulWidget {
  final String slug;
  const CourseScreen({super.key, required this.slug});
  @override
  State<CourseScreen> createState() => _S();
}

class _S extends State<CourseScreen> {
  Map? c;
  String? err;
  @override
  void initState() {
    super.initState();
    Api.i.get('/courses/${widget.slug}').then((v) => setState(() => c = v)).catchError((e) => setState(() => err = '$e'));
  }

  Map? get _first {
    for (final s in c?['sections'] ?? []) { for (final l in s['lessons']) { return l; } }
    return null;
  }

  @override
  Widget build(BuildContext context) {
    if (err != null) return Scaffold(appBar: AppBar(), body: Center(child: Text(err!)));
    if (c == null) return Scaffold(appBar: AppBar(), body: const Center(child: CircularProgressIndicator()));
    final cs = Theme.of(context).colorScheme;
    return DefaultTabController(
      length: 2,
      child: Scaffold(
        body: Column(children: [
          // Full-bleed banner with a round back button overlay (as in Entri).
          Stack(children: [
            SizedBox(
              width: double.infinity,
              height: (MediaQuery.of(context).size.width * 9 / 16).clamp(0.0, 300.0),
              child: Container(
                alignment: Alignment.bottomLeft, padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(image: (c!['bannerUrl'] ?? '') != '' ? DecorationImage(image: NetworkImage(c!['bannerUrl']), fit: BoxFit.cover) : null, gradient: const LinearGradient(colors: [Color(0xFF0B2A4A), Color(0xFF0060B5), Color(0xFF6FB1F0)])),
                child: (c!['bannerUrl'] ?? '') != '' ? null : Text(c!['title'], style: const TextStyle(color: Colors.white, fontSize: 26, fontWeight: FontWeight.w800)),
              ),
            ),
            SafeArea(child: Padding(padding: const EdgeInsets.all(10), child: CircleAvatar(backgroundColor: Colors.white70, child: IconButton(icon: const Icon(Icons.chevron_left, color: Colors.black), onPressed: () => context.pop())))),
          ]),
          Padding(
            padding: const EdgeInsets.all(16),
            child: Align(alignment: Alignment.centerLeft, child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(c!['title'], style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w800)),
              Text('By ${c!['instructor']}', style: TextStyle(color: cs.onSurfaceVariant, fontWeight: FontWeight.w600)),
              if (_first != null) ...[
                const SizedBox(height: 12),
                FilledButton(onPressed: () => context.push('/learn/${c!['slug']}/${_first!['id']}'), child: const Text('Start learning')),
              ],
            ])),
          ),
          const TabBar(isScrollable: true, tabAlignment: TabAlignment.center, tabs: [Tab(text: 'Lessons'), Tab(text: 'Info')]),
          Expanded(
            child: TabBarView(children: [
              ListView(children: [
                for (final s in c!['sections'])
                  ExpansionTile(
                    shape: const Border(), collapsedShape: const Border(),
                    initiallyExpanded: true,
                    title: Text(s['title'], style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
                    children: [
                      for (final l in s['lessons'])
                        LessonTile(l, onTap: () => context.push('/learn/${c!['slug']}/${l['id']}')),
                    ],
                  ),
              ]),
              ListView(padding: const EdgeInsets.all(16), children: [Text(c!['description'] ?? '', style: const TextStyle(fontSize: 16, height: 1.5))]),
            ]),
          ),
        ]),
      ),
    );
  }
}
