// Nội dung trò "Một ngụm". Sửa, thêm thẻ ở đây.
// {A} là người đang đến lượt, {B} là một người khác do app gọi tên (chơi không nhập tên thì xem `anon`).
// Nguyên tắc: mỗi lần 1 ngụm, uống gì cũng được, không có thẻ nào bắt uống nhiều hoặc chê ai.

export type SipKind = 'table' | 'dare' | 'duel' | 'rule' | 'most' | 'rather' | 'rest'

export interface SipCard {
  kind: SipKind
  text: string
  /** Câu dùng khi chơi không nhập tên; không có thì {A} thành "bạn", {B} thành "người bên phải" */
  anon?: string
  /** Hai bên để chọn (Bạn chọn bên nào?) */
  sides?: [string, string]
  /** Chỉ có ở mức Vui */
  spicy?: boolean
  /** Dòng "ai uống" riêng của thẻ; để trống ('') nếu câu đã nói rõ */
  sip?: string
  /** Nút bấm giờ, tính bằng giây */
  seconds?: number
  /** Đồng hồ đếm lên để cả bàn phân xử, thay vì đếm ngược */
  stopwatch?: boolean
}

const DECLINE = 'Không muốn thì đổi câu, không ai phải uống.'

const TABLE: Omit<SipCard, 'kind'>[] = [
  { text: 'Ai từng ngủ quên trong giờ học hoặc giờ họp?' },
  { text: 'Ai đang có hơn 50 tin nhắn chưa đọc?' },
  { text: 'Ai hôm nay đã bấm hoãn báo thức?' },
  { text: 'Ai từng gửi nhầm tin nhắn cho người khác?' },
  { text: 'Ai từng nói "sắp tới rồi" khi còn chưa ra khỏi nhà?' },
  { text: 'Ai đang để pin điện thoại dưới 30%?' },
  { text: 'Ai từng vẫy tay chào nhầm người lạ?' },
  { text: 'Ai từng quên tên một người ngay sau khi họ giới thiệu?' },
  { text: 'Ai từng mua đồ về rồi chưa dùng lần nào?' },
  { text: 'Ai từng hát sai lời một bài suốt nhiều năm?' },
  { text: 'Ai từng giả vờ nghe điện thoại để khỏi phải nói chuyện?' },
  { text: 'Ai đăng ký tập gym rồi đi chưa tới 5 buổi?' },
  { text: 'Ai từng khóc vì một bộ phim hoạt hình?' },
  { text: 'Ai từng đi lạc dù đang mở bản đồ?' },
  { text: 'Ai từng cười vì một câu đùa mà mình không hiểu?' },
  { text: 'Ai mặc áo màu đen?' },
  { text: 'Ai đến muộn nhất hôm nay?' },
  { text: 'Ai sinh cùng tháng với một người trong bàn?' },
  { text: 'Ai chụp ảnh đồ ăn trước khi ăn trong tuần này?' },
  { text: 'Người có tên dài nhất bàn chọn một người uống cùng mình.', sip: 'Mỗi người 1 ngụm.' },
  { text: 'Ai từng xem lại trang cá nhân của người yêu cũ trong năm nay?', spicy: true },
  { text: 'Ai từng thích một người đang ngồi trong bàn này? Không cần nói là ai.', spicy: true },
  { text: 'Ai từng soạn một tin nhắn thật dài rồi xoá đi?', spicy: true },
  { text: 'Ai từng lỡ bấm thích một bài đăng rất cũ của người khác?', spicy: true },
  { text: 'Ai từng viện cớ bận để từ chối một buổi hẹn?', spicy: true },
]

const DARE: Omit<SipCard, 'kind'>[] = [
  { text: '{A} kể tên 5 món phở hoặc bún trong 10 giây.', seconds: 10 },
  { text: '{A} kể tên 5 tỉnh thành bắt đầu bằng chữ B trong 15 giây, tính cả tên cũ.', seconds: 15 },
  { text: '{A} nói "Nồi đồng nấu ốc, nồi đất nấu ếch" 3 lần thật nhanh, không vấp.' },
  { text: '{A} nói "Lúa nếp là lúa nếp làng" 3 lần thật nhanh, không vấp.' },
  { text: '{A} ngân nga một bài hát, không dùng lời. Cả bàn đoán trong 20 giây.', seconds: 20, sip: 'Không ai đoán ra thì {A} uống 1 ngụm.' },
  { text: '{A} diễn tả một bộ phim không dùng lời. Cả bàn đoán trong 30 giây.', seconds: 30, sip: 'Không ai đoán ra thì {A} uống 1 ngụm.' },
  { text: '{A} bắt chước một con vật do {B} chọn. Cả bàn phải đoán ra.', sip: 'Không ai đoán ra thì {A} uống 1 ngụm.' },
  { text: '{A} đứng một chân trong 20 giây. Nếu không tiện đứng, hãy giữ im lặng 20 giây.', seconds: 20 },
  { text: '{A} đếm ngược từ 30 về 0, mỗi lần bớt 3, không sai.' },
  { text: '{A} nhắm mắt và nói đúng màu áo của {B}.' },
  { text: '{A} kể một câu chuyện cười.', sip: 'Không ai cười thì {A} uống 1 ngụm.' },
  { text: '{A} khen mỗi người trong bàn một câu, không được lặp lại.' },
  { text: '{A} giữ mặt nghiêm trong 20 giây khi cả bàn chọc cười, không được chạm vào người.', seconds: 20 },
  { text: '{A} đóng vai người bán hàng, thuyết phục {B} mua chiếc cốc trước mặt trong 30 giây.', seconds: 30, sip: '{B} không mua thì {A} uống 1 ngụm.' },
  { text: '{A} đọc thực đơn hoặc một tin nhắn quảng cáo bằng giọng bản tin thời sự.' },
  { text: '{A} đặt một câu thơ lục bát có tên {B}.' },
  { text: '{A} nói 3 điều về mình, trong đó có 1 điều bịa. Cả bàn đoán điều nào bịa.', sip: 'Cả bàn đoán đúng thì {A} uống 1 ngụm.' },
  { text: '{A} cho cả bàn xem tấm ảnh thứ 10 trong điện thoại. Được xem trước và từ chối.', spicy: true, sip: DECLINE },
  { text: '{A} kể lần xấu hổ nhất trong năm nay.', spicy: true, sip: DECLINE },
  { text: '{A} đọc to tin nhắn gần nhất mình gửi. Được xem trước và từ chối.', spicy: true, sip: DECLINE },
]

// Người đến lượt tự chọn đối thủ, nên câu không gọi tên
const DUEL: Omit<SipCard, 'kind'>[] = [
  { text: 'Chọn một người và oẳn tù tì, ba ván thắng hai.' },
  { text: 'Chọn một người và nhìn vào mắt nhau. Ai cười trước thì thua.' },
  { text: 'Chọn một người và thi không chớp mắt.' },
  { text: 'Chọn một người và lần lượt kể tên trái cây. Ai bí hoặc lặp lại thì thua.' },
  { text: 'Chọn một người và lần lượt kể tên ca sĩ Việt Nam. Ai bí thì thua.' },
  { text: 'Chọn một người và chơi nối từ: "con mèo", "mèo mướp"… Ai bí thì thua.' },
  { text: 'Chọn một người và chơi chẵn lẻ. Bạn chọn chẵn hoặc lẻ, đếm 3 rồi cùng giơ ngón tay.' },
  { text: 'Chọn một người và cùng đoán giờ hiện tại, không nhìn đồng hồ. Ai lệch nhiều hơn thì thua.' },
  { text: 'Chọn một người và để họ đoán số bạn đang nghĩ, từ 1 đến 10. Họ có 3 lượt.', sip: 'Đoán trúng thì bạn uống 1 ngụm, trượt thì họ uống.' },
  { text: 'Chọn một người và nói chuyện 1 phút chỉ bằng câu hỏi. Ai lỡ trả lời thì thua.', seconds: 60 },
  { text: 'Chọn một người và cùng đếm thầm 15 giây rồi giơ tay. Ai lệch nhiều hơn thì thua.', seconds: 30, stopwatch: true, sip: 'Hai bạn nhắm mắt, cả bàn xem đồng hồ. Ai thua uống 1 ngụm.' },
  { text: 'Chọn một người và mỗi người hát một câu. Cả bàn bình chọn, ai ít phiếu hơn thì thua.' },
  { text: 'Chọn một người và đoán món ăn yêu thích của nhau.', sip: 'Ai đoán sai uống 1 ngụm, có thể cả hai cùng uống.' },
  { text: 'Chọn một người và lần lượt khen nhau. Ai ngại hoặc bật cười trước thì thua.', spicy: true },
  { text: 'Chọn một người và cùng kể lần hẹn hò tệ nhất. Cả bàn chọn chuyện tệ hơn.', spicy: true, sip: 'Người có chuyện tệ hơn được miễn, người kia uống 1 ngụm.' },
]

const RULE: Omit<SipCard, 'kind'>[] = [
  { text: 'Cấm nói từ "không".' },
  { text: 'Cấm gọi tên nhau, chỉ được gọi bằng biệt danh.' },
  { text: 'Cấm chạm vào điện thoại, trừ người đang rút thẻ.' },
  { text: 'Ai uống cũng phải cầm cốc bằng tay không thuận.' },
  { text: 'Cấm nói tiếng Anh, kể cả "ok".' },
  { text: 'Câu nào cũng phải kết thúc bằng "ạ".' },
  { text: '{A} là chủ trò. Khi {A} chạm mũi, mọi người làm theo. Ai làm sau cùng thì uống.', anon: 'Người rút thẻ này là chủ trò. Khi người đó chạm mũi, mọi người làm theo. Ai làm sau cùng thì uống.', sip: 'Mỗi lần 1 ngụm.' },
  { text: '{A} và {B} là một đội. Một người uống thì người kia uống cùng.', anon: 'Người rút thẻ này và người ngồi bên phải là một đội. Một người uống thì người kia uống cùng.', sip: 'Mỗi lần 1 ngụm. Ai không muốn thì thôi.' },
  { text: 'Cấm chỉ tay vào người khác.' },
  { text: '{A} tự đặt một luật cho cả bàn.', anon: 'Người rút thẻ này tự đặt một luật cho cả bàn.' },
]

const REST: Omit<SipCard, 'kind'>[] = [
  { text: '💧 Nghỉ một chút. Mỗi người uống vài ngụm nước lọc nhé.' },
  { text: '🍜 Ăn gì đó đi đã. Bàn còn món nào ngon?' },
  { text: '🛵 Hôm nay ai chở ai về? Đã uống cồn thì gọi xe, đừng tự lái.' },
  { text: '💬 Hỏi người bên cạnh: "Bạn ổn không?" Ai muốn dừng thì dừng, không cần lý do.' },
]

const tag = (kind: SipKind, cards: Omit<SipCard, 'kind'>[]): SipCard[] => cards.map((c) => ({ ...c, kind }))

export const SIP_CARDS: SipCard[] = [...tag('table', TABLE), ...tag('dare', DARE), ...tag('duel', DUEL), ...tag('rule', RULE)]
export const REST_CARDS: SipCard[] = tag('rest', REST)

/** Dòng "ai uống" mặc định của từng loại thẻ */
export const DEFAULT_SIP: Record<SipKind, string> = {
  table: 'Ai đúng thì uống 1 ngụm.',
  dare: 'Không làm được thì uống 1 ngụm.',
  duel: 'Ai thua uống 1 ngụm.',
  rule: 'Ai phạm thì uống 1 ngụm.',
  most: 'Đếm 1-2-3 rồi cùng chỉ tay. Người bị chỉ nhiều nhất uống 1 ngụm.',
  rather: 'Đếm 1-2-3 rồi cùng giơ tay: ô trên tay trái, ô dưới tay phải. Phe ít người hơn uống 1 ngụm.',
  rest: '',
}
