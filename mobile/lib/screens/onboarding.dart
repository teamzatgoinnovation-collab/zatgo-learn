import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../api.dart';

class OnboardingScreen extends StatefulWidget {
  const OnboardingScreen({super.key});
  @override
  State<OnboardingScreen> createState() => _S();
}

class _S extends State<OnboardingScreen> {
  List langs = [];
  String? sel;
  bool english = true, ok = false;
  String? err;

  @override
  void initState() {
    super.initState();
    sel = Api.i.courseLang;
    Api.i.get('/languages').then((v) => setState(() => langs = v)).catchError((e) => setState(() => err = '$e'));
  }

  Future<void> _go() async {
    await Api.i.savePrefs(courseLang: sel, accepted: true);
    if (mounted) context.go('/login');
  }

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Scaffold(
      body: SafeArea(
        child: Column(children: [
          Expanded(
            child: ListView(padding: const EdgeInsets.all(20), children: [
              const SizedBox(height: 12),
              const Text('Select your course language', textAlign: TextAlign.center, style: TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
              const SizedBox(height: 6),
              Text('Learn courses in the language of your choice', textAlign: TextAlign.center, style: TextStyle(color: cs.onSurfaceVariant, fontWeight: FontWeight.w600)),
              const SizedBox(height: 20),
              if (err != null) Text('Cannot reach server: $err', style: TextStyle(color: cs.error)),
              GridView.extent(
                maxCrossAxisExtent: 360, shrinkWrap: true, physics: const NeverScrollableScrollPhysics(),
                crossAxisSpacing: 12, mainAxisSpacing: 12, childAspectRatio: 3.2,
                children: [
                  for (final l in langs)
                    InkWell(
                      borderRadius: BorderRadius.circular(14),
                      onTap: () => setState(() => sel = l['code']),
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10),
                        decoration: BoxDecoration(
                          color: sel == l['code'] ? cs.primaryContainer : cs.surfaceContainerHighest,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: sel == l['code'] ? cs.primary : Colors.transparent, width: 2),
                        ),
                        child: Row(children: [
                          CircleAvatar(radius: 20, backgroundColor: cs.primaryContainer, child: Text((l['nativeName'] as String).characters.first, style: TextStyle(color: cs.primary, fontSize: 20))),
                          const SizedBox(width: 10),
                          Expanded(child: Text(l['nativeName'], overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600))),
                        ]),
                      ),
                    ),
                ],
              ),
            ]),
          ),
          const Divider(height: 1),
          SwitchListTile(title: const Text('Use English as App language', style: TextStyle(fontWeight: FontWeight.w700)), value: english, onChanged: (v) => setState(() => english = v)),
          CheckboxListTile(
            controlAffinity: ListTileControlAffinity.leading,
            value: ok,
            onChanged: (v) => setState(() => ok = v ?? false),
            title: GestureDetector(
              onTap: () => context.push('/legal/terms'),
              child: Text.rich(TextSpan(text: "I confirm I'm 18 or older and have read and agreed to the ", children: [
                TextSpan(text: 'Terms of Service', style: TextStyle(color: cs.primary, fontWeight: FontWeight.w700)),
                const TextSpan(text: ' and '),
                TextSpan(text: 'Privacy Policy.', style: TextStyle(color: cs.primary, fontWeight: FontWeight.w700)),
              ])),
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 4, 20, 16),
            child: SizedBox(width: double.infinity, height: 54, child: FilledButton(onPressed: ok && sel != null ? _go : null, child: const Text('Continue', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700)))),
          ),
        ]),
      ),
    );
  }
}
