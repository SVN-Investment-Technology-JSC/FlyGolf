import 'dart:io';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_cropper/image_cropper.dart';
import 'package:image_picker/image_picker.dart';

import '../i18n/strings.g.dart';
import '../theme/theme.dart';

/// Avatar picked and cropped square, not uploaded yet.
class PickedAvatar {
  const PickedAvatar({
    required this.path,
    required this.bytes,
    required this.mimeType,
  });

  final String path;
  final int bytes;

  /// `null` when the original image is not JPG, PNG or WebP.
  final String? mimeType;
}

/// Opens the photo library, then crops square 1:1. Returns `null` if the user cancels at any step.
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
  // The cropped image is saved as JPG.
  return PickedAvatar(
    path: cropped.path,
    bytes: await File(cropped.path).length(),
    mimeType: 'image/jpeg',
  );
}

final avatarPickerProvider = Provider<AvatarPicker>((ref) => _pickAndCrop);
