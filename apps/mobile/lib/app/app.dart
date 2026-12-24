import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../i18n/strings.g.dart';
import '../push/push.dart';
import '../theme/theme.dart';
import 'router.dart';

class FlyGolfApp extends ConsumerWidget {
  const FlyGolfApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    // Registers the FCM token and handles pushes while signed in (only when push is configured).
    ref.watch(pushRegistrationProvider);
    return MaterialApp.router(
      title: 'FlyGolf',
      theme: buildTheme(),
      // Light mode only (BRD v4 section 2).
      themeMode: ThemeMode.light,
      locale: TranslationProvider.of(context).flutterLocale,
      supportedLocales: AppLocaleUtils.supportedLocales,
      localizationsDelegates: GlobalMaterialLocalizations.delegates,
      routerConfig: ref.watch(routerProvider),
      debugShowCheckedModeBanner: false,
    );
  }
}
