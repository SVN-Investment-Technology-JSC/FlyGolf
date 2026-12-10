import 'package:material_ui/material_ui.dart';

void main() {
  runApp(const FlyGolfApp());
}

class FlyGolfApp extends StatelessWidget {
  const FlyGolfApp({super.key});

  @override
  Widget build(BuildContext context) {
    return const MaterialApp(
      title: 'FlyGolf',
      home: Scaffold(body: SizedBox.shrink()),
    );
  }
}
