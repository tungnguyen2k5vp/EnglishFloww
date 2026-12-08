# Nguồn dữ liệu và giấy phép

Số lượng lấy từ danh mục ứng dụng đang dùng. [Báo cáo chất lượng](CONTENT_QUALITY.json).

| Học liệu | Nguồn và điều kiện |
|---|---|
| Từ điển và từ vựng mở rộng | Skypedia tại revision `388adc0`, CC BY-SA 4.0. Giữ ghi công nguồn, sửa cách chọn nghĩa và ví dụ cho đúng chủ đề. Những từ tự biên soạn có trường tác giả và giấy phép riêng trong nguồn. [Ghi công từ điển](../public/dictionary/ATTRIBUTION.md) · [Nguồn bộ từ](../content/source/vocabulary-curriculum.json) |
| 20 truyện song ngữ và 20 truyện chêm | EnglishFlow biên soạn Anh–Việt, chọn nghĩa mục tiêu và câu hỏi riêng, CC BY 4.0. Đã kiểm cấu trúc và rà bằng máy. [Nguồn truyện](../content/source/library-expansion.json) |
| 8 mục tin lưu trữ | Tóm tắt do EnglishFlow viết dựa trên sự kiện, ghi ngày và liên kết nguồn NASA, WHO, ISRO, UNESCO, UNFCCC hoặc Olympics. Pipeline kiểm kết nối có danh sách host, tối đa hai lần thử và 1 MiB mỗi phản hồi. Cache chỉ chứa metadata và hash. Sáu nguồn truy cập được ở lần kiểm này. [Kết quả kiểm nguồn](../content/cache/news) |
| Bài đọc, bài nghe và video hiện có | EnglishFlow và các nguồn mở như Tatoeba, LibriVox, NASA, VOA và Wikimedia Commons. Văn bản, bản dịch, hình và audio có giấy phép độc lập theo tài sản. Một số mốc transcript là ước lượng từ ASR. [Manifest](../public/content/manifest.json) · [Ảnh](../public/content/photo-manifest.json) · [Audio](../public/content/audio-manifest.json) |
| IELTS Reading, Writing, Speaking | Đề và giải thích do EnglishFlow biên soạn, CC BY 4.0. Định dạng tham chiếu IELTS.org. Full Academic Reading có 3 bài, 40 câu và 60 phút mỗi đề. [Nguồn đề](../content/source/ielts-tests.json) · [Mô tả kỳ thi](https://ielts.org/take-a-test/test-types/ielts-academic-test) |
| IELTS Listening | Mini dùng bản thu trong danh mục cũ với ghi công theo bài. Full có tám bản tổng hợp từ kịch bản gốc qua Piper. Phần dữ liệu giọng LJSpeech là public domain và VCTK dùng CC BY 4.0. MP3 kèm thời lượng đo được và SHA-256. [Kịch bản](../content/source/ielts-listening.txt) · [Hash audio](../content/source/ielts-listening-audio.json) · [Ghi công mô hình giọng](../public/content/ielts-tests.json) |
| 10 sách | Toàn văn Project Gutenberg, kèm điều khoản của từng ebook và liên kết nguồn. Tác phẩm có tình trạng public domain tại Hoa Kỳ. Pipeline giữ tệp gốc và nhận diện mục lục theo chương. [Nguồn sách](../content/source/book-library.json) |
| Chấm phát âm | Mô hình âm vị đóng gói Android và ONNX Runtime Apache-2.0; CMU Pronouncing Dictionary BSD-2-Clause. [Phiên bản, nguồn và hash](../public/content/assessment-sources.json) |

`node scripts/build-library-expansion.mjs` dựng truyện, tin và từ vựng từ nguồn đã ghi công. `node scripts/build-ielts-tests.mjs` kiểm đề và MP3 đã ghim hash. `node scripts/build-book-library.mjs` tái tạo mục lục sách từ văn bản có sẵn. `npm run test:content` cập nhật báo cáo từ danh mục thực.

Ảnh 4English dùng để đối chiếu nội bộ. Sách EPUB cá nhân, ảnh người học, bản ghi và sao lưu của thiết bị nằm trong bộ nhớ riêng hoặc tệp người dùng chủ động xuất.
