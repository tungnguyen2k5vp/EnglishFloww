# EnglishFlow 1.9.0-beta.5

Ứng dụng học tiếng Anh ngoại tuyến dùng React, TypeScript, Vite và Android WebView. Mở `/mobile.html` để dùng giao diện điện thoại hoặc `/` để dùng giao diện desktop.

## Bản Android

`releases/EnglishFlow-Android-1.9.0-beta.5.apk` dùng package `com.englishflow.mobile`, Android 9 trở lên. APK có dung lượng khoảng 320 MiB, gồm mô hình chấm âm vị, từ điển, sách và đề Listening ngoại tuyến. Bản debug cài đè được khi cùng chữ ký. [Kết quả kiểm thử, SHA-256 và cách chạy](docs/implementation-checkpoint.md).

## Học liệu và chức năng

- 60 bộ từ có tối thiểu 50 mục mỗi bộ. Tổng 3.297 lượt xếp từ và 2.913 mã nghĩa, gồm 9 bộ TOEIC và 9 bộ IELTS chia theo A2/B1/B2. Tạo/nhập bộ qua bản nháp duyệt từng từ, mã chia sẻ EF1, flashcard hai mặt có sao, tự lật và lưu vị trí. Ôn tập dùng lịch SRS hiện có.
- 100 bài đọc, 60 bài nghe dài, 21 mục video, 80 bài ngữ pháp, 226 câu song ngữ, 20 truyện song ngữ, 20 truyện chêm, 8 bài tin lưu trữ và 10 sách đầy đủ. Video có ba chế độ và bốn độ khó. EPUB cá nhân đọc theo chương và lưu vị trí.
- IELTS có 10 mini Reading, 10 mini Listening, 2 full Academic Reading, 2 full Listening với giọng tổng hợp, luyện Writing/Speaking và mock Academic 4 kỹ năng. Báo số câu đúng, lời giải và phần tự đánh giá. Đếm giờ, lưu đáp án và đánh dấu khi tải lại.
- 20 đề luyện viết với phản hồi quy tắc ngay trên thiết bị và 18 hội thoại hướng dẫn. Android chấm âm vị với câu mẫu và cần bản ghi có chất lượng phù hợp.
- Hồ sơ, cài đặt theo hệ thống, thông báo nhắc ôn, widget từ vựng Android, trò nối từ ngoại tuyến và phòng chơi web cục bộ. Sao lưu học tập và sách có tệp riêng.

[Đối chiếu 21 nhóm giao diện](docs/feature-parity-matrix.md) · [Nguồn và giấy phép](docs/data-sources-and-licenses.md).

## Nguồn dữ liệu

[Kế hoạch và điều kiện nhập](docs/OPEN_CONTENT_PLAN.md). [Danh mục](public/content/catalog.json), [bản kê truy xuất/hash/giấy phép](public/content/manifest.json), [từ điển và ghi công upstream](public/dictionary/ATTRIBUTION.md), [font OFL](public/fonts/OFL.txt).

Mô hình âm vị Apache-2.0 và CMU Dictionary BSD-2-Clause được ghim revision/hash trong [assessment-sources.json](public/content/assessment-sources.json). Trọng số chỉ nằm trong APK; web không tải mô hình Android. [Phương pháp và phạm vi kiểm thử](docs/TEST_RESULTS.md).

API Tatoeba cung cấp câu và audio có quyền độc lập. NASA chỉ dùng làm tài liệu sự kiện cho bài tự biên soạn; Wikimedia giữ ghi công và ShareAlike cho bản thích nghi. Không đóng gói đề IELTS/BBC/British Council/Cambridge hoặc ảnh/logos không được cấp phép. Tài sản trích APK cũ đã chuyển ra ngoài `public`, chỉ giữ trong thư mục chứng cứ cục bộ. Đồ họa mới do EnglishFlow vẽ; font Inter Tight lấy từ Google Fonts có OFL và commit/hash.

```powershell
# Tạo lại thư viện đã duyệt từ cache có hash
python scripts/import-open-content.py
# Chuẩn bị mô hình phát âm trước khi build Android (cần mạng ở máy build)
python scripts/prepare-assessment.py
# Lấy ứng viên từ API theo giới hạn; cần duyệt lại trước khi đưa vào editorial.json
python scripts/import-open-content.py --fetch
```

Không có crawler vô hạn hoặc lịch tải nền trong APK. Pipeline có allowlist HTTPS, timeout, giới hạn dung lượng/số lượng, cache, kiểm hash và retry giới hạn. Các ID và mức A2–B2 là lựa chọn biên tập, không phải chứng nhận CEFR.

## Chạy và kiểm thử

Node 22.19+/24.11+, npm; Chrome cho kiểm thử trình duyệt. Android cần JDK 17–22 và SDK 36.

Dữ liệu học đã có sẵn trong `public/`. Chạy script nhập nội dung khi cần biên tập lại thư viện. Để build Android lần đầu sau khi clone, chạy `python scripts/prepare-assessment.py` để tải mô hình đã ghim phiên bản và SHA-256.

```powershell
npm ci
npm run dev
# http://127.0.0.1:5178/mobile.html
npm test
npm run test:content
npm run test:upgrade
# Tạo tệp .efpack từ media đã có trong repository, không cần cache biên tập
node scripts/build-media-pack.mjs
npm run build
npm run preview
npm run test:learning
npm run test:assessment
npm run test:mobile
npm run test:vocabulary
npm run test:dictionary
npm run test:collection-editor
$env:JAVA_HOME = 'C:/Program Files/Java/jdk-19'
python scripts/prepare-assessment.py
npm run build:android
# Trên máy ảo đã cài APK, không dùng các bài kiểm tra ghi dữ liệu này trên máy cá nhân:
$env:ANDROID_TEST_SERIAL = 'emulator-5556'
npm run test:assessment
npm run test:learning
npm run test:collection-editor
npm run test:android
```

Android đóng gói bộ khởi đầu, từ điển và mô hình phát âm; media mở rộng được nhập từ các tệp `.efpack`. Web production cache bộ khởi đầu và tải/cài nội dung bổ sung theo nhu cầu; các shard từ điển web cache sau khi được tra. Bản Android có đầy đủ shard sẵn. Desktop có từ điển phân mảnh, IELTS, sách EPUB, truyện, tin và flashcard. Tất cả luồng trên một màn hình điện thoại có tại `/mobile.html`.

## Dịch vụ cục bộ tùy chọn

Chạy thêm `npm run dev:services` và mở ứng dụng bằng Vite. Hai tab dùng hai hồ sơ trình duyệt có thể tạo/tham gia phòng nối từ theo ID. Dịch vụ nghe tại `127.0.0.1:4180`, và các phòng được giữ trong bộ nhớ của tiến trình.

Dùng cấu hình trong `.env.example` để chọn mô hình đã cài trên Ollama. Tên mô hình nằm trong `EF_TUTOR_MODEL`. Khi dịch vụ hoạt động, Gia sư có hội thoại dạng luồng, nhập vai, hủy, gửi lại và lịch sử. Trên Android, hội thoại hướng dẫn và chấm âm vị chạy tại thiết bị. Cloud sync, tài khoản YouTube và thanh toán chưa được kết nối.

## Dữ liệu cá nhân

Android lưu `englishflow.v1` trước khi cập nhật giao diện. Web dùng bộ nhớ trình duyệt. Sao lưu cũ vẫn nhập được. Bản sao mới kèm các phiên video, IELTS và nháp bộ từ. EPUB dùng bản sao riêng. Ảnh cá nhân xuất qua gói `.efpack`. Xuất bản ghi âm cần giữ trong màn luyện nói trước khi đổi thiết bị.

[Kiểm thử bản beta.5 và các hạng mục còn lại](docs/implementation-checkpoint.md).
