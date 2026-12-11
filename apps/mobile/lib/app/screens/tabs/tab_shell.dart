import 'package:go_router/go_router.dart';
import 'package:ionicons/ionicons.dart';
import 'package:material_ui/material_ui.dart';

import '../../../i18n/strings.g.dart';
import '../../../theme/theme.dart';

// The selected tab uses a filled icon, other tabs use outlined icons: not relying on color alone.
const _tabs = [
  ('index', Ionicons.search, Ionicons.searchOutline),
  ('flights', Ionicons.people, Ionicons.peopleOutline),
  ('trips', Ionicons.calendar, Ionicons.calendarOutline),
  ('notifications', Ionicons.notifications, Ionicons.notificationsOutline),
  ('profile', Ionicons.personCircle, Ionicons.personCircleOutline),
];

/// The golfer's 5-tab bar: Explore, Flight, Trips, Notifications, Profile.
class TabShell extends StatelessWidget {
  const TabShell({super.key, required this.shell});

  final StatefulNavigationShell shell;

  @override
  Widget build(BuildContext context) {
    final t = context.t;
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
                      // Tapping the open tab again returns to the tab's first screen.
                      onTap: () => shell.goBranch(
                        i,
                        initialLocation: i == shell.currentIndex,
                      ),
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
  });

  final String label;
  final IconData icon;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final color = selected ? AppColors.primary : AppColors.textMuted;
    return Semantics(
      button: true,
      selected: selected,
      label: label,
      excludeSemantics: true,
      child: InkResponse(
        onTap: onTap,
        containedInkWell: true,
        highlightShape: BoxShape.rectangle,
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          spacing: 2,
          children: [
            Icon(icon, size: 24, color: color),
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
