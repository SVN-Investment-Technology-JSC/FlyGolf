import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:ionicons/ionicons.dart';
import 'package:material_ui/material_ui.dart';

import '../../../i18n/strings.g.dart';
import '../../../notifications/notifications.dart';
import '../../../theme/theme.dart';
import '../../../trips/trips.dart';

// The selected tab uses a filled icon, other tabs use outlined icons: not relying on color alone.
const _tabs = [
  ('index', Ionicons.search, Ionicons.searchOutline),
  ('flights', Ionicons.people, Ionicons.peopleOutline),
  ('trips', Ionicons.calendar, Ionicons.calendarOutline),
  ('notifications', Ionicons.notifications, Ionicons.notificationsOutline),
  ('profile', Ionicons.personCircle, Ionicons.personCircleOutline),
];

const _tripsTab = 2;
const _notificationsTab = 3;

/// The golfer's 5-tab bar: Explore, Flight, Trips, Notifications, Profile. Shows the trips that
/// need the user and the unread count, and reloads both when the app comes back to the foreground.
class TabShell extends ConsumerStatefulWidget {
  const TabShell({super.key, required this.shell});

  final StatefulNavigationShell shell;

  @override
  ConsumerState<TabShell> createState() => _TabShellState();
}

class _TabShellState extends ConsumerState<TabShell> {
  late final AppLifecycleListener _lifecycle;

  @override
  void initState() {
    super.initState();
    _lifecycle = AppLifecycleListener(
      onResume: () {
        ref.read(notificationsProvider.notifier).refresh();
        ref.read(tripsBadgeProvider.notifier).refresh();
      },
    );
  }

  @override
  void dispose() {
    _lifecycle.dispose();
    super.dispose();
  }

  void _open(int i) {
    final shell = widget.shell;
    if (i == _notificationsTab) {
      ref.read(notificationsProvider.notifier).refresh();
    }
    // Tapping the open tab again returns to the tab's first screen.
    shell.goBranch(i, initialLocation: i == shell.currentIndex);
  }

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    final shell = widget.shell;
    final badges = {
      _tripsTab: ref.watch(tripsBadgeProvider),
      _notificationsTab: ref.watch(unreadNotificationsProvider),
    };
    final bottom = MediaQuery.paddingOf(context).bottom;
    return Scaffold(
      body: shell,
      bottomNavigationBar: DecoratedBox(
        decoration: const BoxDecoration(
          color: AppColors.surface,
          border: Border(top: BorderSide(color: AppColors.border, width: 0.5)),
        ),
        child: Padding(
          padding: EdgeInsets.only(
            top: AppSpacing.sm,
            bottom: bottom > AppSpacing.sm ? bottom : AppSpacing.sm,
          ),
          child: SizedBox(
            height: AppSize.tabBarHeight - AppSpacing.sm * 2,
            child: Row(
              children: [
                for (final (i, (name, icon, outline)) in _tabs.indexed)
                  Expanded(
                    child: _TabItem(
                      label: t['tabs.$name'] as String,
                      icon: i == shell.currentIndex ? icon : outline,
                      selected: i == shell.currentIndex,
                      badge: badges[i] ?? 0,
                      onTap: () => _open(i),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _TabItem extends StatelessWidget {
  const _TabItem({
    required this.label,
    required this.icon,
    required this.selected,
    required this.onTap,
    this.badge = 0,
  });

  final String label;
  final IconData icon;
  final bool selected;
  final VoidCallback onTap;

  /// Count shown on the icon (unread notifications); 0 hides it.
  final int badge;

  @override
  Widget build(BuildContext context) {
    final color = selected ? AppColors.primary : AppColors.textMuted;
    return Semantics(
      button: true,
      selected: selected,
      label: badge > 0
          ? '$label, ${context.t.tabs.badge(count: badge)}'
          : label,
      excludeSemantics: true,
      child: InkResponse(
        onTap: onTap,
        containedInkWell: true,
        highlightShape: BoxShape.rectangle,
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          spacing: 2,
          children: [
            Stack(
              clipBehavior: Clip.none,
              children: [
                Icon(icon, size: 24, color: color),
                if (badge > 0)
                  Positioned(
                    top: -4,
                    right: -10,
                    child: Container(
                      constraints: const BoxConstraints(minWidth: 18),
                      padding: const EdgeInsets.symmetric(horizontal: 4),
                      decoration: BoxDecoration(
                        color: AppColors.danger,
                        borderRadius: BorderRadius.circular(9),
                        border: Border.all(
                          color: AppColors.surface,
                          width: 1.5,
                        ),
                      ),
                      child: Text(
                        badge > 99 ? '99+' : '$badge',
                        textAlign: TextAlign.center,
                        textScaler: TextScaler.noScaling,
                        style: AppTypography.caption.copyWith(
                          color: AppColors.surface,
                          fontSize: 11,
                          height: 1.4,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ),
              ],
            ),
            // Large text: tab labels keep the `tabLabel` size (already larger than the mockup) so they are not cut off.
            Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              textScaler: TextScaler.noScaling,
              style: AppTypography.tabLabel.copyWith(color: color),
            ),
          ],
        ),
      ),
    );
  }
}
