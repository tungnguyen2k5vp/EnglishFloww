# Audit từ vựng trước nâng cấp

Mốc khảo sát là main tại `3f75efc`, EnglishFlow 1.7.0. TypeScript strict, sáu bộ kiểm thử Node và tám nhóm Playwright từ vựng đều đạt trước khi sửa. Một số assertion cũ xác nhận chính hành vi cần thay đổi.

## Đường đi của dữ liệu

DictionaryEntry lưu nghĩa theo Word.id vào saved, CollectionEditor ghi customWords và collections.wordIds. newSaved đặt due bằng thời điểm lưu. NewWordPicker chọn từ, startStudy sinh danh sách nhiệm vụ. checkStudy lưu feedback và advanceStudy đóng lượt, đổi lịch và thêm event. WordStats, statistics và dailyPlan tự đọc lại các trường của thẻ. Desktop Review có hàng đợi và bộ lập lịch riêng. Android lưu JSON vào SharedPreferences bằng commit đồng bộ trước khi React nhận state mới. Trình duyệt dùng localStorage. Settings kiểm tra bản sao lưu trước khi xác nhận thay thế. Store chặn ghi nếu bản lưu bị hỏng và cho tải bản gốc.

| Mức | File hoặc hàm | Nguyên nhân và tác động | Mốc sửa |
|---|---|---|---|
| P0 | MobileVocabulary.VocabularyFolders, Vocabulary | Xóa theo collectionId làm mất tiến độ thẻ còn ở bộ khác. Bỏ khỏi bộ có thể gán thẻ vào bộ không liên quan. | M1, M6 dùng membership và giữ lịch độc lập |
| P1 | domain.schedule, scheduleVocabulary, NewWordPicker | Ba đường ghi lịch dùng SM-2, Fibonacci hoặc gán sáu lần nhớ từ thao tác tự khai. | M1 một scheduler, kiểm tra lần đầu |
| P1 | checkStudy, advanceStudy | Kết quả retry có thể thăng cấp dù log ghi sai. Skip tạo lapse, hint không được ghi, nhận diện được tính như tự nhớ. | M2, M4 ghi bằng chứng trước khi lập lịch |
| P1 | eligibleWords, learning-plan, Review, WordStats | due bằng ngày lưu và repetitions bằng 0 gây giao nhóm mới/đến hạn. Thống kê bộ dựa trên chủ sở hữu và cấp. | M4–M6 dùng chung selector |
| P1 | Desktop Review, store.update | State flashcard chỉ ở RAM. Thẻ trình duyệt chạy callback trên snapshot cũ có thể ghi đè dữ liệu. Android giới hạn JSON 8 triệu ký tự. | M2, M6 lưu transition và kiểm tra lỗi ghi |
| P1 | CollectionEditor.readImport, DictionaryEntry | Gộp theo cách viết, đổi ID mỗi lần nhập và bỏ lưu xóa toàn bộ card. | M6 khóa theo nghĩa, giữ tiến độ |
| P2 | startStudy, studyChoices, contextPrompt | Bài tập gom thành khối cố định, nhiễu xoay theo index, gợi ý và từ điển động làm đổi câu khi khôi phục. Điền từ chỉ nhận nguyên mẫu. | M2–M3 snapshot, seed, hình thái |
| P2 | VocabularyStudy, store.tick | Ghi cả JSON sau mỗi ký tự và 15 giây kể cả khi không học từ. Đếm lượt làm lại làm tăng độ chính xác. | M6 bản nháp nhỏ, số liệu theo lượt logic |
| P2 | validateState, validVocabulary | Chưa kiểm tra quan hệ giữa chỉ số phiên, kết quả chấm và giao dịch. Backup cũ thiếu bằng chứng riêng cho kỹ năng. | M1, M6 migration có kiểm tra |
| P3 | WordFlashcards, PackDetail | Nhãn LV và “nhớ sâu” suy từ số lần lặp. Lật thẻ vốn không thay đổi lịch. | M4 nhãn có bằng chứng, giữ lật thẻ để xem |

## Kế hoạch kiểm tra

M0 chốt baseline. M1 chuyển thẻ và lịch cũ. M2 đóng từng lượt đúng một lần. M3 cố định câu hỏi và đáp án. M4 theo dõi kỹ năng và lỗi. M5 giới hạn ngày, ưu tiên quá hạn. M6 kiểm tra import, restore, thư viện, thống kê và dung lượng. M7 mô phỏng đồng hồ, stress, trình duyệt, build và Android. Các assertion cũ về từ vừa lưu, nút Đã biết, retry và skip cần thay bằng assertion cho yêu cầu mới.
