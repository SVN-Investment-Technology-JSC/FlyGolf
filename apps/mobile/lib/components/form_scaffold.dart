import 'package:material_ui/material_ui.dart';

import '../theme/theme.dart';
import 'ui/button.dart';

/// Screen frame with a form: scrolling content, the main button at the bottom that rises with the keyboard.
class FormScaffold extends StatelessWidget {
  const FormScaffold({
    super.key,
    required this.fields,
    this.bottom = const [],
    this.appBar,
    this.topPadding = AppSpacing.lg,
  });

  final List<Widget> fields;
  final List<Widget> bottom;
  final PreferredSizeWidget? appBar;
  final double topPadding;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: appBar,
      body: SafeArea(
        top: appBar == null,
        bottom: false,
        child: Column(
          children: [
            // Short form: build all fields (not lazily like ListView) so the error message below
            // always exists and can scroll into view while the keyboard is open.
            Expanded(
              child: SingleChildScrollView(
                keyboardDismissBehavior:
                    ScrollViewKeyboardDismissBehavior.onDrag,
                padding: EdgeInsets.fromLTRB(
                  AppSpacing.lg,
                  topPadding,
                  AppSpacing.lg,
                  AppSpacing.lg,
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  spacing: AppSpacing.lg,
                  children: fields,
                ),
              ),
            ),
            if (bottom.isNotEmpty) BottomBar(children: bottom),
          ],
        ),
      ),
    );
  }
}

/// Top bar of a child screen: no title, Back button in the primary color.
PreferredSizeWidget plainAppBar({Widget? title, List<Widget>? actions}) =>
    AppBar(
      title: title,
      actions: actions,
      foregroundColor: AppColors.primary,
      backgroundColor: AppColors.surface,
      surfaceTintColor: AppColors.surface,
      elevation: 0,
      scrolledUnderElevation: 0,
    );
