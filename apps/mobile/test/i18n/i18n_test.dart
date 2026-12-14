import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/i18n/language.dart';
import 'package:flygolf/i18n/strings.g.dart';

Object? load(String lang) =>
    jsonDecode(File('lib/i18n/$lang.json').readAsStringSync());

/// Key paths and text; arrays include their length so both translations have the same number of items.
Map<String, String> flatten(Object? node, [String prefix = '']) =>
    switch (node) {
      final List<Object?> l => {
        '$prefix[${l.length}]': '',
        for (final (i, v) in l.indexed) ...flatten(v, '$prefix[$i]'),
      },
      final Map<String, Object?> m => {
        for (final e in m.entries)
          ...flatten(e.value, prefix.isEmpty ? e.key : '$prefix.${e.key}'),
      },
      _ => {prefix: '$node'},
    };

List<String> vars(String s) =>
    RegExp(r'\{\{(\w+)\}\}').allMatches(s).map((m) => m[1]!).toList()..sort();

// BE-02: no hard-coded Vietnamese text in code. Text must live in lib/i18n/*.json.
// Skips comments, generated files and the dev screen ui_kit.dart. Strings that truly must stay (rare) go into allow.
const skipFiles = {'lib/app/screens/ui_kit.dart'};
const allow = <String>[];
final vietnamese = RegExp(r'[À-ỹ]');

bool generated(String path) =>
    path.endsWith('.g.dart') || path.startsWith('lib/api/generated/');

/// Strips `//`, `///`, `/* */` comments, keeps strings intact.
String stripComments(String code) {
  final out = StringBuffer();
  String? quote;
  var i = 0;
  while (i < code.length) {
    final c = code[i];
    final next = i + 1 < code.length ? code[i + 1] : '';
    if (quote != null) {
      if (code.startsWith(quote, i)) {
        out.write(quote);
        i += quote.length;
        quote = null;
        continue;
      }
      out.write(c);
      if (c == r'\' && next.isNotEmpty) {
        out.write(next);
        i += 2;
        continue;
      }
      i++;
      continue;
    }
    if (c == '/' && next == '/') {
      while (i < code.length && code[i] != '\n') {
        i++;
      }
      continue;
    }
    if (c == '/' && next == '*') {
      final end = code.indexOf('*/', i + 2);
      i = end < 0 ? code.length : end + 2;
      continue;
    }
    if (c == "'" || c == '"') {
      quote = code.startsWith(c * 3, i) ? c * 3 : c;
      out.write(quote);
      i += quote.length;
      continue;
    }
    out.write(c);
    i++;
  }
  return out.toString();
}

void main() {
  final vi = flatten(load('vi'));
  final en = flatten(load('en'));

  group('file ngôn ngữ (BE-01)', () {
    test('vi.json và en.json có cùng bộ khoá', () {
      expect(en.keys.toSet(), vi.keys.toSet());
    });

    test('không có chuỗi rỗng', () {
      final empty = [
        for (final m in [vi, en])
          for (final e in m.entries)
            if (!e.key.endsWith(']') && e.value.trim().isEmpty) e.key,
      ];
      expect(empty, isEmpty);
    });

    test('biến {{...}} giống nhau ở hai ngôn ngữ', () {
      final mismatched = [
        for (final e in vi.entries)
          if (vars(e.value).join(',') != vars(en[e.key] ?? '').join(',')) e.key,
      ];
      expect(mismatched, isEmpty);
    });
  });

  test('ngôn ngữ mặc định là tiếng Việt (BE-03)', () {
    expect(AppLocaleUtils.instance.baseLocale, AppLocale.vi);
    expect(resolveLanguage(null), AppLocale.vi);
    expect(resolveLanguage(''), AppLocale.vi);
    expect(resolveLanguage('fr'), AppLocale.vi);
    expect(resolveLanguage('en'), AppLocale.en);
  });

  group('không viết cứng chữ giao diện (BE-02)', () {
    test('không còn chữ tiếng Việt trong lib/ ngoài lib/i18n/*.json', () {
      final hits = <String>[];
      final files = Directory('lib')
          .listSync(recursive: true)
          .whereType<File>()
          .where((f) => f.path.endsWith('.dart'));
      for (final file in files) {
        final rel = file.path.replaceAll(r'\', '/');
        if (skipFiles.contains(rel) || generated(rel)) continue;
        final lines = stripComments(file.readAsStringSync()).split('\n');
        for (final (n, line) in lines.indexed) {
          if (vietnamese.hasMatch(line) && !allow.any(line.contains)) {
            hits.add('$rel:${n + 1}: ${line.trim()}');
          }
        }
      }
      expect(hits, isEmpty);
    });

    test('bộ quét tìm được chuỗi viết cứng và bỏ qua chú thích', () {
      bool hit(String code) => vietnamese.hasMatch(stripComments(code));
      expect(hit("final a = 'Đăng nhập'; // ghi chú"), isTrue);
      expect(hit('final a = """Đăng nhập""";'), isTrue);
      expect(hit('Text(t.x) /* chú thích */'), isFalse);
      expect(hit("/// Tài liệu\nfinal u = 'http://a'; // ghi chú"), isFalse);
      expect(hit("final u = 'a\\'b'; // có dấu"), isFalse);
    });
  });
}
