/// Extracts the 11-char video id from watch / youtu.be / shorts / embed / live links; null for non-YouTube URLs.
String? youtubeId(String? url) {
  if (url == null) return null;
  final u = Uri.tryParse(url.trim());
  if (u == null || !u.hasAuthority) return null;
  final host = u.host.replaceFirst(RegExp(r'^(www|m|music)\.'), '');
  String? id;
  if (host == 'youtu.be') {
    id = u.pathSegments.isNotEmpty ? u.pathSegments.first : null;
  } else if (host == 'youtube.com' || host == 'youtube-nocookie.com') {
    if (u.path == '/watch') {
      id = u.queryParameters['v'];
    } else if (u.pathSegments.length >= 2 && const {'embed', 'shorts', 'live', 'v'}.contains(u.pathSegments.first)) {
      id = u.pathSegments[1];
    }
  }
  return id != null && RegExp(r'^[A-Za-z0-9_-]{11}$').hasMatch(id) ? id : null;
}
