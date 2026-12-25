import 'package:flutter/material.dart';
import '../api.dart';
import 'widgets.dart';

class CategoryScreen extends StatefulWidget {
  final String slug;
  const CategoryScreen({super.key, required this.slug});
  @override
  State<CategoryScreen> createState() => _S();
}

class _S extends State<CategoryScreen> {
  List? items;
  @override
  void initState() {
    super.initState();
    Api.i.get('/courses?category=${widget.slug}').then((v) => setState(() => items = v['items'])).catchError((_) => setState(() => items = []));
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: Text(widget.slug.replaceAll('-', ' '))),
        body: items == null
            ? const Center(child: CircularProgressIndicator())
            : items!.isEmpty
                ? const Center(child: Text('No courses yet.'))
                : ListView(padding: const EdgeInsets.all(16), children: [for (final c in items!) Padding(padding: const EdgeInsets.only(bottom: 18), child: CourseCard(c, width: double.infinity))]),
      );
}
