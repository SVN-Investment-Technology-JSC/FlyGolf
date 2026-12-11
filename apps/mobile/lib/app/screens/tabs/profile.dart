import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:ionicons/ionicons.dart';
import 'package:material_ui/material_ui.dart';

import '../../../api/url.dart';
import '../../../auth/session.dart';
import '../../../components/placeholder_screen.dart';
import '../../../components/ui/ui.dart';
import '../../../i18n/language.dart';
import '../../../i18n/strings.g.dart';
import '../../../theme/theme.dart';
import '../../providers.dart';
import '../../router.dart';

String _number(num v) => v == v.roundToDouble() ? '${v.toInt()}' : '$v';

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = context.t;
    final me = ref.watch(sessionProvider).me;
    final profile = me?.profile;
    final facts = [
      if (profile?.region case final region?) t.profile.area(area: region),
      if (profile?.handicap case final h?)
        t.profile.handicap(value: _number(h)),
    ];
    final current = TranslationProvider.of(context).locale;

    return PlaceholderScreen(
      title: t.profile.title,
      task: 'T18',
      items: t.profile.todo,
      children: [
        if (me != null)
          AppCard(
            child: Row(
              spacing: AppSpacing.md,
              children: [
                Avatar(
                  name: me.displayName,
                  imageUrl: assetUrl(me.avatarUrl, ref.read(apiUrlProvider)),
                  size: 56,
                ),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    spacing: 2,
                    children: [
                      Text(
                        me.displayName,
                        style: AppTypography.heading.onSurface,
                      ),
                      for (final f in facts)
                        Text(f, style: AppTypography.caption.muted),
                    ],
                  ),
                ),
              ],
            ),
          ),
        Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: AppSpacing.sm,
          children: [
            Semantics(
              header: true,
              child: Text(
                t.language.label,
                style: AppTypography.heading.onSurface,
              ),
            ),
            // Each language name is written in that language, not translated.
            AppSegmented<AppLocale>(
              options: [
                SegmentOption(AppLocale.vi, t.language.vi),
                SegmentOption(AppLocale.en, t.language.en),
              ],
              value: current,
              onChanged: (v) => setLanguage(ref.read(keyValueStoreProvider), v),
              semanticsLabel: t.language.label,
            ),
          ],
        ),
        AppButton(
          title: t.common.signOut,
          variant: ButtonVariant.danger,
          icon: Ionicons.logOutOutline,
          fullWidth: true,
          onPressed: ref.read(sessionProvider.notifier).signOut,
          loadingTitle: t.common.signingOut,
        ),
        // Component sample screen (T03), dev builds only.
        if (kDebugMode)
          AppButton(
            title: t.profile.devKit,
            variant: ButtonVariant.secondary,
            icon: Ionicons.colorPaletteOutline,
            fullWidth: true,
            onPressed: () => context.push(Routes.uiKit),
          ),
      ],
    );
  }
}
