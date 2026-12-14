import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:ionicons/ionicons.dart';
import 'package:material_ui/material_ui.dart';

import '../api/api_error.dart';
import '../api/generated/courses/models/course_summary.dart';
import '../app/providers.dart';
import '../components/sheet.dart';
import '../courses/courses.dart' show searchDebounce;
import '../components/ui/ui.dart';
import '../i18n/strings.g.dart';
import '../theme/theme.dart';
import '../util/format.dart';
import 'flights.dart';

/// Noon of a `YYYY-MM-DD` Vietnam day, safe to format with the Vietnam-time helpers.
DateTime _dayInstant(String date) {
  final d = DateTime.parse(date);
  return vietnamInstant(DateTime.utc(d.year, d.month, d.day), 12, 0);
}

/// Filter chips above the Flight list: date, course, open slots, and "Reset" when any is set.
/// Each chip opens its own small sheet, so one tap changes one filter.
class FlightFilterBar extends StatelessWidget {
  const FlightFilterBar({
    super.key,
    required this.filter,
    required this.onChanged,
  });

  final FlightFilter filter;
  final ValueChanged<FlightFilter> onChanged;

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    final date = filter.date;
    final course = filter.course;
    return Semantics(
      container: true,
      label: t.flights.filter.title,
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: AppSpacing.lg),
        child: Row(
          spacing: AppSpacing.sm,
          children: [
            AppChip(
              label: date == null
                  ? t.flights.filter.date
                  : formatDay(_dayInstant(date), t),
              selected: date != null,
              onTap: () async {
                final picked = await pickFlightDate(context, date);
                if (picked != null) {
                  onChanged(filter.copyWith(date: () => picked.value));
                }
              },
            ),
            AppChip(
              label: course?.name ?? t.flights.filter.course,
              selected: course != null,
              onTap: () async {
                final picked = await pickFlightCourse(context, course);
                if (picked != null) {
                  onChanged(filter.copyWith(course: () => picked.value));
                }
              },
            ),
            AppChip(
              label: t.flights.filter.openOnly,
              selected: filter.openOnly,
              onTap: () =>
                  onChanged(filter.copyWith(openOnly: !filter.openOnly)),
            ),
            if (!filter.isDefault)
              AppChip(
                label: t.flights.filter.reset,
                onTap: () => onChanged(const FlightFilter()),
              ),
          ],
        ),
      ),
    );
  }
}

/// A choice from a picker sheet; `value` null means "any". A null result means the sheet was dismissed.
class Picked<T> {
  const Picked(this.value);
  final T? value;
}

/// Date sheet: any date, today, tomorrow, or a day from the calendar. Days are Vietnam days.
Future<Picked<String>?> pickFlightDate(
  BuildContext context,
  String? current,
) async {
  final t = context.t;
  final now = DateTime.now();
  final today = vietnamDate(now);
  final tomorrow = vietnamDate(now.add(const Duration(days: 1)));
  final choice = await showAppSheet<Picked<String>>(
    context,
    title: t.flights.filter.dateTitle,
    builder: (ctx) {
      void pick(String? v) => Navigator.of(ctx).pop(Picked(v));
      final custom = current != null && current != today && current != tomorrow;
      return Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          SheetOption(
            label: t.flights.filter.anyDate,
            selected: current == null,
            onTap: () => pick(null),
          ),
          SheetOption(
            label: '${t.flights.filter.today} · ${formatDay(now, t)}',
            selected: current == today,
            onTap: () => pick(today),
          ),
          SheetOption(
            label:
                '${t.flights.filter.tomorrow} · '
                '${formatDay(now.add(const Duration(days: 1)), t)}',
            selected: current == tomorrow,
            onTap: () => pick(tomorrow),
          ),
          SheetOption(
            label: custom
                ? formatDay(_dayInstant(current), t)
                : t.flights.filter.pickDate,
            icon: Ionicons.calendarOutline,
            selected: custom,
            // Marker value: open the calendar after this sheet closes.
            onTap: () => Navigator.of(ctx).pop(const Picked('calendar')),
          ),
        ],
      );
    },
  );
  if (choice?.value != 'calendar') return choice;
  if (!context.mounted) return null;
  final first = vietnamDay(now);
  final initial = current == null ? first : DateTime.parse(current);
  final day = await showDatePicker(
    context: context,
    // Calendar days are Vietnam days held as UTC dates, so the phone's zone does not shift them.
    initialDate: initial.isBefore(first) ? first : initial,
    firstDate: first,
    lastDate: first.add(const Duration(days: 365)),
    helpText: t.flights.filter.dateTitle,
  );
  if (day == null) return null;
  return Picked(
    '${day.year.toString().padLeft(4, '0')}-'
    '${day.month.toString().padLeft(2, '0')}-'
    '${day.day.toString().padLeft(2, '0')}',
  );
}

/// Course sheet: search published courses by name; "Any course" clears the filter.
Future<Picked<CourseRef>?> pickFlightCourse(
  BuildContext context,
  CourseRef? current, {
  bool allowAny = true,
  String? title,
}) => showAppSheet<Picked<CourseRef>>(
  context,
  title: title ?? context.t.flights.filter.courseTitle,
  scrollable: true,
  builder: (_) => _CoursePicker(current: current, allowAny: allowAny),
);

class _CoursePicker extends ConsumerStatefulWidget {
  const _CoursePicker({required this.current, required this.allowAny});

  final CourseRef? current;
  final bool allowAny;

  @override
  ConsumerState<_CoursePicker> createState() => _CoursePickerState();
}

class _CoursePickerState extends ConsumerState<_CoursePicker> {
  final _query = TextEditingController();
  Timer? _debounce;
  int _generation = 0;
  List<CourseSummary> _items = const [];
  bool _loading = true;
  ApiError? _error;

  @override
  void initState() {
    super.initState();
    _search('');
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _query.dispose();
    super.dispose();
  }

  Future<void> _search(String q) async {
    final gen = ++_generation;
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final r = await ref
          .read(apiClientProvider)
          .call(
            (api) => api.courses.listCourses(
              q: q.trim().isEmpty ? null : q.trim(),
              pageSize: 20,
            ),
          );
      if (!mounted || gen != _generation) return;
      setState(() {
        _items = r.items;
        _loading = false;
      });
    } on ApiError catch (e) {
      if (!mounted || gen != _generation) return;
      setState(() {
        _error = e;
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    void pick(CourseRef? c) => Navigator.of(context).pop(Picked(c));
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: AppSpacing.sm,
      children: [
        AppInput(
          label: t.flights.filter.searchCourse,
          controller: _query,
          leftIcon: Ionicons.searchOutline,
          placeholder: t.explore.searchPlaceholder,
          textInputAction: TextInputAction.search,
          onChanged: (v) {
            _debounce?.cancel();
            _debounce = Timer(searchDebounce, () => _search(v));
          },
        ),
        Flexible(
          child: ListView(
            shrinkWrap: true,
            children: [
              if (widget.allowAny)
                SheetOption(
                  label: t.flights.filter.anyCourse,
                  selected: widget.current == null,
                  onTap: () => pick(null),
                ),
              if (_loading)
                const Padding(
                  padding: EdgeInsets.all(AppSpacing.lg),
                  child: Center(child: CircularProgressIndicator()),
                )
              else if (_error != null)
                Padding(
                  padding: const EdgeInsets.all(AppSpacing.md),
                  child: Column(
                    spacing: AppSpacing.sm,
                    children: [
                      Text(
                        messageFor(_error),
                        textAlign: TextAlign.center,
                        style: AppTypography.body.muted,
                      ),
                      AppButton(
                        title: t.common.retry,
                        variant: ButtonVariant.secondary,
                        size: ButtonSize.sm,
                        onPressed: () => _search(_query.text),
                      ),
                    ],
                  ),
                )
              else if (_items.isEmpty)
                Padding(
                  padding: const EdgeInsets.all(AppSpacing.md),
                  child: Text(
                    t.flights.filter.noCourse,
                    textAlign: TextAlign.center,
                    style: AppTypography.body.muted,
                  ),
                )
              else
                for (final c in _items)
                  SheetOption(
                    label: '${c.name} · ${c.area.name}',
                    selected: widget.current?.id == c.id.value,
                    onTap: () => pick(CourseRef(c.id.value, c.name)),
                  ),
            ],
          ),
        ),
      ],
    );
  }
}
