import 'dart:convert';
import 'dart:io' show Platform;
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

const _envUrl = String.fromEnvironment('API_URL');

String get apiBase {
  if (_envUrl.isNotEmpty) return _envUrl;
  if (!kIsWeb && Platform.isAndroid) return 'http://10.0.2.2:3001'; // Android emulator -> host
  return 'http://localhost:3001';
}

class ApiException implements Exception {
  final String message;
  final int status;
  ApiException(this.message, this.status);
  @override
  String toString() => message;
}

class Api {
  Api._();
  static final Api i = Api._();

  late SharedPreferences _p;
  String? _access, _refresh;

  Future<void> init() async {
    _p = await SharedPreferences.getInstance();
    _access = _p.getString('access');
    _refresh = _p.getString('refresh');
  }

  bool get loggedIn => _refresh != null;
  bool get accepted => _p.getBool('accepted') ?? false;
  String? get courseLang => _p.getString('courseLang');
  bool get dark => _p.getBool('dark') ?? false;

  Future<void> savePrefs({String? courseLang, bool? accepted}) async {
    if (courseLang != null) await _p.setString('courseLang', courseLang);
    if (accepted != null) await _p.setBool('accepted', accepted);
  }

  Future<void> setDark(bool v) => _p.setBool('dark', v);

  Future<void> _saveTokens(Map t) async {
    _access = t['accessToken'];
    _refresh = t['refreshToken'];
    await _p.setString('access', _access!);
    await _p.setString('refresh', _refresh!);
  }

  Future<void> clearTokens() async {
    _access = _refresh = null;
    await _p.remove('access');
    await _p.remove('refresh');
  }

  Future<http.Response> _send(String method, String path, Object? body) {
    final h = {'content-type': 'application/json', if (_access != null) 'authorization': 'Bearer $_access'};
    final u = Uri.parse('$apiBase$path');
    final b = body == null ? null : jsonEncode(body);
    switch (method) {
      case 'POST': return http.post(u, headers: h, body: b);
      case 'PUT': return http.put(u, headers: h, body: b);
      case 'PATCH': return http.patch(u, headers: h, body: b);
      default: return http.get(u, headers: h);
    }
  }

  Future<dynamic> call(String method, String path, [Object? body]) async {
    var res = await _send(method, path, body);
    if (res.statusCode == 401 && _refresh != null && path != '/auth/refresh') {
      final r = await http.post(Uri.parse('$apiBase/auth/refresh'),
          headers: {'content-type': 'application/json'}, body: jsonEncode({'refreshToken': _refresh}));
      if (r.statusCode < 300) {
        await _saveTokens(jsonDecode(r.body));
        res = await _send(method, path, body);
      } else {
        await clearTokens();
      }
    }
    final data = res.body.isEmpty ? null : jsonDecode(res.body);
    if (res.statusCode >= 300) {
      final m = data is Map ? data['message'] : null;
      throw ApiException(m is List ? m.join(', ') : (m ?? 'Request failed (${res.statusCode})').toString(), res.statusCode);
    }
    return data;
  }

  Future<dynamic> get(String p) => call('GET', p);
  Future<dynamic> post(String p, [Object? b]) => call('POST', p, b);

  Future<void> requestOtp(String email) => post('/auth/email/request-otp', {'email': email});

  Future<bool> phoneEnabled() async {
    try { return (await get('/auth/methods'))['phone'] == true; } catch (_) { return false; }
  }

  Future<void> requestPhoneOtp(String phone) => post('/auth/phone/request-otp', {'phone': phone});

  Future<void> verifyPhoneOtp(String phone, String code) async {
    await _saveTokens(await post('/auth/phone/verify-otp', {'phone': phone, 'code': code}));
    await _afterLogin();
  }

  Future<void> verifyOtp(String email, String code) async {
    await _saveTokens(await post('/auth/email/verify-otp', {'email': email, 'code': code}));
    await _afterLogin();
  }

  Future<void> googleLogin(String idToken) async {
    await _saveTokens(await post('/auth/google', {'idToken': idToken}));
    await _afterLogin();
  }

  Future<void> _afterLogin() async {
    try {
      await call('PATCH', '/me', {'courseLanguage': courseLang, 'acceptTerms': true});
    } catch (_) {}
  }

  Future<void> logout() async {
    if (_refresh != null) {
      try { await post('/auth/logout', {'refreshToken': _refresh}); } catch (_) {}
    }
    await clearTokens();
  }
}

String fmtDuration(int s) => '${(s ~/ 60).toString().padLeft(2, '0')}:${(s % 60).toString().padLeft(2, '0')}';
