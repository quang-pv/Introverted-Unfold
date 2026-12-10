import type { Question, Rule, Sensitivity } from './types'

export const SITUATIONS: Record<string, string> = {
  colleague: 'Đồng nghiệp mới',
  party: 'Người mới quen qua bạn bè / ở tiệc',
  reunion: 'Họp lớp / gặp lại bạn cũ',
  community: 'Nơi sinh hoạt chung (gym, CLB, lớp học)',
  acquaintance: 'Người quen đã gặp vài lần',
}

const S: Sensitivity = 'safe'
const C: Sensitivity = 'careful'

const q = (situation: string, sensitivity: Sensitivity, text: string): Question => ({
  situation,
  sensitivity,
  text,
})

export const SEED_QUESTIONS: Question[] = [
  // Đồng nghiệp mới
  q('colleague', S, 'Bạn mới vào team được bao lâu rồi? Thấy mọi thứ thế nào?'),
  q('colleague', S, 'Trước đây bạn làm ở đâu/lĩnh vực nào?'),
  q('colleague', S, 'Phần việc nào bạn thích nhất ở đây?'),
  q('colleague', S, 'Bạn ở khu nào, đi làm mất bao lâu?'),
  q('colleague', S, 'Trưa bạn hay ăn ở đâu? Quanh đây có quán nào ngon không?'),
  q('colleague', S, 'Cuối tuần bạn thường làm gì?'),
  q('colleague', C, 'Bạn có định gắn bó lâu dài với nghề này không?'),
  q('colleague', C, 'Bạn quê ở đâu? Ra Hà Nội làm lâu chưa?'),
  // Người mới quen qua bạn bè / ở tiệc
  q('party', S, 'Bạn quen chủ nhà (hoặc người giới thiệu) như thế nào?'),
  q('party', S, 'Bạn làm trong lĩnh vực nào? Công việc hằng ngày ra sao?'),
  q('party', S, 'Dạo này có gì hay ho bạn đang làm không?'),
  q('party', S, 'Bạn có hay đến những buổi như thế này không?'),
  q('party', S, 'Có quán cà phê/ăn nào bạn mới khám phá gần đây không?'),
  q('party', S, 'Bạn đã xem phim/đọc sách/nghe podcast nào hay gần đây chưa?'),
  q('party', C, 'Bạn có hay đi du lịch không? Chuyến nào bạn nhớ nhất?'),
  q('party', C, 'Nếu có thời gian rảnh dài, bạn muốn dành cho việc gì?'),
  // Họp lớp / gặp lại bạn cũ
  q('reunion', S, 'Lâu rồi nhỉ! Dạo này bạn thế nào?'),
  q('reunion', S, 'Bạn còn liên lạc với ai trong lớp không?'),
  q('reunion', S, 'Bạn còn nhớ kỷ niệm nào hồi đi học không?'),
  q('reunion', S, 'Giờ bạn đang làm gì, sống ở đâu?'),
  q('reunion', S, 'Có điều gì ở thời đó bạn thấy buồn cười nhất khi nhớ lại?'),
  q('reunion', C, 'Bạn thấy cuộc sống bây giờ có giống điều bạn nghĩ hồi đó không?'),
  q('reunion', C, 'Gia đình bạn dạo này thế nào?'),
  q('reunion', C, 'Bạn có kế hoạch gì cho năm tới không?'),
  // Nơi sinh hoạt chung
  q('community', S, 'Bạn tham gia ở đây được bao lâu rồi?'),
  q('community', S, 'Sao bạn chọn môn/hoạt động này?'),
  q('community', S, 'Bạn có mục tiêu nào đang theo đuổi không?'),
  q('community', S, 'Có điều gì bạn muốn mình biết sớm hơn khi mới bắt đầu không?'),
  q('community', S, 'Bạn hay đến vào khung giờ nào? Giờ nào vắng nhất?'),
  q('community', S, 'Bạn có theo ai/nguồn nào để học không?'),
  q('community', C, 'Bạn còn hoạt động nào khác ngoài đây không?'),
  q('community', C, 'Bạn có hay rủ ai đi cùng không?'),
  // Người quen đã gặp vài lần
  q('acquaintance', S, 'Lần trước bạn có nói về ___, giờ thế nào rồi?'),
  q('acquaintance', S, 'Dạo này điều gì làm bạn vui nhất?'),
  q('acquaintance', S, 'Có việc gì bạn đang mong chờ không?'),
  q('acquaintance', S, 'Có điều gì bạn đang học hoặc muốn thử không?'),
  q('acquaintance', S, 'Bạn có gợi ý nào cho mình (về quán, sách, phim...) không?'),
  q('acquaintance', C, 'Điều gì khiến bạn chọn công việc/hướng đi hiện tại?'),
  q('acquaintance', C, 'Nếu không lo gì cả, bạn muốn làm gì?'),
  q('acquaintance', C, 'Điều gì ở thời điểm này của cuộc sống làm bạn lo nhất?'),
]

// Mẫu câu hỏi nối tiếp, dùng cho mọi tình huống
export const FOLLOW_UP_STARTERS: string[] = [
  'Rồi sao nữa?',
  'Lúc đó bạn thấy thế nào?',
  'Sao bạn lại chọn cách đó?',
  'Phần nào khó nhất?',
  'Nghe thú vị đấy, kể thêm mình nghe với?',
]

export const RULES: Rule[] = [
  {
    id: 1,
    title: 'Hỏi tiếp trước khi đổi chủ đề',
    do: 'Nghe xong thì hỏi sâu thêm về chính điều họ vừa nói.',
    avoid: 'Bỏ qua câu trả lời để nhảy sang câu kế tiếp trong danh sách.',
    why: 'Người hỏi nhiều hơn, nhất là hỏi nối tiếp, được đối phương quý hơn (Huang và cộng sự, 2017).',
  },
  {
    id: 2,
    title: 'Đi theo năng lượng của họ',
    do: 'Khi họ nói nhanh hơn, sáng mắt lên hoặc kể dài, hãy ở lại chủ đề đó.',
    avoid: 'Kéo họ về chủ đề bạn đã chuẩn bị khi họ không hứng thú.',
    why: 'Small talk là bậc thang để leo lên chủ đề cá nhân, thú vị hơn (Brooks, TALK).',
  },
  {
    id: 3,
    title: 'Hỏi, nghe, phản hồi, rồi mới chia sẻ về mình',
    do: 'Sau khi họ trả lời, bình luận hoặc nối vào điều họ nói, rồi mới kể chuyện của bạn.',
    avoid: 'Boomerasking: hỏi một câu, nghe qua loa rồi tự trả lời câu đó.',
    why: 'Boomerasking khiến bạn có vẻ vị kỷ; người ta thích người nói thẳng về mình hơn (Yeomans và Brooks, 2025).',
  },
  {
    id: 4,
    title: 'Dám đi vào chủ đề có chút cá nhân',
    do: 'Sau 1–2 phút chào hỏi, thử một câu hỏi về trải nghiệm hay quan điểm (nhóm 🟡).',
    avoid: 'Ở mãi trong chuyện thời tiết, giao thông.',
    why: 'Trò chuyện sâu ít ngượng hơn và vui hơn người ta nghĩ (Kardas, Kumar và Epley, 2021).',
  },
  {
    id: 5,
    title: 'Cho họ thấy bạn đang nghe',
    do: 'Tóm tắt ngắn điều vừa nghe, gật đầu, phản ứng bằng lời.',
    avoid: 'Im lặng nghe rồi hỏi sang chuyện khác.',
    why: 'Người đối diện chỉ biết bạn nghe qua những gì bạn nói ra ("nghe thành tiếng").',
  },
  {
    id: 6,
    title: 'Kể chuyện nhỏ và cụ thể về mình',
    do: 'Dùng một chi tiết cụ thể thay vì câu chung chung.',
    avoid: 'Trả lời cụt, hoặc độc thoại quá dài.',
    why: 'Kinh nghiệm thực hành, chưa có nghiên cứu cụ thể đi kèm. Hãy thử và ghi lại xem có hợp với bạn không.',
  },
  {
    id: 7,
    title: 'Thêm chút nhẹ nhàng, không cần pha trò',
    do: 'Một nhận xét hài hước nhẹ về tình huống chung.',
    avoid: 'Cố kể chuyện cười hay chọc người khác khi chưa quen.',
    why: 'Levity là một trong bốn trụ cột TALK của Brooks: giữ cuộc trò chuyện "lấp lánh".',
  },
  {
    id: 8,
    title: 'Để ý nhu cầu của họ, và kết thúc đàng hoàng',
    do: 'Nhường khi họ bận. Kết thúc bằng một việc cụ thể sắp tới.',
    avoid: 'Kéo dài khi họ đã mệt, hoặc biến mất không một lời.',
    why: 'Kindness trong TALK là ưu tiên nhu cầu hội thoại của đối phương.',
  },
]

// Quy tắc tập trung của tuần 1
export const FOCUS_RULE_ID = 1
