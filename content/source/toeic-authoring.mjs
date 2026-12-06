import fs from 'node:fs';

const packs = [];
function pack(id, level, title, topic, data) {
  const stage = { A2: 'Nền tảng', B1: 'Củng cố', B2: 'Nâng cao' }[level];
  const words = data.trim().split('\n').map((line, i) => {
    const [term, pos, meaning, definition, example, exampleVi, phrases] = line.split('|');
    if (!phrases || !exampleVi) throw new Error(`${id}: invalid row ${i + 1}`);
    return { key: `${id}-${String(i + 1).padStart(2, '0')}`, term, pos, level, meaning, definition, example, exampleVi, collocations: phrases.split(';') };
  });
  if (words.length !== 50) throw new Error(`${id}: ${words.length} words`);
  if (new Set(words.map(w => `${w.term.toLowerCase()}|${w.pos}|${w.meaning.toLowerCase()}`)).size !== 50) throw new Error(`${id}: duplicate sense`);
  packs.push({ id, name: `TOEIC · ${stage} ${level} · ${title}`, topic, level, stage, description: `50 nghĩa từ vựng về ${topic.toLowerCase()}, với ví dụ Anh–Việt do EnglishFlow biên soạn. Luyện nền tảng ngôn ngữ cho bối cảnh TOEIC; không phải đề thi chính thức hay cam kết điểm số.`, words });
}

pack('ef-toeic-a2-office', 'A2', 'Công việc hằng ngày', 'Sinh hoạt văn phòng', `
office|noun|văn phòng|a room or building where people work|Our office opens at eight.|Văn phòng của chúng tôi mở cửa lúc tám giờ.|office hours;office building
desk|noun|bàn làm việc|a table used for work|Please leave the folder on my desk.|Vui lòng để tập hồ sơ trên bàn làm việc của tôi.|office desk;desk drawer
chair|noun|ghế|a seat for one person|There is an extra chair beside the door.|Có một chiếc ghế thừa bên cạnh cửa.|office chair;comfortable chair
computer|noun|máy tính|an electronic machine for processing information|Turn off your computer before you leave.|Hãy tắt máy tính trước khi ra về.|desktop computer;computer screen
keyboard|noun|bàn phím|a set of keys used to enter information|The new keyboard is very quiet.|Bàn phím mới rất êm.|computer keyboard;wireless keyboard
screen|noun|màn hình|the surface that displays computer information|Your appointment is shown on the screen.|Lịch hẹn của bạn được hiển thị trên màn hình.|computer screen;screen size
printer|noun|máy in|a machine that prints text or pictures|The printer needs more paper.|Máy in cần thêm giấy.|office printer;printer paper
paper|noun|giấy|thin material used for writing or printing|We keep paper in the lower cupboard.|Chúng tôi để giấy trong tủ phía dưới.|printing paper;sheet of paper
pen|noun|bút mực|a tool for writing with ink|May I borrow your pen to sign this form?|Tôi có thể mượn bút của bạn để ký mẫu đơn này không?|ballpoint pen;blue pen
folder|noun|bìa đựng hồ sơ|a cover used to hold papers|Put the receipts in the blue folder.|Hãy để các biên lai vào bìa hồ sơ màu xanh.|document folder;plastic folder
file|noun|hồ sơ|a collection of information kept together|The customer file is in this cabinet.|Hồ sơ khách hàng nằm trong chiếc tủ này.|customer file;personnel file
cabinet|noun|tủ đựng tài liệu|a piece of furniture with storage space|Lock the cabinet after taking the documents.|Hãy khóa tủ sau khi lấy tài liệu.|filing cabinet;storage cabinet
document|noun|tài liệu|a paper or electronic record containing information|Please read the document before lunch.|Vui lòng đọc tài liệu trước giờ ăn trưa.|official document;printed document
email|noun|thư điện tử|a message sent electronically|I received your email this morning.|Tôi đã nhận được thư điện tử của bạn sáng nay.|send an email;email address
message|noun|lời nhắn|information sent or left for someone|Can you take a message for Ms. Lee?|Bạn có thể nhận lời nhắn cho cô Lee không?|leave a message;telephone message
phone|noun|điện thoại|a device used to speak to someone far away|The phone on her desk is ringing.|Điện thoại trên bàn cô ấy đang đổ chuông.|office phone;phone number
call|verb|gọi điện|to contact someone by telephone|Please call the supplier after ten.|Vui lòng gọi điện cho nhà cung cấp sau mười giờ.|call a customer;call back
answer|verb|trả lời|to respond to a question or call|Could you answer the phone while I am away?|Bạn có thể nghe điện thoại khi tôi vắng mặt không?|answer the phone;answer a question
send|verb|gửi|to make something go to another person|Send the report to your manager today.|Hãy gửi báo cáo cho quản lý của bạn hôm nay.|send an email;send a report
receive|verb|nhận|to get something that someone sends|We receive the daily schedule by email.|Chúng tôi nhận lịch làm việc hằng ngày qua thư điện tử.|receive a message;receive a document
print|verb|in|to produce text or pictures on paper|Please print two copies of the agenda.|Vui lòng in hai bản chương trình họp.|print a document;print a copy
copy|verb|sao chép|to make another version of something|Copy this letter for the records.|Hãy sao chép lá thư này để lưu hồ sơ.|copy a file;copy a document
save|verb|lưu|to store information on a computer|Save your work before closing the program.|Hãy lưu công việc trước khi đóng chương trình.|save a file;save changes
open|verb|mở|to make something accessible|Open the attached file to see the list.|Hãy mở tệp đính kèm để xem danh sách.|open a file;open a folder
close|verb|đóng|to shut something|Close the window before turning on the air conditioner.|Hãy đóng cửa sổ trước khi bật máy điều hòa.|close a window;close a door
start|verb|bắt đầu|to begin doing something|We start work at nine on Mondays.|Chúng tôi bắt đầu làm việc lúc chín giờ vào thứ Hai.|start work;start a meeting
finish|verb|hoàn thành|to complete an activity|I need to finish this report by four.|Tôi cần hoàn thành báo cáo này trước bốn giờ.|finish a task;finish work
work|verb|làm việc|to do a job or task|She works in the sales department.|Cô ấy làm việc ở bộ phận kinh doanh.|work full time;work from home
check|verb|kiểm tra|to examine something for accuracy|Check the address before sending the letter.|Hãy kiểm tra địa chỉ trước khi gửi thư.|check details;check an address
help|verb|giúp đỡ|to make a task easier for someone|Can you help me move this desk?|Bạn có thể giúp tôi chuyển chiếc bàn này không?|help a colleague;help with a task
use|verb|sử dụng|to do something with a tool or resource|You can use the printer near reception.|Bạn có thể sử dụng máy in gần quầy lễ tân.|use a computer;use equipment
need|verb|cần|to require something|We need another box of envelopes.|Chúng tôi cần thêm một hộp phong bì.|need help;need information
bring|verb|mang đến|to take something to a person or place|Please bring your notebook to the meeting.|Vui lòng mang sổ tay đến cuộc họp.|bring a notebook;bring documents
leave|verb|rời đi|to go away from a place|I usually leave the office at six.|Tôi thường rời văn phòng lúc sáu giờ.|leave work;leave the office
arrive|verb|đến nơi|to reach a place|The cleaner arrives before the staff.|Nhân viên vệ sinh đến trước các nhân viên khác.|arrive early;arrive at work
break|noun|giờ nghỉ|a short period of rest|We have a fifteen-minute break at eleven.|Chúng tôi có giờ nghỉ mười lăm phút lúc mười một giờ.|coffee break;lunch break
lunch|noun|bữa trưa|a meal eaten around midday|The team has lunch in the cafeteria.|Nhóm ăn trưa ở căng tin.|lunch hour;packed lunch
morning|noun|buổi sáng|the early part of the day|The morning is usually our busiest time.|Buổi sáng thường là thời gian bận rộn nhất của chúng tôi.|Monday morning;morning shift
afternoon|noun|buổi chiều|the time between midday and evening|Our delivery arrives in the afternoon.|Hàng giao của chúng tôi đến vào buổi chiều.|this afternoon;afternoon meeting
today|adverb|hôm nay|on the present day|The manager is working from home today.|Hôm nay quản lý đang làm việc tại nhà.|due today;available today
tomorrow|adverb|ngày mai|on the day after today|We will install the software tomorrow.|Chúng tôi sẽ cài đặt phần mềm vào ngày mai.|tomorrow morning;tomorrow afternoon
early|adverb|sớm|before the usual or expected time|Please arrive early for the safety briefing.|Vui lòng đến sớm để nghe hướng dẫn an toàn.|arrive early;leave early
usually|adverb|thường|on most occasions|The cleaner usually arrives before eight.|Nhân viên vệ sinh thường đến trước tám giờ.|usually arrive;usually work
busy|adjective|bận rộn|having a lot of work to do|Reception is busy on Monday mornings.|Quầy lễ tân bận rộn vào sáng thứ Hai.|busy office;busy day
ready|adjective|sẵn sàng|prepared for use or action|The meeting room is ready for visitors.|Phòng họp đã sẵn sàng đón khách.|ready to use;ready for work
clean|adjective|sạch sẽ|free from dirt|Keep the shared kitchen clean.|Hãy giữ bếp dùng chung sạch sẽ.|clean desk;clean workspace
quiet|adjective|yên tĩnh|making little noise|This room is quiet enough for a phone interview.|Phòng này đủ yên tĩnh để phỏng vấn qua điện thoại.|quiet room;quiet office
daily|adjective|hằng ngày|happening every day|Please update the daily attendance list.|Vui lòng cập nhật danh sách điểm danh hằng ngày.|daily routine;daily task
weekly|adjective|hằng tuần|happening once every week|The weekly newsletter arrives on Friday.|Bản tin hằng tuần được gửi đến vào thứ Sáu.|weekly report;weekly schedule
staff|noun|đội ngũ nhân viên|the people who work for an organization|All staff must wear their badges.|Tất cả nhân viên phải đeo thẻ.|office staff;staff room
`);

pack('ef-toeic-a2-travel', 'A2', 'Dịch vụ và đi lại', 'Dịch vụ và đi lại', `
hotel|noun|khách sạn|a building where guests pay to stay|Our hotel is near the station.|Khách sạn của chúng tôi ở gần nhà ga.|hotel room;hotel guest
room|noun|phòng|a space in a building enclosed by walls|Your room is on the third floor.|Phòng của quý khách nằm ở tầng ba.|single room;double room
guest|noun|khách lưu trú|a person staying at a hotel|Each guest receives a breakfast voucher.|Mỗi khách lưu trú nhận được một phiếu ăn sáng.|hotel guest;guest services
reception|noun|quầy lễ tân|the place where visitors are welcomed|Leave your key at reception.|Hãy để chìa khóa tại quầy lễ tân.|hotel reception;reception desk
key|noun|chìa khóa|a small object used to open a lock|I left my room key upstairs.|Tôi đã để chìa khóa phòng ở trên tầng.|room key;spare key
floor|noun|tầng lầu|one level of a building|The restaurant is on the ground floor.|Nhà hàng nằm ở tầng trệt.|ground floor;top floor
lift|noun|thang máy|a machine that carries people between floors|Take the lift to the conference room.|Hãy đi thang máy đến phòng hội nghị.|passenger lift;lift door
stairs|noun|cầu thang|a series of steps between levels|Use the stairs during a fire alarm.|Hãy dùng cầu thang khi có báo động cháy.|take the stairs;flight of stairs
entrance|noun|lối vào|a place where people enter|The main entrance faces the park.|Lối vào chính hướng ra công viên.|main entrance;entrance hall
exit|noun|lối ra|a way out of a building or area|Please keep the emergency exit clear.|Vui lòng giữ lối thoát hiểm thông thoáng.|emergency exit;exit sign
airport|noun|sân bay|a place where aircraft arrive and leave|The airport bus stops outside the hotel.|Xe buýt sân bay dừng bên ngoài khách sạn.|airport terminal;international airport
flight|noun|chuyến bay|a journey made by aircraft|Our flight leaves at seven tonight.|Chuyến bay của chúng tôi khởi hành lúc bảy giờ tối nay.|direct flight;return flight
plane|noun|máy bay|a vehicle that flies through the air|The plane has already landed.|Máy bay đã hạ cánh.|board a plane;passenger plane
ticket|noun|vé|a document giving permission to travel or enter|Show your ticket to the driver.|Hãy đưa vé cho tài xế xem.|train ticket;return ticket
passport|noun|hộ chiếu|an official document used for international travel|Keep your passport in a safe place.|Hãy giữ hộ chiếu ở nơi an toàn.|valid passport;passport number
luggage|noun|hành lý|bags and cases taken on a journey|You can leave your luggage here until noon.|Quý khách có thể để hành lý ở đây đến trưa.|hand luggage;luggage storage
bag|noun|túi xách|a container used to carry things|Please put your bag under the seat.|Vui lòng đặt túi dưới ghế.|travel bag;shoulder bag
station|noun|nhà ga|a place where trains stop|Meet me outside the station at nine.|Hãy gặp tôi bên ngoài nhà ga lúc chín giờ.|train station;station entrance
platform|noun|sân ga|the area beside a railway track for passengers|The train leaves from platform two.|Tàu khởi hành từ sân ga số hai.|station platform;platform number
train|noun|tàu hỏa|connected vehicles that move along rails|The next train arrives in ten minutes.|Chuyến tàu tiếp theo đến sau mười phút.|express train;train service
bus|noun|xe buýt|a large road vehicle carrying passengers|This bus goes directly to the city center.|Xe buýt này đi thẳng đến trung tâm thành phố.|local bus;bus stop
taxi|noun|xe taxi|a car with a driver that passengers pay to use|Reception can book a taxi for you.|Lễ tân có thể đặt taxi cho quý khách.|taxi fare;taxi driver
driver|noun|tài xế|a person who drives a vehicle|The driver will wait beside the entrance.|Tài xế sẽ đợi cạnh lối vào.|taxi driver;bus driver
map|noun|bản đồ|a drawing that shows locations|This map shows all the local bus routes.|Bản đồ này thể hiện tất cả các tuyến xe buýt địa phương.|city map;street map
street|noun|đường phố|a road in a town with buildings beside it|The café is across the street.|Quán cà phê ở bên kia đường.|main street;street corner
address|noun|địa chỉ|details identifying where a place is|Write the hotel address on this card.|Hãy viết địa chỉ khách sạn lên thẻ này.|hotel address;street address
trip|noun|chuyến đi|a journey to a place and back|The business trip will last three days.|Chuyến công tác sẽ kéo dài ba ngày.|business trip;day trip
journey|noun|hành trình|the act of traveling from one place to another|The train journey takes two hours.|Hành trình bằng tàu mất hai giờ.|long journey;return journey
travel|verb|đi lại|to go from one place to another|She travels by train for work.|Cô ấy đi tàu khi đi công tác.|travel abroad;travel by train
book|verb|đặt trước|to arrange and reserve a service|We booked a room for two nights.|Chúng tôi đã đặt phòng trong hai đêm.|book a room;book a flight
stay|verb|lưu trú|to live somewhere for a short time|They will stay at our hotel until Friday.|Họ sẽ lưu trú tại khách sạn của chúng tôi đến thứ Sáu.|stay overnight;stay at a hotel
visit|verb|đến thăm|to go to a place for a limited time|The sales team will visit our branch tomorrow.|Nhóm kinh doanh sẽ đến thăm chi nhánh của chúng tôi vào ngày mai.|visit a branch;visit a client
wait|verb|chờ|to remain until something happens|Please wait in the lobby for your guide.|Vui lòng chờ hướng dẫn viên tại sảnh.|wait in line;wait for a bus
depart|verb|khởi hành|to leave a place to begin a journey|The coach departs from the hotel at eight.|Xe khách khởi hành từ khách sạn lúc tám giờ.|depart on time;depart from a station
land|verb|hạ cánh|to arrive on the ground after flying|The plane will land in twenty minutes.|Máy bay sẽ hạ cánh sau hai mươi phút.|land safely;land at an airport
carry|verb|mang theo|to hold something while moving|Can I carry this small bag onto the plane?|Tôi có thể mang chiếc túi nhỏ này lên máy bay không?|carry luggage;carry a bag
show|verb|cho xem|to let someone see something|Please show your passport at the counter.|Vui lòng cho nhân viên tại quầy xem hộ chiếu.|show identification;show a ticket
ask|verb|hỏi|to request information|Ask the receptionist for a city map.|Hãy hỏi lễ tân để xin bản đồ thành phố.|ask for directions;ask a question
follow|verb|đi theo|to move along a route or behind someone|Follow the signs to the baggage area.|Hãy đi theo biển chỉ dẫn đến khu nhận hành lý.|follow signs;follow a route
turn|verb|rẽ|to change direction|Turn left after the bank.|Hãy rẽ trái sau ngân hàng.|turn left;turn right
nearby|adjective|ở gần|not far from a place|The receptionist recommended a nearby pharmacy.|Nhân viên lễ tân đã giới thiệu một hiệu thuốc ở gần.|nearby restaurant;nearby station
upstairs|adverb|ở trên tầng|on or to a higher floor|The breakfast room is upstairs.|Phòng ăn sáng ở trên tầng.|go upstairs;wait upstairs
downstairs|adverb|ở dưới tầng|on or to a lower floor|You can collect your bags downstairs.|Quý khách có thể lấy hành lý ở dưới tầng.|go downstairs;wait downstairs
available|adjective|còn trống hoặc có thể sử dụng|ready to be used or obtained|A double room is available tonight.|Tối nay còn một phòng đôi trống.|available room;available seat
full|adjective|hết chỗ|having no space left|The afternoon flight is full.|Chuyến bay chiều đã hết chỗ.|fully booked;full flight
double|adjective|dành cho hai người|intended for two people|We booked a double room for two nights.|Chúng tôi đã đặt một phòng đôi trong hai đêm.|double room;double bed
local|adjective|thuộc địa phương|relating to a particular nearby area|The guide recommended a local restaurant.|Hướng dẫn viên đã gợi ý một nhà hàng địa phương.|local restaurant;local transport
safe|adjective|an toàn|protected from danger|The hotel provides safe parking for bicycles.|Khách sạn cung cấp chỗ đỗ xe đạp an toàn.|safe journey;safe place
comfortable|adjective|thoải mái|making you feel relaxed and physically at ease|The seats on this train are comfortable.|Ghế trên chuyến tàu này rất thoải mái.|comfortable seat;comfortable room
helpful|adjective|sẵn lòng giúp đỡ|willing to give useful help|The helpful receptionist explained the bus route.|Nhân viên lễ tân nhiệt tình đã giải thích tuyến xe buýt.|helpful staff;helpful advice
`);

pack('ef-toeic-a2-shopping', 'A2', 'Mua sắm và thanh toán', 'Mua sắm và giao dịch', `
shop|noun|cửa hàng|a place where goods are sold|The shop closes at six on Sundays.|Cửa hàng đóng cửa lúc sáu giờ vào Chủ nhật.|gift shop;shop assistant
store|noun|cửa hàng bán lẻ|a place where people buy goods|This store sells office furniture.|Cửa hàng này bán đồ nội thất văn phòng.|department store;retail store
customer|noun|khách hàng|a person who buys goods or services|A customer is waiting at the counter.|Một khách hàng đang đợi tại quầy.|regular customer;customer service
cashier|noun|nhân viên thu ngân|a person who takes payments in a shop|The cashier gave me the correct change.|Nhân viên thu ngân đã trả lại đúng tiền thừa cho tôi.|cashier desk;friendly cashier
counter|noun|quầy|a surface where customers are served|Please pay at the counter near the exit.|Vui lòng thanh toán tại quầy gần lối ra.|sales counter;service counter
price|noun|giá|the amount of money needed to buy something|The price includes delivery.|Giá đã bao gồm phí giao hàng.|sale price;price tag
cost|noun|chi phí|the amount paid or needed for something|What is the total cost of these items?|Tổng chi phí của những món hàng này là bao nhiêu?|total cost;delivery cost
money|noun|tiền|what people use to buy things|Keep your money in a secure bag.|Hãy giữ tiền trong một chiếc túi an toàn.|save money;spend money
cash|noun|tiền mặt|money in the form of notes or coins|This small shop accepts cash only.|Cửa hàng nhỏ này chỉ nhận tiền mặt.|pay cash;cash payment
coin|noun|đồng xu|a small round piece of metal money|The machine accepts one-dollar coins.|Máy chấp nhận đồng xu một đô la.|small coin;insert a coin
change|noun|tiền thừa|money returned when a payment exceeds the price|Here is your receipt and change.|Đây là biên lai và tiền thừa của quý khách.|correct change;small change
card|noun|thẻ thanh toán|a card used to pay for goods or services|Can I pay by card here?|Tôi có thể thanh toán bằng thẻ ở đây không?|credit card;debit card
receipt|noun|biên lai|a record showing that money was paid|Keep the receipt in case you return the shirt.|Hãy giữ biên lai phòng khi bạn trả lại chiếc áo.|sales receipt;printed receipt
bill|noun|hóa đơn thanh toán|a statement of money owed|Could we have the bill, please?|Cho chúng tôi xin hóa đơn thanh toán.|restaurant bill;pay a bill
item|noun|món hàng|one thing in a group or list|This item is available in three colors.|Món hàng này có ba màu.|sale item;individual item
product|noun|sản phẩm|something made to be sold|The new product comes with a one-year guarantee.|Sản phẩm mới được bảo hành một năm.|new product;product label
size|noun|kích cỡ|how big or small something is|Do you have this jacket in a larger size?|Cửa hàng có chiếc áo khoác này cỡ lớn hơn không?|shoe size;standard size
color|noun|màu sắc|the appearance of something such as red or blue|Which color would you prefer?|Quý khách thích màu nào hơn?|bright color;available colors
shirt|noun|áo sơ mi|a piece of clothing worn on the upper body|This cotton shirt is easy to wash.|Chiếc áo sơ mi cotton này dễ giặt.|cotton shirt;long-sleeved shirt
jacket|noun|áo khoác|a short coat for the upper body|The jacket is on sale this week.|Chiếc áo khoác đang được giảm giá tuần này.|winter jacket;leather jacket
shoe|noun|giày|a covering worn on the foot|The shop sells shoes for office workers.|Cửa hàng bán giày dành cho nhân viên văn phòng.|leather shoe;shoe shop
box|noun|hộp|a container with a flat base and sides|Would you like a box for the gift?|Quý khách có muốn hộp đựng quà không?|gift box;cardboard box
package|noun|gói hàng|an item wrapped for delivery or sale|Your package is ready for collection.|Gói hàng của quý khách đã sẵn sàng để nhận.|sealed package;small package
gift|noun|quà tặng|something given to another person|We bought a gift for our retiring colleague.|Chúng tôi đã mua quà cho đồng nghiệp sắp nghỉ hưu.|birthday gift;gift card
sale|noun|đợt giảm giá|a period when goods are sold at lower prices|The winter sale starts tomorrow.|Đợt giảm giá mùa đông bắt đầu vào ngày mai.|summer sale;clearance sale
discount|noun|khoản giảm giá|a reduction in the usual price|Students receive a ten-percent discount.|Sinh viên được giảm giá mười phần trăm.|student discount;special discount
list|noun|danh sách|a set of items written one after another|I checked the shopping list before leaving.|Tôi đã kiểm tra danh sách mua sắm trước khi ra ngoài.|shopping list;price list
basket|noun|giỏ mua hàng|a container for carrying shopping|Please leave empty baskets by the door.|Vui lòng để giỏ trống cạnh cửa.|shopping basket;empty basket
market|noun|chợ|a place where people buy and sell goods|The market sells fresh fruit every morning.|Chợ bán trái cây tươi mỗi sáng.|street market;local market
buy|verb|mua|to get something by paying money|We need to buy paper for the office.|Chúng tôi cần mua giấy cho văn phòng.|buy online;buy in bulk
sell|verb|bán|to give something in exchange for money|This shop sells replacement batteries.|Cửa hàng này bán pin thay thế.|sell goods;sell online
pay|verb|thanh toán|to give money for goods or services|You can pay at either counter.|Quý khách có thể thanh toán tại một trong hai quầy.|pay by card;pay in cash
spend|verb|chi tiêu|to use money to buy something|We spent less than expected on supplies.|Chúng tôi đã chi ít hơn dự kiến cho vật tư.|spend money;spend on supplies
choose|verb|chọn|to decide which thing you want|Choose a delivery date before paying.|Hãy chọn ngày giao hàng trước khi thanh toán.|choose a color;choose a size
try|verb|thử|to test something to see if it is suitable|Can I try these shoes before buying them?|Tôi có thể thử đôi giày này trước khi mua không?|try on clothes;try a product
wear|verb|mặc hoặc đeo|to have clothing or accessories on your body|Staff wear blue shirts in this store.|Nhân viên mặc áo sơ mi xanh tại cửa hàng này.|wear a uniform;wear shoes
return|verb|trả lại hàng|to take a purchased item back to the seller|You can return unused items within seven days.|Quý khách có thể trả lại hàng chưa sử dụng trong vòng bảy ngày.|return an item;return goods
exchange|verb|đổi hàng|to replace a purchased item with another one|May I exchange this shirt for a smaller size?|Tôi có thể đổi chiếc áo này sang cỡ nhỏ hơn không?|exchange an item;exchange a gift
keep|verb|giữ lại|to continue to have something|Please keep the original packaging.|Vui lòng giữ lại bao bì ban đầu.|keep a receipt;keep the packaging
wrap|verb|gói|to cover something with paper or other material|Could you wrap this as a gift?|Bạn có thể gói món này làm quà không?|wrap a gift;wrap in paper
order|verb|đặt mua|to request goods for purchase|You can order the desk through our website.|Quý khách có thể đặt mua bàn qua trang web của chúng tôi.|order online;order supplies
collect|verb|đến nhận|to go somewhere and take something away|You can collect your order after three.|Quý khách có thể đến nhận đơn hàng sau ba giờ.|collect an order;collect a purchase
cheap|adjective|rẻ|costing little money|These folders are cheap but strong.|Những bìa hồ sơ này rẻ nhưng bền.|cheap price;cheap alternative
expensive|adjective|đắt|costing a lot of money|The leather version is more expensive.|Phiên bản bằng da đắt hơn.|expensive item;expensive purchase
free|adjective|miễn phí|costing no money|Delivery is free for orders over fifty dollars.|Giao hàng miễn phí với đơn trên năm mươi đô la.|free delivery;free sample
new|adjective|mới|recently made or obtained|Our new range arrives next week.|Dòng sản phẩm mới của chúng tôi sẽ có vào tuần tới.|new product;new collection
small|adjective|nhỏ|not large in size|A small bag is enough for these items.|Một chiếc túi nhỏ là đủ cho những món hàng này.|small size;small package
large|adjective|lớn|big in size|We need a large box for the printer.|Chúng tôi cần một chiếc hộp lớn để đựng máy in.|large size;large box
total|adjective|tổng cộng|including everything added together|The total amount is shown on the screen.|Tổng số tiền được hiển thị trên màn hình.|total amount;total price
carefully|adverb|cẩn thận|with attention to avoid mistakes or damage|Please check the receipt carefully before leaving.|Vui lòng kiểm tra biên lai cẩn thận trước khi rời đi.|check carefully;choose carefully
`);

pack('ef-toeic-b1-recruitment', 'B1', 'Tuyển dụng và đội ngũ', 'Tuyển dụng và làm việc nhóm', `
applicant|noun|ứng viên nộp đơn|a person who applies for a job|Each applicant must submit a short cover letter.|Mỗi ứng viên phải nộp một thư ứng tuyển ngắn.|job applicant;successful applicant
candidate|noun|ứng viên được cân nhắc|a person being considered for a position|We invited three candidates to a second interview.|Chúng tôi đã mời ba ứng viên tham gia vòng phỏng vấn thứ hai.|suitable candidate;preferred candidate
vacancy|noun|vị trí còn trống|a job that is available|The company has a vacancy in customer support.|Công ty có một vị trí trống ở bộ phận hỗ trợ khách hàng.|job vacancy;fill a vacancy
position|noun|vị trí công việc|a particular job in an organization|This position involves occasional weekend work.|Vị trí này đôi khi yêu cầu làm việc cuối tuần.|full-time position;senior position
application|noun|đơn ứng tuyển|a formal request to be considered for a job|Your application must reach us by Friday.|Đơn ứng tuyển của bạn phải đến chỗ chúng tôi trước thứ Sáu.|job application;application form
background|noun|quá trình học tập và làm việc|a person's past education and work experience|Her background in retail makes her suitable for the role.|Kinh nghiệm làm việc trước đây trong ngành bán lẻ giúp cô ấy phù hợp với vị trí này.|professional background;educational background
qualification|noun|bằng cấp hoặc năng lực chuyên môn|a skill or certificate needed for a job|A teaching qualification is required for this role.|Vị trí này yêu cầu bằng cấp giảng dạy.|professional qualification;relevant qualification
experience|noun|kinh nghiệm|knowledge gained by doing something|She has five years of experience in retail.|Cô ấy có năm năm kinh nghiệm trong ngành bán lẻ.|work experience;previous experience
skill|noun|kỹ năng|an ability to do something well|The course develops practical communication skills.|Khóa học phát triển các kỹ năng giao tiếp thực tế.|communication skill;technical skill
interview|noun|buổi phỏng vấn|a formal conversation to assess a job candidate|The interview will take place by video call.|Buổi phỏng vấn sẽ diễn ra qua cuộc gọi video.|job interview;interview panel
reference|noun|người cung cấp nhận xét về ứng viên|a person who can describe a candidate's suitability|Please provide two references from previous employers.|Vui lòng cung cấp hai người tham chiếu từ các nơi làm việc trước.|professional reference;contact a reference
employer|noun|người hoặc tổ chức sử dụng lao động|a person or organization that pays people to work|Your employer will provide safety equipment.|Đơn vị sử dụng lao động sẽ cung cấp thiết bị bảo hộ.|current employer;prospective employer
employee|noun|nhân viên|a person paid to work for an organization|Each employee receives an identification badge.|Mỗi nhân viên nhận được một thẻ nhận diện.|new employee;permanent employee
colleague|noun|đồng nghiệp|a person you work with|A colleague will show you how the system works.|Một đồng nghiệp sẽ chỉ cho bạn cách hệ thống hoạt động.|close colleague;former colleague
supervisor|noun|người giám sát|a person who oversees other people's work|Ask your supervisor before changing shifts.|Hãy hỏi người giám sát trước khi đổi ca.|shift supervisor;immediate supervisor
department|noun|phòng ban|a division of an organization|The finance department is on the second floor.|Phòng tài chính nằm ở tầng hai.|sales department;department head
teamwork|noun|sự hợp tác trong nhóm|people working together effectively|Good teamwork helped us complete the move on time.|Sự hợp tác tốt trong nhóm đã giúp chúng tôi hoàn thành việc chuyển địa điểm đúng hạn.|effective teamwork;encourage teamwork
role|noun|vai trò|the function or duties of a person|Her role includes training new assistants.|Vai trò của cô ấy bao gồm đào tạo trợ lý mới.|leadership role;key role
responsibility|noun|trách nhiệm|a duty that someone is expected to carry out|Checking stock is part of your responsibility.|Kiểm tra hàng tồn là một phần trách nhiệm của bạn.|take responsibility;main responsibility
salary|noun|lương cố định|a regular fixed payment for work|The salary is paid on the last working day.|Lương được trả vào ngày làm việc cuối cùng.|annual salary;starting salary
wage|noun|tiền công|payment usually calculated by hours worked|The hourly wage increases after training.|Tiền công theo giờ tăng sau khi hoàn thành đào tạo.|hourly wage;minimum wage
benefit|noun|phúc lợi|an advantage provided in addition to pay|The benefits include health insurance and paid leave.|Phúc lợi bao gồm bảo hiểm y tế và nghỉ phép có lương.|employee benefit;benefits package
training|noun|đào tạo|organized learning for a job or skill|All new staff attend safety training.|Tất cả nhân viên mới tham gia đào tạo an toàn.|staff training;training session
orientation|noun|buổi hướng dẫn hội nhập|an introduction to a new job or organization|Orientation begins in the main meeting room.|Buổi hướng dẫn hội nhập bắt đầu tại phòng họp chính.|employee orientation;orientation program
promotion|noun|sự thăng chức|a move to a higher position at work|Her promotion reflects years of excellent service.|Việc thăng chức của cô ấy ghi nhận nhiều năm làm việc xuất sắc.|earn a promotion;promotion opportunity
performance|noun|kết quả làm việc|how well someone does their work|We discuss employee performance every six months.|Chúng tôi trao đổi về kết quả làm việc của nhân viên mỗi sáu tháng.|job performance;performance review
feedback|noun|ý kiến phản hồi|information that helps someone improve|Your supervisor will give feedback after the trial shift.|Người giám sát sẽ đưa ra nhận xét sau ca làm thử.|constructive feedback;receive feedback
probation|noun|thời gian thử việc|a period when a new employee's suitability is assessed|The probation period lasts three months.|Thời gian thử việc kéo dài ba tháng.|probation period;complete probation
shift|noun|ca làm việc|a scheduled period of work|I can cover the evening shift on Thursday.|Tôi có thể làm thay ca tối vào thứ Năm.|night shift;change shifts
leave|noun|nghỉ phép|authorized time away from work|Please request annual leave two weeks in advance.|Vui lòng xin nghỉ phép năm trước hai tuần.|annual leave;paid leave
recruit|verb|tuyển dụng|to find and employ new workers|We plan to recruit two technicians this month.|Chúng tôi dự định tuyển hai kỹ thuật viên trong tháng này.|recruit staff;recruit locally
apply|verb|ứng tuyển|to formally ask to be considered for a job|You can apply for the position on our website.|Bạn có thể ứng tuyển vị trí này trên trang web của chúng tôi.|apply for a job;apply online
hire|verb|thuê nhân sự|to give someone a paid job|The store will hire extra staff for December.|Cửa hàng sẽ thuê thêm nhân viên cho tháng Mười hai.|hire an assistant;hire new staff
train|verb|đào tạo|to teach someone skills needed for work|A senior technician will train the new employees.|Một kỹ thuật viên cấp cao sẽ đào tạo nhân viên mới.|train employees;train a team
introduce|verb|giới thiệu|to tell people who someone is|Let me introduce our new account manager.|Để tôi giới thiệu quản lý khách hàng mới của chúng ta.|introduce a colleague;introduce yourself
join|verb|gia nhập|to become a member of a group|She will join the design team next Monday.|Cô ấy sẽ gia nhập nhóm thiết kế vào thứ Hai tới.|join a team;join a company
support|verb|hỗ trợ|to help someone do their work|Experienced staff support trainees during busy periods.|Nhân viên có kinh nghiệm hỗ trợ người học việc trong những lúc đông khách.|support colleagues;support a team
manage|verb|quản lý|to organize and control work or people|He manages a team of six sales representatives.|Anh ấy quản lý một nhóm gồm sáu nhân viên kinh doanh.|manage staff;manage a team
assign|verb|phân công|to give someone a particular task|The supervisor will assign tasks after the briefing.|Người giám sát sẽ phân công nhiệm vụ sau buổi phổ biến.|assign a task;assign responsibility
assist|verb|hỗ trợ thực hiện|to help someone with an activity|The trainee will assist the chef with lunch preparation.|Người học việc sẽ hỗ trợ đầu bếp chuẩn bị bữa trưa.|assist customers;assist with training
improve|verb|cải thiện|to make something better|Regular practice will improve your presentation skills.|Luyện tập thường xuyên sẽ cải thiện kỹ năng thuyết trình của bạn.|improve skills;improve performance
evaluate|verb|đánh giá|to judge quality or suitability|We evaluate applicants using the same criteria.|Chúng tôi đánh giá ứng viên theo cùng các tiêu chí.|evaluate candidates;evaluate performance
recommend|verb|đề xuất|to say that someone or something is suitable|Her manager recommended her for the training course.|Quản lý đã đề xuất cô ấy tham gia khóa đào tạo.|recommend a candidate;highly recommend
resign|verb|từ chức hoặc xin nghỉ việc|to formally leave a job|He resigned to start his own business.|Anh ấy đã xin nghỉ việc để mở doanh nghiệp riêng.|resign from a position;resign voluntarily
retire|verb|nghỉ hưu|to stop working because of age or choice|Our director will retire at the end of June.|Giám đốc của chúng tôi sẽ nghỉ hưu vào cuối tháng Sáu.|retire early;retire from work
qualified|adjective|đủ trình độ|having the skills or certificates needed|We are looking for a qualified electrician.|Chúng tôi đang tìm một thợ điện đủ trình độ.|qualified applicant;fully qualified
reliable|adjective|đáng tin cậy|able to be trusted to do what is expected|We need a reliable person for the opening shift.|Chúng tôi cần một người đáng tin cậy cho ca mở cửa.|reliable employee;reliable worker
experienced|adjective|có kinh nghiệm|having knowledge gained through practice|An experienced trainer will lead the workshop.|Một giảng viên có kinh nghiệm sẽ hướng dẫn buổi tập huấn.|experienced manager;highly experienced
permanent|adjective|lâu dài|intended to continue without a fixed end|The temporary role may become a permanent position.|Công việc tạm thời có thể trở thành một vị trí lâu dài.|permanent employee;permanent contract
temporary|adjective|tạm thời|lasting for a limited time|We hired temporary workers during the busy season.|Chúng tôi đã thuê lao động tạm thời trong mùa cao điểm.|temporary staff;temporary position
`);

pack('ef-toeic-b1-projects', 'B1', 'Cuộc họp và dự án', 'Cuộc họp và quản lý dự án', `
meeting|noun|cuộc họp|an occasion when people gather to discuss something|The meeting starts as soon as the client arrives.|Cuộc họp bắt đầu ngay khi khách hàng đến.|team meeting;attend a meeting
agenda|noun|chương trình họp|a list of topics to discuss at a meeting|Please add the delivery issue to the agenda.|Vui lòng thêm vấn đề giao hàng vào chương trình họp.|meeting agenda;set the agenda
summary|noun|bản tóm tắt|a short account of the main points|The summary lists the decisions made at the meeting.|Bản tóm tắt liệt kê những quyết định được đưa ra tại cuộc họp.|meeting summary;brief summary
participant|noun|người tham gia|a person taking part in an activity|Each participant will receive a workshop handout.|Mỗi người tham gia sẽ nhận được tài liệu tập huấn.|meeting participant;registered participant
presentation|noun|bài thuyết trình|a talk that explains information to an audience|Her presentation explains the new booking process.|Bài thuyết trình của cô ấy giải thích quy trình đặt chỗ mới.|give a presentation;slide presentation
discussion|noun|cuộc thảo luận|an exchange of ideas about a topic|The discussion focused on customer complaints.|Cuộc thảo luận tập trung vào các khiếu nại của khách hàng.|group discussion;open discussion
proposal|noun|đề xuất|a suggested plan for people to consider|The team approved our proposal for a new website.|Nhóm đã chấp thuận đề xuất làm trang web mới của chúng tôi.|project proposal;submit a proposal
project|noun|dự án|a planned piece of work with a specific aim|The renovation project should finish in August.|Dự án cải tạo dự kiến hoàn thành vào tháng Tám.|major project;project manager
task|noun|nhiệm vụ|a piece of work that must be done|Each task has a clear owner and deadline.|Mỗi nhiệm vụ đều có người phụ trách và thời hạn rõ ràng.|complete a task;urgent task
deadline|noun|hạn chót|the latest time for completing something|The deadline for comments is Wednesday noon.|Hạn chót để gửi ý kiến là trưa thứ Tư.|meet a deadline;extend a deadline
schedule|noun|lịch trình|a plan of activities and their times|The updated schedule includes an extra testing day.|Lịch trình cập nhật có thêm một ngày thử nghiệm.|project schedule;revised schedule
timeline|noun|tiến trình theo thời gian|a plan showing when project stages happen|The timeline allows two weeks for customer feedback.|Tiến trình dành hai tuần để lấy ý kiến khách hàng.|project timeline;realistic timeline
milestone|noun|mốc quan trọng|an important stage in a project|Completing the prototype is our next milestone.|Hoàn thành mẫu thử là mốc quan trọng tiếp theo của chúng tôi.|project milestone;reach a milestone
progress|noun|tiến độ|movement toward completing a goal|Please report any progress at tomorrow's meeting.|Vui lòng báo cáo mọi tiến triển tại cuộc họp ngày mai.|make progress;progress report
update|noun|thông tin cập nhật|new information about a situation|We need an update on the repair work.|Chúng tôi cần thông tin cập nhật về việc sửa chữa.|status update;regular update
issue|noun|vấn đề cần xử lý|a problem or subject that needs attention|The main issue is a shortage of materials.|Vấn đề chính là thiếu nguyên vật liệu.|resolve an issue;technical issue
solution|noun|giải pháp|a way to solve a problem|The engineer suggested a low-cost solution.|Kỹ sư đã đề xuất một giải pháp ít tốn kém.|practical solution;find a solution
decision|noun|quyết định|a choice made after consideration|We need a decision before ordering the equipment.|Chúng tôi cần có quyết định trước khi đặt mua thiết bị.|make a decision;final decision
goal|noun|mục tiêu|something that someone wants to achieve|Our goal is to reduce customer waiting time.|Mục tiêu của chúng tôi là giảm thời gian chờ của khách hàng.|set a goal;achieve a goal
priority|noun|việc ưu tiên|something considered more important than other things|Fixing the payment system is our first priority.|Sửa hệ thống thanh toán là việc ưu tiên hàng đầu của chúng tôi.|top priority;set priorities
resource|noun|nguồn lực|something available to help complete work|The team lacks the resources to run two projects.|Nhóm thiếu nguồn lực để thực hiện hai dự án.|available resource;allocate resources
budget|noun|ngân sách|a planned amount of money for a purpose|The project must stay within its budget.|Dự án phải nằm trong phạm vi ngân sách.|project budget;limited budget
plan|noun|kế hoạch|an arrangement for achieving something|The plan includes training for every branch.|Kế hoạch bao gồm đào tạo cho mọi chi nhánh.|action plan;detailed plan
stage|noun|giai đoạn|one part of a process|Testing begins at the final stage of development.|Việc thử nghiệm bắt đầu ở giai đoạn phát triển cuối cùng.|early stage;final stage
review|noun|đợt rà soát|an examination to assess something|The design review identified two safety issues.|Đợt rà soát thiết kế đã xác định hai vấn đề an toàn.|project review;design review
discuss|verb|thảo luận|to talk about something to exchange ideas|We will discuss the revised estimate tomorrow.|Chúng tôi sẽ thảo luận bản dự toán điều chỉnh vào ngày mai.|discuss a proposal;discuss details
explain|verb|giải thích|to make something clear|Could you explain how the new process works?|Bạn có thể giải thích quy trình mới hoạt động thế nào không?|explain a process;explain clearly
suggest|verb|gợi ý|to offer an idea for consideration|She suggested moving the workshop to Friday.|Cô ấy gợi ý chuyển buổi tập huấn sang thứ Sáu.|suggest a solution;suggest a change
agree|verb|đồng ý|to share an opinion or accept a proposal|We agreed to review the figures next week.|Chúng tôi đã đồng ý rà soát số liệu vào tuần tới.|agree on a plan;agree to a proposal
confirm|verb|xác nhận|to state that an arrangement is definite|Please confirm your attendance by email.|Vui lòng xác nhận việc tham dự qua thư điện tử.|confirm attendance;confirm a date
cancel|verb|hủy|to decide that a planned event will not happen|We canceled the outdoor demonstration because of rain.|Chúng tôi đã hủy buổi trình diễn ngoài trời vì trời mưa.|cancel a meeting;cancel an event
postpone|verb|hoãn|to move an event to a later time|The client asked us to postpone the launch.|Khách hàng đã yêu cầu chúng tôi hoãn việc ra mắt.|postpone a meeting;postpone a decision
attend|verb|tham dự|to be present at an event|All team leaders should attend the briefing.|Tất cả trưởng nhóm nên tham dự buổi phổ biến.|attend a meeting;attend a workshop
present|verb|trình bày|to give information to an audience|The architect will present the revised drawings.|Kiến trúc sư sẽ trình bày các bản vẽ đã điều chỉnh.|present findings;present a proposal
prepare|verb|chuẩn bị|to make something ready|Prepare a short summary for the client.|Hãy chuẩn bị một bản tóm tắt ngắn cho khách hàng.|prepare a report;prepare a presentation
organize|verb|tổ chức|to arrange an activity or event|Our assistant is organizing the annual workshop.|Trợ lý của chúng tôi đang tổ chức buổi tập huấn hằng năm.|organize a meeting;organize an event
coordinate|verb|phối hợp|to arrange people or activities so they work together|She coordinates the work of three design teams.|Cô ấy phối hợp công việc của ba nhóm thiết kế.|coordinate activities;coordinate a project
complete|verb|hoàn tất|to finish all parts of something|We completed the survey ahead of schedule.|Chúng tôi đã hoàn tất khảo sát sớm hơn lịch trình.|complete a project;complete a task
monitor|verb|theo dõi|to regularly check progress or conditions|The project manager monitors costs every week.|Quản lý dự án theo dõi chi phí mỗi tuần.|monitor progress;monitor costs
revise|verb|chỉnh sửa|to change something to improve it|Please revise the proposal using the client's comments.|Vui lòng chỉnh sửa đề xuất dựa trên ý kiến của khách hàng.|revise a plan;revise a document
approve|verb|phê duyệt|to officially accept something|The director must approve the final design.|Giám đốc phải phê duyệt thiết kế cuối cùng.|approve a proposal;approve a budget
solve|verb|giải quyết|to find an answer to a problem|The technician solved the connection problem remotely.|Kỹ thuật viên đã giải quyết sự cố kết nối từ xa.|solve a problem;solve an issue
achieve|verb|đạt được|to successfully reach a goal|The team achieved its target a month early.|Nhóm đã đạt mục tiêu sớm một tháng.|achieve a goal;achieve a target
urgent|adjective|khẩn cấp|needing immediate attention|Please contact me if an urgent issue arises.|Vui lòng liên hệ tôi nếu phát sinh vấn đề khẩn cấp.|urgent request;urgent matter
clear|adjective|rõ ràng|easy to understand|The instructions must be clear to all participants.|Hướng dẫn phải rõ ràng với tất cả người tham gia.|clear instructions;clear objective
effective|adjective|hiệu quả|producing the intended result|A short daily briefing is an effective way to share updates.|Một buổi phổ biến ngắn mỗi ngày là cách hiệu quả để chia sẻ cập nhật.|effective communication;effective solution
flexible|adjective|linh hoạt|able to change to suit a situation|The schedule is flexible until the venue is confirmed.|Lịch trình có thể điều chỉnh cho đến khi địa điểm được xác nhận.|flexible schedule;flexible approach
final|adjective|cuối cùng|coming last after other versions or stages|Send the final version to everyone on the team.|Hãy gửi phiên bản cuối cùng cho tất cả thành viên trong nhóm.|final version;final decision
briefly|adverb|ngắn gọn|using only a short time or few words|Please briefly explain the reason for the delay.|Vui lòng giải thích ngắn gọn lý do chậm trễ.|explain briefly;speak briefly
successfully|adverb|thành công|in a way that achieves the intended aim|The team successfully completed the first test.|Nhóm đã hoàn thành thành công lần thử nghiệm đầu tiên.|complete successfully;implement successfully
`);

pack('ef-toeic-b1-logistics', 'B1', 'Đơn hàng và vận chuyển', 'Đơn hàng và hậu cần', `
order|noun|đơn đặt hàng|a request to buy specific goods|Your order contains twelve replacement filters.|Đơn đặt hàng của quý khách gồm mười hai bộ lọc thay thế.|purchase order;customer order
supplier|noun|nhà cung cấp|a business that provides goods or materials|Our supplier can deliver the parts tomorrow.|Nhà cung cấp của chúng tôi có thể giao linh kiện vào ngày mai.|local supplier;reliable supplier
manufacturer|noun|nhà sản xuất|a company that makes goods|Contact the manufacturer for replacement instructions.|Hãy liên hệ nhà sản xuất để biết hướng dẫn thay thế.|equipment manufacturer;leading manufacturer
warehouse|noun|kho hàng|a large building for storing goods|The goods are ready at our central warehouse.|Hàng đã sẵn sàng tại kho trung tâm của chúng tôi.|warehouse space;warehouse staff
inventory|noun|hàng tồn kho|goods held by a business for sale or use|We check inventory at the end of each month.|Chúng tôi kiểm tra hàng tồn kho vào cuối mỗi tháng.|inventory level;manage inventory
stock|noun|lượng hàng sẵn có|goods available for sale or use|The blue model is currently out of stock.|Mẫu màu xanh hiện đã hết hàng.|in stock;stock level
shipment|noun|lô hàng vận chuyển|a quantity of goods sent together|The shipment includes five boxes of spare parts.|Lô hàng gồm năm hộp phụ tùng.|incoming shipment;track a shipment
delivery|noun|việc giao hàng|the process of bringing goods to a destination|Delivery is expected between nine and twelve.|Hàng dự kiến được giao trong khoảng chín đến mười hai giờ.|scheduled delivery;delivery date
dispatch|noun|việc gửi hàng đi|the act of sending goods to a destination|Dispatch is scheduled for Monday afternoon.|Việc gửi hàng đi được lên lịch vào chiều thứ Hai.|dispatch date;ready for dispatch
freight|noun|hàng hóa vận chuyển|goods transported by ship, train, truck, or aircraft|The company moves freight by rail whenever possible.|Công ty vận chuyển hàng hóa bằng đường sắt khi có thể.|rail freight;air freight
cargo|noun|hàng chuyên chở|goods carried by a ship or aircraft|The cargo must be inspected before loading.|Hàng chuyên chở phải được kiểm tra trước khi xếp lên phương tiện.|cargo ship;cargo area
container|noun|thùng chứa hàng|a large standard box for transporting goods|The container will arrive at the port on Tuesday.|Thùng chứa hàng sẽ đến cảng vào thứ Ba.|shipping container;sealed container
carton|noun|thùng giấy|a strong cardboard box for goods|Each carton holds twenty bottles.|Mỗi thùng giấy đựng hai mươi chai.|cardboard carton;shipping carton
pallet|noun|pallet kê hàng|a flat structure used to move stacked goods|Place the heavy cartons on a separate pallet.|Hãy đặt các thùng nặng lên một pallet riêng.|wooden pallet;loaded pallet
label|noun|nhãn|a piece of material giving information about an item|The label shows the destination and order number.|Nhãn ghi điểm đến và mã đơn hàng.|shipping label;address label
barcode|noun|mã vạch|a pattern of lines read electronically for identification|Scan the barcode before placing the item on the shelf.|Hãy quét mã vạch trước khi đặt hàng lên kệ.|barcode scanner;product barcode
quantity|noun|số lượng|the amount or number of something|Please confirm the quantity before we issue the invoice.|Vui lòng xác nhận số lượng trước khi chúng tôi xuất hóa đơn.|order quantity;large quantity
batch|noun|lô sản xuất|a group of products made at the same time|This batch passed the quality inspection.|Lô sản xuất này đã vượt qua kiểm tra chất lượng.|production batch;batch number
invoice|noun|hóa đơn bán hàng|a document listing goods supplied and payment due|The invoice will be sent separately by email.|Hóa đơn bán hàng sẽ được gửi riêng qua thư điện tử.|sales invoice;invoice number
tracking|noun|việc theo dõi vận chuyển|the process of checking a shipment's location|Online tracking shows that the parcel is nearby.|Thông tin theo dõi trực tuyến cho thấy bưu kiện đang ở gần.|shipment tracking;tracking number
parcel|noun|bưu kiện|a wrapped object sent by post or courier|The courier left the parcel at reception.|Nhân viên chuyển phát đã để bưu kiện tại quầy lễ tân.|parcel delivery;small parcel
courier|noun|đơn vị hoặc người chuyển phát|a person or company that delivers packages|The courier will collect the documents at four.|Nhân viên chuyển phát sẽ đến lấy tài liệu lúc bốn giờ.|courier service;express courier
route|noun|tuyến đường|a way taken from one place to another|The driver chose a shorter route to the depot.|Tài xế đã chọn tuyến đường ngắn hơn đến trạm tập kết.|delivery route;shortest route
destination|noun|điểm đến|the place where something is going|The destination is printed on every carton.|Điểm đến được in trên mọi thùng giấy.|final destination;shipping destination
delay|noun|sự chậm trễ|a situation in which something happens later than planned|Bad weather caused a two-day delay.|Thời tiết xấu đã gây chậm trễ hai ngày.|delivery delay;unexpected delay
shortage|noun|tình trạng thiếu hụt|a lack of something needed|A shortage of drivers affected deliveries.|Tình trạng thiếu tài xế đã ảnh hưởng đến việc giao hàng.|supply shortage;staff shortage
damage|noun|hư hại|physical harm that reduces value or usefulness|Please report any damage before signing for the goods.|Vui lòng báo mọi hư hại trước khi ký nhận hàng.|transport damage;visible damage
replacement|noun|sản phẩm thay thế|something provided instead of a damaged or missing item|A replacement will be shipped at no extra charge.|Sản phẩm thay thế sẽ được gửi mà không thu thêm phí.|replacement part;free replacement
refund|noun|khoản hoàn tiền|money returned to a buyer|Your refund should appear within five working days.|Khoản hoàn tiền của quý khách sẽ hiển thị trong vòng năm ngày làm việc.|full refund;request a refund
return|noun|việc trả hàng|the act of sending purchased goods back|Contact customer service to arrange a return.|Hãy liên hệ bộ phận chăm sóc khách hàng để sắp xếp trả hàng.|product return;return policy
load|verb|xếp hàng lên phương tiện|to put goods onto a vehicle|The crew loaded the truck before dawn.|Đội bốc xếp đã xếp hàng lên xe tải trước bình minh.|load a truck;load cargo
unload|verb|dỡ hàng|to remove goods from a vehicle|Please unload the fragile boxes first.|Vui lòng dỡ các hộp dễ vỡ trước.|unload a shipment;unload a truck
pack|verb|đóng gói|to put goods into containers for transport|Pack the glass items with extra padding.|Hãy đóng gói đồ thủy tinh bằng vật liệu đệm bổ sung.|pack goods;pack securely
ship|verb|gửi hàng|to send goods to another place|We ship online orders within two working days.|Chúng tôi gửi đơn hàng trực tuyến trong vòng hai ngày làm việc.|ship goods;ship internationally
deliver|verb|giao hàng|to take goods to the intended recipient|The driver delivered the desks to our new office.|Tài xế đã giao các bàn làm việc đến văn phòng mới của chúng tôi.|deliver goods;deliver on time
transport|verb|vận chuyển|to move people or goods between places|Refrigerated trucks transport the fresh food.|Xe tải lạnh vận chuyển thực phẩm tươi.|transport goods;transport by road
store|verb|lưu trữ hàng hóa|to keep goods until they are needed|Store these supplies in a dry area.|Hãy lưu trữ các vật tư này ở nơi khô ráo.|store goods;store safely
inspect|verb|kiểm tra kỹ|to examine something carefully for problems|Inspect the packaging before accepting the delivery.|Hãy kiểm tra kỹ bao bì trước khi nhận hàng.|inspect goods;inspect a shipment
scan|verb|quét mã|to read information using an electronic device|Scan each package when it leaves the warehouse.|Hãy quét mã từng kiện hàng khi rời kho.|scan a barcode;scan a package
track|verb|theo dõi vị trí|to follow the movement of something|You can track the shipment using this link.|Quý khách có thể theo dõi lô hàng qua liên kết này.|track a parcel;track a shipment
process|verb|xử lý theo quy trình|to deal with something through required steps|We process orders in the order they arrive.|Chúng tôi xử lý đơn hàng theo thứ tự nhận được.|process an order;process a return
replace|verb|thay thế|to provide another item in place of one|The supplier will replace the damaged units.|Nhà cung cấp sẽ thay thế các sản phẩm bị hư hỏng.|replace an item;replace a part
notify|verb|thông báo|to formally tell someone about something|Notify the warehouse if the delivery date changes.|Hãy thông báo cho kho nếu ngày giao hàng thay đổi.|notify a customer;notify in advance
expect|verb|dự kiến|to believe that something will happen|We expect the replacement parts by Friday.|Chúng tôi dự kiến nhận được linh kiện thay thế trước thứ Sáu.|expect delivery;expect a shipment
fragile|adjective|dễ vỡ|easily broken or damaged|Mark every box containing fragile items.|Hãy đánh dấu mọi hộp đựng đồ dễ vỡ.|fragile goods;fragile items
defective|adjective|bị lỗi|not working correctly because of a fault|Please separate defective units from the rest of the stock.|Vui lòng tách các sản phẩm bị lỗi khỏi số hàng còn lại.|defective product;defective part
overdue|adjective|quá hạn giao|not arriving by the expected time|The warehouse is checking the status of an overdue delivery.|Kho đang kiểm tra tình trạng của một chuyến giao hàng quá hạn.|overdue delivery;overdue shipment
accurate|adjective|chính xác|correct and free from mistakes|Accurate labels help prevent delivery errors.|Nhãn chính xác giúp tránh sai sót giao hàng.|accurate information;accurate records
promptly|adverb|nhanh chóng|without unnecessary delay|Please report missing items promptly.|Vui lòng báo nhanh những món hàng bị thiếu.|respond promptly;deliver promptly
safely|adverb|an toàn|without danger or damage|The equipment arrived safely despite the storm.|Thiết bị đã đến nơi an toàn dù có bão.|arrive safely;transport safely
`);

pack('ef-toeic-b2-contracts', 'B2', 'Hợp đồng và mua sắm', 'Hợp đồng và mua sắm doanh nghiệp', `
contract|noun|hợp đồng|a legally binding agreement|The contract specifies who pays the installation costs.|Hợp đồng quy định bên chịu chi phí lắp đặt.|sign a contract;contract terms
agreement|noun|thỏa thuận|an arrangement accepted by two or more parties|The agreement covers maintenance for two years.|Thỏa thuận bao gồm bảo trì trong hai năm.|service agreement;reach an agreement
clause|noun|điều khoản|a separate provision in a legal document|This clause allows either party to terminate early.|Điều khoản này cho phép một trong hai bên chấm dứt sớm.|termination clause;contract clause
provision|noun|quy định trong văn bản|a specific requirement in an agreement or law|The new provision requires written notice of any price change.|Quy định mới yêu cầu thông báo bằng văn bản về mọi thay đổi giá.|contractual provision;legal provision
obligation|noun|nghĩa vụ|something a person or organization must do|The supplier has an obligation to protect our data.|Nhà cung cấp có nghĩa vụ bảo vệ dữ liệu của chúng tôi.|contractual obligation;fulfill an obligation
liability|noun|trách nhiệm pháp lý|legal responsibility for damage or loss|The agreement limits liability for indirect losses.|Thỏa thuận giới hạn trách nhiệm pháp lý đối với tổn thất gián tiếp.|legal liability;limit liability
warranty|noun|cam kết bảo hành|a promise to repair or replace a faulty product|The warranty covers manufacturing defects only.|Cam kết bảo hành chỉ bao gồm lỗi sản xuất.|extended warranty;warranty period
guarantee|noun|cam kết bảo đảm|a formal promise that a condition will be met|We requested a written guarantee of delivery by June.|Chúng tôi đã yêu cầu cam kết bằng văn bản về việc giao hàng trước tháng Sáu.|written guarantee;delivery guarantee
breach|noun|sự vi phạm hợp đồng|a failure to meet a contractual or legal duty|Late payment may constitute a breach of contract.|Thanh toán chậm có thể cấu thành hành vi vi phạm hợp đồng.|breach of contract;material breach
termination|noun|việc chấm dứt hợp đồng|the formal ending of an agreement|Early termination requires thirty days' notice.|Chấm dứt hợp đồng trước hạn yêu cầu báo trước ba mươi ngày.|early termination;termination notice
renewal|noun|việc gia hạn|the continuation of an agreement for another period|The renewal includes a revised maintenance fee.|Việc gia hạn bao gồm mức phí bảo trì được điều chỉnh.|contract renewal;automatic renewal
amendment|noun|điều sửa đổi|a formal change to a document|Both parties signed the amendment to the lease.|Cả hai bên đã ký điều sửa đổi hợp đồng thuê.|contract amendment;written amendment
consent|noun|sự chấp thuận|permission for something to happen|The vendor cannot transfer data without our consent.|Nhà cung cấp không thể chuyển dữ liệu khi chưa có sự chấp thuận của chúng tôi.|written consent;prior consent
signature|noun|chữ ký|a person's name written to show agreement|The agreement requires the director's signature.|Thỏa thuận yêu cầu chữ ký của giám đốc.|authorized signature;electronic signature
negotiation|noun|cuộc đàm phán|discussion intended to reach an agreement|The negotiation focused on delivery terms.|Cuộc đàm phán tập trung vào các điều kiện giao hàng.|contract negotiation;price negotiation
procurement|noun|việc mua sắm cho tổ chức|the process of obtaining goods or services for an organization|Procurement must compare bids before selecting a vendor.|Bộ phận mua sắm phải so sánh hồ sơ dự thầu trước khi chọn nhà cung cấp.|procurement process;procurement policy
tender|noun|hồ sơ dự thầu|a formal offer to supply goods or services|All tenders must include a detailed cost breakdown.|Mọi hồ sơ dự thầu phải có bảng phân tích chi phí chi tiết.|submit a tender;competitive tender
bid|noun|giá chào thầu|an offer to do work for a stated price|Their bid was lower but excluded installation.|Giá chào thầu của họ thấp hơn nhưng không bao gồm lắp đặt.|competitive bid;winning bid
quotation|noun|báo giá|a statement of the price for particular work or goods|The quotation is valid for thirty days.|Báo giá có hiệu lực trong ba mươi ngày.|written quotation;request a quotation
vendor|noun|bên bán hàng hoặc dịch vụ|a business that sells goods or services|Each vendor must complete a security questionnaire.|Mỗi bên cung cấp phải hoàn thành bảng câu hỏi bảo mật.|approved vendor;vendor selection
specification|noun|thông số yêu cầu|a detailed description of what a product must be like|The equipment must meet the published specifications.|Thiết bị phải đáp ứng các thông số yêu cầu đã công bố.|technical specification;product specification
requirement|noun|yêu cầu bắt buộc|a condition that must be satisfied|Energy efficiency is a key requirement for this purchase.|Hiệu suất năng lượng là một yêu cầu quan trọng đối với đợt mua sắm này.|minimum requirement;mandatory requirement
scope|noun|phạm vi công việc|the range of work covered by an agreement|Website maintenance falls outside the current scope.|Bảo trì trang web nằm ngoài phạm vi công việc hiện tại.|project scope;scope of work
output|noun|sản phẩm đầu ra|a result produced by a process or project|The contract defines the required output of each project stage.|Hợp đồng xác định sản phẩm đầu ra bắt buộc của từng giai đoạn dự án.|project output;required output
deadline|noun|hạn nộp bắt buộc|the final permitted time for a submission|Bids received after the deadline will not be evaluated.|Hồ sơ dự thầu nhận sau hạn chót sẽ không được đánh giá.|submission deadline;tender deadline
deposit|noun|tiền đặt cọc|an advance payment securing a purchase or service|A deposit is required before production begins.|Cần thanh toán tiền đặt cọc trước khi bắt đầu sản xuất.|refundable deposit;pay a deposit
installment|noun|khoản trả góp|one of several payments made over time|The balance is payable in three monthly installments.|Số tiền còn lại được thanh toán bằng ba khoản trả hằng tháng.|monthly installment;installment payment
penalty|noun|khoản phạt|a payment imposed for breaking a rule or agreement|The contract imposes a penalty for late completion.|Hợp đồng quy định khoản phạt đối với việc hoàn thành chậm.|late-payment penalty;financial penalty
dispute|noun|tranh chấp|a serious disagreement between parties|Both companies agreed to resolve the dispute privately.|Hai công ty đã đồng ý giải quyết tranh chấp riêng.|contract dispute;resolve a dispute
settlement|noun|thỏa thuận giải quyết tranh chấp|an agreement that ends a dispute|The settlement includes compensation for damaged goods.|Thỏa thuận giải quyết tranh chấp bao gồm bồi thường hàng hóa hư hỏng.|reach a settlement;negotiated settlement
negotiate|verb|đàm phán|to discuss terms in order to reach agreement|We negotiated a lower fee for the extended service.|Chúng tôi đã đàm phán mức phí thấp hơn cho dịch vụ mở rộng.|negotiate terms;negotiate a contract
specify|verb|quy định rõ|to state something precisely|The contract specifies the required response time.|Hợp đồng quy định rõ thời gian phản hồi bắt buộc.|specify requirements;specify a date
comply|verb|tuân thủ|to act according to a rule or requirement|All bidders must comply with the procurement rules.|Mọi bên dự thầu phải tuân thủ quy định mua sắm.|comply with regulations;comply fully
fulfill|verb|thực hiện đầy đủ|to do what a duty or promise requires|The contractor fulfilled every obligation in the agreement.|Nhà thầu đã thực hiện đầy đủ mọi nghĩa vụ trong thỏa thuận.|fulfill an obligation;fulfill a promise
amend|verb|sửa đổi văn bản|to formally change a document|We amended the contract to include remote support.|Chúng tôi đã sửa đổi hợp đồng để bổ sung hỗ trợ từ xa.|amend a contract;amend a clause
renew|verb|gia hạn|to extend an agreement for another period|We will renew the lease if the rent remains unchanged.|Chúng tôi sẽ gia hạn hợp đồng thuê nếu giá thuê giữ nguyên.|renew a lease;renew a contract
terminate|verb|chấm dứt|to formally end an agreement|Either party may terminate the agreement with written notice.|Một trong hai bên có thể chấm dứt thỏa thuận bằng thông báo văn bản.|terminate a contract;terminate an agreement
authorize|verb|ủy quyền hoặc cho phép chính thức|to give official permission|Only the purchasing director can authorize this payment.|Chỉ giám đốc mua sắm có thể phê duyệt khoản thanh toán này.|authorize payment;authorize a purchase
sign|verb|ký tên|to write your name to show acceptance|Please read all clauses before you sign the agreement.|Vui lòng đọc mọi điều khoản trước khi ký thỏa thuận.|sign an agreement;sign a contract
submit|verb|nộp|to formally send a document for consideration|Submit the completed tender through the secure portal.|Hãy nộp hồ sơ dự thầu hoàn chỉnh qua cổng bảo mật.|submit a bid;submit a proposal
retain|verb|giữ lại|to continue to possess something|We retain a signed copy for our records.|Chúng tôi giữ lại một bản đã ký để lưu hồ sơ.|retain a copy;retain records
waive|verb|miễn áp dụng|to choose not to enforce a right or fee|The supplier agreed to waive the delivery charge.|Nhà cung cấp đã đồng ý miễn phí giao hàng.|waive a fee;waive a requirement
binding|adjective|có tính ràng buộc|creating a legal duty that must be followed|The offer becomes binding once both parties sign.|Đề nghị có tính ràng buộc khi cả hai bên ký.|legally binding;binding agreement
contractual|adjective|thuộc hợp đồng|relating to the terms of a contract|We must meet our contractual delivery obligations.|Chúng tôi phải thực hiện nghĩa vụ giao hàng theo hợp đồng.|contractual obligation;contractual requirement
valid|adjective|có hiệu lực|legally acceptable or currently usable|This quotation remains valid until the end of May.|Báo giá này có hiệu lực đến cuối tháng Năm.|valid contract;valid quotation
confidential|adjective|bảo mật|intended to be kept private|All pricing discussions are confidential.|Mọi cuộc trao đổi về giá đều được bảo mật.|confidential information;confidential document
competitive|adjective|có tính cạnh tranh về giá hoặc chất lượng|as attractive as or better than alternatives|The supplier offered competitive rates for bulk orders.|Nhà cung cấp đưa ra mức giá cạnh tranh cho đơn hàng số lượng lớn.|competitive price;competitive bid
eligible|adjective|đủ điều kiện|meeting the conditions required for something|Only registered vendors are eligible to bid.|Chỉ các nhà cung cấp đã đăng ký mới đủ điều kiện dự thầu.|eligible vendor;eligible to participate
mutual|adjective|được cả hai bên chia sẻ hoặc chấp thuận|shared or agreed by both sides|The deadline can be extended by mutual agreement.|Hạn chót có thể được gia hạn theo thỏa thuận của cả hai bên.|mutual agreement;mutual consent
formally|adverb|một cách chính thức|in an official manner|The board formally approved the supply agreement.|Hội đồng đã chính thức phê duyệt thỏa thuận cung ứng.|formally approve;formally agree
`);

pack('ef-toeic-b2-finance', 'B2', 'Tài chính và kết quả kinh doanh', 'Tài chính và hiệu quả kinh doanh', `
revenue|noun|doanh thu|money earned from business activities before costs|Revenue increased after the company opened two branches.|Doanh thu tăng sau khi công ty mở hai chi nhánh.|annual revenue;revenue growth
profit|noun|lợi nhuận|money remaining after business costs are paid|Higher delivery costs reduced our quarterly profit.|Chi phí giao hàng cao hơn đã làm giảm lợi nhuận quý của chúng tôi.|net profit;operating profit
loss|noun|khoản lỗ|the amount by which costs exceed income|The new branch recorded a small loss in its first month.|Chi nhánh mới ghi nhận khoản lỗ nhỏ trong tháng đầu tiên.|operating loss;financial loss
expense|noun|khoản chi phí|money spent for a business purpose|Travel expenses must be supported by receipts.|Các khoản chi phí đi lại phải có biên lai chứng minh.|business expense;travel expense
expenditure|noun|tổng khoản chi|the amount spent on a particular purpose|Capital expenditure will focus on new machinery.|Chi đầu tư sẽ tập trung vào máy móc mới.|capital expenditure;annual expenditure
income|noun|thu nhập|money received from work or investments|Rental income covers the building's maintenance costs.|Thu nhập cho thuê đủ trang trải chi phí bảo trì tòa nhà.|rental income;monthly income
margin|noun|biên lợi nhuận|profit expressed as a share of the selling price|Rising material costs have narrowed our profit margin.|Chi phí nguyên liệu tăng đã thu hẹp biên lợi nhuận của chúng tôi.|profit margin;operating margin
turnover|noun|doanh số trong một kỳ|the total value of sales during a period|Annual turnover exceeded the previous year's figure.|Doanh số cả năm vượt mức của năm trước.|annual turnover;sales turnover
asset|noun|tài sản|something valuable owned by a business|The building is the company's largest asset.|Tòa nhà là tài sản lớn nhất của công ty.|fixed asset;business asset
liability|noun|khoản nợ phải trả|money or a financial obligation owed by a business|Short-term liabilities include unpaid supplier invoices.|Các khoản nợ ngắn hạn bao gồm hóa đơn nhà cung cấp chưa thanh toán.|current liability;total liabilities
debt|noun|nợ|money owed to another person or organization|The company plans to reduce its bank debt.|Công ty dự định giảm nợ ngân hàng.|outstanding debt;repay a debt
equity|noun|vốn chủ sở hữu|the owners' interest after liabilities are deducted|The expansion was funded through new equity.|Việc mở rộng được tài trợ bằng vốn chủ sở hữu mới.|shareholders' equity;equity investment
capital|noun|vốn|money or resources available for investment|We need additional capital to expand production.|Chúng tôi cần thêm vốn để mở rộng sản xuất.|working capital;raise capital
investment|noun|khoản đầu tư|money put into something to earn a future benefit|The investment in automation reduced processing time.|Khoản đầu tư vào tự động hóa đã giảm thời gian xử lý.|long-term investment;investment return
dividend|noun|cổ tức|a payment from company profits to shareholders|The board announced a modest dividend this year.|Hội đồng đã công bố mức cổ tức vừa phải trong năm nay.|annual dividend;dividend payment
shareholder|noun|cổ đông|a person or organization owning shares in a company|Shareholders will vote on the proposed merger.|Cổ đông sẽ bỏ phiếu về đề xuất sáp nhập.|major shareholder;shareholder meeting
forecast|noun|dự báo|an estimate of future events or results|The sales forecast assumes steady demand next quarter.|Dự báo doanh số giả định nhu cầu ổn định trong quý tới.|sales forecast;financial forecast
projection|noun|số liệu dự tính|an estimate based on present information and assumptions|The projection includes the cost of opening a new branch.|Số liệu dự tính bao gồm chi phí mở một chi nhánh mới.|revenue projection;growth projection
estimate|noun|ước tính|an approximate calculation of a cost or amount|The repair estimate is higher than our original budget.|Ước tính chi phí sửa chữa cao hơn ngân sách ban đầu của chúng tôi.|cost estimate;initial estimate
audit|noun|cuộc kiểm toán|an independent examination of financial records|The annual audit begins next month.|Cuộc kiểm toán hằng năm bắt đầu vào tháng tới.|external audit;financial audit
account|noun|tài khoản|a record or arrangement for holding money|The refund was paid into our business account.|Khoản hoàn tiền đã được chuyển vào tài khoản doanh nghiệp của chúng tôi.|bank account;business account
balance|noun|số dư|the amount of money remaining in an account|Check the account balance before making the transfer.|Hãy kiểm tra số dư tài khoản trước khi chuyển tiền.|account balance;opening balance
transaction|noun|giao dịch|an exchange involving money|Each transaction is recorded automatically.|Mỗi giao dịch được ghi nhận tự động.|financial transaction;card transaction
payment|noun|khoản thanh toán|money paid to settle an amount owed|Payment is due within thirty days of the invoice date.|Khoản thanh toán đến hạn trong vòng ba mươi ngày kể từ ngày xuất hóa đơn.|advance payment;overdue payment
interest|noun|tiền lãi|money charged for borrowing or earned on savings|The loan charges interest at a fixed annual rate.|Khoản vay tính lãi theo mức cố định hằng năm.|interest rate;interest payment
tax|noun|thuế|money paid to the government under law|The quoted price does not include sales tax.|Giá báo chưa bao gồm thuế bán hàng.|income tax;sales tax
currency|noun|tiền tệ|the money used in a country|The invoice can be issued in local currency.|Hóa đơn có thể được xuất bằng nội tệ.|foreign currency;local currency
inflation|noun|lạm phát|a general increase in prices over time|Inflation has increased the cost of imported materials.|Lạm phát đã làm tăng chi phí nguyên liệu nhập khẩu.|annual inflation;inflation rate
growth|noun|sự tăng trưởng|an increase in size or value|Online sales accounted for most of this year's growth.|Doanh số trực tuyến đóng góp phần lớn vào tăng trưởng năm nay.|revenue growth;steady growth
decline|noun|sự sụt giảm|a decrease in amount or value|The report shows a decline in operating costs.|Báo cáo cho thấy chi phí vận hành sụt giảm.|sales decline;gradual decline
calculate|verb|tính toán|to find a number using mathematical operations|Calculate the total cost before approving the purchase.|Hãy tính tổng chi phí trước khi phê duyệt việc mua hàng.|calculate costs;calculate interest
allocate|verb|phân bổ|to assign money or resources for a purpose|We allocated more funding to staff development.|Chúng tôi đã phân bổ thêm kinh phí cho phát triển nhân viên.|allocate funds;allocate a budget
invest|verb|đầu tư|to put money into something for future benefit|The company will invest in energy-efficient equipment.|Công ty sẽ đầu tư vào thiết bị tiết kiệm năng lượng.|invest in equipment;invest capital
reduce|verb|giảm|to make an amount smaller|New software helped reduce administrative costs.|Phần mềm mới đã giúp giảm chi phí hành chính.|reduce costs;reduce debt
increase|verb|tăng|to make an amount larger|We need to increase revenue without raising prices.|Chúng tôi cần tăng doanh thu mà không tăng giá.|increase revenue;increase profits
exceed|verb|vượt quá|to be greater than a limit or amount|Actual spending exceeded the approved budget.|Chi tiêu thực tế đã vượt quá ngân sách được phê duyệt.|exceed a budget;exceed expectations
reimburse|verb|hoàn trả chi phí|to repay someone for money spent on behalf of an organization|The company will reimburse your approved travel expenses.|Công ty sẽ hoàn trả các chi phí đi lại đã được phê duyệt của bạn.|reimburse expenses;reimburse an employee
deduct|verb|khấu trừ|to take an amount away from a total|The bank deducts a service fee each month.|Ngân hàng khấu trừ một khoản phí dịch vụ mỗi tháng.|deduct a fee;deduct tax
owe|verb|nợ|to be required to pay money to someone|The client still owes us for last month's delivery.|Khách hàng vẫn còn nợ chúng tôi tiền giao hàng tháng trước.|owe money;owe a balance
repay|verb|trả nợ|to pay back borrowed money|We plan to repay the loan over five years.|Chúng tôi dự định trả khoản vay trong năm năm.|repay a loan;repay a debt
fluctuate|verb|dao động|to rise and fall irregularly|Transport costs fluctuate with fuel prices.|Chi phí vận chuyển dao động theo giá nhiên liệu.|prices fluctuate;fluctuate widely
generate|verb|tạo ra|to produce a result or amount|The new service generated additional income.|Dịch vụ mới đã tạo ra thêm thu nhập.|generate revenue;generate income
profitable|adjective|có lãi|earning more money than it costs|The branch became profitable in its second year.|Chi nhánh bắt đầu có lãi trong năm thứ hai.|profitable business;highly profitable
annual|adjective|hằng năm|covering or happening once every year|The annual report includes audited financial statements.|Báo cáo thường niên bao gồm báo cáo tài chính đã kiểm toán.|annual report;annual revenue
quarterly|adjective|hằng quý|covering or happening every three months|Quarterly sales improved after the campaign.|Doanh số quý đã cải thiện sau chiến dịch.|quarterly results;quarterly report
outstanding|adjective|chưa thanh toán|still unpaid or unsettled|Please settle all outstanding invoices before Friday.|Vui lòng thanh toán mọi hóa đơn còn nợ trước thứ Sáu.|outstanding balance;outstanding debt
overdue|adjective|quá hạn thanh toán|not paid by the required date|The invoice is now ten days overdue.|Hóa đơn hiện đã quá hạn thanh toán mười ngày.|overdue payment;overdue invoice
financial|adjective|thuộc tài chính|relating to money management|The director requested a detailed financial review.|Giám đốc đã yêu cầu rà soát tài chính chi tiết.|financial statement;financial performance
substantially|adverb|đáng kể|by a large amount or degree|Operating costs fell substantially after the move.|Chi phí vận hành đã giảm đáng kể sau khi chuyển địa điểm.|increase substantially;reduce substantially
steadily|adverb|đều đặn|at a regular and continuous rate|Membership revenue has grown steadily this year.|Doanh thu từ hội viên đã tăng đều đặn trong năm nay.|grow steadily;rise steadily
`);

pack('ef-toeic-b2-strategy', 'B2', 'Chiến lược và tuân thủ', 'Chiến lược kinh doanh và tuân thủ', `
strategy|noun|chiến lược|a long-term plan for achieving an important goal|Our strategy focuses on improving service rather than expanding quickly.|Chiến lược của chúng tôi tập trung cải thiện dịch vụ thay vì mở rộng nhanh.|business strategy;long-term strategy
objective|noun|mục tiêu cụ thể|a specific result that an organization aims to achieve|The main objective is to retain existing customers.|Mục tiêu chính là giữ chân khách hàng hiện tại.|strategic objective;clear objective
initiative|noun|sáng kiến|a new action intended to improve a situation|The recycling initiative reduced packaging waste.|Sáng kiến tái chế đã giảm rác thải bao bì.|strategic initiative;launch an initiative
implementation|noun|việc triển khai|the process of putting a plan into action|Implementation will begin after staff training.|Việc triển khai sẽ bắt đầu sau khi đào tạo nhân viên.|policy implementation;implementation plan
expansion|noun|sự mở rộng|an increase in business size or activity|The expansion will create jobs at three regional offices.|Việc mở rộng sẽ tạo việc làm tại ba văn phòng khu vực.|market expansion;business expansion
merger|noun|sự sáp nhập|the joining of companies into one organization|The merger requires approval from the competition authority.|Việc sáp nhập cần được cơ quan quản lý cạnh tranh phê duyệt.|proposed merger;merger agreement
acquisition|noun|việc mua lại doanh nghiệp|the purchase of one company by another|The acquisition gives us access to a wider distribution network.|Việc mua lại giúp chúng tôi tiếp cận mạng lưới phân phối rộng hơn.|company acquisition;strategic acquisition
partnership|noun|quan hệ hợp tác|an arrangement in which organizations work together|The partnership combines our software with their training services.|Quan hệ hợp tác kết hợp phần mềm của chúng tôi với dịch vụ đào tạo của họ.|strategic partnership;form a partnership
stakeholder|noun|bên liên quan|a person or group affected by an organization's decisions|Stakeholders were consulted before the factory relocation.|Các bên liên quan đã được tham vấn trước khi di dời nhà máy.|key stakeholder;stakeholder consultation
competitor|noun|đối thủ cạnh tranh|a business seeking the same customers|Our main competitor offers a shorter delivery time.|Đối thủ cạnh tranh chính của chúng tôi cung cấp thời gian giao hàng ngắn hơn.|direct competitor;major competitor
advantage|noun|lợi thế|something that makes success more likely|Local production gives us an advantage in delivery speed.|Sản xuất tại địa phương tạo cho chúng tôi lợi thế về tốc độ giao hàng.|competitive advantage;strategic advantage
demand|noun|nhu cầu thị trường|the desire and ability of customers to buy something|Demand for repair services rises during the summer.|Nhu cầu dịch vụ sửa chữa tăng trong mùa hè.|market demand;meet demand
capacity|noun|năng lực đáp ứng|the maximum amount an operation can produce or handle|The new line will double our production capacity.|Dây chuyền mới sẽ tăng gấp đôi năng lực sản xuất của chúng tôi.|production capacity;full capacity
efficiency|noun|hiệu suất sử dụng nguồn lực|the ability to get results with little waste|Better scheduling improved the efficiency of deliveries.|Lập lịch tốt hơn đã cải thiện hiệu suất giao hàng.|operational efficiency;improve efficiency
productivity|noun|năng suất|the amount of work produced for the resources used|Productivity increased after routine tasks were automated.|Năng suất tăng sau khi các tác vụ thường lệ được tự động hóa.|employee productivity;increase productivity
innovation|noun|sự đổi mới|the introduction of useful new ideas or methods|The award recognizes innovation in customer service.|Giải thưởng ghi nhận sự đổi mới trong dịch vụ khách hàng.|product innovation;encourage innovation
sustainability|noun|tính bền vững|the ability to continue while limiting environmental harm|Sustainability is considered in every packaging decision.|Tính bền vững được cân nhắc trong mọi quyết định về bao bì.|environmental sustainability;sustainability policy
compliance|noun|sự tuân thủ|the act of following laws or rules|The audit checks compliance with safety regulations.|Cuộc kiểm tra đánh giá sự tuân thủ các quy định an toàn.|regulatory compliance;ensure compliance
regulation|noun|quy định pháp luật|an official rule controlling an activity|New regulations require clearer product labels.|Các quy định mới yêu cầu nhãn sản phẩm rõ ràng hơn.|safety regulation;government regulation
policy|noun|chính sách|an official set of principles or rules|The revised policy explains how to report misconduct.|Chính sách sửa đổi giải thích cách báo cáo hành vi sai phạm.|company policy;privacy policy
procedure|noun|quy trình|an established series of steps|Follow the procedure for reporting lost equipment.|Hãy làm theo quy trình báo cáo thiết bị thất lạc.|standard procedure;safety procedure
standard|noun|tiêu chuẩn|a required or accepted level of quality|All branches must meet the same service standards.|Mọi chi nhánh phải đáp ứng cùng các tiêu chuẩn dịch vụ.|quality standard;industry standard
guideline|noun|hướng dẫn thực hành|advice on how something should be done|The guidelines help staff handle customer data safely.|Các hướng dẫn giúp nhân viên xử lý dữ liệu khách hàng an toàn.|practical guideline;follow guidelines
ethics|noun|đạo đức nghề nghiệp|principles about right and wrong conduct|The training covers ethics in purchasing decisions.|Khóa đào tạo đề cập đạo đức trong quyết định mua sắm.|business ethics;professional ethics
integrity|noun|sự liêm chính|the quality of being honest and principled|Suppliers are expected to act with integrity.|Các nhà cung cấp được kỳ vọng hành xử liêm chính.|professional integrity;act with integrity
transparency|noun|tính minh bạch|openness about decisions and information|Publishing selection criteria improves transparency.|Công bố tiêu chí lựa chọn giúp tăng tính minh bạch.|financial transparency;greater transparency
accountability|noun|trách nhiệm giải trình|the duty to explain decisions and accept responsibility|Clear reporting lines strengthen accountability.|Các tuyến báo cáo rõ ràng củng cố trách nhiệm giải trình.|public accountability;management accountability
risk|noun|rủi ro|the possibility of harm or loss|Using one supplier creates a risk of disruption.|Chỉ sử dụng một nhà cung cấp tạo ra rủi ro gián đoạn.|business risk;risk assessment
assessment|noun|sự đánh giá có hệ thống|a systematic judgment of a situation|The assessment identified gaps in staff training.|Đợt đánh giá đã xác định những thiếu sót trong đào tạo nhân viên.|risk assessment;initial assessment
contingency|noun|tình huống bất trắc|a possible event requiring special preparation|The plan includes a contingency for power failures.|Kế hoạch có phương án cho tình huống mất điện.|contingency plan;contingency fund
violation|noun|hành vi vi phạm|an act that breaks a rule or law|Any violation of the safety rules must be reported.|Mọi hành vi vi phạm quy tắc an toàn phải được báo cáo.|policy violation;serious violation
conflict|noun|xung đột lợi ích hoặc quan điểm|a clash between interests or opinions|Staff must disclose any conflict of interest.|Nhân viên phải công khai mọi xung đột lợi ích.|conflict of interest;resolve a conflict
implement|verb|triển khai thực hiện|to put a decision or plan into action|We will implement the new policy in January.|Chúng tôi sẽ triển khai chính sách mới vào tháng Một.|implement a strategy;implement a policy
adapt|verb|thích ứng|to change to suit new conditions|Retailers must adapt to changing shopping habits.|Các nhà bán lẻ phải thích ứng với thói quen mua sắm đang thay đổi.|adapt to change;adapt quickly
expand|verb|mở rộng|to make a business or activity larger|The firm plans to expand into neighboring markets.|Doanh nghiệp dự định mở rộng sang các thị trường lân cận.|expand operations;expand internationally
diversify|verb|đa dạng hóa|to add different products or activities|The company diversified its services to reduce seasonal risk.|Công ty đã đa dạng hóa dịch vụ để giảm rủi ro theo mùa.|diversify a business;diversify services
assess|verb|đánh giá|to examine something to judge its value or risk|We assess every supplier's environmental practices.|Chúng tôi đánh giá hoạt động môi trường của từng nhà cung cấp.|assess risk;assess performance
mitigate|verb|giảm nhẹ rủi ro hoặc tác động|to make a harmful effect less severe|Backup suppliers help mitigate the risk of shortages.|Các nhà cung cấp dự phòng giúp giảm rủi ro thiếu hàng.|mitigate risk;mitigate an impact
enforce|verb|thực thi|to make sure a rule is obeyed|Managers must enforce the same rules at every branch.|Quản lý phải thực thi cùng các quy tắc tại mọi chi nhánh.|enforce regulations;enforce a policy
disclose|verb|công khai thông tin|to make relevant information known|Applicants must disclose any business ties to our suppliers.|Ứng viên phải công khai mọi quan hệ kinh doanh với nhà cung cấp của chúng tôi.|disclose information;disclose an interest
verify|verb|xác minh|to check that information is true or correct|Verify the supplier's certification before approving the order.|Hãy xác minh chứng nhận của nhà cung cấp trước khi phê duyệt đơn hàng.|verify information;verify compliance
maintain|verb|duy trì|to keep a condition or standard at the same level|We aim to maintain service quality during the expansion.|Chúng tôi đặt mục tiêu duy trì chất lượng dịch vụ trong thời gian mở rộng.|maintain standards;maintain quality
strategic|adjective|mang tính chiến lược|relating to long-term aims and plans|The port location is a strategic advantage.|Vị trí gần cảng là một lợi thế chiến lược.|strategic planning;strategic decision
operational|adjective|thuộc hoạt động vận hành|relating to the day-to-day running of a business|The review identified several operational weaknesses.|Đợt rà soát đã xác định một số điểm yếu trong vận hành.|operational costs;operational efficiency
legal|adjective|thuộc pháp luật|relating to the law|The team reviewed the legal requirements before entering the market.|Nhóm đã rà soát các yêu cầu pháp luật trước khi gia nhập thị trường.|legal requirement;legal advice
mandatory|adjective|bắt buộc|required by a rule or law|Annual safety training is mandatory for all staff.|Đào tạo an toàn hằng năm là bắt buộc với mọi nhân viên.|mandatory training;mandatory requirement
ethical|adjective|có đạo đức|consistent with accepted moral principles|The board expects ethical conduct from all managers.|Hội đồng yêu cầu mọi quản lý có hành vi đạo đức.|ethical conduct;ethical standards
sustainable|adjective|bền vững|able to continue without exhausting resources|The company is developing sustainable packaging.|Công ty đang phát triển bao bì bền vững.|sustainable growth;sustainable packaging
consistent|adjective|nhất quán|following the same principles or standard over time|Customers expect consistent service across all branches.|Khách hàng kỳ vọng dịch vụ nhất quán tại mọi chi nhánh.|consistent quality;consistent approach
objectively|adverb|khách quan|based on facts rather than personal feelings|The committee assessed each proposal objectively.|Ủy ban đã đánh giá từng đề xuất một cách khách quan.|assess objectively;evaluate objectively
`);

const output = new URL('./exam-toeic.json', import.meta.url);
const temporary = new URL('./exam-toeic.json.tmp', import.meta.url);
fs.writeFileSync(temporary, JSON.stringify({ version: 1, exam: 'TOEIC', author: 'EnglishFlow (AI-assisted)', license: 'CC BY 4.0', packs }, null, 2) + '\n');
fs.renameSync(temporary, output);
