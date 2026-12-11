import 'dart:async';

import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:ionicons/ionicons.dart';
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
import '../../../util/phone.dart';
import '../../providers.dart';
import '../../router.dart';

const _length = 6;

String _mmss(int s) =>
    '${(s ~/ 60).toString().padLeft(2, '0')}:${(s % 60).toString().padLeft(2, '0')}';

/// Number without an account: the API returns 422 asking for `displayName`, `termsVersion` and does not consume the code (T06).
bool needsSignup(Object e) =>
    e is ApiError &&
    e.code == 'VALIDATION_FAILED' &&
    (e.fieldError('displayName') != null ||
        e.fieldError('termsVersion') != null);

/// S3: enter the 6-digit OTP (NFR-03: resend after 60 seconds, at most 5 wrong tries per code).
class OtpScreen extends ConsumerStatefulWidget {
  const OtpScreen({super.key, required this.phone, this.resendAfter = 60});

  final String phone;
  final int resendAfter;

  @override
  ConsumerState<OtpScreen> createState() => _OtpScreenState();
}

class _OtpScreenState extends ConsumerState<OtpScreen> {
  final _code = TextEditingController();
  final _focus = FocusNode();
  Timer? _timer;
  late int _secondsLeft = widget.resendAfter;
  bool _verifying = false;

  // Keep the raw error with its context, translate at build time.
  (Object, ErrorContext)? _error;

  @override
  void initState() {
    super.initState();
    _startTimer();
  }

  @override
  void dispose() {
    _timer?.cancel();
    _code.dispose();
    _focus.dispose();
    super.dispose();
  }

  void _startTimer() {
    _timer?.cancel();
    _timer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (_secondsLeft <= 1) timer.cancel();
      setState(() => _secondsLeft = _secondsLeft > 0 ? _secondsLeft - 1 : 0);
    });
  }

  Future<void> _verify(String value) async {
    setState(() {
      _verifying = true;
      _error = null;
    });
    try {
      final session = await ref
          .read(apiClientProvider)
          .call(
            (api) => api.auth.verifyOtp(
              body: VerifyOtpRequest(
                phone: widget.phone,
                code: value,
                client: VerifyOtpRequestClient.mobile,
              ),
            ),
          );
      await ref.read(sessionProvider.notifier).signIn(session);
      // Success: the session changes and the router moves to the next screen group.
    } catch (e) {
      if (!mounted) return;
      if (needsSignup(e)) {
        setState(() => _verifying = false);
        await context.push(
          Uri(
            path: Routes.register,
            queryParameters: {'phone': widget.phone, 'code': value},
          ).toString(),
        );
        _takeNotice();
        return;
      }
      setState(() => _error = (e, ErrorContext.otpVerify));
      _code.clear();
      _focus.requestFocus();
    } finally {
      if (mounted) setState(() => _verifying = false);
    }
  }

  /// Back from the Create account screen because the code expired or was wrong: show a message, clear the code field.
  void _takeNotice() {
    if (!mounted) return;
    final notice = signupDrafts.takeNotice(widget.phone);
    if (notice != null) {
      setState(() => _error = (notice, ErrorContext.otpVerify));
      _code.clear();
      _focus.requestFocus();
    }
  }

  void _onChanged(String text) {
    // Do not lock the field while checking the code: locking closes the keyboard.
    if (_verifying) {
      _code.text = _code.text.substring(0, _length.clamp(0, _code.text.length));
      return;
    }
    if (_error != null) setState(() => _error = null);
    setState(() {});
    if (text.length == _length) _verify(text);
  }

  Future<void> _resend() async {
    setState(() => _error = null);
    try {
      final r = await ref
          .read(apiClientProvider)
          .call(
            (api) => api.auth.requestOtp(
              body: RequestOtpRequest(phone: widget.phone),
            ),
          );
      if (!mounted) return;
      _code.clear();
      setState(() => _secondsLeft = r.resendAfterSeconds);
      _startTimer();
      _focus.requestFocus();
    } catch (e) {
      if (mounted) setState(() => _error = (e, ErrorContext.otpRequest));
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    // Opened without a number: go back to phone entry.
    if (widget.phone.isEmpty) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) context.go(Routes.login);
      });
      return const SizedBox.shrink();
    }
    final code = _code.text;
    final error = _error;

    return FormScaffold(
      appBar: plainAppBar(),
      topPadding: 0,
      fields: [
        Semantics(
          header: true,
          child: Text(t.auth.otp.title, style: AppTypography.title.onSurface),
        ),
        Text(
          t.auth.otp.sentTo(phone: formatPhone(widget.phone)),
          style: AppTypography.body.muted,
        ),
        Stack(
          children: [
            ExcludeSemantics(
              child: Row(
                spacing: AppSpacing.sm,
                children: [
                  for (var i = 0; i < _length; i++)
                    Expanded(child: _cell(code, i, error != null)),
                ],
              ),
            ),
            // The real input is transparent and covers the digit boxes: keeps the SMS code suggestion on iOS and Android.
            Positioned.fill(
              child: Opacity(
                opacity: 0.011,
                child: Semantics(
                  label: t.auth.otp.a11yInput(count: code.length),
                  child: TextField(
                    controller: _code,
                    focusNode: _focus,
                    autofocus: true,
                    keyboardType: TextInputType.number,
                    autofillHints: const [AutofillHints.oneTimeCode],
                    inputFormatters: [
                      FilteringTextInputFormatter.digitsOnly,
                      LengthLimitingTextInputFormatter(_length),
                    ],
                    showCursor: false,
                    enableInteractiveSelection: false,
                    onChanged: _onChanged,
                    style: const TextStyle(color: Color(0x00000000)),
                    decoration: const InputDecoration(
                      border: InputBorder.none,
                      counterText: '',
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
        if (_verifying)
          Semantics(
            liveRegion: true,
            child: Row(
              spacing: AppSpacing.sm,
              children: [
                const SizedBox.square(
                  dimension: 20,
                  child: CircularProgressIndicator(strokeWidth: 2),
                ),
                Text(t.auth.otp.verifying, style: AppTypography.body.muted),
              ],
            ),
          ),
        InlineError(
          message: error == null
              ? null
              : messageFor(error.$1, context: error.$2),
        ),
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: AppSpacing.sm,
          children: [
            if (_secondsLeft > 0)
              Semantics(
                liveRegion: true,
                child: Text(
                  t.auth.otp.resendIn(time: _mmss(_secondsLeft)),
                  style: AppTypography.body.muted,
                ),
              )
            else
              AppButton(
                title: t.auth.otp.resend,
                variant: ButtonVariant.secondary,
                icon: Ionicons.refresh,
                onPressed: _resend,
                loadingTitle: t.auth.otp.resending,
              ),
            AppButton(
              title: t.auth.otp.changePhone,
              variant: ButtonVariant.ghost,
              onPressed: () => context.pop(),
            ),
          ],
        ),
      ],
    );
  }

  Widget _cell(String code, int i, bool hasError) {
    final active = i == (code.length).clamp(0, _length - 1) && !_verifying;
    return Container(
      height: AppSize.inputHeight + 8,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: active ? AppColors.surface : AppColors.surfaceInput,
        borderRadius: BorderRadius.circular(AppRadius.input),
        border: Border.all(
          color: hasError
              ? AppColors.danger
              : active
              ? AppColors.primary
              : AppColors.border,
          width: active ? 1.5 : 1,
        ),
      ),
      child: Text(
        i < code.length ? code[i] : '',
        style: AppTypography.title.onSurface,
      ),
    );
  }
}
