# Kiểm thử và bàn giao EnglishFlow 1.9.0-beta.5

Ngày 07/12/2026, giờ Asia/Bangkok. Nhánh `main`, từ `68334149244087fb27d0db4c22a8a8aa8ea0bb6e`. Bản này được dựng từ mã hiện tại trong workspace. Thay đổi có sẵn của người dùng trong `src/vocabulary-study.ts` được giữ nguyên.

## Bản dựng

- `releases/EnglishFlow-Android-1.9.0-beta.5.apk`, mã phiên bản Android 14, package `com.englishflow.mobile`. Dung lượng **335,716,976 byte**.
- SHA-256 `1d09f29d83654a4911b0c4137b1fcccfe1bba18763f0243d690ce139bf801b19`. Tệp checksum đặt cạnh APK.
- Web production trong `dist/`, service worker `englishflow-ed5177f48830`. Build dùng Node v24.11.1, JDK 19, SDK 36; `assembleDebug` và kiểm cấu trúc ZIP đạt. Vite ghi cảnh báo bundle dữ liệu chung khoảng 5,57 MB trước gzip.
- Chạy `npm run dev` rồi mở `http://127.0.0.1:5178/mobile.html` hoặc `http://127.0.0.1:5178/`.

## Học liệu thực

60/60 bộ đạt tối thiểu 50 mục. Từ 1.860 lên 3.297 lượt xếp từ, và từ 1.589 lên 2.913 mã nghĩa trong các bộ. Đếm theo cặp từ đầu mục và từ loại có 2.503. Giữ 498 ảnh đã kiểm tra. Thêm 20 truyện song ngữ, 20 truyện chêm, 8 tin lưu trữ và nâng kho sách từ 3 lên 10. Giữ 100 bài đọc, 60 bài nghe dài, 21 mục video và 80 bài ngữ pháp. [Báo cáo danh mục](CONTENT_QUALITY.json) · [Nguồn và giấy phép](data-sources-and-licenses.md).

IELTS có 27 bộ, gồm 10 mini Reading, 10 mini Listening, 2 full Academic Reading, 2 full Listening, Writing Academic/General và Speaking. Hai bản Listening đầy đủ có thời lượng audio 20:04 và 18:23 với giọng tổng hợp. Mỗi lượt làm đặt 30 phút. Mock Academic có bốn lượt tính giờ riêng, giữ tiến độ qua tải lại và cho tự đánh giá phần viết/nói. Không có quy đổi band chính thức.

## Kiểm thử đã chạy

| Phạm vi | Kết quả |
|---|---|
| Baseline 1.9.0-beta.4 | `npm run typecheck`, `npm test`, `npm run test:content` đạt trước thay đổi. |
| State và học liệu | `npm test`, `npm run test:content`, `npm run test:upgrade` đạt. Kiểm lịch SRS, bản sao cũ, bản nháp, khôi phục lỗi ghi, mã bộ từ UTF-8, EPUB lỗi, điểm và timer IELTS, nội dung video, phòng chơi với hai client. |
| Web/mobile | `npm run test:e2e` 19 nhóm, `npm run test:mobile` 14 nhóm. Kiểm 40 route mobile ở 320/393/600 px. `npm run test:dictionary` và `npm run test:collection-editor` đạt. |
| Luồng mới | Script `article-reader-e2e`, `listening-detail-e2e`, `exercise-practice-e2e`, `flashcards-e2e`, `verify-ielts`, `desktop-learning-e2e`, `word-chain-room-e2e`, `reference-utilities-e2e` đạt theo từng luồng. Adapter Ollama được kiểm bằng máy chủ thử nghiệm trong `tests/local-services.test.mjs`. |
| Offline production | Mất mạng vẫn mở sách, bài đọc và ảnh, nghe/tua MP3, đọc JSON truyện và đề, tải audio Listening từ cache, nhập gói `.efpack` trên trang production. |
| Android | Máy ảo Medium Phone Android 36 API 36. Hộp thoại quyền, channel, lịch thật, thông báo sau thời gian chờ, mở hàng ôn từ thông báo, tắt lịch, widget và mở đúng từ, tệp EPUB qua DocumentsUI, giữ dấu trang và bản nháp bài tập. Chấm âm vị ONNX chạy khi tắt Wi-Fi và bật chế độ máy bay. Cài đè giữ nguyên thẻ `habit` và dấu trang EPUB. Các phép thử ứng với các build beta.5 trong phiên, mã Java không đổi giữa hai lần chỉnh giao diện cuối. |

## Đối chiếu hình ảnh

61 trang PDF đã render và được đối chiếu, gồm 210 ảnh trong 21 nhóm. [Bản đồ trang và mã ảnh](4english-reference-map.md) · [Ma trận tính năng](feature-parity-matrix.md).

Ảnh dữ liệu thử nằm dưới `.artifacts/reference-audit-20261207/`. `before/` bám 390 px và desktop từ baseline. `after/` có 34 ảnh ở 360, 390, 430 và 1440 px, gồm hai ảnh so sánh `home-comparison.png` và `explore-comparison.png`. Các luồng IELTS, bài tập, reader, flashcards, phòng chơi và Android có ảnh riêng từ thử nghiệm. Khác biệt còn lại nằm ở nhận diện, thư viện nội dung, bìa sách và hình minh họa. Trình soát Impeccable báo ba đường viền đậm từ CSS có sẵn, không ảnh hưởng luồng kiểm thử.

## Giới hạn còn lại

- Kiểm Android trên máy ảo. Cần kiểm thêm máy thật, TalkBack và thiết bị Android cũ.
- Gia sư sinh hội thoại cần một mô hình chạy trên Ollama. Phòng chơi có dịch vụ web cục bộ. Cloud sync, tài khoản YouTube, thanh toán và endpoint production chưa cấu hình.
- Chưa có đề Full Reading General. Điểm Writing/Speaking IELTS hiện dựa trên rubric và tự đánh giá. Bản chấm viết và phát âm tại thiết bị có phạm vi riêng.
- Trình duyệt đọc phần giới thiệu Wikipedia khi truy xuất được. Android mở liên kết bằng trình duyệt hệ thống hoặc dùng đoạn văn dán. Hai URL tin lưu trữ không truy xuất được trong lần kiểm nguồn.
- Nội dung mở rộng đã kiểm cấu trúc và rà bằng máy. Cần biên tập viên kiểm từng mục nếu phát hành rộng. Lịch sử APK giữ trong `releases/`, còn file test và dữ liệu mẫu của máy ảo lưu riêng.
