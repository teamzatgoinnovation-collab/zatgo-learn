import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../api.dart';
import 'shell.dart';
import 'widgets.dart';

class SkillsTab extends StatefulWidget {
  const SkillsTab({super.key});
  @override
  State<SkillsTab> createState() => _S();
}

class _S extends State<SkillsTab> {
  Map? home;
  List cats = [];
  String? err;
  final _explore = GlobalKey();

  @override
  void initState() {
    super.initState();
    final lang = Api.i.courseLang;
    Api.i.get('/home/skills${lang != null ? '?lang=$lang' : ''}').then((v) => setState(() => home = v)).catchError((e) => setState(() => err = '$e'));
    Api.i.get('/categories').then((v) => setState(() => cats = v)).catchError((_) {});
  }

  @override
  Widget build(BuildContext context) {
    if (err != null) return Center(child: Text(err!));
    if (home == null) return const Center(child: CircularProgressIndicator());
    final free = home!['freeCourses'] as List;
    final catRows = home!['categories'] as List;
    final shorts = home!['shorts'] as List;
    return RefreshIndicator(
      onRefresh: () async => initState(),
      child: ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 24), children: [
        const TabHeader('Skills'),
        Promo('Build job-ready skills', 'Practical video courses, at your own pace.', 'Explore', () => _explore.currentContext != null ? Scrollable.ensureVisible(_explore.currentContext!, duration: const Duration(milliseconds: 400)) : null),
        if (free.isNotEmpty) Rail('Free Courses', free),
        for (final c in catRows) Rail(c['name'], c['courses'], slug: c['slug']),
        if (shorts.isNotEmpty) ...[
          const Padding(padding: EdgeInsets.fromLTRB(0, 24, 0, 12), child: Text('Shorts', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800))),
          SizedBox(
            height: 220,
            child: ListView.separated(
              scrollDirection: Axis.horizontal, itemCount: shorts.length, separatorBuilder: (_, __) => const SizedBox(width: 12),
              itemBuilder: (_, i) => Container(
                width: 124, alignment: Alignment.center,
                decoration: BoxDecoration(color: Theme.of(context).colorScheme.surfaceContainerHighest, borderRadius: BorderRadius.circular(14)),
                child: Padding(padding: const EdgeInsets.all(8), child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [const Icon(Icons.play_circle_fill, size: 40), const SizedBox(height: 8), Text(shorts[i]['title'], textAlign: TextAlign.center)])),
              ),
            ),
          ),
        ],
        Padding(key: _explore, padding: const EdgeInsets.fromLTRB(0, 28, 0, 12), child: const Text('Explore Courses', style: TextStyle(fontSize: 26, fontWeight: FontWeight.w800))),
        GridView.extent(
          maxCrossAxisExtent: 360, shrinkWrap: true, physics: const NeverScrollableScrollPhysics(), crossAxisSpacing: 12, mainAxisSpacing: 12, childAspectRatio: 3.4,
          children: [
            for (final c in cats)
              InkWell(
                borderRadius: BorderRadius.circular(16),
                onTap: () => context.push('/category/${c['slug']}'),
                child: Container(
                  padding: const EdgeInsets.all(14), alignment: Alignment.centerLeft,
                  decoration: BoxDecoration(border: Border.all(color: Theme.of(context).colorScheme.outlineVariant, width: 2), borderRadius: BorderRadius.circular(16)),
                  child: Text(c['name'], style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
                ),
              ),
          ],
        ),
      ]),
    );
  }
}
