import 'package:material_ui/material_ui.dart';

import '../../../components/form_scaffold.dart';
import '../../../i18n/strings.g.dart';
import '../../../theme/theme.dart';
import '../../../util/legal.dart';

/// Terms of service or privacy policy text (temporary version, see `util/legal.dart`).
class LegalScreen extends StatelessWidget {
  const LegalScreen({super.key, required this.doc});

  final LegalDoc doc;

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    final title = t['legal.${doc.name}.title'] as String;
    final sections = <(String, String)>[];
    for (var i = 0; ; i++) {
      final heading = t['legal.${doc.name}.sections.$i.heading'];
      if (heading is! String) break;
      final body = t['legal.${doc.name}.sections.$i.body'];
      // Paragraphs with a `{{version}}` variable are generated as functions.
      final text = body is String
          ? body
          : Function.apply(body as Function, const [], {#version: termsVersion})
                as String;
      sections.add((heading, text));
    }

    return Scaffold(
      appBar: plainAppBar(
        title: Text(title, style: AppTypography.heading.onSurface),
      ),
      body: ListView(
        padding: const EdgeInsets.all(AppSpacing.lg),
        children: [
          Text(
            t.legal.version(version: termsVersion),
            style: AppTypography.caption.muted,
          ),
          for (final (heading, body) in sections) ...[
            const SizedBox(height: AppSpacing.lg),
            Semantics(
              header: true,
              child: Text(heading, style: AppTypography.heading.onSurface),
            ),
            const SizedBox(height: AppSpacing.xs),
            Text(body, style: AppTypography.body.onSurface),
          ],
        ],
      ),
    );
  }
}
