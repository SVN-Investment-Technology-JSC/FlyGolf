import 'package:ionicons/ionicons.dart';
import 'package:material_ui/material_ui.dart';

import '../../components/screen_state.dart';
import '../../components/ui/ui.dart';
import '../../theme/theme.dart';

// T03 sample screen: all variants of the base components, with accented Vietnamese text.
// Opened only from the Profile tab in dev builds. Hard-coded data, no API calls (the hard-coded text test skips this file).

const _areas = ['Tất cả', 'Hà Nội', 'Hưng Yên', 'Vĩnh Phúc'];

class UiKitScreen extends StatefulWidget {
  const UiKitScreen({super.key});

  @override
  State<UiKitScreen> createState() => _UiKitScreenState();
}

class _UiKitScreenState extends State<UiKitScreen> {
  String _area = _areas.first;
  String _audience = 'single_join';
  int _cardTaps = 0;
  int _joinCount = 0;
  int _disabledTaps = 0;
  bool _terms = false;
  bool _privacy = true;
  final _count = TextEditingController(text: '6');
  final _area2 = TextEditingController(text: 'Hà Nội');

  @override
  void dispose() {
    _count.dispose();
    _area2.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final caption = AppTypography.caption.muted;
    final strong = AppTypography.bodyStrong.onSurface;

    return Scaffold(
      backgroundColor: AppColors.surfaceMuted,
      appBar: AppBar(
        title: const Text('Bộ component'),
        foregroundColor: AppColors.primary,
      ),
      body: ListView(
        padding: const EdgeInsets.all(AppSpacing.lg),
        children: [
          _Section('Button', [
            AppButton(
              title: 'Tạo Flight',
              icon: Ionicons.add,
              fullWidth: true,
              onPressed: () {},
            ),
            AppButton(
              title: 'Xem chi tiết sân',
              variant: ButtonVariant.secondary,
              fullWidth: true,
              onPressed: () {},
            ),
            Row(
              spacing: AppSpacing.sm,
              children: [
                AppButton(
                  title: 'Bỏ qua',
                  variant: ButtonVariant.ghost,
                  size: ButtonSize.sm,
                  onPressed: () {},
                ),
                AppButton(
                  title: 'Hủy Flight',
                  variant: ButtonVariant.danger,
                  size: ButtonSize.sm,
                  onPressed: () {},
                ),
              ],
            ),
            const AppButton(
              title: 'Đang gửi yêu cầu',
              loading: true,
              loadingTitle: 'Đang gửi…',
              fullWidth: true,
            ),
            AppButton(
              title: 'Không bấm được',
              disabled: true,
              fullWidth: true,
              onPressed: () => setState(() => _disabledTaps++),
            ),
            Text('Lượt bấm nút tắt: $_disabledTaps', style: caption),
          ]),
          _Section('Input', [
            const AppInput(
              label: 'Tên sân',
              placeholder: 'Ví dụ: Sân golf Long Biên',
              leftIcon: Ionicons.search,
              helperText: 'Chữ gợi ý hiện dưới ô nhập',
            ),
            AppInput(
              label: 'Số người',
              controller: _count,
              keyboardType: TextInputType.number,
              errorText: 'Sân cho tối đa 4 người',
            ),
            AppInput(
              label: 'Khu vực',
              controller: _area2,
              enabled: false,
              helperText: 'Lấy từ hồ sơ của bạn',
            ),
          ]),
          _Section('Checkbox', [
            AppCheckbox(
              label: 'Tôi đồng ý Điều khoản sử dụng',
              description: 'Bắt buộc',
              checked: _terms,
              onChanged: (v) => setState(() => _terms = v),
            ),
            AppCheckbox(
              label: 'Tôi đồng ý Chính sách riêng tư',
              description: 'Bắt buộc',
              checked: _privacy,
              onChanged: (v) => setState(() => _privacy = v),
            ),
            AppCheckbox(
              label: 'Ô không bấm được',
              checked: false,
              onChanged: (_) {},
              disabled: true,
            ),
          ]),
          const _Section('InlineError', [
            InlineError(message: 'Mã OTP không đúng.'),
          ]),
          _Section('Card', [
            AppCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: AppSpacing.sm,
                children: [
                  Text('Sân golf Long Biên', style: strong),
                  Text('Hà Nội · 27 hố · Đối tác đã xác minh', style: caption),
                ],
              ),
            ),
            AppCard(
              onTap: () => setState(() => _cardTaps++),
              semanticsLabel: 'Thẻ bấm được',
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: AppSpacing.sm,
                children: [
                  Text('Thẻ bấm được', style: strong),
                  Text('Đã bấm $_cardTaps lần', style: caption),
                ],
              ),
            ),
            AppCard(
              tone: CardTone.warning,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: AppSpacing.sm,
                children: [
                  Text('Sân đề xuất giờ khác', style: strong),
                  Text(
                    '07:30 thay vì 06:30, thứ Bảy 06/12. Mọi thành viên cần xác nhận lại.',
                    style: caption,
                  ),
                ],
              ),
            ),
          ]),
          _Section('StatusTag', [
            Wrap(
              spacing: AppSpacing.sm,
              runSpacing: AppSpacing.sm,
              children: [
                for (final s in StatusTagColors.flight.keys)
                  StatusTag(kind: StatusKind.flight, status: s),
              ],
            ),
            Wrap(
              spacing: AppSpacing.sm,
              runSpacing: AppSpacing.sm,
              children: [
                for (final s in StatusTagColors.courseRequest.keys)
                  StatusTag(kind: StatusKind.courseRequest, status: s),
              ],
            ),
          ]),
          _Section('Chip', [
            Wrap(
              spacing: AppSpacing.sm,
              runSpacing: AppSpacing.sm,
              children: [
                for (final a in _areas)
                  AppChip(
                    label: a,
                    selected: _area == a,
                    onTap: () => setState(() => _area = a),
                  ),
                const AppChip(label: 'Đà Nẵng (chưa có sân)', disabled: true),
              ],
            ),
          ]),
          _Section('Segmented', [
            AppSegmented<String>(
              options: const [
                SegmentOption('single_join', 'Lẻ ghép flight'),
                SegmentOption('full_group', 'Nhóm đủ người'),
              ],
              value: _audience,
              onChanged: (v) => setState(() => _audience = v),
              semanticsLabel: 'Đối tượng',
            ),
            Text(
              _audience == 'single_join'
                  ? 'Lẻ ghép flight: tối đa 4 người kể cả Host, tuyển thêm người lạ.'
                  : 'Nhóm đủ người: 2–4 người, không tuyển thêm.',
              style: caption,
            ),
          ]),
          _Section('Avatar', [
            const Row(
              spacing: AppSpacing.sm,
              children: [
                Avatar(name: 'Nguyễn Minh Anh'),
                Avatar(
                  name: 'Đỗ Quốc Việt',
                  imageUrl: 'https://invalid.example/avatar.png',
                ),
                Avatar(name: 'Trần Ngọc Hưng', size: 48),
              ],
            ),
            Text('Không ảnh · ảnh lỗi · cỡ 48', style: caption),
          ]),
          _Section('Ghép thử: thẻ Flight', [
            AppCard(
              onTap: () {},
              semanticsLabel: 'Flight thứ Bảy 06/12, 06:30',
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: AppSpacing.sm,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text('T7, 06/12 · 06:30', style: strong),
                      const StatusTag(
                        kind: StatusKind.flight,
                        status: 'recruiting',
                      ),
                    ],
                  ),
                  Text('Sân golf Long Biên · Lẻ ghép flight', style: caption),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Row(
                        spacing: AppSpacing.sm,
                        children: [
                          Avatar(name: 'Nguyễn Minh Anh', size: 32),
                          Avatar(name: 'Đỗ Quốc Việt', size: 32),
                        ],
                      ),
                      Text(
                        'Còn 2 chỗ · 2/4 người',
                        style: AppTypography.body.onSurface,
                      ),
                    ],
                  ),
                ],
              ),
            ),
            Text('Lượt gửi yêu cầu xin vào: $_joinCount', style: caption),
          ]),
        ],
      ),
      bottomNavigationBar: BottomBar(
        children: [
          AppButton(
            title: 'Xin vào Flight',
            loadingTitle: 'Đang gửi…',
            fullWidth: true,
            onPressed: () async {
              await Future<void>.delayed(const Duration(milliseconds: 1500));
              setState(() => _joinCount++);
            },
          ),
        ],
      ),
    );
  }
}

class _Section extends StatelessWidget {
  const _Section(this.title, this.children);

  final String title;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: AppSpacing.xl),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: AppSpacing.md,
        children: [
          Text(title, style: AppTypography.heading.onSurface),
          ...children,
        ],
      ),
    );
  }
}
