# EnglishFlow 1.8.0 — hệ thống học và ôn từ vựng

## Thay đổi người học nhìn thấy

Từ vựng → Học thêm từ mới mở bộ chọn. “Đã biết” đưa từ vào bài tự viết kiểm tra. Ôn tập ngay sử dụng lịch chung trên Android và desktop. Trong Ôn tập → Luyện thêm và sổ lỗi có ôn trước hạn, luyện tự do, kiểm tra tổng hợp và năm nhóm luyện theo lỗi. Chi tiết bộ từ → tùy chọn từng từ cho phép sửa nghĩa, IPA, ví dụ, chuyển bộ, xem kỹ năng và tạm ngừng. Cài đặt trong màn học cho chỉnh giới hạn. Mục tiêu phút nằm trong hồ sơ.

## Lịch học và đánh giá

Một nghĩa có một Word.id, một lịch và có thể thuộc nhiều collection.wordIds. NEW chưa đến hạn dù đã lưu. Lần đánh giá đầu vào LEARNING. Sau bước ngắn, Good hoặc Easy đưa thẻ vào REVIEW. Again trong REVIEW tăng một lần quên rồi vào RELEARNING. Thất bại trong cùng giai đoạn học lại không tạo thêm một lần quên dài hạn. Cờ suspended bảo toàn trạng thái trước khi dừng. Xem thẻ, giới thiệu, chép, bỏ qua và luyện bổ sung không đẩy ngày ôn.

Adapter SM-2 dùng chất lượng 1/3/4/5. Bước học và học lại dài 10 phút. Khi chuyển sang dài hạn, khoảng cách là 1 ngày, 6 ngày rồi làm tròn khoảng cũ nhân hệ số dễ trước lần chấm. Mỗi lần chấm cập nhật hệ số theo công thức SM-2 với sàn 1,3. Trần mặc định 365 ngày, người dùng chỉnh được 1–3.650 ngày. Ngày tiếp theo tính từ lần đánh giá thực tế bằng timestamp mili giây. Đồng hồ đi lùi không kéo lần đánh giá về trước lần ôn đã lưu. Từ quá hạn nằm trong hàng đợi cho tới khi được xử lý. Ngày học dùng lịch địa phương, bao gồm khi đổi múi giờ.

Đã đánh giá ts-fsrs 6.0.1 của Open Spaced Repetition. Gói MIT, chạy thuật toán cục bộ, công bố engines Node ≥24 và dung lượng giải nén 847.585 byte. Bản cũ chỉ lưu due, interval, ease, repetitions, lapses và kết quả nhị phân. Nó gộp cả đoán, tự khai và retry. Phiên bản này giữ SM-2 có bước học riêng để không phải suy ra độ ổn định, độ khó hoặc lịch sử đánh giá 4 mức cho thẻ cũ. Có thể thử FSRS với tham số mặc định và retention 0,90 trên dữ liệu lịch sử mới bằng cùng giao diện schedule. Nguồn đối chiếu: [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs), [SM-2](https://super-memory.com/english/ol/sm2.htm).

| Bằng chứng trong lượt | Xử lý |
|---|---|
| Sai lần đầu hoặc xem đáp án vì chưa nhớ | Again. Làm lại đúng không xóa lần sai. |
| Đúng có gợi ý, chỉ nhận diện, tự chấm khó hoặc vừa nhìn thấy từ ngay ở bước trước | Tối đa Hard. Đúng ngay sau khi thấy từ không tạo lần tự nhớ độc lập cho kỹ năng đó. |
| Tự gợi nhớ đúng trong điều kiện độc lập | Good. |
| Đã có bằng chứng nhớ cách ngày và tự nhớ đúng, tự chấm dễ hoặc trả lời bài tự nhập trong 8 giây | Có thể Easy. Tốc độ chỉ là điều kiện phụ. |
| Bỏ qua | Ghi số lần bỏ và bằng chứng các bước đã trả lời. Ngày ôn và số lần quên giữ nguyên. |
| Luyện sớm, luyện kỹ năng, kiểm tra hỗn hợp | Ghi nhận kỹ năng bằng event practice, giữ lịch SRS. |

## Kỹ năng, câu hỏi và hàng đợi

Bảy kỹ năng có số lần đánh giá, số lần đúng, chuỗi sai, thời điểm và số lần nhớ lại cách ít nhất 24 giờ. Mỗi kỹ năng nhận nhiều nhất một quan sát trong một lượt đánh giá từ. Xem/chép và câu retry không thêm quan sát độc lập. Mức 0 là chưa đánh giá, mức 1 đang luyện, mức 2 có ít nhất một lần nhớ cách ngày, mức 3 có ít nhất hai lần nhớ cách ngày với lần đúng gần nhất trong 14 ngày. Sai gần nhất hoặc quá 30 ngày đưa đánh giá về mức đang luyện. Một kỹ năng chủ động đạt mức 2 đủ cho “Nhớ tốt”. “Thành thạo” cần hai kỹ năng chủ động đạt mức 3. Ba lần quên dài hạn hoặc ba lần sai liên tiếp ở một kỹ năng gắn nhãn hay nhầm. Đây là tiêu chí sản phẩm có thể kiểm thử, chưa được hiệu chỉnh bằng nghiên cứu theo dõi người học.

Seed và snapshot lưu từ, nghĩa, thứ tự lựa chọn và dạng thực tế cần điền. Dùng dữ liệu cùng từ loại, cấp độ, chủ đề và cặp nhầm từng ghi. Loại nghĩa/trường hợp đồng đáp án đã biết, giảm số lựa chọn hoặc chuyển sang tự nhớ khi thiếu nhiễu. Nhận diện và tự nhớ được xen theo từng từ. Ưu tiên kỹ năng yếu rồi kỹ năng ít được kiểm tra. Tối đa hai câu củng cố mỗi từ, đổi dạng và xếp sau các câu còn lại. Chính tả chấp nhận Unicode, cách viết hoa, khoảng trắng, dấu nháy và các biến thể có khai báo. Phản hồi chỉ rõ ký tự thiếu, thừa, thay hoặc đảo. Điền câu dùng từ xuất hiện thật và ứng viên hình thái đúng từ loại. Tự chấm nghĩa dùng flashcard khi từ đồng nghĩa tiếng Việt nằm ngoài dữ liệu đã xác nhận.

Hàng đợi ưu tiên từ học lại đến hạn và từ có ngày ôn cũ nhất. Mặc định 10 từ mới, 50 lượt ôn/ngày và 5 từ/phiên. Giới hạn áp dụng cho toàn thư viện kể cả lúc chọn một bộ. Khi tồn đọng vượt giới hạn ôn, tùy chọn giảm tải tạm ngừng từ mới. Thống kê hiển thị toàn bộ số từ đến hạn trước khi cắt hàng đợi. Mỗi từ chỉ xuất hiện một lần trong số từ đã ôn trong ngày. Kế hoạch ước tính một phút/từ mới và 30 giây/từ ôn. Thời gian thực tế được ghi riêng khi màn học ở foreground.

## Migration, persistence và phục hồi

Giữ khóa englishflow.v1 và envelope version 1 để tương thích native; vocabularyVersion 2 xác định schema từ vựng. validateState kiểm tra schema cũ, mở rộng membership từ collectionId, phân loại lịch từ dữ liệu thật, rồi kiểm tra toàn bộ đồ thị mới. Giữ nguyên ID, lịch hiện có, ghi chú, dữ liệu bài đọc/viết và log. Nếu chỉ có số lần lặp, phần kỹ năng để trống. Với phiên cũ chưa kết thúc, migration khôi phục thứ tự lựa chọn 1.7 và giữ câu đang chấm. Sau nâng cấp, collectionId trên thẻ chỉ là bộ gợi ý mặc định; membership thực tế nằm trong wordIds. Sửa dữ liệu từ điển đi qua lớp chỉnh sửa riêng để giữ ID. Nhập lại nghĩa giống dùng lại mục có sẵn. ID xung đột với nghĩa khác làm toàn bộ thao tác nhập dừng trước khi ghi.

Check lưu feedback. Continue cuối mỗi từ ghi lịch, kỹ năng, event và bước kế tiếp trong một bản lưu. Session ID, index, trạng thái đã chấm và event ID bảo vệ khi callback cũ chạy lại. Undo mở lại phần nhập trước Continue, giữ bằng chứng lần đầu. Pause giữ checkpoint. Abandon bỏ phần đang dang dở, giữ các từ đã commit. Từ bị sửa sang nghĩa khác hoặc mất membership khi học được loại khỏi lượt. Bản nháp dùng một khóa nhỏ có session ID và index. Android dùng SharedPreferences riêng cho bản nháp, commit đồng bộ. Trình duyệt dùng localStorage. Lỗi quota giữ checkpoint trước đó. Lỗi migration chặn ghi và cho xuất nguyên dữ liệu để khôi phục. Backup bao gồm bản nháp đang nhập.

## Phạm vi mã

- Lõi và model: src/model.ts, domain.ts, vocabulary-scheduler.ts, vocabulary-library.ts, vocabulary-migration.ts, vocabulary-questions.ts, vocabulary-study.ts, learning-plan.ts. Tái sử dụng english-morphology.ts.
- UI và đường dẫn học: src/MobileVocabulary.tsx, MobileDetails.tsx, MobileApp.tsx, Vocabulary.tsx, Dashboard.tsx, components.tsx, vocabulary.css. Dictionary.tsx, MobileLibrary.tsx và Practice.tsx dùng cùng danh mục đã chỉnh sửa.
- Lưu trữ và phát hành: src/store.tsx, Settings.tsx, native.ts, android/app/src/main/java/com/englishflow/mobile/MainActivity.java, android/app/build.gradle, package.json, package-lock.json, README.md.
- Kiểm thử: tests/domain.test.ts, vocabulary-study.test.ts, dictionary.test.ts, learning.test.ts; scripts/vocabulary-e2e.mjs, dictionary-e2e.mjs, collection-editor-e2e.mjs, learning-e2e.mjs, e2e.mjs, mobile-e2e.mjs, android-smoke.mjs, physical-vocabulary.mjs, assessment-e2e.mjs.

## Kết quả kiểm thử

| Lệnh | Kết quả và phạm vi |
|---|---|
| npm run typecheck, npm test | Đạt strict TypeScript và sáu suite Node. Suite từ vựng có 12 nhóm, gồm cả phiên v1 đang chấm và bốn kiểu người học. |
| npm run build, npm run build:android | Đạt. Vite còn cảnh báo kích thước chunk chung lớn hơn 500 kB. Gradle báo BUILD SUCCESSFUL. |
| npm run test:vocabulary | 9 nhóm đạt trên Chrome. Kiểm tra offline, gõ nháp, đóng/mở ở feedback, quota, double tap, skip, thu hồi bộ và màn hình 320/393/600 px. |
| npm run test:dictionary, npm run test:collection-editor | Mỗi script 6 nhóm đạt. Có tra 100 từ, chọn nghĩa, bản nháp/sửa/xóa, thêm cuối cùng, lùi màn không lặp và giữ lịch. |
| npm run test:learning, npm run test:e2e | 7 và 19 nhóm đạt. Bao gồm migration dữ liệu 1.5, flashcard desktop sau reload, sao lưu, âm thanh/video cục bộ. |
| npm run test:reliability, npm run test:mobile, npm run test:assessment | 5, 14 và 4 nhóm đạt. Mobile kiểm tra 40 tuyến ở ba kích thước màn hình. |
| npm run test:android | 12 nhóm đạt trên Pixel 2 giả lập API 36 (emulator-5558), gồm ba lần force-stop, chạm đúp, lưu/khôi phục 5.000 thẻ, xuất/nhập UTF-8 qua trình chọn tệp Android, ghi âm và video. Kết quả máy đọc được ở test-results/mobile/native/results.json. |
| Impeccable detect --changed | Danh sách phát hiện rỗng. Đã xem ảnh desktop flashcard 1440×1000 và feedback sai trên mobile 360×719. |

Dùng production preview tại cổng 4178. Với test:e2e đặt TEST_BASE_URL=http://127.0.0.1:4178. Bộ kiểm thử logic dùng thời gian và seed cố định. Stress 5.000 thẻ tạo khoảng 1,91 triệu ký tự JSON. Lần chạy Node cuối tạo phiên trong 25 ms trên máy phát triển; đây là số đo cục bộ.

| Tình huống trong brief | Bằng chứng |
|---|---|
| 1–7 | Unit và mobile E2E kiểm tra thêm, tự nhớ đúng, đoán đúng nhưng viết sai, sai rồi retry, sai liên tiếp, hint/reveal và skip. |
| 8–12 | Đồng hồ giả kiểm tra đúng mốc, quên từ, nghỉ 7/30/90 ngày, qua nửa đêm, đồng hồ lùi và ba múi giờ. |
| 13–17 | Unit kiểm tra callback cũ, Check/Continue lặp và checkpoint. Chrome có double Check và lỗi ghi giữa commit. Android force-stop ở bản nháp, feedback và kết quả, sau đó đối chiếu review log. |
| 18–22 | Xóa/sửa khi học, bỏ membership, hai nghĩa cùng cách viết, nhập trùng/xung đột, bản v1 đang học dang dở và backup 1.5. |
| 23–26 | Distractor không đủ, động từ bất quy tắc, số nhiều, cụm động từ, chạy không mạng với service worker và dữ liệu lớn. |
| 27–30 | Ôn sớm/tự do/tổng hợp, chống cộng trùng, migration lỗi vẫn giữ nguyên bản gốc và xả backlog nhiều ngày. |

APK kiểm thử là releases/EnglishFlow-Android-1.8.0.apk, 307.959.264 byte, SHA-256 `aa2c4eb7c75932c331dd72b17989b505cb0fdf1502f26eb3ac4df29f58924bac`. Package com.englishflow.mobile, versionCode 9. apksigner xác minh chứng thư có cùng SHA-256 với APK 1.7.0 (`c51108cf416db257d4510115d7c888146b36672e12815fbd6230e60125f1a02b`).

Android đã ghi 1.750.296 ký tự chứa thêm 5.000 từ trong 466 ms trên máy ảo rồi phục hồi thành công. Lệnh ghi vượt 8 triệu ký tự bị từ chối và bản lưu trước đó giống hệt từng ký tự. Đây cũng là lý do để tách bản nháp khỏi bản lưu chính. Hai lỗi phát hiện trong kiểm thử đã được xử lý: chạm đúp Tiếp tục có thể chạm sang nút ở màn kết quả, và kiểm thử file picker có thể đọc cây giao diện trước khi Android dựng xong. Lần chạy cuối hoàn tất với exit code 0.

## Kiểm tra thủ công trên Android

1. Xuất bản sao lưu ở Cài đặt. Cài đè APK cùng chữ ký. Mở bộ cũ và đối chiếu ghi chú, ID và ngày ôn.
2. Thêm một từ vào hai bộ. Học từ, sai một lần rồi sửa đúng. Kiểm tra lịch và sổ lỗi từ cả hai bộ. Bỏ từ khỏi một bộ rồi mở bộ còn lại.
3. Ở câu nhập, gõ một phần và đóng tiến trình. Mở lại đúng lượt. Lặp lại sau Kiểm tra rồi ngay sau Tiếp tục. Mỗi lần đối chiếu đáp án, feedback, thứ tự và số review event.
4. Bật chế độ máy bay. Thử ôn đúng lịch, ôn trước hạn, luyện chính tả và bỏ qua. So sánh ngày hẹn và các chỉ số của thư viện, bộ từ và kế hoạch.
5. Trong phần luyện nghe, kiểm tra giọng UK/US trên thiết bị. Khả năng phát âm ngoại tuyến phụ thuộc gói giọng đã cài trong hệ điều hành.

## Giới hạn và bước tiếp theo

Quan hệ đồng nghĩa và biến thể được giới hạn theo dữ liệu. Ví dụ không xác định được dạng điền sẽ chuyển sang dạng bài khác. Lịch sử trước 1.8 thiếu tín hiệu kỹ năng và không thể tính hồi cứu tỷ lệ tự nhớ. Dữ liệu chính vẫn là một giao dịch JSON với trần 8 triệu ký tự của bridge Android; log dài hạn có thể chạm trần. Khi đó ứng dụng báo lỗi và cho xuất dữ liệu. Trên web nên học một phiên trong một tab; localStorage không cung cấp transaction xuyên nhiều tiến trình. Chưa kiểm thử trên điện thoại vật lý trong đợt này.

Giai đoạn UI/nội dung tiếp theo có thể bổ sung ví dụ đã duyệt riêng cho từng nghĩa và bộ cặp từ dễ nhầm, rồi đối chiếu tỷ lệ nhớ cách ngày với người học thật trước khi đổi các ngưỡng mastery.
