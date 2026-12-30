import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:ionicons/ionicons.dart';
import 'package:material_ui/material_ui.dart';

import '../../../api/url.dart';
import '../../../auth/session.dart';
import '../../../api/api_error.dart';
import '../../../api/generated/fly_golf_api.dart';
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

    final children = <Widget>[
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
      if (me != null) _PrivacyCard(me: me),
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
    ];
    return Scaffold(
      backgroundColor: AppColors.surfaceMuted,
      body: SafeArea(
        bottom: false,
        child: ListView(
          padding: const EdgeInsets.all(AppSpacing.lg),
          children: [
            Semantics(
              header: true,
              child: Text(
                t.profile.title,
                style: AppTypography.title.onSurface,
              ),
            ),
            for (final c in children) ...[
              const SizedBox(height: AppSpacing.md),
              c,
            ],
          ],
        ),
      ),
    );
  }
}

/// Privacy (T18.S7): share my phone number with members of the same Flight (BR-10), and the
/// people I blocked. Account deletion waits for its API (ticket T18 item 3) and is not shown yet.
class _PrivacyCard extends ConsumerStatefulWidget {
  const _PrivacyCard({required this.me});

  final Me me;

  @override
  ConsumerState<_PrivacyCard> createState() => _PrivacyCardState();
}

class _PrivacyCardState extends ConsumerState<_PrivacyCard> {
  /// Value being saved; shown at once and dropped when the save ends.
  bool? _pending;

  bool get _saved =>
      widget.me.profile?.phoneShareConsent ??
      widget.me.phoneShareConsent ??
      false;

  Future<void> _setShare(bool value) async {
    if (_pending != null) return;
    setState(() => _pending = value);
    try {
      await ref
          .read(apiClientProvider)
          .call(
            (api) => api.auth.updateMyProfile(
              body: GolferProfileUpdate(phoneShareConsent: value),
            ),
          );
      await ref.read(sessionProvider.notifier).refreshMe();
    } on ApiError catch (e) {
      if (mounted) {
        ScaffoldMessenger.maybeOf(context)
          ?..hideCurrentSnackBar()
          ..showSnackBar(SnackBar(content: Text(messageFor(e))));
      }
    } finally {
      if (mounted) setState(() => _pending = null);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.t.profile;
    final share = _pending ?? _saved;
    return AppCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: AppSpacing.md,
        children: [
          Semantics(
            header: true,
            child: Text(t.privacy, style: AppTypography.heading.onSurface),
          ),
          MergeSemantics(
            child: Row(
              spacing: AppSpacing.md,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    spacing: 2,
                    children: [
                      Text(
                        t.sharePhone,
                        style: AppTypography.bodyStrong.onSurface,
                      ),
                      Text(
                        t.sharePhoneHint,
                        style: AppTypography.caption.muted,
                      ),
                    ],
                  ),
                ),
                Switch.adaptive(
                  key: const ValueKey('share-phone'),
                  value: share,
                  activeTrackColor: AppColors.primary,
                  onChanged: _pending == null ? _setShare : null,
                ),
              ],
            ),
          ),
          const Divider(height: 1, color: AppColors.border),
          Semantics(
            button: true,
            label: t.blocked,
            excludeSemantics: true,
            child: InkWell(
              key: const ValueKey('open-blocked'),
              borderRadius: BorderRadius.circular(AppRadius.input),
              onTap: () => context.go(Routes.blockedUsers),
              child: ConstrainedBox(
                constraints: const BoxConstraints(
                  minHeight: AppSize.buttonHeight,
                ),
                child: Row(
                  spacing: AppSpacing.md,
                  children: [
                    const Icon(
                      Ionicons.banOutline,
                      size: 20,
                      color: AppColors.textMuted,
                    ),
                    Expanded(
                      child: Text(
                        t.blocked,
                        style: AppTypography.body.onSurface,
                      ),
                    ),
                    const Icon(
                      Ionicons.chevronForward,
                      size: 18,
                      color: AppColors.textMuted,
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
