import 'dart:io';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_cropper/image_cropper.dart';
import 'package:image_picker/image_picker.dart';

import '../i18n/strings.g.dart';
import '../theme/theme.dart';

/// Ảnh đại diện đã chọn và cắt vuông, chưa tải lên.
class PickedAvatar {
  const PickedAvatar({
    required this.path,
    required this.bytes,
    required this.mimeType,
  });

  final String path;
  final int bytes;

  /// `null` khi ảnh gốc không phải JPG, PNG hoặc WebP.
  final String? mimeType;
}

/// Mở thư viện ảnh rồi cắt vuông 1:1. Người dùng hủy ở bước nào thì trả `null`.
typedef AvatarPicker = Future<PickedAvatar?> Function(Translations t);

const _types = {
  'jpg': 'image/jpeg',
  'jpeg': 'image/jpeg',
  'png': 'image/png',
  'webp': 'image/webp',
};

Future<PickedAvatar?> _pickAndCrop(Translations t) async {
  final picked = await ImagePicker().pickImage(source: ImageSource.gallery);
  if (picked == null) return null;
  final ext = picked.path.split('.').last.toLowerCase();
  final type = picked.mimeType ?? _types[ext];
  if (!_types.containsValue(type)) {
    return PickedAvatar(path: picked.path, bytes: 0, mimeType: null);
  }
  final s = t.onboarding.profile;
  final cropped = await ImageCropper().cropImage(
    sourcePath: picked.path,
    aspectRatio: const CropAspectRatio(ratioX: 1, ratioY: 1),
    maxWidth: 1024,
    maxHeight: 1024,
    compressQuality: 70,
    uiSettings: [
      AndroidUiSettings(
        toolbarTitle: s.cropTitle,
        toolbarColor: AppColors.surface,
        toolbarWidgetColor: AppColors.text,
        statusBarLight: true,
        activeControlsWidgetColor: AppColors.primary,
        lockAspectRatio: true,
        hideBottomControls: true,
      ),
      IOSUiSettings(
        title: s.cropTitle,
        doneButtonTitle: s.cropDone,
        cancelButtonTitle: s.cropCancel,
        aspectRatioLockEnabled: true,
        resetAspectRatioEnabled: false,
        aspectRatioPickerButtonHidden: true,
      ),
    ],
  );
  if (cropped == null) return null;
  // Ảnh cắt xong lưu thành JPG.
  return PickedAvatar(
    path: cropped.path,
    bytes: await File(cropped.path).length(),
    mimeType: 'image/jpeg',
  );
}

final avatarPickerProvider = Provider<AvatarPicker>((ref) => _pickAndCrop);
