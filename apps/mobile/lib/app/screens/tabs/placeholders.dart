import 'package:material_ui/material_ui.dart';

import '../../../components/placeholder_screen.dart';
import '../../../i18n/strings.g.dart';

PlaceholderScreen _placeholder(BuildContext context, String key) {
  final t = context.t;
  final items = <String>[];
  for (var i = 0; t['placeholder.$key.items.$i'] is String; i++) {
    items.add(t['placeholder.$key.items.$i'] as String);
  }
  return PlaceholderScreen(
    title: t['placeholder.$key.title'] as String,
    task: t['placeholder.$key.task'] as String,
    items: items,
  );
}

class ExploreScreen extends StatelessWidget {
  const ExploreScreen({super.key});

  @override
  Widget build(BuildContext context) => _placeholder(context, 'explore');
}

class FlightsScreen extends StatelessWidget {
  const FlightsScreen({super.key});

  @override
  Widget build(BuildContext context) => _placeholder(context, 'flights');
}

class TripsScreen extends StatelessWidget {
  const TripsScreen({super.key});

  @override
  Widget build(BuildContext context) => _placeholder(context, 'trips');
}

class NotificationsScreen extends StatelessWidget {
  const NotificationsScreen({super.key});

  @override
  Widget build(BuildContext context) => _placeholder(context, 'notifications');
}
