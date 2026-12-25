import 'dart:async';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:video_player/video_player.dart';
import '../api.dart';
import 'widgets.dart';

class PlayerScreen extends StatefulWidget {
  final String slug, lessonId;
  const PlayerScreen({super.key, required this.slug, required this.lessonId});
  @override
  State<PlayerScreen> createState() => _S();
}

class _S extends State<PlayerScreen> {
  Map? course;
  Map? pb;
  String? err;
  VideoPlayerController? vc;
  Timer? saver;
  bool endedHandled = false;

  List get lessons => [for (final s in course?['sections'] ?? []) ...s['lessons']];

  int get _idx => lessons.indexWhere((l) => l['id'] == widget.lessonId);

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      course = await Api.i.get('/courses/${widget.slug}');
      try { await Api.i.post('/courses/${course!['id']}/enroll'); } catch (_) {}
      pb = await Api.i.get('/lessons/${widget.lessonId}/playback');
      final url = pb!['videoUrl'] as String?;
      if (url == null) throw 'No video for this lesson';
      vc = VideoPlayerController.networkUrl(Uri.parse(url));
      await vc!.initialize();
      final resume = pb!['resumeAtSec'] as int;
      if (resume > 0) await vc!.seekTo(Duration(seconds: resume));
      vc!.addListener(_onTick);
      await vc!.play();
      saver = Timer.periodic(const Duration(seconds: 10), (_) => _save());
    } catch (e) {
      err = '$e';
    }
    if (mounted) setState(() {});
  }

  void _onTick() {
    final v = vc!.value;
    if (!endedHandled && v.isInitialized && v.duration > Duration.zero && v.position >= v.duration) {
      endedHandled = true;
      _save(completed: true);
      final i = lessons.indexWhere((l) => l['id'] == widget.lessonId);
      if (i >= 0 && i + 1 < lessons.length && mounted) {
        context.pushReplacement('/learn/${widget.slug}/${lessons[i + 1]['id']}');
      }
    }
    if (mounted) setState(() {});
  }

  Future<void> _save({bool completed = false}) async {
    final v = vc;
    if (v == null || !v.value.isInitialized) return;
    try {
      await Api.i.call('PUT', '/lessons/${widget.lessonId}/progress', {'positionSec': v.value.position.inSeconds, if (completed) 'completed': true});
    } catch (_) {}
  }

  @override
  void dispose() {
    saver?.cancel();
    _save();
    vc?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Scaffold(
      appBar: AppBar(title: Text(pb?['title'] ?? ''), actions: [IconButton(icon: const Icon(Icons.close), onPressed: () => context.pop())]),
      body: Column(children: [
        AspectRatio(
          aspectRatio: 16 / 9,
          child: err != null
              ? Center(child: Text(err!, style: TextStyle(color: cs.error)))
              : vc?.value.isInitialized == true
                  ? Stack(alignment: Alignment.center, children: [
                      VideoPlayer(vc!),
                      GestureDetector(
                        onTap: () => vc!.value.isPlaying ? vc!.pause() : vc!.play(),
                        child: Container(color: Colors.transparent, child: AnimatedOpacity(opacity: vc!.value.isPlaying ? 0 : 1, duration: const Duration(milliseconds: 200), child: const Icon(Icons.play_circle_fill, size: 64, color: Colors.white70))),
                      ),
                      Positioned(left: 0, right: 0, bottom: 0, child: VideoProgressIndicator(vc!, allowScrubbing: true)),
                    ])
                  : const ColoredBox(color: Colors.black, child: Center(child: CircularProgressIndicator())),
        ),
        Expanded(
          child: ListView(children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
              child: Row(children: [
                OutlinedButton.icon(onPressed: _idx > 0 ? () => context.pushReplacement('/learn/${widget.slug}/${lessons[_idx - 1]['id']}') : null, icon: const Icon(Icons.chevron_left), label: const Text('Prev')),
                const SizedBox(width: 10),
                OutlinedButton.icon(onPressed: _idx >= 0 && _idx + 1 < lessons.length ? () => context.pushReplacement('/learn/${widget.slug}/${lessons[_idx + 1]['id']}') : null, icon: const Icon(Icons.chevron_right), label: const Text('Next')),
              ]),
            ),
            for (final s in course?['sections'] ?? [])
              Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Padding(padding: const EdgeInsets.fromLTRB(16, 16, 16, 8), child: Text(s['title'], style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800))),
                for (final l in s['lessons'])
                  LessonTile(l, current: l['id'] == widget.lessonId, onTap: () => l['id'] == widget.lessonId ? null : context.pushReplacement('/learn/${widget.slug}/${l['id']}')),
              ]),
          ]),
        ),
      ]),
    );
  }
}
