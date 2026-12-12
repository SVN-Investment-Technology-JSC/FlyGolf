import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../api/api_error.dart';
import '../../auth/session.dart';
import '../../components/screen_state.dart';
import '../../i18n/strings.g.dart';

/// Splash screen at app start: reads the token and `GET /me`. Offline shows an error with a retry button.
class BootScreen extends ConsumerWidget {
  const BootScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = context.t;
    final session = ref.watch(sessionProvider);
    final error = session.bootError;
    if (error == null) return LoadingScreen(label: t.boot.loading);
    return ErrorScreen(
      title: t.boot.errorTitle,
      message: messageFor(error),
      onRetry: ref.read(sessionProvider.notifier).retryBoot,
    );
  }
}
