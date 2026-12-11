import 'package:cached_network_image/cached_network_image.dart';
import 'package:material_ui/material_ui.dart';

import '../../theme/theme.dart';

/// Chữ cái đầu của hai từ cuối, giữ dấu: "Nguyễn Minh Anh" → "MA", "Đỗ Quốc Việt" → "QV".
String initialsOf(String name) {
  final words = name.trim().split(RegExp(r'\s+')).where((w) => w.isNotEmpty);
  if (words.isEmpty) return '?';
  final last = words.length > 2 ? words.skip(words.length - 2) : words;
  return last.map((w) => w.characters.first.toUpperCase()).join();
}

/// Ảnh đại diện tròn; lỗi tải hoặc chưa có ảnh thì hiện chữ cái đầu.
class Avatar extends StatelessWidget {
  const Avatar({
    super.key,
    required this.name,
    this.imageUrl,
    this.image,
    this.size = AppSize.avatar,
  });

  final String name;
  final String? imageUrl;

  /// Ảnh trên máy (vừa chọn, chưa tải lên).
  final ImageProvider? image;
  final double size;

  @override
  Widget build(BuildContext context) {
    final initials = Center(
      child: Text(
        initialsOf(name),
        textScaler: MediaQuery.textScalerOf(context).clamp(maxScaleFactor: 1.2),
        style: TextStyle(
          fontFamily: fontFamily,
          fontWeight: FontWeight.w600,
          fontSize: (size * 0.4).roundToDouble(),
          color: AppColors.primary,
        ),
      ),
    );
    final Widget content;
    if (image != null) {
      content = Image(image: image!, fit: BoxFit.cover);
    } else if (imageUrl != null && imageUrl!.isNotEmpty) {
      content = CachedNetworkImage(
        imageUrl: imageUrl!,
        fit: BoxFit.cover,
        fadeInDuration: const Duration(milliseconds: 150),
        errorWidget: (_, _, _) => initials,
        placeholder: (_, _) => const SizedBox.shrink(),
      );
    } else {
      content = initials;
    }
    return Semantics(
      image: true,
      label: name,
      excludeSemantics: true,
      child: ClipOval(
        child: Container(
          width: size,
          height: size,
          color: AppColors.primarySoft,
          child: content,
        ),
      ),
    );
  }
}
