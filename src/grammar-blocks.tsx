import type {GrammarLesson} from './model';
import './grammar-blocks.css';

export type GrammarBlock =
 | {kind:'heading';text:string}
 | {kind:'paragraph';text:string}
 | {kind:'formula';text:string}
 | {kind:'note';text:string}
 | {kind:'examples';items:{en:string;vi:string}[]}
 | {kind:'table';caption:string;headers:string[];rows:string[][]}
 | {kind:'list';items:string[]};
const h=(text:string):GrammarBlock=>({kind:'heading',text});
const p=(text:string):GrammarBlock=>({kind:'paragraph',text});
const note=(text:string):GrammarBlock=>({kind:'note',text});
const formula=(text:string):GrammarBlock=>({kind:'formula',text});
const ex=(...pairs:[string,string][]):GrammarBlock=>({kind:'examples',items:pairs.map(([en,vi])=>({en,vi}))});
const table=(caption:string,headers:string[],rows:string[][]):GrammarBlock=>({kind:'table',caption,headers,rows});

const nouns:GrammarBlock[]=[
 h('Danh từ là gì?'),
 p('Danh từ (noun, ký hiệu n.) gọi tên người, vật, địa điểm, hoạt động, trạng thái hoặc ý niệm. Teacher, bicycle và Hanoi là danh từ; kindness và freedom cũng là danh từ dù không thể cầm nắm. Khi học một danh từ, hãy ghi cả nghĩa, cách phát âm, tính đếm được và cụm từ thường đi cùng. Chỉ nhớ bản dịch tiếng Việt chưa đủ để chọn mạo từ hoặc chia động từ đúng.'),
 ex(['The teacher opened the window.','Người giáo viên mở cửa sổ. Teacher gọi tên người; window gọi tên vật.'],['Her patience helped the whole team.','Sự kiên nhẫn của cô ấy đã giúp cả nhóm. Patience gọi tên một phẩm chất.']),
 h('Nhận diện danh từ trong ngữ cảnh'),
 p('Các đuôi -tion/-sion (education, decision), -ment (development), -ness (kindness), -ity (ability), -ship (friendship) và -er/-or (teacher, actor) thường tạo danh từ. Đây là gợi ý, không phải phép thử tuyệt đối: water có thể là danh từ hoặc động từ; một từ kết thúc bằng -er chưa chắc chỉ người. Vị trí trong cụm từ và chức năng trong câu quyết định cách phân tích.'),
 ex(['We need more water.','Chúng ta cần thêm nước. Water là danh từ, làm tân ngữ của need.'],['Please water the plants.','Hãy tưới cây. Water là động từ trong câu mệnh lệnh này.']),
 h('Danh từ làm những công việc nào trong câu?'),
 table('Vị trí và chức năng',['Chức năng','Ví dụ','Cách hiểu'],[
 ['Chủ ngữ','The train arrived early.','The train là đối tượng thực hiện hành động.'],
 ['Tân ngữ của động từ','I bought a notebook.','A notebook nhận tác động của bought.'],
 ['Bổ ngữ sau be','My sister is an engineer.','An engineer cho biết nghề nghiệp của chủ ngữ.'],
 ['Tân ngữ của giới từ','We met at the station.','The station đứng sau giới từ at.'],
 ['Bổ nghĩa cho danh từ khác','a school bus / a coffee cup','School, coffee xác định loại xe hoặc loại cốc.']]),
 note('Không phải mọi từ đứng sau be đều là danh từ: trong She is happy, happy là tính từ. Một cụm danh từ có thể gồm từ hạn định, tính từ và danh từ chính: those three interesting books.'),
 h('Danh từ chung, danh từ riêng, cụ thể và trừu tượng'),
 p('Danh từ chung chỉ một loại người hoặc vật: city, student, river. Danh từ riêng gọi tên một đối tượng cụ thể: Da Nang, Linh, the Mekong. Danh từ riêng viết hoa; danh từ chung chỉ viết hoa ở đầu câu hoặc trong tên riêng. Một số tên có the theo quy ước, như the United Kingdom, nhưng không thể suy ra rằng tên riêng nào cũng đi với the.'),
 p('Danh từ cụ thể gọi tên thứ có thể cảm nhận bằng giác quan, như bread, music và flower. Danh từ trừu tượng gọi tên ý niệm, cảm xúc hoặc tính chất, như honesty, hope và progress. Cụ thể/trừu tượng là một cách phân loại khác với đếm được/không đếm được: idea là trừu tượng nhưng đếm được; furniture là cụ thể nhưng thường không đếm được.'),
 ex(['Linh lives in a small city near Da Nang.','Linh sống trong một thành phố nhỏ gần Đà Nẵng. Linh, Da Nang là tên riêng; city là danh từ chung.'],['That is an excellent idea.','Đó là một ý tưởng tuyệt vời. Idea là danh từ trừu tượng đếm được.']),
 h('Danh từ đếm được và không đếm được'),
 p('Danh từ đếm được có dạng số ít và số nhiều. Ở số ít, danh từ đếm được thường cần một từ hạn định như a/an, the, this, my. Danh từ không đếm được thường chỉ chất liệu, thông tin hoặc một khái niệm được xem như một khối; ở nghĩa đó không dùng trực tiếp a/an hoặc số đếm. Tính đếm được thuộc về từng nghĩa của từ, không phải luôn cố định cho mọi cách dùng.'),
 table('Chọn lượng từ theo loại danh từ',['Loại','Dạng đúng','Tránh dùng'],[
 ['Đếm được số ít','a chair; one question; my bag','I bought chair.'],
 ['Đếm được số nhiều','three chairs; many questions; a few bags','three chair'],
 ['Không đếm được','some advice; much information; a little rice','an advice; informations'],
 ['Cả hai loại','some books / some water; a lot of books / water','Không dùng many water hoặc much books.']]),
 ex(['Could you give me some advice?','Bạn có thể cho tôi vài lời khuyên không? Advice không đếm được ở nghĩa lời khuyên.'],['She gave me two useful pieces of advice.','Cô ấy cho tôi hai lời khuyên hữu ích. Đếm đơn vị piece, không thêm -s vào advice.'],['There is a little milk, but there are only a few eggs.','Còn một ít sữa, nhưng chỉ còn vài quả trứng. Milk đi với is; eggs đi với are.']),
 formula('a piece of information · two bottles of water · three slices of bread · a cup of coffee'),
 h('Khi một danh từ có cả hai cách dùng'),
 p('Chicken không đếm được khi nói về thịt gà, nhưng a chicken là một con gà. Paper không đếm được khi nói về chất liệu giấy, nhưng a paper có thể là một bài báo hoặc bài nghiên cứu. Coffee có thể được đếm trong hội thoại khi ngầm hiểu là các phần đồ uống: two coffees = two cups of coffee. Nghĩa và hoàn cảnh giúp người nghe xác định đơn vị.'),
 ex(['We had chicken and rice for lunch.','Chúng tôi ăn thịt gà và cơm vào bữa trưa.'],['There are three chickens in the yard.','Có ba con gà trong sân.'],['I do not have much time. / We visited twice, and both times it rained.','Tôi không có nhiều thời gian. / Chúng tôi đến hai lần, và cả hai lần trời đều mưa.']),
 h('Tạo số nhiều: quy tắc và ngoại lệ'),
 table('Các dạng số nhiều thường gặp',['Quy tắc','Ví dụ','Lưu ý'],[
 ['Thường thêm -s','book → books; day → days','Không thêm dấu nháy để tạo số nhiều.'],
 ['Sau -s, -ss, -sh, -ch, -x, -z thường thêm -es','bus → buses; box → boxes; watch → watches','Xét âm cuối khi phát âm.'],
 ['Phụ âm + y: đổi y thành -ies','city → cities; baby → babies','Nguyên âm + y: toys, keys.'],
 ['Một số từ -f/-fe đổi thành -ves','wife → wives; leaf → leaves','Nhiều ngoại lệ: roofs, chiefs, beliefs.'],
 ['Một số từ tận cùng -o thêm -es','tomato → tomatoes; potato → potatoes','Ngoại lệ: photos, pianos, radios.'],
 ['Biến đổi bất quy tắc','child → children; person → people; foot → feet','Man → men; woman → women; tooth → teeth; mouse → mice.'],
 ['Không đổi hình thức','one sheep → two sheep; one species → two species','Fish thường không đổi; fishes có thể chỉ nhiều loài cá.']]),
 p('Với danh từ ghép, thành phần chính thường nhận dấu số nhiều: a mother-in-law → two mothers-in-law; a passer-by → several passers-by. Khi danh từ đầu chỉ loại trong cụm danh từ, nó thường giữ số ít: shoe shops, car doors. Có những dạng cố định như sports centres và clothes shops; nên học cả cụm.'),
 h('Phát âm đuôi số nhiều -s/-es'),
 p('Chọn cách đọc theo âm cuối của từ gốc, không chỉ theo chữ viết cuối. Thanh quản rung khi tạo âm hữu thanh như /b/, /d/, /ɡ/; không rung với âm vô thanh như /p/, /t/, /k/. Âm xuýt gồm /s/, /z/, /ʃ/, /ʒ/, /tʃ/, /dʒ/.'),
 table('Ba cách đọc đuôi số nhiều',['Âm đuôi','Sau âm nào?','Ví dụ'],[
 ['/s/','Âm vô thanh /p, t, k, f, θ/','cups /kʌps/; cats /kæts/; books /bʊks/'],
 ['/z/','Nguyên âm và các phụ âm hữu thanh còn lại','days /deɪz/; dogs /dɒɡz/; rooms /ruːmz/'],
 ['/ɪz/','Âm xuýt /s, z, ʃ, ʒ, tʃ, dʒ/','buses /ˈbʌsɪz/; watches /ˈwɒtʃɪz/; bridges /ˈbrɪdʒɪz/']]),
 note('Đuôi -s/-es không tự tạo một âm tiết mới, trừ trường hợp /ɪz/. Houses có biến đổi âm trong từ: /ˈhaʊzɪz/. Một số giọng đọc có thể dùng âm gần /əz/ ở âm tiết yếu.'),
 h('Sở hữu cách: đặt dấu nháy đúng chỗ'),
 table('Danh từ sở hữu',['Trường hợp','Cách viết','Nghĩa'],[
 ['Số ít','the student’s notebook','Quyển vở của một học sinh.'],
 ['Số nhiều tận cùng -s','the students’ notebooks','Các quyển vở của những học sinh.'],
 ['Số nhiều bất quy tắc','the children’s room','Phòng của những đứa trẻ.'],
 ['Sở hữu chung','Mai and Nam’s apartment','Một căn hộ chung của Mai và Nam.'],
 ['Sở hữu riêng','Mai’s and Nam’s desks','Các bàn riêng của Mai và Nam.'],
 ['Thời gian / tổ chức','a day’s work; the company’s policy','Sở hữu cách không chỉ dùng cho người.']]),
 p('Với tên riêng số ít kết thúc bằng -s, cả James’s và James’ đều gặp tùy quy chuẩn biên tập; hãy dùng nhất quán. Với đồ vật, cụm of thường tự nhiên khi nói về quan hệ bộ phận: the roof of the house. Tuy nhiên, không có quy tắc cấm sở hữu cách cho mọi vật vô tri: the car’s engine và the city’s history vẫn bình thường.'),
 note('It’s = it is hoặc it has; its = của nó. So sánh: The dog is eating its food. / It’s hungry. Dấu nháy không dùng để tạo số nhiều thông thường: two books, không viết two book’s.'),
 h('Danh từ và sự hòa hợp chủ ngữ – động từ'),
 p('Danh từ chính của cụm chủ ngữ thường quyết định động từ. Trong The box of pencils is on the desk, chủ ngữ chính là box, không phải pencils. Một số danh từ kết thúc bằng -s nhưng chỉ môn học hoặc khái niệm số ít: mathematics is, news is. Ngược lại, trousers, scissors và glasses (kính) thường đi với động từ số nhiều; a pair of scissors đi với động từ số ít vì danh từ chính là pair.'),
 ex(['The news is encouraging.','Tin tức này đáng khích lệ. News là danh từ không đếm được, đi với is.'],['My trousers are wet, but this pair of jeans is dry.','Quần của tôi bị ướt, nhưng chiếc quần bò này khô.'],['The list of names is on the table.','Danh sách tên ở trên bàn. Động từ theo list, không theo names.']),
 h('Tự kiểm tra trước khi làm bài'),
 {kind:'list',items:['Xác định danh từ chính và nghĩa đang được dùng; tra tính đếm được nếu chưa chắc.','Nếu là danh từ đếm được số ít, kiểm tra từ hạn định. Nếu là số nhiều, kiểm tra dạng và cách phát âm.','Phân biệt số nhiều với sở hữu cách. Kiểm tra vị trí dấu nháy và các dạng bất quy tắc.','Chia động từ theo danh từ chính, không theo từ đứng gần nhất trong cụm giới từ.']},
 note('Nội dung giải thích và ví dụ do EnglishFlow biên soạn; được kiểm tra cấu trúc bằng máy, chưa gắn nhãn thẩm định ngôn ngữ bởi con người.')
];

const either:GrammarBlock[]=[
 h('Either, neither và both: bắt đầu từ hai đối tượng'),
 p('Either thường nói đến một trong hai khả năng; neither phủ định cả hai; both khẳng định cả hai. Cùng một từ có thể đảm nhiệm các vai trò khác nhau. Hãy xác định nó đứng trước danh từ, thay cho danh từ, nối hai thành phần hay bổ sung một ý phủ định. Sau đó mới chọn cấu trúc và động từ.'),
 table('So sánh nhanh',['Ý nghĩa','Mẫu','Ví dụ'],[
 ['Một trong hai đều được','either + danh từ số ít','Either route is fine. — Tuyến nào trong hai tuyến cũng được.'],
 ['Không cái nào trong hai','neither + danh từ số ít','Neither route is safe. — Cả hai tuyến đều không an toàn.'],
 ['Cả hai','both + danh từ số nhiều','Both routes are open. — Cả hai tuyến đều đang mở.']]),
 note('Either thường liên quan đến hai lựa chọn trong bài học này. Either side of the road có thể mang nghĩa mỗi bên trong hai bên, tức là cả hai phía. Đây là cách dùng phân phối; không nên dịch máy móc thành chỉ một bên.'),
 h('Làm từ hạn định trước danh từ'),
 formula('either / neither + danh từ đếm được số ít + động từ số ít'),
 p('Either đứng trực tiếp trước danh từ số ít diễn tả bất kỳ một trong hai. Neither cũng đứng trước danh từ số ít nhưng đã mang nghĩa phủ định. Không thêm not để diễn tả cùng một phủ định với neither trong tiếng Anh chuẩn. Both đi với danh từ số nhiều và động từ số nhiều.'),
 ex(['You can borrow either book.','Bạn có thể mượn quyển nào trong hai quyển cũng được.'],['Neither answer is correct.','Không đáp án nào trong hai đáp án là đúng.'],['Both answers are acceptable.','Cả hai đáp án đều chấp nhận được.'],['There are trees on either side of the path.','Có cây ở cả hai bên lối đi. Mỗi bên đều có cây.']),
 h('Either of / neither of: nhóm đã xác định'),
 formula('either / neither + of + the / these / those / sở hữu từ + danh từ số nhiều\neither / neither + of + us / you / them'),
 p('Of nối either hoặc neither với một nhóm hai đối tượng đã xác định. Dùng either of the books, neither of my sisters, either of them. Không viết either of books vì danh từ số nhiều sau of trong cấu trúc này cần từ hạn định; không viết either of they vì sau giới từ dùng đại từ tân ngữ them.'),
 ex(['Either of these rooms is suitable.','Phòng nào trong hai phòng này cũng phù hợp.'],['Neither of us has a car.','Không ai trong hai chúng tôi có ô tô.'],['You may ask either of them.','Bạn có thể hỏi một trong hai người họ.']),
 p('Trong văn phong trang trọng và các bài kiểm tra chuẩn, either of và neither of làm chủ ngữ thường đi với động từ số ít: Either of them is ready; Neither of them knows. Động từ số nhiều sau neither of xuất hiện phổ biến trong hội thoại và được nhiều người bản ngữ chấp nhận. Vì vậy, không nên khẳng định mọi dạng số nhiều đều vô nghĩa hoặc luôn sai; hãy chọn số ít khi cần một quy chuẩn trang trọng nhất quán.'),
 table('Những mẫu cần phân biệt',['Mẫu đúng','Không dùng trong mẫu này','Lý do'],[
 ['either student','either students','Danh từ ngay sau either là số ít.'],
 ['either of the students','either of students','Nhóm sau of cần được xác định.'],
 ['neither of them','neither of they','Them là đại từ tân ngữ.'],
 ['both students / both of the students','both student','Both đi với số nhiều.']]),
 h('Làm đại từ: không lặp lại danh từ'),
 p('Khi hai lựa chọn đã rõ, either và neither có thể đứng một mình để thay cho cụm danh từ. Either thường mang nghĩa cái nào cũng được; neither nghĩa không cái nào. Trong câu ngắn, đáp án không nhất thiết phải lặp lại toàn bộ chủ ngữ và động từ.'),
 ex(['“Would you prefer tea or coffee?” — “Either is fine.”','“Bạn thích trà hay cà phê hơn?” — “Loại nào cũng được.”'],['“Which of these two coats did you buy?” — “Neither.”','“Bạn đã mua chiếc nào trong hai chiếc áo này?” — “Không chiếc nào cả.”'],['I have tried both routes, but neither is quick.','Tôi đã thử cả hai tuyến đường, nhưng không tuyến nào nhanh.']),
 h('Either ở cuối mệnh đề phủ định: cũng không'),
 formula('chủ ngữ + trợ động từ / be / động từ khuyết thiếu + not + … + either'),
 p('Either ở cuối mệnh đề thêm một ý phủ định tương tự ý trước. Trợ động từ phụ thuộc thì và cấu trúc của mệnh đề: do/does/did với động từ thường ở hiện tại/quá khứ đơn; be, have hoặc động từ khuyết thiếu giữ theo câu. Dùng either ở đây thay cho too hoặc also trong câu khẳng định thông thường.'),
 ex(['Mai does not drive, and Nam does not drive either.','Mai không lái xe, và Nam cũng không lái xe.'],['“I cannot swim.” — “I cannot either.”','“Tôi không biết bơi.” — “Tôi cũng không.”'],['She was not tired, and I was not tired either.','Cô ấy không mệt, và tôi cũng không mệt.']),
 note('Either không tự phủ định động từ: I like it either không phải cách thông thường để nói Tôi cũng thích nó. Trong câu khẳng định, dùng I like it too. Trong câu phủ định, dùng I do not like it either.'),
 h('Neither + trợ động từ + chủ ngữ: đảo ngữ đồng tình phủ định'),
 formula('Neither / Nor + trợ động từ / be / động từ khuyết thiếu + chủ ngữ'),
 p('Neither ở đầu lời đáp đã mang nghĩa phủ định nên không thêm not. Đảo trợ động từ lên trước chủ ngữ. Chọn trợ động từ theo câu trước và chia theo chủ ngữ mới. Nếu câu trước dùng động từ thường mà không có trợ động từ hiện ra, dùng do/does/did.'),
 table('Chọn trợ động từ khi đồng tình',['Câu trước','Lời đáp','Nghĩa'],[
 ['I do not eat meat.','Neither do I.','Tôi cũng không ăn thịt.'],
 ['Linh does not work on Sundays.','Neither does Nam.','Nam cũng không làm việc vào Chủ nhật.'],
 ['I did not see the message.','Neither did I.','Tôi cũng không thấy tin nhắn.'],
 ['I am not ready.','Neither am I.','Tôi cũng chưa sẵn sàng.'],
 ['We have not finished.','Neither have they.','Họ cũng chưa xong.'],
 ['I cannot stay.','Neither can I.','Tôi cũng không thể ở lại.']]),
 p('Me neither là lời đáp thông dụng trong hội thoại thân mật; Neither do I là cấu trúc đầy đủ thích hợp để luyện đảo ngữ. Neither I do sai trật tự trong mẫu lời đáp này. Neither do I not lặp thêm phủ định không cần thiết.'),
 h('Either … or / neither … nor: nối hai thành phần song song'),
 formula('either A or B = A hoặc B\nneither A nor B = không A cũng không B'),
 p('Hai thành phần nối phải tương ứng về chức năng: danh từ với danh từ, cụm động từ với cụm động từ hoặc mệnh đề với mệnh đề. Đặt either/neither ngay trước thành phần thứ nhất để phạm vi lựa chọn rõ ràng. Neither … nor đã phủ định hai thành phần; không thêm một phủ định khác chỉ để tạo cùng ý nghĩa.'),
 ex(['You can either call me or send a message.','Bạn có thể gọi cho tôi hoặc gửi tin nhắn. Hai cụm động từ song song.'],['The film was neither exciting nor funny.','Bộ phim không hấp dẫn cũng không hài hước. Hai tính từ song song.'],['Either we leave now, or we wait until morning.','Hoặc chúng ta đi ngay, hoặc chúng ta đợi đến sáng. Hai mệnh đề song song.']),
 note('Not both không tương đương neither: They are not both ready nghĩa là không phải cả hai đều sẵn sàng (có thể một người sẵn sàng); Neither of them is ready nghĩa là không ai trong hai người sẵn sàng.'),
 h('Hòa hợp động từ với either … or / neither … nor'),
 p('Khi hai chủ ngữ đều số ít, dùng động từ số ít. Khi cả hai đều số nhiều, dùng số nhiều. Khi nối chủ ngữ số ít và số nhiều, quy tắc hòa hợp với chủ ngữ gần động từ thường được dùng. Với sự pha trộn về ngôi hoặc số khiến câu gượng, viết lại câu là lựa chọn rõ ràng hơn, đặc biệt trong văn bản trang trọng.'),
 table('Động từ theo chủ ngữ',['Chủ ngữ','Câu mẫu','Giải thích'],[
 ['Hai chủ ngữ số ít','Either Mai or Nam is responsible.','Is vì cả hai thành phần đều số ít.'],
 ['Hai chủ ngữ số nhiều','Neither the teachers nor the students are absent.','Are vì cả hai thành phần đều số nhiều.'],
 ['Số ít rồi số nhiều','Neither the manager nor the assistants are available.','Assistants gần động từ nên dùng are.'],
 ['Số nhiều rồi số ít','Neither the assistants nor the manager is available.','Manager gần động từ nên dùng is.']]),
 ex(['Either you or I am going to present the report.','Hoặc bạn hoặc tôi sẽ trình bày báo cáo. Am theo I, nhưng câu có thể hơi gượng.'],['One of us will present the report: you or me.','Một trong hai chúng ta sẽ trình bày báo cáo: bạn hoặc tôi. Cách viết lại tránh khó khăn về ngôi.']),
 h('Phát âm và chọn nghĩa phù hợp'),
 p('Either có hai cách phát âm phổ biến /ˈaɪðə(r)/ và /ˈiːðə(r)/; neither có /ˈnaɪðə(r)/ và /ˈniːðə(r)/. Cả hai biến thể được dùng trong các cộng đồng nói tiếng Anh; không có quy tắc nghĩa khác nhau chỉ vì chọn /aɪ/ hay /iː/. Âm /ð/ là âm hữu thanh như trong this, không phải /d/ hoặc /z/.'),
 h('Tự kiểm tra trước khi làm bài'),
 {kind:'list',items:['Xác định: chọn một, phủ định cả hai hay khẳng định cả hai?','Nếu đứng trước danh từ: either/neither + số ít; nếu có of: dùng nhóm số nhiều đã xác định hoặc đại từ tân ngữ.','Nếu thêm ý cũng không: not … either hoặc Neither + trợ động từ + chủ ngữ.','Nếu nối hai thành phần: either … or, neither … nor; kiểm tra tính song song và sự hòa hợp động từ.']},
 note('Nội dung giải thích và ví dụ do EnglishFlow biên soạn; được kiểm tra cấu trúc bằng máy, chưa gắn nhãn thẩm định ngôn ngữ bởi con người.')
];

export function blocksForLesson(lesson:GrammarLesson):GrammarBlock[]{
 if(lesson.id==='nouns')return nouns;
 if(lesson.id==='ef-either-neither')return either;
 const blocks:GrammarBlock[]=[h('Cách dùng'),p(lesson.explanation),formula(lesson.formula),h('Ví dụ trong ngữ cảnh'),{kind:'examples',items:lesson.examples.map(text=>{const [en,...vi]=text.split(/\s*→\s*/);return{en,vi:vi.join(' → ')};})}];
 if(lesson.commonErrors?.length)blocks.push(h('Lỗi thường gặp'),...lesson.commonErrors.map(e=>table(e.why,['Cần sửa','Cách dùng đúng'],[[e.incorrect,e.correct]])));
 if(lesson.comparison)blocks.push(h('So sánh để ghi nhớ'),p(lesson.comparison));
 return blocks;
}

export function GrammarBlocks({lesson}:{lesson:GrammarLesson}){
 const blocks=blocksForLesson(lesson);
 return <div className="grammar-blocks"><nav aria-label="Các phần trong bài" className="grammar-block-index"><strong>Trong bài này</strong>{blocks.map((b,i)=>b.kind==='heading'?<a key={i} href={'#grammar/'+lesson.id} onClick={e=>{e.preventDefault();document.getElementById('grammar-section-'+i)?.scrollIntoView({block:'start'});}}>{b.text}</a>:null)}</nav>{blocks.map((b,i)=>{
  if(b.kind==='heading')return <h3 key={i} id={'grammar-section-'+i}>{b.text}</h3>;
  if(b.kind==='paragraph')return <p key={i}>{b.text}</p>;
  if(b.kind==='formula')return <div key={i} className="grammar-block-formula">{b.text}</div>;
  if(b.kind==='note')return <aside key={i} className="grammar-block-note"><strong>Lưu ý</strong><p>{b.text}</p></aside>;
  if(b.kind==='list')return <ul key={i}>{b.items.map(item=><li key={item}>{item}</li>)}</ul>;
  if(b.kind==='examples')return <div key={i} className="grammar-block-examples">{b.items.map((item,j)=><div key={j}><p lang="en">{item.en}</p>{item.vi&&<p lang="vi">{item.vi}</p>}</div>)}</div>;
  return <div key={i} className="grammar-block-table" tabIndex={0} role="region" aria-label={b.caption}><table><caption>{b.caption}</caption><thead><tr>{b.headers.map(header=><th key={header} scope="col">{header}</th>)}</tr></thead><tbody>{b.rows.map((row,j)=><tr key={j}>{row.map((cell,k)=>k===0?<th key={k} scope="row">{cell}</th>:<td key={k}>{cell}</td>)}</tr>)}</tbody></table></div>;
 })}</div>;
}
