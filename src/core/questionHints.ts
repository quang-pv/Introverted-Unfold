// Ví dụ cho từng câu trong Thư viện câu hỏi: người kia có thể trả lời thế nào, và hỏi tiếp ra sao.
// Tra theo nội dung câu hỏi, nên vẫn dùng được với dữ liệu đã lưu trong máy.
// Câu bạn tự thêm sẽ không có ví dụ.

export interface QuestionHint {
  answer?: string // họ có thể trả lời
  next?: string // bạn hỏi tiếp
  note?: string // mẹo dùng câu này
}

export const QUESTION_HINTS: Record<string, QuestionHint> = {
  // Đồng nghiệp mới
  'Bạn mới vào team được bao lâu rồi? Thấy mọi thứ thế nào?': {
    answer: 'Được 2 tuần rồi, mọi người dễ thương nhưng việc hơi nhiều.',
    next: 'Phần nào đang thấy nhiều nhất?',
  },
  'Trước đây bạn làm ở đâu/lĩnh vực nào?': {
    answer: 'Mình làm bên ngân hàng 3 năm.',
    next: 'Sao bạn chuyển sang đây?',
  },
  'Phần việc nào bạn thích nhất ở đây?': {
    answer: 'Mình thích lúc ngồi với khách để hiểu họ cần gì.',
    next: 'Có lần nào làm bạn nhớ nhất không?',
  },
  'Bạn ở khu nào, đi làm mất bao lâu?': {
    answer: 'Mình ở Cầu Giấy, đi xe máy tầm 30 phút.',
    next: 'Giờ cao điểm có tắc lắm không?',
  },
  'Trưa bạn hay ăn ở đâu? Quanh đây có quán nào ngon không?': {
    answer: 'Hay ăn cơm văn phòng ở toà bên cạnh, rẻ mà ngon.',
    next: 'Hôm nào mình đi cùng được không?',
  },
  'Cuối tuần bạn thường làm gì?': {
    answer: 'Hay đi đá bóng sáng Chủ nhật với hội bạn cũ.',
    next: 'Bạn đá vị trí nào?',
  },
  'Bạn có định gắn bó lâu dài với nghề này không?': {
    answer: 'Chắc vài năm nữa, mình muốn thử làm riêng.',
    next: 'Bạn muốn làm về gì?',
  },
  'Bạn quê ở đâu? Ra Hà Nội làm lâu chưa?': {
    answer: 'Mình quê Nghệ An, ra đây được 5 năm.',
    next: 'Có món gì ở quê mà ở đây không tìm được không?',
  },
  // Người mới quen qua bạn bè / ở tiệc
  'Bạn quen chủ nhà (hoặc người giới thiệu) như thế nào?': {
    answer: 'Tụi mình học chung đại học, ở cùng phòng ký túc.',
    next: 'Hồi đó bạn ấy thế nào?',
  },
  'Bạn làm trong lĩnh vực nào? Công việc hằng ngày ra sao?': {
    answer: 'Mình làm thiết kế, ngày nào cũng sửa banner cho khách.',
    next: 'Có khách nào làm bạn nhớ mãi không?',
  },
  'Dạo này có gì hay ho bạn đang làm không?': {
    answer: 'Mình đang tập làm bánh, tuần nào cũng thử một công thức.',
    next: 'Mẻ gần nhất thành công không?',
  },
  'Bạn có hay đến những buổi như thế này không?': {
    answer: 'Không hay lắm, nay bạn rủ mãi mới đi.',
    next: 'Thường cuối tuần bạn thích làm gì hơn?',
  },
  'Có quán cà phê/ăn nào bạn mới khám phá gần đây không?': {
    answer: 'Có một quán bún chả trong ngõ, phải xếp hàng nhưng đáng.',
    next: 'Ở đâu vậy? Nên gọi món gì?',
  },
  'Bạn đã xem phim/đọc sách/nghe podcast nào hay gần đây chưa?': {
    answer: 'Mình mới xem một phim tài liệu về đầu bếp, xem xong muốn nấu ăn liền.',
    next: 'Đoạn nào bạn thích nhất?',
  },
  'Bạn có hay đi du lịch không? Chuyến nào bạn nhớ nhất?': {
    answer: 'Chuyến đi Hà Giang năm ngoái, đi xe máy 4 ngày.',
    next: 'Lúc nào là khó khăn nhất?',
  },
  'Nếu có thời gian rảnh dài, bạn muốn dành cho việc gì?': {
    answer: 'Mình muốn học đàn guitar cho đàng hoàng.',
    next: 'Bạn muốn đàn được bài nào đầu tiên?',
  },
  // Họp lớp / gặp lại bạn cũ
  'Lâu rồi nhỉ! Dạo này bạn thế nào?': {
    answer: 'Cũng ổn, mới chuyển nhà nên hơi bận.',
    next: 'Nhà mới ở đâu? Thấy thế nào?',
  },
  'Bạn còn liên lạc với ai trong lớp không?': {
    answer: 'Còn chơi với Hùng, tháng nào cũng đi cà phê.',
    next: 'Hùng giờ làm gì rồi?',
  },
  'Bạn còn nhớ kỷ niệm nào hồi đi học không?': {
    answer: 'Nhớ vụ cả lớp trốn tiết đi ăn kem rồi bị cô bắt gặp.',
    next: 'Sau đó bị phạt gì?',
  },
  'Giờ bạn đang làm gì, sống ở đâu?': {
    answer: 'Mình làm kế toán, đang ở Sài Gòn.',
    next: 'Sống trong đó thấy khác ngoài này nhiều không?',
  },
  'Có điều gì ở thời đó bạn thấy buồn cười nhất khi nhớ lại?': {
    answer: 'Hồi đó mình để tóc mái ngố, giờ xem ảnh không dám nhìn.',
    next: 'Ai trong lớp thay đổi nhiều nhất?',
  },
  'Bạn thấy cuộc sống bây giờ có giống điều bạn nghĩ hồi đó không?': {
    answer: 'Khác lắm, hồi đó mình định làm bác sĩ cơ.',
    next: 'Điều gì làm bạn đổi hướng?',
  },
  'Gia đình bạn dạo này thế nào?': {
    answer: 'Bố mẹ khoẻ, em gái mới vào đại học.',
    next: 'Em học ngành gì?',
  },
  'Bạn có kế hoạch gì cho năm tới không?': {
    answer: 'Mình định để dành tiền đi Nhật một chuyến.',
    next: 'Bạn muốn đến đâu ở Nhật nhất?',
  },
  // Nơi sinh hoạt chung
  'Bạn tham gia ở đây được bao lâu rồi?': {
    answer: 'Gần một năm rồi, hồi đầu nâng tạ còn run tay.',
    next: 'Giờ thấy tiến bộ nhất ở đâu?',
  },
  'Sao bạn chọn môn/hoạt động này?': {
    answer: 'Bác sĩ bảo nên vận động, thử vài môn thì hợp cái này nhất.',
    next: 'Môn nào bạn thử rồi bỏ ngay?',
  },
  'Bạn có mục tiêu nào đang theo đuổi không?': {
    answer: 'Mình muốn chạy được 10 cây số trước Tết.',
    next: 'Giờ bạn chạy được bao xa rồi?',
  },
  'Có điều gì bạn muốn mình biết sớm hơn khi mới bắt đầu không?': {
    answer: 'Đừng tập nặng quá tuần đầu, mình từng đau cơ cả tuần.',
    next: 'Còn mẹo nào cho người mới không?',
  },
  'Bạn hay đến vào khung giờ nào? Giờ nào vắng nhất?': {
    answer: 'Mình hay đến lúc 6 giờ sáng, giờ đó vắng lắm.',
    next: 'Dậy sớm vậy có khó không?',
  },
  'Bạn có theo ai/nguồn nào để học không?': {
    answer: 'Mình xem kênh YouTube của một huấn luyện viên Hàn Quốc.',
    next: 'Gửi mình tên kênh được không?',
  },
  'Bạn còn hoạt động nào khác ngoài đây không?': {
    answer: 'Tối thứ Tư mình đi học vẽ.',
    next: 'Bạn hay vẽ gì?',
  },
  'Bạn có hay rủ ai đi cùng không?': {
    answer: 'Trước đi với bạn thân, giờ bạn ấy chuyển đi nên đi một mình.',
    next: 'Hôm nào mình đi cùng nhé?',
  },
  // Người quen đã gặp vài lần
  'Lần trước bạn có nói về ___, giờ thế nào rồi?': {
    note: 'Thay ___ bằng điều họ kể lần trước (xem trong Sổ người). Ví dụ: "Lần trước bạn nói sắp chuyển nhà, giờ xong chưa?"',
    next: 'Phần nào mệt nhất?',
  },
  'Dạo này điều gì làm bạn vui nhất?': {
    answer: 'Con mèo mới nhận nuôi, tối nào về cũng ra cửa đón.',
    next: 'Bạn đặt tên nó là gì?',
  },
  'Có việc gì bạn đang mong chờ không?': {
    answer: 'Cuối tháng này mình đi đám cưới bạn thân ở Đà Nẵng.',
    next: 'Hai bạn quen nhau thế nào?',
  },
  'Có điều gì bạn đang học hoặc muốn thử không?': {
    answer: 'Mình đang tập chụp ảnh bằng máy phim.',
    next: 'Cuộn đầu tiên bạn chụp gì?',
  },
  'Bạn có gợi ý nào cho mình (về quán, sách, phim...) không?': {
    answer: 'Bạn đọc thử "Nhà giả kim" chưa? Ngắn mà dễ đọc.',
    next: 'Bạn đọc nó lúc nào? Sao lại thích?',
  },
  'Điều gì khiến bạn chọn công việc/hướng đi hiện tại?': {
    answer: 'Hồi sinh viên mình đi tình nguyện dạy học, thấy thích nên theo luôn.',
    next: 'Có học trò nào bạn nhớ không?',
  },
  'Nếu không lo gì cả, bạn muốn làm gì?': {
    answer: 'Mở một tiệm sách nhỏ có bán cà phê.',
    next: 'Tiệm của bạn sẽ trông thế nào?',
  },
  'Điều gì ở thời điểm này của cuộc sống làm bạn lo nhất?': {
    answer: 'Mình lo chuyện tiền nhà, sắp phải tự thuê một mình.',
    note: 'Câu này để nghe, không phải để khuyên. Gật đầu, rồi hỏi: "Có gì mình giúp được không?"',
  },
}
