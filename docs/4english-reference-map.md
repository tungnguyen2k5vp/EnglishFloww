# 4English reference map

Audit 2026-12-07. Baseline commit `68334149244087fb27d0db4c22a8a8aa8ea0bb6e`, EnglishFlow 1.9.0-beta.4. All 61 PDF pages rendered with the existing PyMuPDF dependency and visually inspected in 16 four-page sheets. Original selected captures: 210 across 21 groups. Render evidence stays private under `.artifacts/reference-audit-20261207/`. No personal reference account data is included in the product.

`observed`: controls/layout visible in the PDF. `inferred`: behavior reasonably derived from adjacent states. `designed-for-EnglishFlow`: behavior beyond the screenshots (including screens behind paywalls and exam results). Every row below maps observed reference states; Routes point to the current EnglishFlow implementation.

| PDF page | Image codes and observed states | EnglishFlow route/component |
|---|---|---|
| 2 | 001 Nhiệm vụ trong ngày<br>003 Các lối vào chính<br>004 Lối tắt và từ phổ biến<br>005 Gợi ý học khi cuộn | `#home` · Home |
| 3 | 006 Danh sách gợi ý cuối trang<br>120 Màn hình khởi động<br>121 Giới thiệu gia sư AI<br>164 Lối tắt Tin tức, Bài nghe, Trình duyệt | `#home` · Home |
| 4 | 165 Lối tắt Nói ở cuối hàng | `#home` · Home |
| 5 | 087 Khám phá / Đầu trang<br>088 Khám phá / Đoạn cuộn<br>089 Khám phá / Cuối trang | `#explore` · Explore |
| 6 | 007 Tổng quan và ôn tập<br>008 Bộ từ và chủ đề<br>009 Danh sách bộ từ<br>010 Chọn cách thêm bộ từ | `#vocabulary · #collection · #flashcards` · MobileVocabulary / FlashcardBrowser |
| 7 | 014 Chi tiết bộ Default<br>015 Các từ trong bộ<br>016 Sắp xếp danh sách từ<br>017 Thẻ chi tiết của từ | `#vocabulary · #collection · #flashcards` · MobileVocabulary / FlashcardBrowser |
| 8 | 020 Giới thiệu 4English MASTER<br>147 Pack Kiến thức nền tảng / preview<br>153 Tạo bộ từ mới / form trống<br>157 Thêm bộ từ bạn bè / nhập ID | `#vocabulary · #collection · #flashcards` · MobileVocabulary / FlashcardBrowser |
| 9 | 160 Popup khi thử Ôn tập ngay<br>255 Flashcards / Mặt từ<br>256 Flashcards / Mặt nghĩa<br>257 Cài đặt Flashcards | `#vocabulary · #collection · #flashcards` · MobileVocabulary / FlashcardBrowser |
| 10 | 122 Từ điển / dialog tra từ<br>123 hello / sheet nghĩa tiếng Anh<br>124 hello / form lưu từ<br>125 Lưu từ / chọn thư mục | `#dictionary` · Dictionary / PhoneDictionary / LookupDialog |
| 11 | 126 Lưu từ / thêm thư mục<br>127 hello / sheet EN sau cuộn<br>128 hello / form lưu, ví dụ và chọn ảnh<br>129 hello / cuối form lưu, chọn ảnh | `#dictionary` · Dictionary / PhoneDictionary / LookupDialog |
| 12 | 285 Cài đặt Từ điển | `#dictionary` · Dictionary / PhoneDictionary / LookupDialog |
| 13 | 032 Danh sách chủ đề ngữ pháp<br>034 Các bài trong nhóm Danh Từ<br>035 Danh Từ là gì? / Đầu bài<br>036 Danh Từ là gì? / Đoạn cuộn 1 | `#grammar` · Grammar / GrammarBlocks |
| 14 | 037 Danh Từ là gì? / Đoạn cuộn 2<br>038 Danh Từ là gì? / Đoạn cuộn 3<br>039 Danh Từ là gì? / Đoạn cuộn 4<br>040 Danh Từ là gì? / Đoạn cuộn 5 | `#grammar` · Grammar / GrammarBlocks |
| 15 | 041 Danh Từ là gì? / Đoạn cuộn 6<br>042 Danh Từ là gì? / Đoạn cuộn 7<br>043 Danh Từ là gì? / Đoạn cuộn 8<br>044 Danh Từ là gì? / Đoạn cuộn 9 | `#grammar` · Grammar / GrammarBlocks |
| 16 | 045 Danh Từ là gì? / Đoạn cuộn 10<br>046 Danh Từ là gì? / Đoạn cuộn 11<br>047 Danh Từ là gì? / Đoạn cuộn 12<br>048 Danh Từ là gì? / Đoạn cuộn 13 | `#grammar` · Grammar / GrammarBlocks |
| 17 | 049 Danh Từ là gì? / Đoạn cuộn 14<br>050 Danh Từ là gì? / Đoạn cuộn 15<br>051 Danh Từ là gì? / Đoạn cuộn 16<br>052 Danh Từ là gì? / Đoạn cuộn 17 | `#grammar` · Grammar / GrammarBlocks |
| 18 | 053 Danh Từ là gì? / Đoạn cuộn 18<br>054 Danh Từ là gì? / Đoạn cuộn 19<br>055 Danh Từ là gì? / Đoạn cuộn 20<br>056 Danh Từ là gì? / Đoạn cuộn 21 | `#grammar` · Grammar / GrammarBlocks |
| 19 | 057 Danh Từ là gì? / Đoạn cuộn 22<br>058 Danh Từ là gì? / Đoạn cuộn 23<br>059 Danh Từ là gì? / Đoạn cuộn 24<br>060 Danh Từ là gì? / Đoạn cuộn 25 | `#grammar` · Grammar / GrammarBlocks |
| 20 | 061 Danh Từ là gì? / Đoạn cuộn 26<br>062 Danh Từ là gì? / Đoạn cuộn 27<br>063 Danh Từ là gì? / Đoạn cuộn 28<br>064 Danh Từ là gì? / Đoạn cuộn 29 | `#grammar` · Grammar / GrammarBlocks |
| 21 | 259 Either và Neither / Đầu bài<br>260 So sánh cách dùng<br>261 Các cấu trúc với Either và Neither<br>262 Từ hạn định | `#grammar` · Grammar / GrammarBlocks |
| 22 | 263 Từ hạn định và liên từ<br>264 Đại từ và lưu ý<br>265 Ví dụ đảo ngữ ở đáy bài | `#grammar` · Grammar / GrammarBlocks |
| 23 | 106 Danh mục bài tập<br>107 Tiến trình chủ đề Việt Nam<br>108 Chọn độ khó<br>109 Bài nghe và điền từ | `#exercises` · ExercisePractice |
| 24 | 110 Chọn dạng luyện tập<br>111 Khu vực đáp án và trình phát<br>114 Bài tập / grid chủ đề sau cuộn | `#exercises` · ExercisePractice |
| 25 | 065 Luyện thi IELTS / Reading<br>066 Xem trước bài Reading<br>067 Tab Listening<br>068 Tab Writing | `#ielts · #ielts/mock` · IeltsExams |
| 26 | 069 Tab Speaking<br>242 Danh sách đề Reading<br>243 Chọn Mini Test<br>244 Chiến thuật Reading | `#ielts · #ielts/mock` · IeltsExams |
| 27 | 245 Xem trước Auroras Beyond Earth<br>246 Cuối phần xem trước<br>247 Bài đang làm / Câu 14<br>248 Lưới câu hỏi và nút Nộp bài | `#ielts · #ielts/mock` · IeltsExams |
| 28 | 249 Xác nhận thoát bài làm | `#ielts · #ielts/mock` · IeltsExams |
| 29 | 117 Song ngữ / landing chủ đề<br>118 Song ngữ / Bạn bè, ba bài<br>230 Popup MASTER khi mở truyện Bạn bè<br>232 Danh mục chủ đề Song ngữ | `#bilingual` · StoryLibrary |
| 30 | 233 Chủ đề Song ngữ sau khi cuộn | `#bilingual` · StoryLibrary |
| 31 | 202 Danh mục bài đọc<br>203 Chi tiết bài đọc<br>204 Cài đặt đọc<br>205 Trình phát nạp thời lượng 01:40 | `#reading` · ArticleReader / Reading |
| 32 | 206 Đoạn cuộn có nút Dịch<br>207 Danh sách từ vựng của bài<br>208 Chọn luyện tập hoặc đọc tiếp<br>217 Tìm từ trong bài đọc | `#reading` · ArticleReader / Reading |
| 33 | 267 Danh mục Tin tức<br>268 Popup MASTER trong Tin tức<br>272 Tìm từ trong Tin tức | `#news` · StoryLibrary |
| 34 | 166 Danh mục bài nghe<br>167 Reader / hướng dẫn Tra từ nhanh<br>168 Đầu bài và trình phát<br>170 Reader / cài đặt chữ và ban đêm | `#listening` · PhoneMedia / AudioDock |
| 35 | 172 Reader / hướng dẫn Tra cụm từ<br>174 Reader / bản dịch đoạn Tiếng Việt<br>175 Tra từ march trong bài<br>176 Bài nghe / Đoạn cuộn 1 | `#listening` · PhoneMedia / AudioDock |
| 36 | 177 Bài nghe / Đoạn cuộn 2<br>178 Bài nghe / Đoạn cuộn 3<br>179 Bài nghe / Đoạn cuộn 4<br>180 Bài nghe / Đoạn cuộn 5 | `#listening` · PhoneMedia / AudioDock |
| 37 | 181 Bài nghe / Đoạn cuộn 6<br>182 Bài nghe / Đoạn cuộn 7<br>183 Từ vựng ở cuối bài nghe<br>184 Trình phát và thời lượng 05:23 | `#listening` · PhoneMedia / AudioDock |
| 38 | 186 Chi tiết video và ba chế độ<br>187 Phụ đề song ngữ<br>188 Hướng dẫn điều khiển phụ đề<br>189 Video / chọn độ khó cho Chọn từ | `#listening/video` · VideoPractice |
| 39 | 190 Bài Chọn từ<br>191 Độ khó cho bài Viết từ<br>192 Bài Viết từ<br>236 Video / Tab Kênh | `#listening/video` · VideoPractice |
| 40 | 237 Video / Tab Các chủ đề<br>238 Video / Tab Đã xem<br>239 Ô tìm kiếm video<br>240 Chi tiết và bộ lọc kênh | `#listening/video` · VideoPractice |
| 41 | 196 Danh mục video Truyện chêm<br>197 Trình phát đang nạp<br>198 Video đang phát<br>199 Đọc thêm / Đầu bài | `#shorts · #mixed` · Shorts / StoryLibrary |
| 42 | 200 Đọc thêm / Đoạn cuối<br>201 Bài sắp xếp từ | `#shorts · #mixed` · Shorts / StoryLibrary |
| 43 | 091 Chi tiết sách Pinocchio<br>092 Pinocchio / giới thiệu và trích đoạn<br>093 Pinocchio / dialog đang tải<br>095 Pinocchio / mục lục reader | `#books` · BookLibrary |
| 44 | 096 Cài đặt trình đọc sách<br>097 Pinocchio / đầu Chapter I<br>099 Pinocchio / chi tiết sau tải, CTA Đọc<br>221 Kho sách | `#books` · BookLibrary |
| 45 | 222 Đọc tài liệu của bạn<br>223 Popup PRO khi thêm tài liệu<br>225 Đoạn cuộn trong chương I<br>227 Mở bảng mục lục | `#books` · BookLibrary |
| 46 | 228 Mục lục đến chương XXXVI<br>229 Đi tới chương XXI | `#books` · BookLibrary |
| 47 | 210 Mở trình duyệt dịch<br>211 Chọn nguồn tin đề xuất<br>212 Ô nhập địa chỉ web<br>213 Địa chỉ đã nhập | `#browser` · TranslationBrowser |
| 48 | 214 Trang web đã mở<br>215 Tra từ trên trang web | `#browser` · TranslationBrowser |
| 49 | 071 Màn gia sư<br>072 Chọn nhân vật gia sư<br>073 Menu gia sư<br>075 Các gợi ý nói tự do | `#speaking` · TutorChat |
| 50 | 076 Tạo tình huống<br>077 Tạo tình huống / gợi ý Du lịch | `#speaking` · TutorChat |
| 51 | 218 Danh sách hội thoại với Emma<br>219 Xem trước hội thoại Marketing<br>220 Nghe hội thoại | `#speaking/topics · #speaking/scenario` · Speaking |
| 52 | 079 Nối từ / Chọn chế độ<br>080 Chọn nhân vật Offline<br>081 Little Boss / chọn luật chơi<br>082 Ván chơi mẫu | `#games` · WordChainGame |
| 53 | 083 Xác nhận thoát ván<br>250 Các chế độ ở cuối danh sách<br>251 Màn Thi đấu<br>252 Nhập ID để chơi với bạn | `#games` · WordChainGame |
| 54 | 130 Tài khoản và chuỗi học tập<br>131 Chuỗi học tập / sửa mục tiêu phút mỗi<br>132 Cài đặt và nhắc nhở<br>133 Cài đặt / trình độ hiện tại | `#profile · #settings` · PhoneProfile / Settings |
| 55 | 134 Cài đặt / mục tiêu học tiếng Anh<br>135 Mục tiêu học / mở nhóm Thi chứng chỉ<br>136 Mục tiêu học / cuối nhóm Thi chứng<br>137 Nhắc nhở / khung giờ nhận thông báo | `#profile · #settings` · PhoneProfile / Settings |
| 56 | 138 Giao diện, hỗ trợ và bộ sưu tập<br>139 Cài đặt / chọn giao diện<br>140 Thông tin và đăng xuất<br>273 Màn Thành tích | `#profile · #settings` · PhoneProfile / Settings |
| 57 | 274 Hướng dẫn đồng bộ Extension<br>275 Chọn ngôn ngữ mẹ đẻ<br>276 Chọn chủ đề theo dõi<br>277 Cuối danh sách chủ đề | `#profile · #settings` · PhoneProfile / Settings |
| 58 | 278 Cài đặt Widget từ vựng<br>279 Bộ từ và ưu tiên cho widget | `#profile · #settings` · PhoneProfile / Settings |
| 59 | 141 Thông báo / danh sách nhắc ôn từ | `#notifications` · Notifications / ReminderReceiver |
| 60 | 142 Master / chọn gói đăng ký<br>143 Master / bảng so sánh quyền lợi<br>144 Master / cộng đồng và video giới thiệu<br>145 Master / nhận xét và thông tin đăng ký | `#pro` · Membership |
| 61 | 281 PRO / Kỳ hạn 1 năm<br>282 PRO / Kỳ hạn 3 tháng<br>283 Cuối trang và bảng quyền lợi PRO<br>284 Form nhập mã khuyến mãi | `#pro` · Membership |

## Evidence limits

- Review Now, bilingual story opening, news opening and personal document import stop at subscription prompts. EnglishFlow keeps offline access; downstream behavior is designed-for-EnglishFlow.
- IELTS screenshots show preview, an active mini Reading attempt, question grid and exit confirmation. Submitted results and full exam timing are not observed; engine behavior uses official IELTS blueprints and explicitly labeled practice content.
- URL reading example uses example.com. This does not establish access to arbitrary websites, captions, paywalled content or a remote API.
- Word-chain variant targets and maximum six-letter/ending-S rules are observed. Turn timing, points per word and bot difficulty are designed-for-EnglishFlow.
- Theme/system, profile, native reminder and widget controls are observed. A screenshot alone does not establish native scheduler or widget implementation.
