// 36 câu hỏi, 3 chặng × 12 câu, riêng tư dần.
// Dựa trên quy trình của Aron và cộng sự (1997), viết lại bằng tiếng Việt, không phải bản dịch nguyên văn:
// câu 7, 31 và 35 đã đổi ý cho hợp hoàn cảnh. Thứ tự các câu là một phần của cách làm, đừng xáo.

export interface ClosenessQuestion {
  text: string
  /** Câu trả lời mẫu, để hiểu câu hỏi muốn hỏi gì */
  example: string
  /** Câu nhạy cảm: hiện thêm lời nhắc có thể bỏ qua */
  careful?: boolean
  /** Câu có đồng hồ: mỗi người được kể trong ngần này phút */
  minutes?: number
}

export const SET_SIZE = 12

export const SETS = [
  { name: 'Làm quen', icon: '🌱', hint: 'Câu nhẹ nhàng, ai cũng có chuyện để kể.' },
  { name: 'Hiểu nhau hơn', icon: '🌿', hint: 'Kỷ niệm, ước mơ, bạn bè và gia đình.' },
  { name: 'Sâu hơn', icon: '🌳', hint: 'Những điều ít khi nói ra. Cứ chậm rãi.' },
] as const

export const QUESTIONS: ClosenessQuestion[] = [
  // --- Chặng 1: Làm quen ---
  { text: 'Nếu được mời bất kỳ ai trên đời về ăn một bữa cơm, bạn mời ai?', example: 'Mình mời ông ngoại. Ông mất khi mình còn nhỏ, mình muốn nghe ông kể chuyện hồi trẻ.' },
  { text: 'Bạn có muốn nổi tiếng không? Nổi tiếng vì điều gì?', example: 'Không hẳn. Nhưng nếu có thì mình muốn được biết tới vì viết một cuốn sách hay.' },
  { text: 'Trước khi gọi điện, bạn có nhẩm trước mình sẽ nói gì không? Vì sao?', example: 'Có, nhất là khi gọi cho người lạ. Mình sợ tự nhiên quên mất định nói gì.' },
  { text: 'Một ngày trọn vẹn với bạn trông như thế nào?', example: 'Dậy không cần báo thức, đi cà phê một mình, tối nấu cơm ăn cùng cả nhà.' },
  { text: 'Lần gần nhất bạn hát vu vơ một mình là khi nào? Còn hát cho người khác nghe?', example: 'Mới sáng nay lúc rửa bát. Còn hát cho người khác nghe thì từ lần karaoke năm ngoái.' },
  { text: 'Nếu sống đến 90 tuổi và được giữ lại cơ thể hoặc đầu óc của tuổi 30, bạn chọn cái nào?', example: 'Mình chọn đầu óc. Mình muốn nhớ được hết mọi người và mọi chuyện.' },
  { text: 'Bạn hình dung mình lúc về già sẽ ra sao?', example: 'Ở một căn nhà nhỏ có vườn, sáng tưới cây, chiều đánh cờ với hàng xóm.' },
  { text: 'Thử đoán ba điểm mà hai người có vẻ giống nhau.', example: 'Chắc cả hai đều ít nói lúc mới gặp, đều thích trời mưa và đều hay thức khuya.' },
  { text: 'Điều gì trong cuộc sống khiến bạn thấy biết ơn nhất?', example: 'Mình có một người chị mà lúc nào gọi cũng nghe máy.' },
  { text: 'Nếu thay đổi được một điều trong cách bạn được nuôi dạy, đó là điều gì?', example: 'Mình ước hồi nhỏ được khen nhiều hơn, thay vì chỉ được nhắc chỗ sai.' },
  { text: 'Trong 4 phút, kể cho người kia nghe chuyện đời bạn, càng chi tiết càng tốt.', example: 'Mình sinh ra ở một thị trấn nhỏ, nhà có ba anh em. Năm lớp 6 cả nhà chuyển lên thành phố…', minutes: 4 },
  { text: 'Nếu sáng mai thức dậy có thêm một khả năng hoặc tính cách mới, bạn muốn đó là gì?', example: 'Mình muốn bình tĩnh hơn. Chuyện nhỏ cũng làm mình lo cả ngày.' },

  // --- Chặng 2: Hiểu nhau hơn ---
  { text: 'Nếu được biết chắc một điều về bản thân, tương lai hay bất cứ chuyện gì, bạn muốn biết điều gì?', example: 'Mình muốn biết 10 năm nữa mình có thấy vui với công việc đã chọn không.' },
  { text: 'Có việc gì bạn mơ ước đã lâu mà chưa làm? Điều gì giữ bạn lại?', example: 'Đi xe máy xuyên Việt. Mình cứ chờ lúc rảnh, mà chẳng bao giờ thấy rảnh.' },
  { text: 'Bạn tự hào nhất về điều gì mình đã làm được?', example: 'Tự lo được học phí suốt bốn năm đại học.' },
  { text: 'Bạn quý điều gì nhất ở một tình bạn?', example: 'Lâu không gặp mà ngồi xuống vẫn nói chuyện được như hôm qua.' },
  { text: 'Kỷ niệm nào bạn trân trọng nhất?', example: 'Mùa hè ở nhà bà, tối cả nhà trải chiếu ngoài sân nằm ngắm trời.' },
  { text: 'Ký ức nào khó khăn nhất với bạn? Chỉ kể đến mức bạn thấy ổn.', example: 'Năm bố mình ốm nặng. Mình chưa muốn kể nhiều, nhưng đó là năm khó nhất.', careful: true },
  { text: 'Nếu biết mình chỉ còn một năm để sống, bạn có thay đổi cách sống hiện tại không? Vì sao?', example: 'Có. Mình sẽ làm ít đi và về nhà ăn cơm với bố mẹ nhiều hơn.', careful: true },
  { text: 'Tình bạn có ý nghĩa thế nào với bạn lúc này?', example: 'Ít người hơn trước, nhưng là chỗ mình được là chính mình.' },
  { text: 'Tình yêu và sự quan tâm giữ vai trò gì trong cuộc sống của bạn?', example: 'Quan trọng lắm, dù mình không giỏi nói ra. Mình hay thể hiện bằng việc làm.' },
  { text: 'Thay phiên nhau nói một điểm tốt của người kia, cho đến khi đủ năm điều.', example: 'Bạn nghe rất chăm chú. Từ đầu tới giờ bạn chưa ngắt lời mình lần nào.' },
  { text: 'Gia đình bạn có gần gũi, ấm áp không? Bạn thấy tuổi thơ mình có vui hơn phần lớn mọi người không?', example: 'Nhà mình ít nói lời tình cảm, nhưng ai cũng để phần cơm cho người về muộn.' },
  { text: 'Bạn thấy mối quan hệ giữa mình và mẹ, hoặc người đã nuôi lớn bạn, thế nào?', example: 'Hồi nhỏ hay cãi nhau, giờ lớn mới thấy hai mẹ con giống nhau.', careful: true },

  // --- Chặng 3: Sâu hơn ---
  { text: 'Mỗi người nói ba câu đúng về cả hai, bắt đầu bằng “Chúng mình…”.', example: 'Chúng mình đều đang hơi hồi hộp.' },
  { text: 'Hoàn thành câu: “Ước gì mình có ai đó để cùng chia sẻ…”', example: 'Ước gì mình có ai đó để cùng chia sẻ những chuyện vui nhỏ xíu trong ngày.' },
  { text: 'Nếu hai người trở thành bạn thân, người kia nên biết điều gì về bạn?', example: 'Khi buồn mình hay im lặng vài ngày. Không phải giận, chỉ là mình cần ở một mình.' },
  { text: 'Nói thật lòng điều bạn thích ở người kia, kể cả điều thường ngại nói với người mới quen.', example: 'Mình thích giọng nói của bạn, nghe rất yên tâm.' },
  { text: 'Kể một khoảnh khắc khiến bạn xấu hổ nhất.', example: 'Mình gọi nhầm cô giáo là “mẹ” trước cả lớp.' },
  { text: 'Lần gần nhất bạn khóc trước mặt người khác là khi nào? Còn khóc một mình?', example: 'Trước mặt người khác là ở đám cưới chị mình. Một mình thì tháng trước, sau một ngày quá mệt.' },
  { text: 'Từ đầu buổi đến giờ, điều gì ở người kia làm bạn bất ngờ theo hướng tốt?', example: 'Mình tưởng bạn nghiêm túc lắm, ai ngờ kể chuyện buồn cười vậy.' },
  { text: 'Theo bạn, có chuyện gì quá nghiêm túc để đem ra đùa không?', example: 'Ngoại hình của người khác. Mình từng bị trêu nên biết nó đau thế nào.' },
  { text: 'Nếu tối nay bạn ra đi mà không kịp nói với ai, bạn tiếc nhất điều gì chưa nói? Sao đến giờ bạn vẫn chưa nói?', example: 'Mình chưa từng cảm ơn bố đàng hoàng. Cứ định nói là lại thấy ngượng.', careful: true },
  { text: 'Nhà bạn bị cháy. Người thân và thú cưng đã an toàn, bạn còn kịp cứu một món đồ. Bạn chọn gì, vì sao?', example: 'Cuốn album ảnh gia đình, vì ảnh hồi nhỏ không có bản nào khác.' },
  { text: 'Trong gia đình, bạn sợ mất ai nhất? Vì sao?', example: 'Bà mình. Bà là người duy nhất trong nhà mình kể chuyện gì cũng được.', careful: true },
  { text: 'Kể một chuyện đang làm bạn bận lòng và hỏi người kia sẽ xử lý thế nào. Sau đó nhờ họ nói lại: họ thấy bạn đang cảm thấy ra sao về chuyện đó?', example: 'Mình phân vân có nên đổi việc không. Nếu là bạn thì bạn làm gì? Và bạn thấy mình đang thế nào khi kể chuyện này?' },
]

/** Gợi ý cho người nghe, đổi theo từng câu */
export const LISTENER_TIPS = [
  'Người nghe: hỏi thêm một câu về điều vừa nghe, rồi hãy đổi lượt.',
  'Người nghe: im lặng một chút cũng không sao, họ đang nghĩ.',
  'Người nghe: thử hỏi “Lúc đó bạn thấy thế nào?”',
  'Người nghe: chưa cần khuyên, chỉ cần nghe là đủ.',
  'Người nghe: nhắc lại một ý bạn vừa nghe, để họ biết bạn hiểu.',
]
