// Chỗ duy nhất gọi Buu. Sau này có đường gọi thẳng thì chỉ thay hàm này.
// Chỉ dùng khi sếp muốn nhờ riêng. Hiện mở Telegram cho sếp chọn nhóm; lời gửi không có dữ liệu sức khoẻ nào.
import { coach } from '../core/name.js';
export const loiGoi = () => `@${coach().bot} đổi giúp buổi tập hôm nay`;
// Telegram bắt buộc link chia sẻ phải có url, nên kèm link của chính Buu (core.telegram.org/api/links, mục Share links)
export const linkGoi = () => `tg://msg_url?url=${encodeURIComponent(`https://t.me/${coach().bot}`)}&text=${encodeURIComponent(loiGoi())}`;
export function goiBuu() { location.href = linkGoi(); }
