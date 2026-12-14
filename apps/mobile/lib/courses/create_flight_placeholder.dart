import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../components/form_scaffold.dart';
import '../components/placeholder_screen.dart';
import '../i18n/strings.g.dart';
import 'courses.dart';

/// Stands in for "Create Flight" (S5) until T11, opened from the course details with the course chosen.
class CreateFlightPlaceholder extends ConsumerWidget {
  const CreateFlightPlaceholder({super.key, this.courseId});

  final String? courseId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = context.t.placeholder.createFlight;
    final id = courseId;
    final name = id == null
        ? ''
        : ref.watch(courseDetailProvider(id)).value?.name ?? '';
    return PlaceholderScreen(
      appBar: plainAppBar(),
      title: t.title,
      task: t.task,
      items: [
        t.course(course: name),
        ...t.items,
      ],
    );
  }
}
