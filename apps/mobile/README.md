# FlyGolf mobile (Flutter)

App golfer cho iOS và Android, viết bằng Flutter (quyết định `docs/decisions/0006-mobile-flutter.md`).

Đang chuyển từ bản Expo ở `apps/mobile`; khi xong thư mục này đổi tên thành `apps/mobile`.

```bash
fvm install                      # bản Flutter ghim trong .fvmrc ở gốc repo
fvm flutter pub get
fvm flutter run --dart-define=API_URL=http://127.0.0.1:8080/api/v1
```
