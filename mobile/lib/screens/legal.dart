import 'package:flutter/material.dart';
import '../api.dart';

class LegalScreen extends StatelessWidget {
  final String slug;
  const LegalScreen({super.key, required this.slug});
  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(),
        body: FutureBuilder(
          future: Api.i.get('/legal/$slug'),
          builder: (_, s) {
            if (s.hasError) return const Center(child: Text('Not found.'));
            if (!s.hasData) return const Center(child: CircularProgressIndicator());
            final p = s.data as Map;
            return ListView(padding: const EdgeInsets.all(20), children: [
              Text(p['title'], style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
              const SizedBox(height: 12),
              Text(p['content'], style: const TextStyle(fontSize: 16, height: 1.5)),
            ]);
          },
        ),
      );
}
