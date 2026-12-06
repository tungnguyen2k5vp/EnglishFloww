# Tiến độ nâng cấp từ vựng

| Mốc | Trạng thái đã kiểm tra |
|---|---|
| M0 | Đã audit trước sửa trên main 3f75efc. Typecheck, sáu suite Node và tám nhóm vocabulary E2E baseline đạt. Xem VOCABULARY_AUDIT.md. |
| M1 | Schema từ vựng v2, adapter SM-2, learning/relearning. Unit kiểm tra migration lặp lại, giữ due, ID, note, không dựng log. |
| M2 | Mobile và desktop sử dụng cùng state machine. Check, Continue, hint, reveal, undo, skip, pause/resume/abandon/finish có guard. Android force-stop sau nháp, feedback và commit giữ đúng một review. |
| M3 | Câu hỏi, lựa chọn, ngữ cảnh và seed nằm trong checkpoint. Unit kiểm tra nghĩa tương đương, biến thể, khoảng trắng và dấu, chữ thiếu/thừa/đảo, thiếu distractor. |
| M4 | Bảy kỹ năng, ưu tiên lỗi, notebook, cặp nhầm, suspend và nhãn mastery có thể giảm. Bốn mô phỏng người học đạt. |
| M5 | Hàng đợi toàn thư viện và từng bộ dùng cùng bộ lọc. Ngân sách ngày/phiên, giảm backlog, ôn sớm/tự do và các ca đổi ngày, múi giờ, bỏ học 7/30/90 ngày đạt. |
| M6 | Membership theo ID nghĩa. Migration giữ tiến độ, session cũ và bản nháp. Thống kê dựa vào event logic. Android stress 5.000 mục, từ chối bản lưu quá giới hạn và phục hồi thành công. |
| M7 | Tất cả lệnh bắt buộc trong brief đạt, gồm Android API 36. Bộ 30 tình huống, mapping, số đo và giới hạn nằm trong VOCABULARY_FINAL_REPORT.md. Chưa chạy trên điện thoại thật. |

Mã và APK 1.8.0 hiện ở local. Bằng chứng trình duyệt nằm dưới test-results/vocabulary, test-results/collection-editor và test-results/desktop-vocabulary.png. Bằng chứng Android nằm ở test-results/mobile/native/results.json và vocabulary-restart.png. Các tệp failed-run/failure là dấu vết của lượt thử trước, không đại diện cho lượt chạy cuối.
