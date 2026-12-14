import 'dart:async';

import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';
import 'package:ionicons/ionicons.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../api/api_error.dart';
import '../../../api/generated/fly_golf_api.dart';
import '../../../components/form_scaffold.dart';
import '../../../components/screen_state.dart';
import '../../../components/ui/ui.dart';
import '../../../i18n/language.dart';
import '../../../i18n/strings.g.dart';
import '../../../theme/theme.dart';
import '../../../util/phone.dart';
import '../../providers.dart';
import '../../router.dart';

/// S2: sign in with a phone number (FR-01). No Apple or Google; no email OTP yet (PO-3).
class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  final _phone = TextEditingController();
  bool _touched = false;

  // Keep the raw error and translate it at build time: changing the language changes the message.
  Object? _error;

  @override
  void initState() {
    super.initState();
    _phone.addListener(() => setState(() => _error = null));
  }

  @override
  void dispose() {
    _phone.dispose();
    super.dispose();
  }

  String? get _normalized => normalizePhone(_phone.text);

  Future<void> _requestCode() async {
    final phone = _normalized;
    if (phone == null) {
      setState(() => _touched = true);
      return;
    }
    setState(() => _error = null);
    try {
      final r = await ref
          .read(apiClientProvider)
          .call(
            (api) => api.auth.requestOtp(body: RequestOtpRequest(phone: phone)),
          );
      if (!mounted) return;
      await context.push(
        Uri(
          path: Routes.otp,
          queryParameters: {
            'phone': phone,
            'resendAfter': '${r.resendAfterSeconds}',
          },
        ).toString(),
      );
    } catch (e) {
      if (mounted) setState(() => _error = e);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    final current = TranslationProvider.of(context).locale;
    final formatError =
        _touched && _phone.text.trim().isNotEmpty && _normalized == null
        ? t.validation.phone.INVALID
        : null;

    return FormScaffold(
      topPadding: AppSpacing.xxl,
      fields: [
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: 56,
              height: 56,
              decoration: BoxDecoration(
                color: AppColors.primarySoft,
                borderRadius: BorderRadius.circular(AppRadius.card),
              ),
              child: const Icon(
                Ionicons.golf,
                size: 32,
                color: AppColors.primary,
              ),
            ),
            const Spacer(),
            // Switch to the other language; each language name is written in that language.
            AppButton(
              title: current == AppLocale.vi ? t.language.en : t.language.vi,
              variant: ButtonVariant.ghost,
              size: ButtonSize.sm,
              icon: Ionicons.languageOutline,
              semanticsHint: t.language.label,
              // The language changes at once; saving to the device runs in the background, the button does not wait.
              onPressed: () => unawaited(
                setLanguage(
                  ref.read(keyValueStoreProvider),
                  current == AppLocale.vi ? AppLocale.en : AppLocale.vi,
                ),
              ),
            ),
          ],
        ),
        Semantics(
          header: true,
          child: Text(t.auth.login.title, style: AppTypography.title.onSurface),
        ),
        Text(t.auth.login.lead, style: AppTypography.body.muted),
        AppInput(
          label: t.auth.login.phoneLabel,
          prefix: '+84',
          controller: _phone,
          onBlur: () => setState(() => _touched = true),
          placeholder: '912 345 678',
          keyboardType: TextInputType.phone,
          autofillHints: const [AutofillHints.telephoneNumber],
          textInputAction: TextInputAction.done,
          onSubmitted: (_) => _requestCode(),
          inputFormatters: [LengthLimitingTextInputFormatter(16)],
          errorText: formatError,
          helperText: t.auth.login.phoneHelper,
        ),
        InlineError(
          message: _error == null
              ? null
              : messageFor(_error, context: ErrorContext.otpRequest),
        ),
      ],
      bottom: [
        AppButton(
          title: t.auth.login.submit,
          fullWidth: true,
          disabled: _normalized == null,
          onPressed: _requestCode,
          loadingTitle: t.auth.login.submitting,
        ),
      ],
    );
  }
}
