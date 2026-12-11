import 'package:material_ui/material_ui.dart';

import '../theme/theme.dart';
import 'ui/button.dart';

/// Khung màn có form: nội dung cuộn, nút chính ở đáy và đi lên theo bàn phím.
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
            // Form ngắn: dựng hết các ô (không lười như ListView) để câu lỗi ở dưới
            // luôn có mặt và tự cuộn tới được khi bàn phím đang mở.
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

/// Thanh trên của màn con: không tiêu đề, nút Back màu chính.
PreferredSizeWidget plainAppBar({Widget? title}) => AppBar(
  title: title,
  foregroundColor: AppColors.primary,
  backgroundColor: AppColors.surface,
  surfaceTintColor: AppColors.surface,
  elevation: 0,
  scrolledUnderElevation: 0,
);
