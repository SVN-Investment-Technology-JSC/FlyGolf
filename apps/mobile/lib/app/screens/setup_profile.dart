import 'dart:io';

import 'package:dio/dio.dart' show DioMediaType, MultipartFile;
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:ionicons/ionicons.dart';
import 'package:material_ui/material_ui.dart';

import '../../api/api_error.dart';
import '../../api/generated/fly_golf_api.dart';
import '../../api/url.dart';
import '../../auth/session.dart';
import '../../components/form_scaffold.dart';
import '../../components/screen_state.dart';
import '../../components/ui/ui.dart';
import '../../i18n/strings.g.dart';
import '../../theme/theme.dart';
import '../../profile/avatar_picker.dart';
import '../../util/handicap.dart';
import '../providers.dart';

/// Matches the limits of `POST /me/avatar`.
const maxAvatarBytes = 2 * 1024 * 1024;

/// S5: golfer first-time profile (FR-02): photo, area, self-reported handicap. The name comes from the account creation step.
/// Shown when `GET /me` returns `profile: null`; after saving, `profile` has a value and the router moves to the 5 tabs.
class SetupProfileScreen extends ConsumerStatefulWidget {
  const SetupProfileScreen({super.key});

  @override
  ConsumerState<SetupProfileScreen> createState() => _SetupProfileState();
}

class _SetupProfileState extends ConsumerState<SetupProfileScreen> {
  final _handicap = TextEditingController();
  List<Area>? _areas;
  Object? _loadError;
  String? _areaId;
  PickedAvatar? _image;
  String? _uploadedPath;

  // Keep the code or raw error, translate at build time.
  Object? _handicapIssue; // HandicapError | FieldError
  Object? _avatarIssue; // 'MAX_SIZE' | 'INVALID_TYPE' | API error
  Object? _error;

  @override
  void initState() {
    super.initState();
    _loadAreas();
  }

  @override
  void dispose() {
    _handicap.dispose();
    super.dispose();
  }

  Future<void> _loadAreas() async {
    setState(() => _loadError = null);
    try {
      final r = await ref
          .read(apiClientProvider)
          .call((api) => api.courses.listAreas(all: true));
      if (mounted) setState(() => _areas = r.items);
    } catch (e) {
      if (mounted) setState(() => _loadError = e);
    }
  }

  Future<void> _pickImage() async {
    setState(() => _avatarIssue = null);
    final picked = await ref.read(avatarPickerProvider)(t);
    if (picked == null || !mounted) return;
    if (picked.mimeType == null) {
      setState(() => _avatarIssue = 'INVALID_TYPE');
      return;
    }
    if (picked.bytes > maxAvatarBytes) {
      setState(() => _avatarIssue = 'MAX_SIZE');
      return;
    }
    setState(() => _image = picked);
  }

  Future<void> _finish() async {
    final parsed = parseHandicap(_handicap.text);
    if (parsed is HandicapInvalid) {
      setState(() => _handicapIssue = parsed.error);
      return;
    }
    setState(() {
      _error = null;
      _avatarIssue = null;
    });
    final client = ref.read(apiClientProvider);
    // Upload the photo first; a photo error does not lose the chosen area and handicap.
    final image = _image;
    if (image != null && _uploadedPath != image.path) {
      try {
        final file = await MultipartFile.fromFile(
          image.path,
          filename: image.path.split('/').last,
          contentType: DioMediaType.parse(image.mimeType!),
        );
        await client.call((api) => api.auth.uploadMyAvatar(file: file));
        _uploadedPath = image.path;
      } catch (e) {
        // Errors on the `file` field (MAX_SIZE, INVALID_TYPE) are translated by messageFor via `errors.field.file.*`.
        if (mounted) setState(() => _avatarIssue = e);
        return;
      }
    }
    try {
      final areaId = _areaId;
      await client.call(
        (api) => api.auth.updateMyProfile(
          body: GolferProfileUpdate(
            areaId: areaId == null ? null : Uuid(areaId),
            handicap: (parsed as HandicapOk).value,
          ),
        ),
      );
      await ref.read(sessionProvider.notifier).refreshMe();
      // `profile` now exists: the router moves to the 5 tabs.
    } catch (e) {
      if (!mounted) return;
      final field = e is ApiError ? e.fieldError('handicap') : null;
      setState(() {
        if (field != null) {
          _handicapIssue = field;
        } else {
          _error = e;
        }
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    final me = ref.watch(sessionProvider).me;
    final areas = _areas;
    if (_loadError != null) {
      return ErrorScreen(message: messageFor(_loadError), onRetry: _loadAreas);
    }
    if (areas == null || me == null) {
      return LoadingScreen(label: t.onboarding.profile.loadingAreas);
    }

    final byCity = <String, List<Area>>{};
    for (final a in areas) {
      (byCity[a.city] ??= []).add(a);
    }
    final handicapOk = parseHandicap(_handicap.text) is HandicapOk;
    final hi = _handicapIssue;
    final handicapError = hi is HandicapError
        ? t['validation.handicap.${hi.code}'] as String
        : hi is FieldError
        ? fieldMessage(hi)
        : null;
    final ai = _avatarIssue;
    final avatarError = ai == null
        ? null
        : ai is String
        ? t['validation.avatar.$ai'] as String
        : messageFor(ai);
    final remoteAvatar = assetUrl(me.avatarUrl, ref.read(apiUrlProvider));
    final hasAvatar = _image != null || remoteAvatar != null;

    return FormScaffold(
      fields: [
        Semantics(
          header: true,
          child: Text(
            t.onboarding.profile.title,
            style: AppTypography.title.onSurface,
          ),
        ),
        Text(t.onboarding.profile.lead, style: AppTypography.body.muted),
        Row(
          spacing: AppSpacing.lg,
          children: [
            Avatar(
              name: me.displayName,
              imageUrl: remoteAvatar,
              image: _image == null ? null : FileImage(File(_image!.path)),
              size: 72,
            ),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: AppSpacing.sm,
                children: [
                  Text(me.displayName, style: AppTypography.heading.onSurface),
                  AppButton(
                    title: hasAvatar
                        ? t.onboarding.profile.changeAvatar
                        : t.onboarding.profile.pickAvatar,
                    variant: ButtonVariant.secondary,
                    size: ButtonSize.sm,
                    icon: Ionicons.imageOutline,
                    onPressed: _pickImage,
                  ),
                ],
              ),
            ),
          ],
        ),
        Text(
          t.onboarding.profile.avatarHint,
          style: AppTypography.caption.muted,
        ),
        if (avatarError != null) InlineError(message: avatarError),
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: AppSpacing.md,
          children: [
            Semantics(
              header: true,
              child: Text(
                t.onboarding.profile.areaSection,
                style: AppTypography.heading.onSurface,
              ),
            ),
            if (byCity.isEmpty)
              Text(
                t.onboarding.profile.noAreas,
                style: AppTypography.caption.muted,
              ),
            for (final MapEntry(key: city, value: items) in byCity.entries)
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: AppSpacing.sm,
                children: [
                  Text(
                    city,
                    style: AppTypography.caption.copyWith(
                      fontWeight: AppTypography.bodyStrong.fontWeight,
                      color: AppColors.textMuted,
                    ),
                  ),
                  Wrap(
                    spacing: AppSpacing.sm,
                    runSpacing: AppSpacing.sm,
                    children: [
                      for (final a in items)
                        AppChip(
                          label: a.name,
                          selected: _areaId == a.id.value,
                          onTap: () => setState(
                            () => _areaId = _areaId == a.id.value
                                ? null
                                : a.id.value,
                          ),
                        ),
                    ],
                  ),
                ],
              ),
          ],
        ),
        AppInput(
          label: t.onboarding.profile.handicapLabel,
          controller: _handicap,
          onChanged: (_) => setState(() => _handicapIssue = null),
          onBlur: () {
            final p = parseHandicap(_handicap.text);
            if (p is HandicapInvalid) setState(() => _handicapIssue = p.error);
          },
          placeholder: t.onboarding.profile.handicapPlaceholder,
          keyboardType: const TextInputType.numberWithOptions(decimal: true),
          maxLength: 4,
          errorText: handicapError,
          helperText: t.onboarding.profile.handicapHelper,
        ),
        InlineError(message: _error == null ? null : messageFor(_error)),
        Align(
          alignment: Alignment.centerLeft,
          child: AppButton(
            title: t.common.signOut,
            variant: ButtonVariant.ghost,
            icon: Ionicons.logOutOutline,
            onPressed: ref.read(sessionProvider.notifier).signOut,
            loadingTitle: t.common.signingOut,
          ),
        ),
      ],
      bottom: [
        AppButton(
          title: t.onboarding.profile.submit,
          fullWidth: true,
          disabled: (byCity.isNotEmpty && _areaId == null) || !handicapOk,
          onPressed: _finish,
          loadingTitle: t.onboarding.profile.submitting,
          semanticsHint: _areaId == null
              ? t.onboarding.profile.submitHint
              : null,
        ),
      ],
    );
  }
}
