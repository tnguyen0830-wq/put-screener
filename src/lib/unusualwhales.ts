/**
 * Máy khách dùng chung cho Unusual Whales.
 *
 * Cùng vai trò như lib/schwab.ts (Schwab) và lib/sec.ts (SEC): một bộ giới
 * hạn tốc độ, một chỗ đặt xác thực, một kiểu lỗi. Ba tính năng dùng chung
 * module này - Congress trading, options flow, dark pool - đọc trong
 * congress.ts / flow.ts / darkpool.ts (khi làm tới).
 *
 * Xác thực đơn giản hơn hẳn SEC: một header `Authorization: Bearer <key>`,
 * không phải tự khai danh tính qua User-Agent. Xác nhận từ tài liệu API
 * thật (api.unusualwhales.com/docs) và một lượt gọi thử thật, không đoán.
 *
 * Đây là tính năng TRẢ PHÍ, tự tắt khi thiếu key - đúng khuôn mẫu Telegram/
 * web push/MD_API_TOKEN trong app này: không có biến môi trường thì coi
 * như tính năng không tồn tại, không báo lỗi. Chủ app đang dùng bản dùng
 * thử (API Trial - Weekly, hạn 7 ngày) nên đây không phải lựa chọn kỹ
 * thuật, mà bắt buộc: key có thể mất bất cứ lúc nào.
 */

const BASE = 'https://api.unusualwhales.com';

/**
 * Công tắc TẠM TẮT, tách khỏi chuyện có key hay không.
 *
 * Chủ app ngừng trả tiền Unusual Whales (12/2026) và nói rõ: "tạm bỏ nhưng
 * không xoá, lúc nào cần tôi sẽ mở sau". Chỉ việc xoá `UW_API_KEY` cũng tắt
 * được — mọi tính năng UW đã tự tắt sạch (đo 2026-12-08: cả 5 route trả
 * `configured: false`, không gọi UW lần nào, không lỗi runtime) — nhưng nó
 * có hai cái dở cho một lần tắt TẠM:
 *
 *   1. Mở lại phải đi tìm lại key. Một công tắc riêng để key nằm yên trong
 *      bảng env của Render, bật lại là đổi một chữ.
 *   2. Màn hình đọc thành "quên cấu hình" chứ không phải "đã tắt có chủ ý"
 *      — hai thứ cần hai hành động khác nhau, đúng luật tự-chẩn-đoán của
 *      repo. Câu trên màn hình giờ viết đúng cho CẢ HAI trạng thái.
 *
 * Mặc định BẬT: thiếu biến này thì hành vi y hệt trước, nên không có
 * server nào đang chạy bị tắt UW vì một lần deploy. Chỉ đúng chữ `false`
 * (hoặc `0`/`off`/`no`) mới tắt — một giá trị gõ nhầm không được phép
 * lặng lẽ tắt một tính năng trả phí.
 */
export function uwPaused(): boolean {
  const v = (process.env.UW_ENABLED ?? '').trim().toLowerCase();
  return v === 'false' || v === '0' || v === 'off' || v === 'no';
}

/** Có key THẬT trong env hay không — tách khỏi `uwConfigured()` để phần
 *  chẩn đoán nói được "key còn đó, chỉ là đang tắt". */
export function uwHasKey(): boolean {
  return !!process.env.UW_API_KEY;
}

/**
 * Điểm nghẽn DUY NHẤT quyết định mọi tính năng UW sống hay chết. Mọi nơi
 * gọi (congress/optionflow/darkpool/liveflow/gex/internals/newsfeed/…) đi
 * qua đây, nên công tắc chỉ cần đặt ở đúng một chỗ.
 */
export function uwConfigured(): boolean {
  return uwHasKey() && !uwPaused();
}

/**
 * LÝ DO THẬT khiến UW không chạy, để phần chẩn đoán không nói dối.
 *
 * Trước đây sáu chỗ (congress/optionflow/darkpool/internals/uwchain/
 * breadthprobe) cùng chép chuỗi "UW_API_KEY chưa được cấu hình". Khi công
 * tắc tạm tắt ra đời, cả sáu nói SAI: key còn nguyên trong env mà màn hình
 * bảo chưa cấu hình, tức đẩy người đọc đi đặt lại một thứ đã có. Hai trạng
 * thái cần hai hành động ngược nhau — bật công tắc, hay đặt key — nên chúng
 * phải nói hai câu, và câu đó chỉ được tính ở MỘT chỗ.
 */
export function uwOffReason(): string | null {
  if (uwPaused()) return 'Unusual Whales đang TẠM TẮT (UW_ENABLED=false trên Render)';
  if (!uwHasKey()) return 'UW_API_KEY chưa được cấu hình';
  return null;
}

export class UwError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    /** Vài trăm ký tự đầu của thân lỗi thật, để phân biệt hết hạn key với
     *  gói không mở endpoint này với lỗi mạng - ba chuyện sửa khác nhau. */
    readonly body?: string
  ) {
    super(message);
    this.name = 'UwError';
  }
}

/**
 * Trang tài liệu không ghi giới hạn theo giây/phút, chỉ có hạn mức
 * 30.000 request/ngày trên bản dùng thử. Không có con số để tuân theo
 * nên chọn mức thận trọng như đã làm với SEC, không dồn dập gọi liên tục
 * dù hạn mức ngày còn nhiều - tránh bị đánh dấu là lạm dụng.
 */
class RateLimiter {
  private times: number[] = [];
  constructor(private max: number, private windowMs: number) {}
  async take() {
    for (;;) {
      const now = Date.now();
      this.times = this.times.filter((t) => now - t < this.windowMs);
      if (this.times.length < this.max) {
        this.times.push(now);
        return;
      }
      await new Promise((r) => setTimeout(r, this.windowMs - (now - this.times[0]) + 25));
    }
  }
}
const limiter = new RateLimiter(5, 1000);

/** GET một endpoint, trả về JSON đã phân tích. `params` là query string. */
export async function uwGet<T = any>(
  path: string,
  params: Record<string, string | number | undefined> = {}
): Promise<T> {
  /* Chốt NGAY TẠI chỗ tiêu tiền, không tin nơi gọi đã kiểm `uwConfigured()`
     — cùng lý do `synthesize()` tự dọn và tự đếm lại trần ký tự (#188). Một
     nơi gọi quên kiểm sẽ bị chặn ở đây chứ không lặng lẽ gọi một API đang
     tắt. Hai lý do tách làm hai câu vì hai cách sửa ngược nhau: đặt key, hay
     bật lại công tắc. */
  if (uwPaused()) {
    throw new UwError('Unusual Whales đang TẠM TẮT (UW_ENABLED=false)');
  }
  const key = process.env.UW_API_KEY;
  if (!key) {
    throw new UwError('UW_API_KEY chưa được cấu hình');
  }

  await limiter.take();

  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined) qs.set(k, String(v));
  }
  const query = qs.toString();
  const url = `${BASE}${path}${query ? `?${query}` : ''}`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' },
  });
  const text = await res.text();

  if (!res.ok) {
    // 401/403 ở đây thường là key hết hạn (bản trial 7 ngày) hoặc gói
    // không mở endpoint này - hai chuyện khác nhau, giữ nguyên lời thật
    // của UW để phân biệt thay vì đoán.
    throw new UwError(`Unusual Whales ${res.status} cho ${path}`, res.status, text.slice(0, 300));
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new UwError(`Unusual Whales trả về thứ không phải JSON cho ${path}`, res.status, text.slice(0, 300));
  }
}
