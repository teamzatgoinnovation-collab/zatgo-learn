import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../api.dart';

class CourseCard extends StatelessWidget {
  final Map c;
  final double width;
  const CourseCard(this.c, {super.key, this.width = 290});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final banner = c['bannerUrl'] as String?;
    return SizedBox(
      width: width,
      child: Material(
        color: cs.surface, elevation: 1, borderRadius: BorderRadius.circular(12), clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: () => context.push('/course/${c['slug']}'),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            AspectRatio(
              aspectRatio: 16 / 9,
              child: Stack(fit: StackFit.expand, children: [
                if (banner != null && banner.isNotEmpty)
                  Image.network(banner, fit: BoxFit.cover, errorBuilder: (_, __, ___) => const _Grad())
                else
                  const _Grad(),
                if (banner == null || banner.isEmpty)
                  Positioned(left: 12, right: 12, bottom: 10, child: Text(c['title'], maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontSize: 17, fontWeight: FontWeight.w800))),
                if (c['isFree'] == true)
                  Positioned(top: 8, left: 8, child: Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3), decoration: BoxDecoration(color: const Color(0xFF0A7A3F), borderRadius: BorderRadius.circular(5)), child: const Text('FREE', style: TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w800)))),
              ]),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(12, 10, 12, 12),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(c['title'], maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700, height: 1.25)),
                const SizedBox(height: 4),
                Text('By ${c['instructor'] ?? ''}', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(color: cs.onSurfaceVariant, fontWeight: FontWeight.w600, fontSize: 13)),
              ]),
            ),
          ]),
        ),
      ),
    );
  }
}

class _Grad extends StatelessWidget {
  const _Grad();
  @override
  Widget build(BuildContext context) => const DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(colors: [Color(0xFF0B2A4A), Color(0xFF0060B5), Color(0xFF6FB1F0)], begin: Alignment.topLeft, end: Alignment.bottomRight)));
}

/// Gradient promo banner with a call-to-action (mirrors the web banner).
class Promo extends StatelessWidget {
  final String title, subtitle, cta;
  final VoidCallback onTap;
  const Promo(this.title, this.subtitle, this.cta, this.onTap, {super.key});
  @override
  Widget build(BuildContext context) => Container(
        margin: const EdgeInsets.only(top: 16),
        padding: const EdgeInsets.all(18),
        decoration: BoxDecoration(borderRadius: BorderRadius.circular(16), gradient: const LinearGradient(colors: [Color(0xFF08233F), Color(0xFF0060B5)])),
        child: Row(children: [
          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(title, style: const TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.w800)),
            const SizedBox(height: 4),
            Text(subtitle, style: const TextStyle(color: Colors.white70, fontWeight: FontWeight.w600)),
          ])),
          const SizedBox(width: 12),
          FilledButton(style: FilledButton.styleFrom(backgroundColor: Colors.black, foregroundColor: Colors.white), onPressed: onTap, child: Text(cta)),
        ]),
      );
}

class Rail extends StatelessWidget {
  final String title;
  final List items;
  final String? slug; // when set, shows a "View All" pill like Entri
  const Rail(this.title, this.items, {super.key, this.slug});
  @override
  Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(0, 20, 0, 12),
          child: Row(children: [
            Expanded(child: Text(title, style: const TextStyle(fontSize: 21, fontWeight: FontWeight.w800))),
            if (slug != null)
              TextButton(
                style: TextButton.styleFrom(backgroundColor: Theme.of(context).colorScheme.primaryContainer, shape: const StadiumBorder(), padding: const EdgeInsets.symmetric(horizontal: 16)),
                onPressed: () => context.push('/category/$slug'),
                child: const Text('View All', style: TextStyle(fontWeight: FontWeight.w700)),
              ),
          ]),
        ),
        SizedBox(
          height: 250,
          child: ListView.separated(scrollDirection: Axis.horizontal, itemCount: items.length, separatorBuilder: (_, __) => const SizedBox(width: 14), itemBuilder: (_, i) => CourseCard(items[i])),
        ),
      ]);
}

/// Lesson row: soft-blue play tile, title, "Video • mm:ss mins". Highlights the current lesson.
class LessonTile extends StatelessWidget {
  final Map l;
  final bool current;
  final VoidCallback? onTap;
  const LessonTile(this.l, {super.key, this.current = false, this.onTap});
  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Container(
      decoration: BoxDecoration(color: current ? cs.primaryContainer : null, border: current ? Border(left: BorderSide(color: cs.primary, width: 3)) : null),
      child: ListTile(
        onTap: onTap,
        leading: Container(width: 40, height: 40, decoration: BoxDecoration(color: cs.primaryContainer, borderRadius: BorderRadius.circular(8)), child: Icon(Icons.play_circle_fill, color: cs.primary, size: 24)),
        title: Text(l['title'], style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15)),
        subtitle: Text('Video • ${fmtDuration(l['durationSec'])} mins'),
      ),
    );
  }
}
