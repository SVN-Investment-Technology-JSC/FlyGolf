import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../../api/api_error.dart';
import '../../../api/generated/fly_golf_api.dart';
import '../../../auth/session.dart';
import '../../../auth/signup_draft.dart';
import '../../../components/form_scaffold.dart';
import '../../../components/screen_state.dart';
import '../../../components/ui/ui.dart';
import '../../../i18n/strings.g.dart';
import '../../../theme/theme.dart';
import '../../../util/legal.dart';
import '../../providers.dart';
import '../../router.dart';

/// Matches the validation of `POST /auth/otp/verify`.
const nameMax = 60;

/// S4 + the name from S5: number without an account. Per T06, the name and terms consent are sent with the OTP
/// verification step (same code); the API creates the golfer account and records the terms version (FR-03).
class RegisterScreen extends ConsumerStatefulWidget {
  const RegisterScreen({super.key, required this.phone, required this.code});

  final String phone;
  final String code;

  @override
  ConsumerState<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends ConsumerState<RegisterScreen> {
  late SignupDraft _draft = signupDrafts.get(widget.phone);
  late final _name = TextEditingController(text: _draft.name);

  // Keep the raw error, translate at build time. `true` means the name is too long.
  Object? _nameIssue;
  Object? _error;

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  void _update(SignupDraft next) {
    setState(() => _draft = next);
    signupDrafts.set(widget.phone, next);
  }

  Future<void> _createAccount() async {
    final name = _draft.name.trim();
    if (name.length > nameMax) {
      setState(() => _nameIssue = true);
      return;
    }
    setState(() {
      _error = null;
      _nameIssue = null;
    });
    try {
      final session = await ref
          .read(apiClientProvider)
          .call(
            (api) => api.auth.verifyOtp(
              body: VerifyOtpRequest(
                phone: widget.phone,
                code: widget.code,
                client: VerifyOtpRequestClient.mobile,
                displayName: name,
                termsVersion: termsVersion,
              ),
            ),
          );
      await ref.read(sessionProvider.notifier).signIn(session);
      signupDrafts.clear(widget.phone);
    } catch (e) {
      if (!mounted) return;
      if (e is ApiError &&
          (e.fieldError('code') != null || e.code == 'RATE_LIMITED')) {
        // Code expired, wrong or too many tries: go back to the OTP screen for a new code; the name and choices are kept.
        signupDrafts.setNotice(widget.phone, e);
        context.pop();
        return;
      }
      final field = e is ApiError ? e.fieldError('displayName') : null;
      setState(() {
        if (field != null) {
          _nameIssue = field;
        } else {
          _error = e;
        }
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    final issue = _nameIssue;
    final nameError = issue == true
        ? t.auth.register.nameTooLong(max: nameMax)
        : issue is FieldError
        ? fieldMessage(issue)
        : null;
    final canSubmit =
        _draft.name.trim().isNotEmpty && _draft.terms && _draft.privacy;

    return FormScaffold(
      appBar: plainAppBar(),
      topPadding: 0,
      fields: [
        Semantics(
          header: true,
          child: Text(
            t.auth.register.title,
            style: AppTypography.title.onSurface,
          ),
        ),
        Text(t.auth.register.lead, style: AppTypography.body.muted),
        AppInput(
          label: t.auth.register.nameLabel,
          controller: _name,
          onChanged: (v) {
            _update(
              SignupDraft(
                name: v,
                terms: _draft.terms,
                privacy: _draft.privacy,
              ),
            );
            setState(() => _nameIssue = null);
          },
          placeholder: t.auth.register.namePlaceholder,
          autofillHints: const [AutofillHints.name],
          textCapitalization: TextCapitalization.words,
          inputFormatters: [LengthLimitingTextInputFormatter(nameMax)],
          errorText: nameError,
          helperText: t.auth.register.nameHelper,
        ),
        Padding(
          padding: const EdgeInsets.only(top: AppSpacing.sm),
          child: Text(
            t.auth.register.termsSection,
            style: AppTypography.heading.onSurface,
          ),
        ),
        AppCheckbox(
          label: t.auth.register.agreeTerms,
          description: t.common.required,
          checked: _draft.terms,
          onChanged: (v) => _update(
            SignupDraft(name: _draft.name, terms: v, privacy: _draft.privacy),
          ),
          extra: Align(
            alignment: Alignment.centerLeft,
            child: AppButton(
              title: t.auth.register.viewTerms,
              variant: ButtonVariant.ghost,
              size: ButtonSize.sm,
              onPressed: () => context.push(Routes.legal(LegalDoc.terms)),
            ),
          ),
        ),
        AppCheckbox(
          label: t.auth.register.agreePrivacy,
          description: t.common.required,
          checked: _draft.privacy,
          onChanged: (v) => _update(
            SignupDraft(name: _draft.name, terms: _draft.terms, privacy: v),
          ),
          extra: Align(
            alignment: Alignment.centerLeft,
            child: AppButton(
              title: t.auth.register.viewPrivacy,
              variant: ButtonVariant.ghost,
              size: ButtonSize.sm,
              onPressed: () => context.push(Routes.legal(LegalDoc.privacy)),
            ),
          ),
        ),
        InlineError(message: _error == null ? null : messageFor(_error)),
      ],
      bottom: [
        AppButton(
          title: t.auth.register.submit,
          fullWidth: true,
          disabled: !canSubmit,
          onPressed: _createAccount,
          loadingTitle: t.auth.register.submitting,
          semanticsHint: canSubmit ? null : t.auth.register.submitHint,
        ),
      ],
    );
  }
}
