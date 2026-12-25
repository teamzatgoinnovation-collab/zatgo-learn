import 'dart:async';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:google_sign_in/google_sign_in.dart';
import '../api.dart';

// Set with --dart-define=GOOGLE_SERVER_CLIENT_ID=<web client id>
const _googleServerClientId = String.fromEnvironment('GOOGLE_SERVER_CLIENT_ID');

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});
  @override
  State<LoginScreen> createState() => _S();
}

class _S extends State<LoginScreen> {
  final email = TextEditingController(), code = TextEditingController();
  bool codeStep = false, busy = false;
  String? err;
  int wait = 0;
  Timer? timer;

  @override
  void dispose() { timer?.cancel(); email.dispose(); code.dispose(); super.dispose(); }

  bool get _emailOk => RegExp(r'^\S+@\S+\.\S+$').hasMatch(email.text.trim());

  void _startWait() {
    wait = 30;
    timer?.cancel();
    timer = Timer.periodic(const Duration(seconds: 1), (t) {
      if (wait <= 1) t.cancel();
      setState(() => wait--);
    });
  }

  Future<void> _run(Future<void> Function() f) async {
    setState(() { busy = true; err = null; });
    try { await f(); } catch (e) { if (mounted) setState(() => err = '$e'); }
    if (mounted) setState(() => busy = false);
  }

  Future<void> _request() => _run(() async {
        await Api.i.requestOtp(email.text.trim());
        setState(() => codeStep = true);
        _startWait();
      });

  Future<void> _verify() => _run(() async {
        await Api.i.verifyOtp(email.text.trim(), code.text);
        if (mounted) context.go('/skills');
      });

  Future<void> _google() => _run(() async {
        await GoogleSignIn.instance.initialize(serverClientId: _googleServerClientId.isEmpty ? null : _googleServerClientId);
        final acct = await GoogleSignIn.instance.authenticate();
        final token = acct.authentication.idToken;
        if (token == null) throw 'Google did not return an ID token';
        await Api.i.googleLogin(token);
        if (mounted) context.go('/skills');
      });

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Scaffold(
      body: SafeArea(
        child: ListView(padding: const EdgeInsets.all(24), children: [
          const SizedBox(height: 24),
          CircleAvatar(radius: 28, backgroundColor: cs.primary, child: Text('Z', style: TextStyle(color: cs.onPrimary, fontSize: 26, fontWeight: FontWeight.w800))),
          const SizedBox(height: 20),
          const Text('Join learners advancing their careers with us', style: TextStyle(fontSize: 32, fontWeight: FontWeight.w800, height: 1.15)),
          const SizedBox(height: 10),
          Text('Verify your email to continue.', style: TextStyle(color: cs.onSurfaceVariant, fontSize: 16, fontWeight: FontWeight.w600)),
          const SizedBox(height: 20),
          if (!codeStep) ...[
            TextField(controller: email, keyboardType: TextInputType.emailAddress, onChanged: (_) => setState(() {}),
                decoration: const InputDecoration(labelText: 'Enter your email', border: OutlineInputBorder())),
            if (err != null) Padding(padding: const EdgeInsets.only(top: 8), child: Text(err!, style: TextStyle(color: cs.error))),
            const SizedBox(height: 16),
            SizedBox(height: 54, child: FilledButton(onPressed: busy || !_emailOk ? null : _request, child: Text(busy ? 'Sending…' : 'Continue'))),
            const SizedBox(height: 16),
            const Center(child: Text('or')),
            const SizedBox(height: 16),
            SizedBox(height: 54, child: OutlinedButton.icon(onPressed: busy ? null : _google, icon: const Icon(Icons.g_mobiledata, size: 32), label: const Text('Continue with Google'))),
          ] else ...[
            Text.rich(TextSpan(text: 'We sent a 6-digit code to ', children: [TextSpan(text: email.text.trim(), style: const TextStyle(fontWeight: FontWeight.w800))])),
            const SizedBox(height: 12),
            TextField(controller: code, keyboardType: TextInputType.number, maxLength: 6, textAlign: TextAlign.center, onChanged: (_) => setState(() {}),
                style: const TextStyle(fontSize: 26, letterSpacing: 10),
                decoration: const InputDecoration(hintText: 'Enter OTP', counterText: '', border: OutlineInputBorder())),
            if (err != null) Padding(padding: const EdgeInsets.only(top: 8), child: Text(err!, style: TextStyle(color: cs.error))),
            const SizedBox(height: 12),
            Row(children: [
              Expanded(child: OutlinedButton(onPressed: () => setState(() { codeStep = false; code.clear(); err = null; }), child: const Text('Edit email'))),
              const SizedBox(width: 12),
              Expanded(child: OutlinedButton(onPressed: wait > 0 || busy ? null : _request, child: Text(wait > 0 ? 'Resend in ${wait}s' : 'Resend OTP'))),
            ]),
            const SizedBox(height: 16),
            SizedBox(height: 54, child: FilledButton(onPressed: busy || code.text.length != 6 ? null : _verify, child: Text(busy ? 'Verifying…' : 'Continue'))),
          ],
        ]),
      ),
    );
  }
}
