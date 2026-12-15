import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/api/generated/courses/models/data_source.dart';
import 'package:flygolf/api/generated/courses/models/opening_hours.dart';
import 'package:flygolf/i18n/strings.g.dart';
import 'package:flygolf/util/format.dart';

OpeningHours hours(List<int> days, String from, String to) =>
    OpeningHours(weekdays: days, opensAt: from, closesAt: to);

void main() {
  test('BE-08: VND amount, currency sign after the number', () {
    expect(formatVnd(2500000, AppLocale.vi), '2.500.000 ₫');
    expect(formatVnd(2500000, AppLocale.en), '2,500,000 ₫');
    expect(formatVnd(0, AppLocale.vi), '0 ₫');
  });

  test('BE-09: "updated at" uses the device time zone', () {
    final utc = DateTime.utc(2026, 12, 2, 2, 15);
    final local = utc.toLocal();
    String two(int n) => n.toString().padLeft(2, '0');
    expect(
      formatUpdatedAt(utc),
      '${two(local.hour)}:${two(local.minute)}, ${two(local.day)}/${two(local.month)}',
    );
  });

  test('BE-10: opening hours group consecutive days', () {
    final vi = AppLocale.vi.buildSync();
    final en = AppLocale.en.buildSync();
    final all = [
      hours([1, 2, 3, 4, 5, 6, 7], '05:30', '18:00'),
    ];
    expect(formatOpeningHours(all, vi), 'T2–CN 05:30–18:00');
    expect(formatOpeningHours(all, en), 'Mon–Sun 05:30–18:00');
    expect(
      formatOpeningHours([
        hours([1, 2, 3, 4, 5], '06:00', '14:00'),
        hours([7, 6], '05:30', '12:00'),
      ], vi),
      'T2–T6 06:00–14:00 · T7, CN 05:30–12:00',
    );
    expect(
      formatOpeningHours([
        hours([1, 3, 4, 5, 7], '06:00', '14:00'),
      ], vi),
      'T2, T4–T6, CN 06:00–14:00',
    );
    expect(formatOpeningHours(const [], vi), '');
  });

  test('BE-11: data source labels in both languages', () {
    final vi = AppLocale.vi.buildSync();
    final en = AppLocale.en.buildSync();
    expect(sourceLabel(DataSource.partner, vi), 'Đối tác sân');
    expect(sourceLabel(DataSource.admin, vi), 'FlyGolf nhập');
    expect(sourceLabel(DataSource.directory, vi), 'Thông tin danh bạ');
    expect(sourceLabel(DataSource.platformDefault, vi), 'Mặc định của FlyGolf');
    expect(sourceLabel(DataSource.platformDefault, en), 'FlyGolf default');
    expect(sourceLabel(const DataSourceUnknown('x'), en), 'x');
  });

  group('Flight times always in Vietnam time (UTC+7)', () {
    // 23:30 UTC on Sat 05/12 is 06:30 on Sun 06/12 in Vietnam, whatever the phone's zone.
    final tee = DateTime.utc(2026, 12, 5, 23, 30);
    final vi = AppLocale.vi.buildSync();
    final en = AppLocale.en.buildSync();

    test('tee time and day, vi and en', () {
      expect(formatTeeTime(tee, vi), 'CN, 06/12 · 06:30');
      expect(formatTeeTime(tee, en), 'Sun, 06/12 · 06:30');
      expect(formatDay(tee, vi), 'CN, 06/12');
      expect(formatClock(tee), '06:30');
      expect(
        formatTeeTime(DateTime.utc(2026, 12, 6, 17), vi),
        'T2, 07/12 · 00:00',
      );
    });

    test('an API time with +07:00 and its local copy give the same text', () {
      final parsed = DateTime.parse('2026-12-06T06:30:00+07:00');
      expect(formatTeeTime(parsed, vi), 'CN, 06/12 · 06:30');
      expect(formatTeeTime(parsed.toLocal(), vi), 'CN, 06/12 · 06:30');
    });

    test('deadline and list date filter', () {
      expect(formatDeadline(DateTime.utc(2026, 12, 5, 11)), '18:00, 05/12');
      expect(vietnamDate(DateTime.utc(2026, 12, 5, 16, 59)), '2026-12-05');
      expect(vietnamDate(DateTime.utc(2026, 12, 5, 17)), '2026-12-06');
    });

    test('picker day and time back to an instant', () {
      final day = vietnamDay(tee);
      expect(day, DateTime.utc(2026, 12, 6));
      expect(vietnamInstant(day, 6, 30), tee);
      expect(vietnamInstant(day, 6, 30).isUtc, isTrue);
    });
  });
}
