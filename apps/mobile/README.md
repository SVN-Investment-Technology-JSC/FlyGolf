# FlyGolf mobile (Flutter)

App golfer và Host cho iOS, Android, viết bằng Flutter (quyết định `docs/decisions/0006-mobile-flutter.md`). Không có bản web.

```bash
fvm install                      # bản Flutter ghim trong .fvmrc ở gốc repo
fvm flutter pub get
fvm flutter run                  # gọi API local: localhost:8080 (iOS), 10.0.2.2:8080 (Android emulator)
fvm flutter run --dart-define=API_URL=http://<IP máy tính>:8080/api/v1   # điện thoại thật
```

Kiểm tra trước khi tạo PR: `pnpm mobile:test` ở gốc repo (analyze và test), `fvm dart format lib test integration_test`.

Cấu trúc thư mục, file sinh và quy tắc viết code: xem `AGENTS.md` trong thư mục này.
