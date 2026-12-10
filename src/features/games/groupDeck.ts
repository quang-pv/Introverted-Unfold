// Bộ thẻ cho chế độ Nhóm: đi từ nhẹ đến sâu dần.
// Ý tưởng tăng dần mức độ chia sẻ dựa trên nghiên cứu của Aron và cộng sự (1997):
// người lạ cảm thấy gần nhau hơn khi lần lượt chia sẻ những điều ngày càng cá nhân hơn.

export type Level = 1 | 2 | 3

export const LEVEL_LABEL: Record<Level, string> = {
  1: 'Khởi động',
  2: 'Hiểu nhau hơn',
  3: 'Sâu hơn',
}

export const LEVEL_HINT: Record<Level, string> = {
  1: 'Câu dễ trả lời, ai cũng có chuyện để kể.',
  2: 'Kể về trải nghiệm và sở thích của mình.',
  3: 'Câu cá nhân hơn. Hợp khi cả nhóm đã thoải mái.',
}

// 'one': một người trả lời. 'all': cả nhóm cùng trả lời / cùng làm.
export interface GroupCard {
  level: Level
  text: string
  who: 'one' | 'all'
  example: string // câu trả lời mẫu, để người chơi hiểu câu hỏi muốn hỏi gì
}

const one = (level: Level, text: string, example: string): GroupCard => ({ level, text, who: 'one', example })
const all = (level: Level, text: string, example: string): GroupCard => ({ level, text, who: 'all', example })

export const GROUP_DECK: GroupCard[] = [
  // Khởi động
  one(1, 'Món ăn nào bạn có thể ăn mỗi ngày mà không chán?', "Chắc là cơm tấm. Sáng nào đi làm mình cũng ghé một quán quen gần nhà."),
  one(1, 'Hôm nay của bạn có khoảnh khắc nào vui không, dù nhỏ thôi?', "Sáng nay bác bán bánh mì nhớ mình không ăn hành, tự làm luôn mà không cần dặn."),
  one(1, 'Bạn là người dậy sớm hay thức khuya? Vì sao?', "Mình thức khuya. Tầm 11 giờ đêm mới thấy đầu óc tỉnh táo nhất."),
  one(1, 'Bài hát nào gần đây bạn nghe đi nghe lại?', "Một bài nhạc phim mình mới xem tuần trước, nghe là nhớ lại cảnh cuối."),
  one(1, 'Nếu được nghỉ một ngày bất ngờ, bạn sẽ làm gì?', "Ngủ tới trưa, rồi chạy xe ra ngoại thành ăn một bữa thật ngon."),
  one(1, 'Món đồ nào bạn mua gần đây mà thấy rất đáng tiền?', "Cái đèn bàn nhỏ. Từ khi có nó, tối nào mình cũng đọc được vài trang sách."),
  one(1, 'Bạn có tài lẻ nhỏ nào ít người biết không?', "Mình gấp được con hạc giấy trong 30 giây, hồi cấp 2 luyện suốt."),
  one(1, 'Quán quen của bạn là quán nào? Sao lại thích quán đó?', "Một quán cà phê nhỏ trong hẻm. Thích vì chủ quán nhớ tên mình và quán rất yên tĩnh."),
  all(1, 'Cả nhóm: tìm 3 điểm chung mà ai ở đây cũng có (không tính "đều là người").', "Ví dụ: ai cũng từng thức khuya vì deadline, ai cũng thích trà sữa, ai cũng đi xe máy."),
  all(1, 'Mỗi người kể một điều mình mong chờ trong tuần này.', "Mình mong tối thứ Sáu, hẹn đi ăn lẩu với mấy đứa bạn cũ."),
  all(1, 'Mỗi người chọn một emoji mô tả ngày hôm nay của mình, rồi giải thích.', "😴, vì hôm nay họp liền 3 cuộc, giờ chỉ muốn về ngủ."),
  // Hiểu nhau hơn
  one(2, 'Có thói quen nào bạn mới tập và thấy thay đổi được nhiều thứ?', "Đi ngủ trước 12 giờ. Mới hai tuần mà sáng dậy thấy tỉnh hơn hẳn."),
  one(2, 'Một kỷ niệm hồi nhỏ mà đến giờ bạn vẫn nhớ rõ?', "Hồi lớp 3 cả xóm mất điện, tụi con nít trải chiếu ra sân nằm đếm sao."),
  one(2, 'Bạn từng thử việc gì mà mọi người bất ngờ khi biết?', "Mình từng đi bán hàng ở chợ đêm suốt một mùa hè."),
  one(2, 'Ai là người ảnh hưởng nhiều nhất đến cách bạn làm việc?', "Chị trưởng nhóm đầu tiên. Chị dạy mình ghi chú lại sau mỗi cuộc họp."),
  one(2, 'Điều gì khiến bạn mất cảm giác thời gian khi làm?', "Khi vẽ. Ngồi xuống lúc 8 giờ tối, ngẩng lên đã gần 1 giờ sáng."),
  one(2, 'Chuyến đi nào bạn nhớ nhất, không nhất thiết là đi xa?', "Một lần chạy xe lên Ba Vì với bạn, mưa ướt hết nhưng cười suốt đường."),
  one(2, 'Có lời khuyên nào bạn nhận được và thật sự dùng tới không?', "\"Chưa chắc thì cứ hỏi lại.\" Nhờ vậy mình đỡ làm sai việc rất nhiều."),
  one(2, 'Nếu có thể giỏi ngay một kỹ năng, bạn chọn kỹ năng gì?', "Nói tiếng Nhật, để xem anime không cần phụ đề."),
  all(2, 'Mỗi người kể một lần mình ngại ngùng nhất. Ai kể buồn cười nhất được chọn câu tiếp theo.', "Mình vẫy tay chào một người, hoá ra họ đang chào người đứng sau mình."),
  all(2, 'Mỗi người nói một điều mình thấy thú vị ở người ngồi bên phải.', "Mình thấy bạn lúc nào cũng nhớ tên mọi người, mới gặp một lần mà vẫn nhớ."),
  // Sâu hơn
  one(3, 'Điều gì bạn đang cố gắng thay đổi ở bản thân?', "Mình đang tập nói \"không\" khi đã quá nhiều việc, thay vì nhận hết rồi mệt."),
  one(3, 'Bạn thấy mình khác thế nào so với 3 năm trước?', "Trước mình ngại gọi điện, giờ thì tự gọi đặt bàn, hỏi việc được rồi."),
  one(3, 'Khoảnh khắc nào gần đây khiến bạn thấy biết ơn?', "Tuần trước mình ốm, bạn cùng phòng nấu cháo mà không cần mình nhờ."),
  one(3, 'Có quyết định nào bạn từng sợ nhưng mừng vì đã làm?', "Chuyển sang ngành khác. Mấy tháng đầu rất run, nhưng giờ thấy đúng."),
  one(3, 'Bạn cần gì nhất từ bạn bè lúc khó khăn?', "Chỉ cần nhắn hỏi \"ổn không?\". Mình không cần lời khuyên, cần có người nghe."),
  one(3, 'Điều gì bạn muốn làm nhưng cứ trì hoãn mãi?', "Học bơi. Năm nào cũng định đăng ký lớp mà chưa đi buổi nào."),
  one(3, 'Nếu được nói một câu với chính mình hồi 15 tuổi, bạn sẽ nói gì?', "Không cần ai cũng thích mình đâu, cứ làm điều mình thấy vui."),
  all(3, 'Mỗi người nói một điều mình quý ở người khác trong nhóm, nhưng chưa từng nói ra.', "Mình quý cách Lan luôn hỏi han người mới vào nhóm, làm mình thấy được đón nhận."),
  all(3, 'Mỗi người kể một việc nhỏ mà người khác có thể làm để giúp mình tuần này.', "Tuần này mình chạy deadline, ai rủ đi ăn trưa thì kéo mình đi với nhé."),
]

// Gợi ý cho người nghe, để câu chuyện không dừng sau một câu trả lời
export const LISTENER_TIPS: string[] = [
  'Người nghe: hỏi thêm một câu về điều vừa nghe trước khi sang thẻ mới.',
  'Người nghe: thử hỏi "Lúc đó bạn thấy thế nào?"',
  'Người nghe: ai có trải nghiệm giống thế thì kể ngắn, rồi hỏi lại.',
  'Người nghe: tóm lại một câu điều bạn vừa nghe được.',
  'Người nghe: thử hỏi "Rồi sao nữa?"',
]
