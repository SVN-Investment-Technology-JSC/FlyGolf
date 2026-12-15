import 'package:intl/intl.dart';

import '../api/generated/courses/models/data_source.dart';
import '../api/generated/courses/models/opening_hours.dart';
import '../i18n/strings.g.dart';

/// Formatting shared by the course screens. Times use the device time zone (users are in Vietnam).

/// VND amount with the currency sign after the number, in both languages (BRD v4: VND only).
/// vi: `2.500.000 ₫`, en: `2,500,000 ₫`.
String formatVnd(int amount, AppLocale locale) {
  final digits = NumberFormat.decimalPattern(
    locale == AppLocale.vi ? 'vi' : 'en',
  ).format(amount);
  return '$digits ₫';
}

/// "Updated at" time: `09:15, 02/12` in both languages.
String formatUpdatedAt(DateTime time) =>
    DateFormat('HH:mm, dd/MM').format(time.toLocal());

/// Day and month for date ranges such as maintenance notices: `05/12`.
String formatDayMonth(DateTime time) =>
    DateFormat('dd/MM').format(time.toLocal());

/// Label for where a price or status came from (BR-09).
String sourceLabel(DataSource source, Translations t) {
  final raw = t['dataSource.${source.toJson()}'];
  return raw is String ? raw : source.toJson();
}

/// Opening hours as text, grouping consecutive weekdays with the same hours.
/// `[Mon–Sun 05:30–18:00]` → "T2–CN 05:30–18:00";
/// `[Mon–Fri 06:00–14:00, Sat, Sun 05:30–12:00]` → "T2–T6 06:00–14:00 · T7, CN 05:30–12:00".
String formatOpeningHours(List<OpeningHours> hours, Translations t) {
  final names = [
    t.weekday.mon,
    t.weekday.tue,
    t.weekday.wed,
    t.weekday.thu,
    t.weekday.fri,
    t.weekday.sat,
    t.weekday.sun,
  ];
  String day(int d) => d >= 1 && d <= 7 ? names[d - 1] : '$d';
  final parts = <String>[];
  for (final h in hours) {
    final days = {...h.weekdays}.toList()..sort();
    final runs = <List<int>>[];
    for (final d in days) {
      if (runs.isNotEmpty && runs.last.last == d - 1) {
        runs.last.add(d);
      } else {
        runs.add([d]);
      }
    }
    final label = runs
        .map(
          (r) => r.length >= 3
              ? '${day(r.first)}–${day(r.last)}'
              : r.map(day).join(', '),
        )
        .join(', ');
    parts.add('$label ${h.opensAt}–${h.closesAt}');
  }
  return parts.join(' · ');
}

/// Vietnam has no daylight saving time: always UTC+7.
const _vietnamOffset = Duration(hours: 7);

/// [time] as Vietnam wall-clock time, in a UTC `DateTime` so that formatting does not shift it
/// again. Flights are shown in the course's time even when the phone is set to another zone.
DateTime toVietnamTime(DateTime time) => time.toUtc().add(_vietnamOffset);

/// The Vietnam calendar day of [time] as `YYYY-MM-DD` (the Flight list `date` filter).
String vietnamDate(DateTime time) =>
    DateFormat('yyyy-MM-dd').format(toVietnamTime(time));

/// A Vietnam calendar day as the matching UTC midnight, for date pickers.
DateTime vietnamDay(DateTime time) {
  final v = toVietnamTime(time);
  return DateTime.utc(v.year, v.month, v.day);
}

/// The instant of [hour]:[minute] on Vietnam day [day] (from [vietnamDay]).
DateTime vietnamInstant(DateTime day, int hour, int minute) => DateTime.utc(
  day.year,
  day.month,
  day.day,
  hour,
  minute,
).subtract(_vietnamOffset);

/// Short weekday name: T2…CN in Vietnamese, Mon…Sun in English.
String weekdayName(DateTime vietnamTime, Translations t) =>
    switch (vietnamTime.weekday) {
      DateTime.monday => t.weekday.mon,
      DateTime.tuesday => t.weekday.tue,
      DateTime.wednesday => t.weekday.wed,
      DateTime.thursday => t.weekday.thu,
      DateTime.friday => t.weekday.fri,
      DateTime.saturday => t.weekday.sat,
      _ => t.weekday.sun,
    };

/// Tee time in Vietnam time: `T7, 06/12 · 06:30` (vi), `Sat, 06/12 · 06:30` (en).
String formatTeeTime(DateTime time, Translations t) {
  final v = toVietnamTime(time);
  return '${weekdayName(v, t)}, ${DateFormat('dd/MM · HH:mm').format(v)}';
}

/// Day only, for chips and pickers: `T7, 06/12`.
String formatDay(DateTime time, Translations t) {
  final v = toVietnamTime(time);
  return '${weekdayName(v, t)}, ${DateFormat('dd/MM').format(v)}';
}

/// Recruit deadline in Vietnam time: `18:00, 05/12`.
String formatDeadline(DateTime time) =>
    DateFormat('HH:mm, dd/MM').format(toVietnamTime(time));

/// Clock time only in Vietnam time: `06:30`.
String formatClock(DateTime time) =>
    DateFormat('HH:mm').format(toVietnamTime(time));
