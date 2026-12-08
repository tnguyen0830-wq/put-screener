# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm install
cp .env.example .env          # fill in SCHWAB_APP_KEY / SCHWAB_APP_SECRET at minimum
npm run dev                   # HTTPS on https://127.0.0.1:3000 (Schwab requires HTTPS callbacks)
npm run dev:http              # plain HTTP on :3000, for work that doesn't touch Schwab auth
npm run build                 # next build — this repo has no test suite or lint script
npm run start                 # next start, after build
```

There is no test runner configured. **Network from this sandbox is an allowlist, not a blackout — and the owner has now changed it.** An earlier version of this file said "no outbound network", which is wrong in a way that matters.

**CORRECTION, measured 2026-12-08: that allowlist is no longer in effect.**
`api.schwabapi.com`, `data.sec.gov` and `cdn.cboe.com` now all fail at
CONNECT with `403 connect_rejected (organization policy)` — the two keyless
hosts included. So the paragraph below describes a setting that has since
reverted to the default, not the state of this sandbox. Re-open it the same
way (the `☁ Default` chip → Edit cloud environment → Network access →
Custom), or treat every host as unreachable and measure in production. The
September reading is kept because it records which hosts are worth
re-opening and what each one answered.

**Measured 2026-09-17, after the owner set the environment's Network access to `Custom`** (claude.ai/code → the `☁ Default` chip at the composer → Edit cloud environment → Network access → Custom → *Allowed domains*, with *"Also include default list of common package managers"* left ticked): `data.sec.gov`, `www.sec.gov`, `unitedstates.github.io`, `registry.npmjs.org` and `api.github.com` all answer **200**. `cdn.cboe.com` answers 403 on `/` but **200 with 13.3 MB** on the real path `/api/global/delayed_quotes/options/_SPX.json` — the CDN simply serves no root page, and the proxy logged **zero** denials for it. Still refused: `api.schwabapi.com`, `api.unusualwhales.com`, `api.tastyworks.com`, `finviz.com`, `financialmodelingprep.com`, `api.telegram.org` — deliberately, since calling those needs credentials.

**Node's global `fetch` does NOT use `HTTPS_PROXY`; `curl` does.** Measured on the same URL in the same second: `curl` → 200, bare `fetch` → **403**. So a sandbox script that fetches an allowed host with `fetch` gets a 403 that is *its own*, not the vendor's — the #130 lesson in a new costume. Use `curl` (or configure a dispatcher) when measuring from here. This does not affect production, where there is no proxy. **Check rather than assume**: `curl -sS "$HTTPS_PROXY/__agentproxy/status"` prints the proxy state and its most recent refusals by host, and a plain `curl -o /dev/null -w "%{http_code}"` settles any one host in a second.

**The practical rule still holds for the keyed hosts** — anything needing a credential can only be verified in production, which is why the self-diagnosing idiom below matters and why real numbers from the owner's own accounts have repeatedly caught bugs the tests missed. Credentials pasted into a session live in that session's transcript, so Schwab / UW / tastytrade stay measured by the production probes (`/api/uwprobe`, `/api/ttprobe`).

For the keyless hosts that rule is now lifted, and it paid for itself the same hour: opening `data.sec.gov` turned four guesses into measurements and exposed two further real bugs (#142). **The CBOE chain shape (#109) and the portrait URLs (#133) have since been measured too (#143) — both guesses were right, and the exercise still found a comment that would have led a later reader to break the CBOE ladder.**

Verification in this repo has historically meant: `npx tsc --noEmit`, `npm run build`, small standalone Node scripts (compile a single `src/lib/*.ts` with `npx tsc <file> --outDir <tmp> --module commonjs --target es2020 --skipLibCheck --esModuleInterop`, then `require()` it from a plain `.js` test script) for pure logic, and Playwright (`playwright-core`, launched with an executablePath globbed from `/opt/pw-browsers`; **measured 2026-12-08 it is `/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`** — the directory is `chrome-linux64`, not `chrome-linux`, and the version number moves, so glob `chromium-*` and try both spellings rather than hardcoding either: a path pinned by an older session fails with "executable doesn't exist") against `next start` for UI changes — check both themes (`colorScheme: 'light'|'dark'`) and both languages where relevant.

## Two Claude accounts share this repo

The owner runs this project from two Claude accounts so work can continue when
one hits its usage limit. Both push to the same GitHub repo, so the only thing
preventing lost work is discipline about branches.

**One branch per task. Never share a branch name between accounts.** Reusing a
single long-lived branch is what actually destroys work: the other account
force-pushes and your commits are gone. Name a branch after the task
(`claude/wheel-covered-calls`), not after the session, and open a PR from it.
`--force-with-lease` is the only acceptable force, and only on a branch this
session created.

**Read what already landed before starting.** `git fetch origin main && git log
--oneline origin/main -15` costs nothing and shows whether the other account
just changed the files you were about to rewrite. Check open PRs too - work in
review is work that exists, and rewriting the same file from `main` will collide
with it at merge time.

**"What are you working on?" is a live-state question, not a memory question.**
A session's own memory of "I'm on PR #58" goes stale the moment the *other*
account merges anything - and the owner asks this exact question specifically
to route work between the two accounts, so a stale answer sends them to fix a
bug that's already merged, or skip a PR that's still genuinely open. Before
answering it, always run `git fetch origin main && git log --oneline
origin/main -15` and list open PRs - never answer from session memory alone.
The "Recent work" log below is a cheap cross-check, not a substitute for this:
it is written by whichever session happens to remember to update it, so it can
also be stale - `git log`/open PRs are the actual source of truth.

**Say which files a PR touches, in the PR body.** That is the cheapest way for
the other account to notice an overlap before it becomes a conflict.

**Do not rewrite a whole file the other account is mid-way through.** If two
tasks genuinely need the same file, they go one after the other, not in
parallel. `src/lib/i18n.tsx` and `src/components/PortfolioPanel.tsx` are the two
files nearly every change touches, so they collide most.

Merging used to wait on the owner explicitly saying "merge" for every PR. The
owner changed that: Claude now merges its own PRs automatically once its own
verification (typecheck, build, and whatever tests apply) is green — no more
waiting for a "merge" reply per PR. This still means: verify before merging,
never merge a PR with failing checks or unresolved review feedback, and still
say plainly what was merged. A PR that touches something risky or ambiguous
enough to want the owner's eyes first is still worth flagging before merging,
using judgment - "auto-merge" is not "never ask anything."

### In progress right now (update this at start, mid-task, and finish)

The owner asked for this explicitly: write down what a session is doing at
every stage, not just after merging - so asking either account "what's
happening" gets a real answer even mid-task, without waiting for a PR.

- **Starting a task** - before writing code, replace the line below with:
  date, one-line task description, and the branch name.
- **Still working / blocked / scope changed** - update that same line in
  place (e.g. "blocked on X", "turned out bigger than expected, doing Y
  first") rather than leaving a stale description sitting there.
- **Finished and merged** - delete the line here and add the real entry to
  "Recent work" below instead (with the PR number). Set this back to "Nothing
  in progress."
- **Abandoned without merging** - delete the line here and say why in one
  sentence, so the next session (or the owner) knows it was a deliberate
  stop, not a crash mid-task.

This is still just a snapshot, same caveat as "Recent work" below - a
session that forgets to update it makes it stale. `git log` / open PRs are
still the only *live* truth; this is the cheap first check before that.

2026-12-08 — Không có việc đang làm dở. Mới nhất: **tạm tắt Unusual Whales** — chủ app ngừng trả tiền UW, muốn "tạm bỏ nhưng không xoá". Công tắc `UW_ENABLED=false` đặt ở đúng điểm nghẽn `uwConfigured()`; **không xoá một dòng code UW nào** (29 file nguyên vẹn), key nằm yên trên Render nên bật lại là đổi một chữ. **Chủ app làm tiếp**: đặt `UW_ENABLED=false` trên Render, GIỮ NGUYÊN `UW_API_KEY`. Trước đó: #254 **Tab Alerts có thêm SMA 50/100/200** (ba cột riêng, báo riêng với vùng đáy xoay; thủng SMA200 là khẩn). Trước đó: #253 **Tab Alerts** (rớt gần hỗ trợ tự tính + mức giá tự đặt; đi nhờ vòng lặp cảnh báo, báo Telegram/web push của chủ app). **Chủ app làm tiếp**: mở tab Alerts, bấm Kiểm tra ngay — dòng trạng thái phải in số mã có giá; đặt thử một mức ngay trên giá hiện tại rồi bấm Kiểm tra ngay lần nữa là thấy "Đã chạm" + Telegram. Trước đó: #252 **Giọng AI đọc tiếng Việt ra tiếng Việt** (model mặc định `eleven_multilingual_v2` KHÔNG có tiếng Việt — chủ app nghe ra "không giống tiếng Việt"; giờ mặc định `eleven_flash_v2_5` + `language_code`). **Chủ app làm tiếp**: tải lại trang, bấm Nghe; dòng dưới nút phải ghi `eleven_flash_v2_5`. Trước đó: #251 **Giọng AI đọc được văn bản dài** (câu trả lời Analyze ~9.000 ký tự từng bị từ chối vì trần 8.000/lượt; giờ chia phần ≤ 3.000, phát nối tiếp, trần tổng 30.000). **ĐÃ XÁC NHẬN Ở PRODUCTION**: giọng mới `Viet - Warm & Clear Vietnamese Male` hiện trong ô giọng. Trước đó: #250 **Ô giọng ElevenLabs thấy ngay giọng vừa thêm** (nút ↻ Tải lại danh sách giọng; giọng hỏi đích danh mà thiếu thì tự hỏi lại, tối đa mỗi phút; thiếu thật thì màn hình in đúng id). Trước đó: #249 **Analyze: câu trả lời Claude đứng trên chart, nút Nghe ngay dưới tiêu đề** (dùng lại `SpeakBrief` của tab Tin tức; chỉ hiện khi Claude viết xong). Trước đó: #248 **Member history: từng người làm gì và tốn bao nhiêu** (trang Quản lý tài khoản; Claude USD ước tính từ `usage` thật, ElevenLabs theo ký tự; sổ `usage.log` cạnh `SCAN_PATH`, 90 ngày). **Chưa đo được**: lượt Claude/ElevenLabs thật — chủ app bấm một nút AI rồi mở ⚙ → Quản lý tài khoản là thấy dòng đầu tiên. Trước đó: #247 **Hình động của Learn có nút ▶ Phát / ■ Dừng** (Phát chạy LẶP, nghỉ 1,5 giây ở hình đầy đủ giữa hai lượt; Dừng dừng ngay và hình đứng yên ở trạng thái đầy đủ; lọt vào màn hình vẫn tự chạy một lượt). Trước đó: #246 **Hình nến/mẫu hình của Learn có hình động** (nến hiện lần lượt → đường giá tự vẽ → đường cổ/khung mẫu → hướng phá vỡ → chữ; chạy khi lọt vào màn hình, nút ↻ Phát lại; thêm hình cây nến hình thành trong phiên; "giảm chuyển động" thì đứng yên). Trước đó: #245 **Learn có thêm nội dung bài "Phân tích kỹ thuật căn bản" chủ app gửi** — phần mới **Xu hướng · Chỉ báo · Rủi ro** (3 bài), ba bài nến/mẫu giá thêm, Tra cứu nhanh 22 → 57 thẻ (nhóm mới **Chỉ báo**); kèm sửa bốn lỗi hiển thị CÓ TỪ TRƯỚC của tab Learn (danh sách bị dồn thành một dòng chữ, nhãn bị cắt ở mép hình, trục giá của hình put bán vẽ ngược, hình 21 DTE vẽ gamma giảm khi tới đáo hạn). Trước đó: #244 **Tab Heatmap đổi tên thành Market Data; MM Exposure và Live Flow thành tab con của nó** (mã tab nội bộ vẫn là `heatmap`; bộ nhớ cũ `tab=mmexposure`/`liveflow`/`daytrade+dtmode=mmexposure` mở lại đúng tab con). Trước đó: #243 **Plugin ECC (github.com/affaan-m/ECC) cài cho repo này, hook TẮT** — khai trong `.claude/settings.json` (`extraKnownMarketplaces` + `enabledPlugins: ecc@ecc`, `env.ECC_HOOKS_ENABLED: "false"`); chỉ có hiệu lực ở phiên MỚI mở trên repo này, và CHƯA đo được phiên cloud có thật sự nạp plugin khai ở cấp project không. Trước đó: #241 **Thanh chỉ số: GC/CL/BTC có % thật thay vì 0.00%** — route đọc `netPercentChange ?? 0`, trường đó quote hợp đồng tương lai của Schwab không có (theo tài liệu nhớ được, CHƯA đo); giờ tự tính từ `lastPrice`/`closePrice`, không tính được thì "—". **ĐÃ XÁC NHẬN Ở PRODUCTION (2026-09-29)**: chủ app thấy % của GC/CL/BTC lên thật sau deploy, tức quote futures của Schwab CÓ `closePrice` và nhánh tự tính chạy. Trước đó: #240 **Analyze: nút "Mở trên TradingView ↗" ngay dưới chart trong khối Claude** (chủ app hỏi đăng nhập TradingView trong app được không — KHÔNG được: widget nhúng là khách ẩn danh khác origin; nút này mở chart đầy đủ ở tab mới trong tài khoản của chính họ, vẽ xong chụp màn hình dán về cho Claude đọc). Trước đó: #239 **Analyze: MỘT lượt Claude thay cho hai chế độ** (chủ app: *"ghép tab đọc chỉ báo và kịch bản giá vào 1 chỗ… claude đọc hết chart, chỉ báo gex và tất cả, sau đó tin tức nói gì, sau đó kết luận lại và xu hướng sắp tới"*): tám mục theo đúng thứ tự đó, bản đồ mức giá luôn hiện. **Chủ app làm tiếp**: mở Analyze một mã, (tuỳ chọn) đính kèm ảnh chart, bấm Claude một lần — câu trả lời phải có đủ tám mục và mọi giá ở mục 6-7 phải có trong bảng mức. Trước đó: #238 **Tab Tin tức chỉ tự làm mới khi tab trình duyệt đang HIỆN** (5 phút/lần; ẩn thì dừng, quay lại sau hơn 5 phút tải đúng một lần) — để cửa sổ bỏ quên không đọc X (trả theo bài) suốt đêm. Trước đó: #237 **Analyze: chart TradingView nằm trong khối Claude, và Claude đọc ẢNH chart người dùng đính kèm** (chụp tab / chọn ảnh / dán / kéo thả, tối đa 3). Claude KHÔNG tự thấy iframe — màn hình nói thẳng. **Chưa đo**: lượt gọi Anthropic thật có ảnh và chụp tab thật — **chủ app làm tiếp**: mở Analyze trên Chrome máy tính, bấm Chụp chart này, chọn "Tab này", rồi bấm Claude; mục cuối phải nói đúng mã/khung thời gian trong ảnh. Trước đó: #236 **Tầng cảnh báo X TẮT mặc định, X ở Analyze/Tin tức đọc ít bài hơn** — ĐO ĐƯỢC từ trang usage X của chủ app: **$100,15 cho 20.030 bài ≈ $0,005 MỖI BÀI ĐỌC**, 419 lượt gọi ≈ 48 bài/lượt (gần như lượt nào cũng chạm trần 50). Bật lại tầng cảnh báo bằng `X_ALERTS=on` trên Render. **Chủ app làm tiếp**: sau khi nạp credit, xem trang usage X vài ngày — số bài/ngày phải còn vài trăm. Trước đó: #235 **Tầng cảnh báo X giãn còn ~60 phút một lần** (chủ app chọn "cách 1" sau khi báo X hết credit): X giờ chạy cùng nhịp tầng báo chí (`tick % 4`, `xDue` mặc định theo `pressDue`) chứ không mỗi 15 phút; cửa sổ 90 phút nên không sót bài, chỉ chậm tối đa ~1 giờ; `xRan: false` hiện một dòng riêng, và lô về đầy trần 50 bài (`xFull`) được nói ra vì phần cũ hơn trong giờ đó không được đọc. **Chưa đo**: credit X có thật sự đi vào tầng này không — chủ app xem trang usage X sau một ngày. Trước đó: #234 **StockTwits/Reddit "không khả dụng" giờ nói VÌ SAO** — ảnh production của chủ app: Claude viết "X không kiểm tra được (hết credits API), StockTwits và Reddit không khả dụng"; câu sau là nhánh NOT AVAILABLE, tức trang KHÔNG gửi `social` (gần như chắc là tab mở từ trước deploy #232) hoặc chính lượt hỏi `/api/analyze/social` hỏng và bị nuốt thành null. Giờ cả khối lẫn prompt nói lý do; **chủ app tải lại trang rồi bấm Claude lại**. **X hết credit trả-theo-lượng-dùng** — chưa đo ai tiêu (nghi tầng cảnh báo X #162); #235 đã giãn tầng đó còn ~60 phút; chủ app xem trang usage của X. Trước đó: #232 **Analyze: StockTwits + Reddit của mã đang mở** (chủ app: *"Thêm StockTwits và Reddit nữa"*): hai khối dưới Posts on X, Claude đọc ở mục 1 như bàn tán chưa kiểm chứng; StockTwits không cần khoá, Reddit không khoá thì thử JSON công khai, có `REDDIT_CLIENT_ID`/`SECRET` thì OAuth chỉ đọc. **Cả hai CHƯA ĐO** (sandbox bị chặn ở CONNECT). **Chủ app làm tiếp**: mở Analyze một mã sôi động — mỗi khối có bài là chạy; hỏng thì dòng cam nói bị chặn / vượt giới hạn / khoá sai kèm nguyên văn; Reddit bị chặn thì KHÔNG tự tạo khoá được nữa (#233: prefs/apps giờ đòi xin Reddit duyệt, dành cho việc kiểm duyệt) — để khối nói "bị chặn" hoặc bỏ khối. Trước đó: #231 **Analyze: bài đăng X về mã đang mở** (chủ app: *"Tôi muốn lấy từ x nữa"*): khối **Posts on X** dưới mục News (cashtag `$MÃ -is:retweet -is:reply`, một request X mỗi mã, cache 30 phút cả khi lỗi), Claude đọc ở mục 1 với nhãn bàn tán chưa kiểm chứng. **Chủ app làm tiếp**: mở Analyze một mã sôi động (TSLA/NVDA) — khối Posts on X có bài là chạy; lỗi thì dòng cam in nguyên văn lời X; rồi bấm Claude, mục 1 phải có một đoạn nói giọng điệu trên X. Trước đó: #230 **Chế độ Kịch bản giá cũng có mục "thị trường đang nói gì"** (chủ app: *"Có bảng, Claude không nói"* — app nhớ chế độ bấm lần trước, chủ app đang ở Kịch bản giá, mà #229 chỉ đưa mục đó vào chế độ Đọc chỉ số): đoạn chữ `MARKET_SECTION` dùng chung trong `moveread.ts`, là mục 1 của CẢ HAI prompt. Trước đó: #229 **Analyze: Claude nói thị trường đang nói gì về mã** (chủ app: *"khi hỏi claude, tôi muốn thêm phần tin tức của con stock đó thị trường đang nói gì khi stock đó tại sao rớt hay lên hay đi ngang"*): route `/api/ai` trước đây cố ý BỎ mảng tin — giờ Claude đọc tiêu đề (Yahoo + Google News theo tên công ty + SEC) kèm tuổi từng tin, nguồn nào hỏng, và bảng **Price move vs market** app tự tính (mã vs SPY vs ETF ngành, 1/5/20 phiên, nhãn tăng/giảm/đi ngang theo 0,5σ HV20, "kéo bởi" thị trường/ngành/riêng mã). **Chủ app làm tiếp**: mở Analyze một mã vừa có tin, bấm Claude — mục đầu phải nói mã đi cùng hay lệch thị trường và trích đúng tiêu đề có ngày. Trước đó: #228 **Ngày earnings (ER) hết trống** (chủ app: *"Tại sao analysis hay các tab đều không có ngày ER?"*): kho tastytrade chuyển từ `.cache/` (bị xoá MỖI lần deploy) sang cạnh `SCAN_PATH` (`/var/data`), đồng bộ chạy NGAY khi vòng lặp nền khởi động (trước chờ 15 phút, và vòng lặp chỉ khởi động khi có người mở Insider Trade/My Portfolio — giờ Analyze cũng khởi động nó), Analyze hỏi tastytrade riêng mã đang mở (một request, 24 giờ), Finviz "Earnings" làm đường lùi cuối (năm suy ra), và màn hình nói nguồn + vì sao thiếu + lượt đồng bộ gần nhất (kể cả lỗi tastytrade nguyên văn). **Chủ app làm tiếp**: mở Analyze một mã bất kỳ — đọc đoạn dưới "Earnings kế tiếp"; nếu nó in lỗi tastytrade thì gửi nguyên dòng đó về. Trước đó: #227 **Analyze: flow đang diễn biến ra sao** (chủ app: *"Claude trong tab analysis có coi và kết luận flow đang diễn biến ra sao không?"* — trước đó Claude THẤY bảng theo ngày nhưng không được hỏi xu hướng): `flowTrend()` so nửa đầu với nửa sau của tuần trên các phiên TRỌN VẸN (hôm nay đang giao dịch và phiên đầu cửa sổ bị loại khỏi phép so, in riêng), gắn nhãn tăng/nguội, call↔put, kỳ ngắn↔dài, vị thế mới theo ngưỡng 1,5× / 15 điểm %, dưới 3 alert mỗi nửa thì không gắn nhãn; khối **Flow trend** hiện đúng các số đó và cả hai prompt đọc chúng. **Chủ app làm tiếp**: mở Analyze một mã sôi động, đọc khối Flow trend rồi bấm Claude — câu trả lời phải dùng đúng nhãn trong bảng. Trước đó: #226 **Analyze có khối Options Flow cho mã đang mở** (chủ app: *"Flow nữa"*): tổng premium call/put và ask/bid, bảng theo ngày và theo kỳ hạn, bảng từng alert (dùng chung bảng với Live Flow), lật trang tới đủ 7 ngày (tối đa 3 trang); Claude đọc thêm hai bảng đó và 12 alert lớn nhất. **Chủ app làm tiếp**: mở Analyze một mã sôi động (SPY/TSLA) — có dòng "(2 trang)" hay "(3 trang)" nghĩa là lật trang chạy thật. Trước đó: #225 **Claude ở tab Analyze đọc thêm dữ liệu Unusual Whales của mã đang mở** (luồng quyền chọn 7 ngày, dark pool ≥ $1M 14 ngày, nghị sĩ 90 ngày; strike/mức dark pool nhiều tiền nhất vào bản đồ Kịch bản giá). Hai request UW mỗi mã, cache 10 phút. **Chủ app làm tiếp**: mở Analyze một mã, mở khối "Unusual Whales" — có số là chạy; lỗi thì dòng cam in nguyên văn lời UW. Trước đó: #224 **Analyze có chế độ "Kịch bản giá"**: app TỰ TÍNH biên dao động thị trường quyền chọn định giá (1σ/2σ, 7 và 30 ngày, từ IV) và bản đồ mức giá (vùng đáy/đỉnh xoay, SMA, Bollinger, 52 tuần, tường GEX, giá mục tiêu) kèm xác suất hàm ý vượt/chạm trong 30 ngày; Claude chỉ viết độ nghiêng + ba kịch bản có điều kiện, mọi mức giá chép từ bảng. **Chủ app làm tiếp**: mở Analyze một mã, chọn Kịch bản giá, bấm nút một lần — lượt gọi Anthropic thật chưa đo từ sandbox. Trước đó: #223 **Live Flow WebSocket: ĐO XONG — gói UW hiện tại KHÔNG có WebSocket.** Ảnh production sau #222: UW trả `401 Unauthorized` + *"Your token does not have the websocket scope. To connect to the websocket you need to upgrade your api subscription."* App giờ thôi thử lại (401/403 = trạng thái `refused`, chỉ hỏi lại sau 6 giờ hoặc khi bấm "Thử lại ngay"), mặc định mở chế độ Alert, và chế độ Alert in một dòng nói vì sao. **Chủ app quyết**: muốn từng lệnh như màn UW thì phải nâng gói API ở phía UW (giá đọc trên trang UW, không ghi ở đây); nâng xong bấm "Thử lại ngay" là biết. Trước đó: #222 **Live Flow WebSocket dùng máy khách tự viết, in NGUYÊN VĂN câu trả lời bắt tay của UW**: ảnh production sau #221 cho thấy 3 lần nối đều hỏng, 0 khung, và phép GET thường ra `400` thân trống — một câu trả lời cho câu hỏi khác (GET thiếu `Upgrade`), không nói gì về khoá hay gói. **Chủ app làm tiếp**: mở lại Live Flow → Từng lệnh sau deploy; dòng "UW trả lời yêu cầu bắt tay WebSocket: <mã>" kèm thân nguyên văn nói ra câu trả lời thật (101 = chạy luôn bằng máy khách mới; 401/403 = khoá/gói). Trước đó: #221 **WebSocket Live Flow có hạn chờ 15 giây và tự hỏi HTTP khi hỏng**: ảnh production cho thấy chế độ Từng lệnh kẹt ở "Đang nối…" (không hạn chờ = không bao giờ báo lỗi). **Chủ app làm tiếp**: mở lại Live Flow → Từng lệnh sau deploy, đợi 15 giây, chụp khối Chẩn đoán (giờ tự mở) — dòng "UW trả <mã>" nói ra gói chưa mở (403), khoá sai (401), sai địa chỉ (404) hay địa chỉ đúng (426). Trước đó: #220 **Live Flow (Alert) hết sót**: ảnh chụp production (QQQ cạnh màn UW) ĐO ĐƯỢC tên trường phía/giá của `flow-alerts` là đúng (ASK 65 · BID 35, 0 dòng "?"), nhưng MỌI lượt chạm trần 100 → app sót alert; giờ lật trang `newer_than`/`older_than` × 200 (tham số `optionflow.ts` đã chạy thật) và gõ mã là hỏi UW `ticker_symbol=` riêng mã đó. **Còn chờ chủ app**: chế độ Từng lệnh (WebSocket) chạy hay không — chưa có ảnh nào của chế độ đó. Trước đó: #219 **Live Flow có nguồn TỪNG LỆNH qua WebSocket UW** (mặc định; alert REST thành nút thứ hai). URL `wss://api.unusualwhales.com/socket?token=…`, lệnh `{"channel":"option_trades","msg_type":"join"}` và tên trường là NHỚ ĐƯỢC, WebSocket có thể là gói riêng — màn hình in mã đóng + lý do + khung điều khiển nguyên văn (đã che khoá). **Chủ app làm tiếp**: mở Live Flow trong giờ giao dịch; có dòng chạy là xong, còn không thì mở "Chẩn đoán WebSocket" và gửi nguyên khối đó về. Trước đó: #218 **Tab chính mới `Live Flow`** dựng theo màn Live Flow của Unusual Whales — nguồn là `flow-alerts` (ALERT đã lọc, không phải băng từng lệnh; từng lệnh cần WebSocket, chưa đo), phía SUY từ premium ask/bid (tên trường nhớ được — không bóc được thì cột Phía hiện `?` và màn hình in khoá thật; `/api/uwprobe` có thêm `flow-alerts` + `flow-recent` để đo). **Chủ app làm tiếp**: mở tab trong giờ giao dịch một lần — cột Phía có chữ nghĩa là tên trường đúng; toàn `?` thì gửi dòng khoá thật về. Trước đó: #217 **Patterns vào trong tab Learn** thành chế độ thứ ba (Bài học / Tra cứu nhanh / Patterns) — chiều ngược lại của #214; `'patterns'` rời `TABS`, bộ nhớ cũ `tab=patterns` mở lại vào Learn → Patterns. Trước đó: #216 **Tab MM Exposure hiện SONG SONG số app tự tính và số Unusual Whales tự tính** (mỗi panel một cặp App / Unusual Whales, mỗi bên một thang, cộng bảng so tường call/put/abs gamma trên CÙNG dải strike UW trả về). **Chưa đo được**: hai lượt gọi UW thật và tham số `expiry` của `greek-exposure/strike-expiry` — chủ app mở tab một lần là biết; kỳ lệch thì màn hình in kỳ UW thật sự trả chứ không vẽ. Trước đó: #215 **Mọi tiêu đề (khung panel + h2/h3/h4) giữ tiếng Anh ở cả hai ngôn ngữ** — mở rộng luật #189 từ tab sang tiêu đề; thân chữ vẫn theo cờ ngôn ngữ; nội dung bài Learn và các dòng `<summary>` KHÔNG đổi. Kèm: tab MM Exposure ở production in "Unexpected token '<'" (server trả HTML, chưa biết vì sao) → `lib/fetchjson.ts` in MÃ HTTP + `<title>` thật; chủ app bấm lại một lần là biết. Trước đó: #214 **Phơi nhiễm MM thành tab chính riêng `MM Exposure`** (đứng sau Daytrade) — chủ app gửi lại ảnh dashboard UW vì không tìm thấy nó ở tầng thứ ba (Daytrade → tab con). Daytrade còn hai tab con; bộ nhớ cũ `tab=daytrade`+`dtmode=mmexposure` mở lại vào thẳng tab mới. Trước đó: #213 **SPX hết trễ: lỗi #108 KHÔNG áp cho request MỘT KỲ.** Chủ app: *"Vẫn bị trễ"*. Ảnh chụp tab GEX: Schwab trả 32 kỳ · 3732 hợp đồng · **OI = 0 ở TẤT CẢ**. Nhưng ảnh chụp **bảng 0DTE của CÙNG mã, cùng ngày** hiện **open interest THẬT** và KHÔNG có dòng nguồn UW — tức chính Schwab phục vụ nó. Khác biệt duy nhất là **hình dạng request**: 0DTE hỏi MỘT kỳ đáo hạn, GEX hỏi cả cửa sổ 60 ngày. `fullChainSliced()` đã viết sẵn từ #96 để xin từng kỳ một nhưng **chỉ chạy khi Schwab trả 502 TooBigBody**, mà SPX giờ trả 200 — nấc thang đúng tồn tại và không bao giờ được gọi tới ở đúng ca cần nó; giờ chuỗi rỗng ruột cũng kích hoạt nó (#99). Chỉ mã CHỈ SỐ, chỉ MỘT lần, cache 120 giây (13 request/lượt, panel làm mới mỗi 60 giây — #78), và ghép xong VẪN bị kiểm chứ không được che mất nấc UW; REAUTH vẫn nổi lên 401 (#101). **Nửa thứ hai**: UW thật sự bị cắt trang ("8/8 kỳ, UW có 33") — #210 hỏi đúng một trang rồi từ chối; giờ lật trang thật, tên tham số `page` được **KIỂM lúc chạy** (trang sau phải mang hợp đồng MỚI, không thì là `page-ignored`), điều kiện dừng so với trang LỚN NHẤT đã thấy chứ không với `limit` đã hỏi (nếu UW chặn ở 50 thì phép so kia dựng tường GEX trên 50 hợp đồng), trần 24 request cả lượt. **Chủ app làm tiếp**: mở Heatmap → GEX với `$SPX` một lần — có dòng "Ghép từ 12 kỳ đáo hạn GẦN NHẤT…" nghĩa là hết trễ, số liệu là Schwab thời gian thực; vẫn thấy dòng CBOE nghĩa là từng kỳ cũng rỗng và khối chẩn đoán đã in con số thật. Trước đó: #212 **Bảng 0DTE đọc được — và một lỗi NÓI SAI mà chính ảnh chụp của chủ app lộ ra.** Chủ app: *"nhìn kiểu này khó bạn hãy làm cách nào dễ hiểu hơn"*. Chín cột toàn chữ số → NĂM, không bỏ đi con số nào (ô giá gộp giá giữa + hai giá chào; ô cỡ gộp khối lượng + thanh + OI), cột giá nằm SÁT strike ở cả hai bên. Ba mốc mới: vạch **giá hiện tại** chèn giữa hai strike ôm lấy giá, nền cho ô **đang trong tiền**, và khoảng cách % dưới mỗi strike — cả ba biến mất khi chưa biết spot và màn hình nói ra MỘT lần. **Nửa đáng giá hơn là lỗi nói sai**: trong ảnh, biên hiện **±0,02%** dưới tiêu đề "khoảng thị trường đang định giá", trong khi MỌI put chỉ còn giá chào bán — chữ ký của sau-giờ-đóng-cửa NGÀY ĐÁO HẠN. Số học đúng, khung thì sai: đó là **giá cuối cùng**, không phải dự báo. Nửa 0DTE trước giờ KHÔNG có ý niệm nào về phiên; giờ có **hai phép đo, cố ý không gộp** — đồng hồ (`sessionOpenAt` dùng chung với tab Bề rộng TT) trả lời "sàn có mở không", sổ lệnh (`quoteHealth`, đếm theo CHÂN) trả lời "mấy con số này có giao dịch được không". `TWO_SIDED_MIN = 0,6` đặt **TRÊN 0,5** vì ca cần bắt — nguyên một bên sổ lệnh rỗng — đúng bằng **0,50**, nên ngưỡng 0,5 sẽ bỏ lọt đúng cái nó sinh ra để bắt. **Màn hình hẹp**: `.pftable` ép `min-width: 640px` nên ở 400px cột strike — mốc của cả bảng — nằm ngoài màn hình; dưới 560px bảng thu còn ba cột (giá call · strike · giá put), hai cột cỡ bị GIẤU chứ không mất và một dòng chỉ hiện ở đúng bề ngang ấy nói ra. **Chủ app làm tiếp**: ảnh chụp cũng cho thấy Schwab trả **open interest THẬT cho SPX** (430/1117/2412… ở call, 1391/2509… ở put) và KHÔNG có dòng nguồn UW, tức Schwab phục vụ được — ngược với #108. Phép thử phân biệt rẻ nhất: mở tab GEX với `$SPX` một lần và đọc dòng nguồn — không có dòng nào (Schwab) nghĩa là lỗi đã hết hẳn; "CBOE" hoặc "Unusual Whales" nghĩa là lỗi chỉ dính request 28-kỳ còn cửa sổ 0DTE một-kỳ thì né được. Trước đó: #211 **Bảng 0DTE nối vào UW — màn hình cuối cùng chưa ăn theo thang #210.** Nó gọi thẳng `fullChain()` vì phép kiểm "dùng được" của nó là **BÁO GIÁ chứ không phải OI** (SPX trả OI = 0 ở mọi hợp đồng #108, mà bảng này chỉ cần bid/ask) — nên KHÔNG thể gọi `loadGexChain()`, phải có nấc UW riêng dùng `usableQuoteCount()`. Hỏi UW với `days: 0` (đúng kỳ hôm nay, và có ô cache riêng nên không giẫm lên tab GEX). **CỐ Ý KHÔNG có nấc CBOE**, ngược hẳn GEX: trễ 15 phút gần như vô hại với GEX vì OI chỉ đổi một lần mỗi ngày, còn bảng này hiện bid/ask và straddle của quyền chọn ĐÁO HẠN HÔM NAY — một giá chào 0DTE cũ 15 phút không phải "hơi cũ", nó là con số không giao dịch được mà trông y hệt con số giao dịch được. `nearestRows()` cắt bảng cho CẢ HAI nguồn (Schwab tự thu hẹp bằng `strikeCount`, UW trả trọn kỳ ~500 strike) với trần đặt cao hơn hẳn thứ Schwab trả nên đường cũ là phép KHÔNG LÀM GÌ; số dòng bị cắt được IN RA. **Một lỗi nhất quán lộ ra khi nối**: lỗi Schwab không-phải-400 trước đây NÉM thẳng, tức một cú hụt mạng giết cả bảng trong khi UW phục vụ được — giờ rơi xuống UW, nhưng `REAUTH_REQUIRED` vẫn ném ngay và UW không bao giờ được che mất phiên chết (#101). Trước đó: #210 **UW thành NGUỒN CHUỖI cho SPX: thang giờ là Schwab → UW → CBOE, SPX hết trễ 15 phút.** Chủ app đặt hàng thẳng sau khi #209 đo xong. Là một CHUỖI chứ không phải nguồn cấp cho panel: `option-contracts` mang greek THÔ + OI + khối lượng + NBBO dạng SỐ, nên `uwToChain()` dựng lại hình dạng Schwab y như `cboeToChain()`, và `computeGex()`/`mmexposure.ts`/trade briefing/0DTE chạy NGUYÊN SI. **Cố ý KHÔNG dùng mấy endpoint theo strike đã-nhân-sẵn** dù trông tiện hơn: đơn vị của chúng khác thang của app (SPX `call_gex` ~59.025 vs ~6,0e7 mỗi đơn vị gamma) và **UW đã áp quy ước dấu dealer sẵn**, nên áp chồng phép đổi dấu của `mmexposure.ts` sẽ LẬT NGƯỢC biểu đồ mà trông vẫn bình thường. **Phân trang vẫn CHƯA đo, nên `fetchUwChain` tự đo lúc chạy và TỪ CHỐI** thay vì trả chuỗi thiếu — 50 hợp đồng bất kỳ không phải 50 strike quanh giá, và một chuỗi thiếu cho ra tường GEX sai mà trông đúng; cụt thì nghỉ 10 phút và rơi xuống CBOE kèm lý do thật. Cache 120 giây giữ chi phí (không cache là ~12.960 request/ngày cho MỘT tab mở), trần đồng thời 2 chừa một suất cho vòng lặp nền. Không có `UW_API_KEY` thì thang đúng bằng thang cũ, không một request nào. **Chủ app làm tiếp**: mở tab GEX hoặc Phơi nhiễm MM với $SPX một lần — dòng nguồn sẽ nói UW (thời gian thực) hay CBOE (trễ 15 phút), và nếu là CBOE thì nó in luôn vì sao chuỗi UW không dùng được, tức chính là phép đo phân trang còn thiếu. Trước đó: #209 **UW CÓ gamma/delta theo strike — hai vòng đo production (SPX + SPY) trả lời XONG, và chính probe của tôi đã nói sai.** Cả 12 endpoint đều `ok:true`, không cái nào 403/404, tức gói mở hết. **Hai lỗi của probe**: (1) `GAMMA_HINTS` thiếu chữ `gex` nên `greek-exposure/strike` — **802 strike cho SPX, 483 cho SPY, có `call_gex`/`put_gex`**, tức endpoint đáng giá nhất cả vòng — bị báo `usableForExposure: false`, một **báo nhầm ÂM**, tệ hơn bẫy `price` #106 vì nó IM LẶNG; (2) probe bắn cả 12 endpoint bằng `Promise.allSettled` và ăn **429 "You have exceeded 3 concurrent requests"**, nên `oi-per-strike` CÓ THẬT lại đọc y hệt endpoint không tồn tại — probe tự làm hỏng phép đo của chính nó. **Trần 3 là của CẢ TÀI KHOẢN**, nên mọi chỗ gọi UW dùng chung; `mapWithLimit` để 2, chừa một suất cho vòng lặp cảnh báo nền. **Đường sạch nhất là `option-contracts`**: greek THÔ (`delta`, `gamma` là SỐ) + `open_interest` + `volume` + NBBO → chuyển sang hình dạng chuỗi Schwab y như `cboeToChain()`, rồi `computeGex()`/`mmexposure.ts`/trade briefing/0DTE chạy NGUYÊN SI, **một đường tính, đơn vị và quy ước dấu của chính app**. **Câu chặn đường, CHƯA đo**: SPX 30.470 hợp đồng mà `limit=50` trả đúng 50 → 610 trang là chết ở trần 3; ba bước probe mới hỏi `limit` có vượt 50 và lọc được MỘT kỳ đáo hạn không. Trước đó: #208 **Chủ app bác lại "UW không có gamma theo strike", và chủ app ĐÚNG — tôi nói quá.** Chủ app mở chính trang UW, thấy tab Gamma/Delta theo strike chạy thời gian thực. Phép đo 2026-09-06 chỉ hỏi **BA endpoint** (`greek-exposure` khoá theo `date`, `spot-exposures` khoá theo `start_time` mỗi mốc một giá, `gex-levels` bốn mức tổng) — ba phát hiện đó VẪN ĐÚNG, nhưng viết thành "không có gì UW bán trên gói này" là một khẳng định về CẢ catalogue rút ra từ ba mẫu. **Đúng hình dạng #108**: suy từ một bề mặt, bề mặt thứ hai lật ngược — bài học nằm sẵn ở đầu mục SPX và tôi vừa lặp lại nó. Nên vòng này **đo thay vì cãi**: thêm CHÍN endpoint ứng viên theo strike vào `/api/uwprobe`; tên là nhớ được chứ chưa đo, và điều đó KHÔNG sao trong một probe vì **chính lời từ chối là phát hiện** — 404 (tên sai / không tồn tại), 403 (có thật nhưng gói chưa mở, tức một quyết định mua) và 200 (có, đọc hình dạng ngay) là ba kết luận cần ba cách xử lý, nên không bao giờ được gộp thành một chữ "hỏng". Một lượt bấm ~12 request trên 30.000/ngày; cái đắt là gọi theo TỪNG MÃ trong vòng lặp nền, thứ #78 đã đốt sạch hạn mức, không phải đây. `describeShape()` tách sang `lib/uwshape.ts` (thuần, không import gì) vì giờ nó sinh ra một **kết luận chủ app sẽ hành động theo**: `usableForExposure` chỉ `true` khi payload theo strike VÀ có gamma VÀ có một cơ sở để nhân — gamma một mình không dựng được bảng nào (phơi nhiễm là gamma × OI), và một cái `true` sai đẩy chủ app đi viết cả một đường dữ liệu cho endpoint không dùng được; `deltaKeys` đếm RIÊNG chứ không gộp vào kết luận, vì thiếu delta chỉ mất panel 3 chứ không mất panel 1 và 2. **Chỗ UW thật sự thắng nếu đo ra là CÓ: chỉ SPX** — SPY/QQQ/IWM đã là chuỗi Schwab thời gian thực, còn SPX rơi xuống CBOE **trễ 15 phút** vì lỗi #108. Ba lý do phụ (hạn mức, hai đường tính trôi lệch, cơ sở `vol` vs `oi`) là ràng buộc về CÁCH dùng, chưa bao giờ là lý do nói UW không có dữ liệu. 41 khẳng định thuần (ghim NGUYÊN hai payload thật 2026-09-06 để phát hiện cũ không mất; `price` vẫn bị từ chối làm strike — bẫy #106; greek dạng chuỗi in ra bằng KIỂU — #97; payload một strike duy nhất bị loại; ba kiểu "theo strike mà vẫn không dùng được"; năm payload rác không được ném và không được ra `true`) + **kiểm bằng đột biến**: bỏ vế "phải có cơ sở để nhân" thì bộ test SAI 40/41, tức nó cắn chứ không chỉ mô tả + typecheck + build. **Chưa đo được**: chính lượt gọi UW — sandbox không tới được `api.unusualwhales.com`, đó là lý do route này tồn tại. **Chủ app mở `/api/uwprobe` một lần là biết, đọc `usableForExposure` trước tiên.** Trước đó: #207 **Daytrade có tab con thứ BA: Phơi nhiễm nhà tạo lập** — chủ app gửi ảnh dashboard Unusual Whales và đặt hàng đúng ba panel đó. Làm được vì **gamma và delta không phải dữ liệu độc quyền**, chúng là số học trên greek và open interest mà chuỗi quyền chọn đã trả — đúng lập luận tab GEX vẫn đứng trên. Mọi con số app tự tính, không lấy của UW. Dùng lại nguyên `loadGexChain()` (Schwab → CBOE) chứ không viết thang thứ hai, và một test ghim gamma cơ sở OI KHỚP `computeGex()` TỪNG STRIKE. **Chưa đo được**: chính lượt gọi Schwab/CBOE — chủ app mở tab con một lần là biết, khối chẩn đoán đã viết sẵn để nói ra chuỗi thật sự trả về gì. Trước đó: #206 **đầu trang /accounts vẽ một khung xanh RỖNG hết bề ngang** — chủ app cài app xong, cửa sổ đứng riêng mở ra `/accounts` và thấy một hộp xanh to trống trơn chỉ chứa cái icon 26px, mép dưới cắt ngang dòng tiêu đề. Nguyên nhân ĐO được: `.brand` là `display: flex`, mà flex container VẪN LÀ hộp khối, nên trong `.panel-head` (không phải flex) nó kéo dài hết ngang — 1202px trong head 1230px; `:focus-visible` vẽ viền quanh hộp đó và lượt bàn giao khi cài đặt focus vào chính link ấy. **Lỗi CÓ TỪ TRƯỚC**, không phải do phần PWA gây ra. Sửa gốc bằng `inline-flex` + biến thể `.panel-head.solohead`, và thêm chữ **"← Về app"** nhìn thấy được vì bản đã cài KHÔNG có nút back của trình duyệt. Trước đó: #205 **nút "Cài app" (PWA)** — chủ app mở trang web không thấy chữ install app, và nguyên nhân không phải giao diện: repo KHÔNG CÓ web app manifest nào, nên không trình duyệt nào coi trang này là cài được. Giờ có manifest + bộ icon + nút trên thanh đầu trang TỰ NÓI RA ba tiền đề khi trình duyệt không mời. **Chủ app làm tiếp**: deploy xong mở lại trang, bấm "Cài app" một lần. Trước đó: **probe tape DXLink (tastytrade)**  **probe tape DXLink (tastytrade)** — sau khi đường NinjaTrader dừng, còn thiếu đúng hai thứ là luồng thời gian thực và footprint; DXLink là đường DUY NHẤT đã đo được là chạy, không tốn thêm tiền, không thêm mật khẩu môi giới nào trên Render. **Chưa có tính năng** — chủ app bấm `/api/dxtapeprobe` MỘT lần TRONG GIỜ GIAO DỊCH rồi gửi JSON về; đọc `footprintRoute` và `aggregationGranted` trước tiên. Trước đó: **tab thứ MƯỜI — Daytrade bằng Schwab** (cổ phiếu trong ngày: VWAP/mốc phiên trước/khoảng mở cửa/KL tương đối từ MỘT request mỗi mã; và 0DTE: thang strike hôm nay + biên straddle ATM + khối chẩn đoán). **Chưa đo được**: chính lượt gọi Schwab — sandbox bị chặn, nên mọi thứ chạy trên payload giả; chủ app mở tab một lần là biết. **Câu hỏi nửa 0DTE sinh ra để trả lời**: chuỗi SPX rỗng-ruột-về-OI (#103/#108) có mang `bid`/`ask` không — đọc dòng `có giá chào:` trong khối chẩn đoán. Trước đó: **đường NinjaTrader/Tradovate ĐÃ DỪNG** — chủ app chụp màn hình web.ninjatrader.com và Tradovate tự nói ra: *"NQZ6 data is delayed by 10 minutes... subscribe to a CME data package"*, khớp `Market Data` = **No rows**; cộng **không có tài khoản demo** (một tài khoản `LIVE`), **Order Flow + đang ACTIVE $59/tháng đã có footprint sẵn**, Net Liquidity $200 vs NQ day margin $1.000, và Tradovate là sàn futures nên không bao giờ có cổ phiếu/0DTE SPX. **Probe chưa từng chạy và không cần chạy nữa**; `ninjatrader.ts` + `/api/ntprobe` GIỮ NGUYÊN, bật lại được khi mua gói dữ liệu CME + API Access. Đo được và đáng giữ: tên hợp đồng viết MỘT chữ số năm (`NQZ6`/`ESZ6`), tức phỏng đoán trong probe đúng. **Việc kế tiếp chủ app chọn**: tab daytrade bản Schwab (cổ phiếu + 0DTE SPX) — thứ NinjaTrader không có còn Schwab thì có. Trước đó: #200 probe NinjaTrader/Tradovate (chưa có tính năng). Trước đó: #199 chế độ **Tra cứu nhanh** trong tab Learn — 22 thẻ kiểu nến/mẫu hình (hình riêng, một câu, xác nhận khi nào theo đúng luật máy dò, bẫy, link bài học, có được app dò ở Patterns không). Trước đó: #198 tab **Patterns** (tab thứ CHÍN) — dò mẫu nến/mẫu giá trên nến ngày, bảng quét + biểu đồ nến SVG vẽ mẫu + nút Claude đọc mẫu. **Chưa đo được**: máy dò chỉ chạy trên chuỗi tổng hợp (Schwab bị chặn) — chủ app quét watchlist một lần là biết ngưỡng có ồn hay im quá; mọi ngưỡng là hằng có tên trong `lib/patterns.ts`. Trước đó: #197 tab **Learn** (tab thứ TÁM) — 22 bài song ngữ có hình SVG vẽ bằng code, ôn tập chấm tại chỗ + điểm lưu theo người, nút "Hỏi Claude về bài này", nút nhảy sang tab có dữ liệu thật. **Chưa đo được**: lượt gọi Anthropic thật của `/api/ai/learn` — chủ app bấm Hỏi một lần là biết. Trước đó: #195 nút Nghe báo SAI nguyên nhân — ElevenLabs 402 `paid_plan_required` ("gói free không gọi được giọng Voice Library qua API") bị `classifyEleven()` gộp vào `quota` nên màn hình nói "Hết ký tự tháng này" trong khi hạn mức còn nguyên; giờ là một loại lỗi riêng, nói đúng nguyên nhân và hai cách sửa. **Chủ app làm tiếp**: đổi sang một giọng ghi "premade" trong ô giọng (hoặc giọng trình duyệt) là nghe được ngay; muốn giữ giọng "Tram" thì phải nâng gói ElevenLabs. Trước đó: #194 bỏ mọi thứ mang tên tapchiphowall.com khỏi màn hình người dùng (hai link ngoài + hai dòng chú thích); chú thích trong mã nguồn và README giữ lại vì đó là lịch sử thiết kế, không ai nhìn thấy trên màn hình. Trước đó: #193 nhật ký hoạt động người nhà (phần **Hoạt động** trong ⚙ → Quản lý tài khoản: ai đang mở tab nào + đã dùng gì; Telegram một dòng khi người nhà đăng nhập). **Chưa đo được từ sandbox**: chính cái tin Telegram — `api.telegram.org` bị chặn, nên nội dung tin nhắn có test thuần nhưng lượt GỬI thì chưa; chủ app bảo người nhà đăng nhập một lần là biết. Trước đó: #192 rà bảo mật owner/member (uwprobe vào OWNER_ONLY, nút Đồng bộ UW chỉ chủ app, `symbolFileKey()` chặn traversal tên file cache). **Còn treo, cần chủ app đo ở production**: mở `/api/me` khi đã đăng nhập và đọc hai trường `ip`/`xff` — nếu `xff` có NHIỀU hơn một IP và `ip` KHÔNG phải IP thật của mình thì Render đang nối thêm vào X-Forwarded-For, tức bộ đếm chống dò mật khẩu qua mặt được và phải đổi `clientIp()` sang lấy phần tử cuối. Còn treo từ #184: hình dạng ElevenLabs khi tổng hợp audio thật (`/api/ttsprobe` chỉ đo hai endpoint miễn phí, xem README/DEPLOY.md); tab Tin tức (#181/#190/#191) — phần Nguồn trên màn hình và hình dạng ảnh/UW news vẫn là probe, chưa đo được từ sandbox; chủ app cần xác nhận lại ở production xem #191 có kéo thêm được ảnh hay không.

**ĐÃ XÁC NHẬN Ở PRODUCTION (#153):** câu trả lời RA TIẾNG VIỆT; mã mục 8-K giải mã đúng và được dùng thật; hỏng-độc-lập chạy đúng (Claude tự nói "Google News 503 nên phần tin báo chí bị thiếu, ở đây tôi bị mù một phần"). **CÒN TREO:** Google News trả **503** từ Render — chưa biết là sập tạm hay chặn dải IP trung tâm dữ liệu; #153 đã cho lỗi mang theo BODY nên lần bấm tới sẽ nói ra (trang chặn của Google viết thẳng "unusual traffic from your computer network"). Chủ app bấm lại một lần nữa là đủ để quyết: thử-lại-được hay phải bỏ hẳn Google News.

**ĐÃ XÁC NHẬN Ở PRODUCTION (#185): giọng AI ElevenLabs cho bản tóm tắt tab Tin tức chạy đúng đầu-cuối.** Chủ app đặt `ELEVENLABS_API_KEY`, cấp đúng hai quyền còn thiếu (`voices_read`, `user_read` — key ban đầu chỉ có `Text to Speech`), thêm giọng cộng đồng tiếng Việt "Tram - Friendly Southern Vietnamese" (`6Xq32rHt6oAu98TBDKfr`, `labels.language: "vi"`, `locale: "vi-VN"`, giọng nữ Nam Bộ) vào tài khoản qua Voice Library, và tự đặt `ELEVENLABS_VOICE_ID` trên Render trỏ đúng giọng đó. `/api/ttsprobe` (sau khi #185 bỏ cache) xác nhận giọng nằm trong `voices[]` và `envVoiceId` khớp — tức `pickElevenVoice()` sẽ chọn đúng "Tram" làm mặc định mà không cần chủ app chọn tay trong ô giọng. Quota vẫn 0/10.000 lúc đo (đọc `/voices` + `/user/subscription` không tốn ký tự). **Còn treo:** chủ app bấm Nghe thật trên tab để nghe chất lượng giọng — nếu ổn thì coi #184/#185 đã đóng hẳn.

**SPX: the "entitlement" conclusion was WRONG and has been corrected (#108).** The owner's thinkorswim screen, same account, 26 minutes after the API reading, shows **real open interest** on the same contracts (7800C = 5,671 while the API said 0). Open interest is exchange data, not computed locally — so the account has the data and `/marketdata/v1/chains` is not returning it. This is a Schwab **API defect** for `assetMainType=INDEX`, reported to `traderapi@schwab.com`, not something to buy. Do not restart the symbol-spelling hunt; the measurement was never the problem, the interpretation was. Full correction at the top of the GEX section.

**Known gaps nobody has claimed** (not in-progress work - listed here so the
next session can pick one up rather than rediscovering it):

- **`cache: 'no-store'` is missing from four API clients.** Measured while
  building #204: `fetch` inside a Next 14 route is patched to cache
  responses **on disk** (`.next/cache/fetch-cache`), and the body it stored
  for `/api-quote-tokens` carried the streamer token in base64. Nine modules
  in this repo already opt out (`cboe`, `eleventts`, `finviz`, `gnews`,
  `liveevents`, `news`, `newsfeed`, `profile`, `xnews`) and `tastytrade.ts`
  joined them in #204 — but `schwab.ts`, `unusualwhales.ts`, `sec.ts` and
  `ninjatrader.ts` still do not. It may well be harmless in production
  (Next honours an upstream `Cache-Control`, and Schwab prices are
  demonstrably live), so this is **unmeasured against the real hosts**, not
  a known bug — the cheap version is to add the option and stop depending on
  a header nobody here has read.

- README has an Insider Trade row in the tab table but **no section of its
  own**, unlike every other tab. So code-P-only filtering, the 10b5-1
  exclusion, and "UW is paid and self-disables without a key" are documented
  in this file for Claude but nowhere for the person using the app.
- ~~Congress disclosure lag shown only as the legal "30-45 days".~~ **Closed
  by #133**: the tab now measures the lag from the records actually on screen
  (transaction date → filing date), prints the median above the table and per
  symbol in its own column, and names 30-45 as the statutory *ceiling* rather
  than the observed number. The original observation is why it was worth
  doing: sampling 250 recently-disclosed records gave a Senate **median of
  116 days**, and **0 of 250** were trades from the last 7 days.
- SPX-in-GEX, latest state: Schwab is **not** a dead end after all. Chasing
  symbol spellings (#86-#91) was chasing the wrong thing - once the real
  error text was surfaced, SPX started returning `502 {"faultstring":"Body
  buffer overflow","errorcode":"protocol.http.TooBigBody"}`, which means
  Schwab accepted the symbol and its own gateway then refused the response
  for being too large. SPX expires almost every trading day, so 60 days ×
  every strike is tens of thousands of contracts; ordinary equities never
  come close. #92 answers that by narrowing the request instead
  (`fullChainAdaptive`: 60d/all → 21d/120 strikes → 7d/60 strikes, stopping
  at the first that fits), keeping the UW levels fallback only for when even
  the narrowest request is refused. Open question for whoever picks this up:
  the earlier `400 "Check Param Values"` responses are still unexplained -
  same symbol, different error, so something changed between then and now
  (a Schwab-side fix, or the 400 was itself a symptom of size). Worth
  watching whether 400s come back.

### Recent work (snapshot, not live truth - see the rule above)

Whichever session finishes a PR should append one line here, newest on top,
before signing off - not a full changelog, just enough that the *other*
account skimming this file sees roughly where things stand without a live git
check. Trim entries once they are clearly old news (a dozen or so is plenty).

- 2026-12-08 — **Tạm tắt Unusual Whales mà không xoá một dòng nào.** Chủ app: "bây giờ tôi không trả tiền cho unusualwhales.com nữa nên hãy tạm bỏ nhưng không xoá, lúc nào cần tôi sẽ mở sau." **Đo trước khi viết code, và phép đo gần như làm việc này thành không cần thiết**: chạy `next start` KHÔNG có key rồi curl cả năm route UW — `congress`/`optionflow`/`darkpool`/`liveflow`/`uwprobe` đều trả `configured: false`, không gọi UW lần nào, không một lỗi runtime; ba vòng lặp nền (`syncCongress`/`syncOptionFlow`/`syncDarkpool`) tự thoát sớm; Live Flow chỉ nối WebSocket KHI CÓ NGƯỜI XEM và chốt key hai lần. Tức **chỉ xoá `UW_API_KEY` là đủ tắt sạch** — app đã tự tắt đúng từ đầu. **Nhưng với một lần tắt TẠM thì nó dở hai chỗ**, và đó mới là lý do có công tắc riêng: (1) mở lại phải đi tìm lại key, trong khi một công tắc để key nằm yên trong bảng env; (2) màn hình in "Chưa cấu hình UW_API_KEY" — đọc thành *quên setup* chứ không phải *đã tắt có chủ ý* — mà hai thứ đó cần hai hành động ngược nhau, đúng luật tự-chẩn-đoán của repo. **`UW_ENABLED` đặt ở đúng điểm nghẽn `uwConfigured()`**, nơi cả 29 file UW đi qua, nên một dòng tắt tất cả. **Mặc định BẬT** (thiếu biến = hành vi y hệt trước, không server nào bị tắt oan vì một lần deploy) và **chỉ `false`/`0`/`off`/`no` mới tắt** — `UW_ENABLED=flase` vẫn là bật, vì một nguồn dữ liệu TRẢ PHÍ không được lặng lẽ tắt vì một lỗi chính tả. **Chốt ở CHỖ TIÊU TIỀN chứ không chỉ chỗ hiển thị**, đúng lối `synthesize()` tự đếm lại trần ký tự (#188): `uwGet()` ném lỗi TRƯỚC `fetch` (test ghim 0 lượt chạm mạng), và `liveflowws.ts` — đường WebSocket RIÊNG không đi qua `uwGet` — đọc công tắc ngay trong `key()`, nên hai chốt sẵn có của nó tự đúng mà không phải sửa. **Một lỗi do chính bản vá đẻ ra, bắt được vì đo lại**: bật công tắc xong, phần chẩn đoán vẫn in "UW_API_KEY chưa được cấu hình" trong khi key CÒN NGUYÊN — tức đẩy người đọc đi đặt lại một thứ đã có, đúng con lỗi đang sửa nhưng ở tầng khác; nguyên nhân là SÁU chỗ chép cùng một chuỗi (`congress`/`optionflow`/`darkpool`/`internals`/`uwchain`/`breadthprobe`), nên gom về một hàm `uwOffReason()` thay vì sửa sáu bản chép sẽ trôi lệch. Bảy khoá i18n viết lại cho ĐÚNG CẢ HAI trạng thái và nói ra cách bật lại, thay vì khẳng định key còn hay mất (màn hình không biết, đoán sai là chỉ sai đường cho người đọc). 35 khẳng định thuần (mặc định bật; 8 cách viết tắt; 8 giá trị lạ KHÔNG tắt; key nằm yên khi tắt; `UW_ENABLED=true` không dựng dậy được khi thiếu key; `uwGet` đang tắt thì 0 lượt fetch và nói đúng lý do) + typecheck + build + **đo đầu-cuối hai trạng thái** (key CÓ + tắt → "đang TẠM TẮT"; không key → "chưa được cấu hình"; key không rò vào câu trả lời ở cả 5 route) + **64 khẳng định Playwright** 2 theme × 1280/400 (ba tab Insider đều nói "đang tắt", gọi tên nguồn TRẢ PHÍ, chỉ cách bật lại, KHÔNG còn chữ "chưa cấu hình"; key không lên màn hình; 0 rò khoá i18n; 0 tràn; 0 lỗi runtime). Sửa kèm hai câu trong file này đã thành SAI (bẫy #136), cả hai đo lại hôm nay: danh sách host `Custom` đã quay về mặc định (`data.sec.gov`/`cdn.cboe.com`/`api.schwabapi.com` đều 403 ở CONNECT), và đường dẫn Chromium giờ là `chromium-1243/chrome-linux64/` chứ không `chrome-linux` — bản ghim cũ làm đúng hai lượt đo đầu của tôi chết. Touches unusualwhales.ts (công tắc + `uwOffReason`), liveflowws.ts (một dòng `key()`), congress/optionflow/darkpool/internals/uwchain/breadthprobe (mỗi chỗ một dòng), i18n (7 khoá, chỉ sửa chữ), .env.example, render.yaml, DEPLOY.md.
- 2026-10-16 — #254 **Tab Alerts: SMA 50/100/200.** Chủ app hỏi "support là dựa vào gì, SMA hay gì" (đáp: vùng đáy xoay, không phải SMA) rồi: *"Thêm cho tôi sma 50 100 200"*. `watchSmas()` (thuần, `pricealerts.ts`) tính từ CÙNG nến ngày `watchSupport` đã có (0 request thêm), dùng lại `sma()` của `support.ts`; cùng hai luật: "gần" = trên SMA ≤ `NEAR_PCT` 3% VÀ đang rớt; "vừa thủng" = dưới SMA mà giá đóng cửa 5 phiên trước còn trên SMA **của chính lúc đó** (SMA trôi — so với SMA hôm nay là so lệch thời điểm); dưới từ lâu = "dưới", không báo; chưa đủ nến → `nodata` + `value: null`, không bao giờ trung bình trên ít nến hơn. Báo RIÊNG với vùng hỗ trợ (khoá `sma-<near|broken>-<ngày>-<mã>-<kỳ>`, không đụng khoá vùng): SMA là đường nhiều người nhìn, không phải nơi giá đã bật lên, nên không gộp. Thủng SMA200 = urgent, SMA50/100 = warn. `sortRows` kéo mã có SMA gần/thủng lên đầu ngang vùng hỗ trợ. `SupportWatchRow.smas` và `PriceReport.smaNear/smaBroken` là tuỳ chọn — ảnh chụp cũ trên đĩa hiện "—" chứ không vỡ. Màn hình: ba cột SMA (giá + % + trạng thái, `--warn`/`--risk`, "trên SMA" cố ý không xanh), dòng đếm SMA, đoạn giải thích. **Lỗi bố cục chỉ ảnh chụp thấy**: 11 cột thì "−1.7% · vừa thủng" dính vào cột kế — thêm đệm phải. 22 khẳng định thuần (gần/trên/không rớt/thủng/dưới lâu/thiếu nến/không giá/SMA200 tăng nhanh vẫn tính thủng theo SMA lúc đó/khoá/mức khẩn/sắp xếp/ảnh chụp cũ) + bộ #253 62/62 + **đột biến 2 luật bị bắt** + **600 khẳng định Playwright** 2 theme × 1280/400 × vi/en × owner/member + typecheck + build. **Chưa đo được**: nến Schwab thật. Touches pricealerts.ts, pricewatch.ts, AlertsPanel.tsx, i18n.tsx (chỉ thêm `pa.sma*`), globals.css (chỉ thêm), README, CLAUDE.md.
- 2026-10-16 — #253 **Tab Alerts: mã đang rớt gần hỗ trợ (tự tính) + mức giá tự đặt.** Chủ app: *"Tôi muốn tạo tab alert, trong đó sẽ là tự báo những con stock đang rớt gần tới support hay những con stock tôi bỏ vào khi nào con stock đó rớt đúng chỗ tôi set thì báo."* Không hỏi lại, chọn mặc định và nói ra: phạm vi tự báo = `alertSymbols()` (vị thế ∪ watchlist — cùng tập với tầng báo chí/giá, cố ý KHÔNG cả rổ S&P 500); vùng hỗ trợ = `supportZones(pivotLows(historyCandles 3 năm))` + `readSupport` của tab Long-term, không đường tính thứ hai. `lib/pricealerts.ts` (thuần): `watchSupport()` — "gần" = cách tâm ≤ `NEAR_PCT` 3% **VÀ** đang rớt (thấp hơn giá đóng cửa `FALL_SESSIONS` 5 phiên trước — mã đứng yên cạnh hỗ trợ cả tháng không phải chuyện đáng rung điện thoại), "vừa thủng" = `readSupport().broken` CHỈ khi 5 phiên trước giá còn trên biên dưới (không thì vùng mất từ ba tháng trước thoả mãi mãi), không có giá → `noquote` chứ không `ok`; khoá `support-<near|broken>-<ngày>-<mã>-<tâm vùng>` (mỗi vùng một lần mỗi ngày, rớt sang vùng khác là chuyện mới); near = warn, broken = urgent. Mức giá: `parseLevelInput` (mã viết hoa + regex, giá dương hữu hạn, ghi chú 80 ký tự, hướng SUY từ giá lúc đặt — dưới giá chờ rớt, trên giá chờ lên, không biết giá → chờ rớt), `checkLevels` ghi `hitAt`/`hitPrice`, khoá `level-<id>-<armedAt>` nên Đặt lại rồi chạm lần hai cùng ngày vẫn báo. `lib/pricewatch.ts` (IO): `price-levels.json` theo NGƯỜI + ảnh chụp `support-watch.json` cạnh `SCAN_PATH` (không env mới, tmp-rename, không RAM giữa route #193); `runPriceAlerts(force)`: một `/quotes` gộp (phạm vi ∪ mã có mức), nến qua `mapWithLimit` 4 (cache ngày), ghi ảnh chụp kể cả khi hỏng (lỗi Schwab nguyên văn), đánh dấu mức chạm của MỌI người nhưng chỉ gửi mức của CHỦ APP (Telegram là kênh của chủ app). Chạy trong `runOnce()` TRƯỚC cổng kênh (bảng trong app vẫn phải đúng khi chưa có Telegram), tự gác giờ giao dịch (ngoài giờ giữ bảng cũ + nói rõ), hỏng độc lập với hai nguồn kia; `RunReport.price` mới. Route `/api/pricealerts` (GET/POST/PATCH/DELETE, mở cho người nhà — mức là của chính họ, bảng lọc theo watchlist của họ; GET bật `startAlertLoop()`), `/api/pricealerts/run` vào `OWNER_ONLY` (= `runOnce(true)`, gửi thật). Tab `'alerts'` vào `TABS`, nhãn `Alerts` cả hai ngôn ngữ (#189), đứng sau Daytrade. **Chưa đo được**: lượt quote/nến thật và tin Telegram thật — sandbox không tới Schwab (`curl` route thật ra `quoteError: REAUTH_REQUIRED` cho 62 mã, đúng nhánh nói thật). 62 khẳng định thuần (near/ok/far/broken/thủng cũ/không giá/không nến; alerts + khoá theo ngày; sort; parse 11 ca kể cả `../x`; levelHit 6 ca; checkLevels; khoá đổi sau Đặt lại) + **đột biến 2 luật** (bỏ "đang rớt", bỏ "vừa thủng" — đều bị bắt) + gate `isOwnerOnly` 5 ca + route thật qua `next start` (POST/PATCH/DELETE/run ghi đúng kho) + **472 khẳng định Playwright** 2 theme × 1280/400 × vi/en × owner/member (nav có Alerts, chip đúng `--warn`/`--risk` không `--credit`, lỗi nguyên văn, dòng kênh/người nhà, nút Kiểm tra ngay chỉ chủ app + POST đúng, bảng mức: số/gạch ngang/Đặt lại chỉ ở hàng đã chạm/PATCH+POST+DELETE đúng body/lỗi BAD_SYMBOL, 0 tràn, 0 rò khoá, 0 tiếng Việt ở EN, 0 lỗi runtime, nhớ tab qua tải lại) + typecheck + build. Touches alert-runner.ts, users.ts (một dòng OWNER_ONLY), tabs.ts, page.tsx, i18n.tsx (chỉ thêm `tab.alerts` + `pa.*`), globals.css (chỉ thêm), README, CLAUDE.md; mới lib/pricealerts.ts, lib/pricewatch.ts, api/pricealerts, api/pricealerts/run, components/AlertsPanel.tsx.
- 2026-10-15 — #252 **Giọng AI đọc tiếng Việt mà nghe không ra tiếng Việt — model mặc định không có tiếng Việt.** Chủ app sau #251: *"nghe được rồi, nhưng không giống tiếng Việt Nam"* (giọng `Thien Voice · vi, vi-southern, male, cloned`). `DEFAULT_MODEL` là `eleven_multilingual_v2`, chú thích ghi "chất lượng cao nhất cho tiếng Việt theo tài liệu nhớ được" — SAI: bảng model của ElevenLabs (đọc 2026-10-15) không có `vi` cho multilingual_v2; `vi` chỉ có ở họ v2.5 (flash/turbo = các ngôn ngữ của multilingual_v2 + hu, no, vi). Sửa: mặc định `eleven_flash_v2_5`; `NO_VIETNAMESE` (danh sách CẤM, để model mới hơn như v3 không bị chặn vì app chưa biết tên) + `modelFor(lang)` — văn bản Việt mà `ELEVENLABS_MODEL` đặt một model không có tiếng Việt thì vẫn đọc bằng mặc định; trang gửi `lang`, route chuyển xuống `synthesize()`; `language_code` (NHỚ ĐƯỢC, chưa đo) chỉ gửi cho flash/turbo v2.5 để giọng clone không trôi sang Anh ở mã cổ phiếu/con số, bị 400/422 thì hỏi lại đúng một lần không kèm nó; khoá cache có ngôn ngữ; dòng dưới nút in model THẬT từ `X-TTS-Model` thay vì model của danh sách giọng. 11 khẳng định với ElevenLabs giả (mặc định, env multilingual_v2 + vi → flash, + en → giữ, model lạ giữ, `language_code` đúng, cache, thử lại không `language_code`, khoá cache tách theo ngôn ngữ) + **96 khẳng định Playwright** 2 theme × 1280/400 × vi/en (body gửi đúng `lang`, dòng meta ghi `eleven_flash_v2_5` không còn multilingual, thứ tự/không tràn/không rò khoá/0 lỗi runtime) + typecheck + build. **Chưa đo được**: chất giọng thật và việc ElevenLabs nhận `language_code`. Touches eleventts.ts, api/tts, SpeakBrief.tsx, .env.example, DEPLOY.md, CLAUDE.md.
- 2026-10-15 — #251 **Giọng AI đọc được câu trả lời dài của tab Analyze.** Ảnh chụp production sau #250: giọng mới ĐÃ hiện trong ô (`Viet - Warm & Clear Vietnamese Male · vi, southern, male, professional`), nhưng bấm Nghe ra "Đoạn cần đọc dài 9009 ký tự, vượt trần 8000". Câu trả lời tám mục (#239) dài hơn hẳn bản tóm tắt tin mà trần 8.000/lượt (#188) được đặt cho. Không nâng trần mỗi lượt (giới hạn thật của ElevenLabs mỗi request là NHỚ ĐƯỢC, chưa đo), mà `ttsParts()` (thuần, `lib/tts.ts`) chia bản đã dọn Markdown ở ranh giới đoạn, rồi câu (dùng lại `ttsChunks`, không bộ cắt thứ hai): phần đầu ≤ 1.200 (`TTS_FIRST_PART` — chờ ít hơn trước khi nghe tiếng đầu), các phần sau ≤ 3.000; `AiSpeaker` gửi từng phần qua đúng `/api/tts` cũ (trần 8.000/lượt và cache theo văn bản giữ nguyên), tải trước phần kế lúc phần trước đang phát, in "đoạn i/N", cộng ký tự đã tốn của mọi phần; trần TỔNG `TTS_TOTAL_MAX` 30.000 vẫn từ chối cả bản thay vì đọc nửa chừng. **MỘT thẻ `<audio>` dùng lại cho mọi phần, mở khoá bằng một tích tắc WAV im lặng phát NGAY trong cú bấm** trước mọi `await`: Safari iPhone chỉ cho thẻ phát khi lần `play()` đầu nằm trong thao tác người dùng — tạo `new Audio()` mới cho phần 2 trong `onended` là bị chặn trên điện thoại (bản cũ còn `await fetch` trước `play()`, cùng rủi ro). Nạp `src` mới đặt lại `playbackRate` về `defaultPlaybackRate`, nên đặt cả hai — test ghim tốc độ 1.5× giữ nguyên qua mọi phần. 11 khẳng định thuần (đủ chữ không mất/không đảo, phần đầu ngắn, mọi phần ≤ 3.000, ranh giới đúng từ, đoạn đơn dài vẫn cắt) + **136 khẳng định Playwright** 2 theme × 1280/400 × vi/en với WAV thật (1 request mỗi phần, phát đủ N phần theo thứ tự, clip mở khoá phát ĐẦU tiên, tốc độ 1.5× ở mọi phần, tổng ký tự đúng, bấm lại không POST mới, Dừng cắt chuỗi, quá 30.000 → câu từ chối và 0 request, 0 cuộn ngang, 0 rò khoá, 0 lỗi runtime) + typecheck + build. **Chưa đo được**: Safari iPhone thật và chất giọng ở chỗ nối giữa hai phần. Touches tts.ts (thêm `ttsParts` + ba hằng), SpeakBrief.tsx (`AiSpeaker`), README, CLAUDE.md.
- 2026-10-15 — #250 **Giọng ElevenLabs mới không hiện trong ô giọng.** Chủ app đổi sang giọng `QGMQQ6AeojXOsajaB41T` và báo: *"Ô giọng không có giọng mới"*. `listVoices()` giữ danh sách 1 giờ trong RAM của route, nên giọng thêm vào tài khoản sau khi danh sách đã nạp thì phải chờ tới một giờ mới hiện — trông y hệt "thêm không được". Sửa: giọng hỏi ĐÍCH DANH (env hoặc giọng chọn) mà bản đang giữ không có thì hỏi lại ElevenLabs (`MISS_REFRESH_MS` 60 giây — trần để env trỏ vào id không tồn tại không gọi ElevenLabs mỗi lần mở trang), nút **↻ Tải lại danh sách giọng** (`?fresh=1`), `envVoiceMissing` giờ in chính id + giờ hỏi danh sách + cách sửa (Voice Library → Add to my voices / id gõ sai), `AiSpeaker` key theo danh sách để tải lại xong chọn đúng giọng mặc định mới. Lựa chọn trên màn hình VẪN thắng env (#195). 9 khẳng định thuần (giữ 1 giờ, trần 60 giây, sau 60 giây thấy giọng mới, force luôn hỏi, giọng chọn vẫn thắng) + đo route thật qua `next start` với ElevenLabs giả nạp bằng `--require` (trong 60 giây không hỏi lại, `fresh=1` hỏi ngay) + **144 khẳng định Playwright** 2 theme × 1280/400 × vi/en (dòng thiếu giọng in id đúng màu `--warn`, bấm tải lại gửi `fresh=1`, ô có 2 giọng và chọn sẵn giọng mới, dòng thiếu biến mất, Nghe gửi đúng voiceId mới, 0 cuộn ngang, 0 lỗi runtime) + typecheck + build. **Chưa đo được**: `/v1/voices` thật có trả giọng vừa Add to my voices không — chủ app bấm nút tải lại là biết. Touches eleventts.ts, api/tts, api/tts/voices, SpeakBrief.tsx, i18n.tsx (sửa `tts.ai.envVoiceMissing`, thêm `tts.ai.reload*`), README, CLAUDE.md.
- 2026-10-15 — #249 **Analyze: câu trả lời Claude đứng TRÊN chart, giọng đọc ngay dưới tiêu đề.** Chủ app: *"phần nội dung claude phải trên chart, và phần giọng đọc ngay dưới tiêu đề nhờ claude đọc"*. Trong `AiRead` thứ tự giờ là tiêu đề + nút → `SpeakBrief` (dùng lại NGUYÊN component tab Tin tức — giọng AI ElevenLabs/giọng trình duyệt, tốc độ, cache, `/api/tts` vẫn ghi sổ chi phí #248) → câu trả lời + lỗi + lời nhắc → `ChartForClaude` → UW → bản đồ mức giá. Nút Nghe CHỈ hiện khi `state === 'done'` (đọc bản đang stream là đọc nửa câu; bản bị ngắt giữa chừng không đáng tốn ký tự); lúc đang viết có dòng `ai.voiceWait` ở đúng chỗ đó để người dùng biết nút sẽ ở đâu. `tts.ai.tooLong` thôi nói "bản tóm tắt" vì giờ dùng ở hai chỗ. 80 khẳng định Playwright 2 theme × 1280/400 × vi/en (không có nút trước khi chạy; dòng chờ đúng ngôn ngữ lúc đang viết rồi biến mất; thứ tự DOM VÀ toạ độ tiêu đề < giọng < câu trả lời < chart; bấm Nghe gửi đúng câu trả lời + giọng tới `/api/tts`; 0 cuộn ngang, 0 rò khoá, 0 lỗi runtime) + typecheck + build. Touches AiRead.tsx, i18n.tsx (thêm `ai.voiceWait`, sửa chữ `tts.ai.tooLong`), globals.css (chỉ thêm `.aispeak*`), README, CLAUDE.md.
- 2026-10-11 — #248 **Member history: từng thành viên làm gì và tốn bao nhiêu.** Chủ app: *"Trong account family tôi muốn có mục history của từng thành viên coi họ làm những gì và tốn bao nhiêu credit"*. Nhật ký hoạt động (#193) trả lời "làm gì" nhưng ghi TRƯỚC lượt gọi nên không biết tiền. `lib/usage.ts` (mới) là sổ RIÊNG, ghi SAU từ con số dịch vụ tự trả: Claude → `usage` của `finalMessage()`/`messages.create` (token vào/ra — ra gồm token suy nghĩ — cache đọc/ghi) đổi USD theo bảng `PRICES` (claude-opus-5 $5/$25 mỗi triệu, cache ghi 1,25×, đọc 0,1×; nguồn bảng giá tài liệu API bản 2026-10-06; model lạ → `usd: null` chứ không 0, màn hình in `?` + `+?` cạnh tổng và nói model nào); `priceOf()` khớp TIỀN TỐ DÀI NHẤT nên `claude-opus-5-5-…` không bị tính giá `claude-opus-5`; `usage.iterations` (fallback phía server, hình dạng CHƯA đo) chỉ dùng khi mọi phần tử có model, không thì tính cả lượt theo `final.model`. ElevenLabs → số ký tự chỉ khi `!s.cached`. Vì sao sổ riêng chứ không thêm trường vào `activity.log`: nhật ký đó GỘP dòng giống nhau và cắt 14 ngày/200 dòng mỗi người — đúng cho "đang làm gì", sai cho "tháng này tốn bao nhiêu". Cùng lối append-only của #193 (route là bundle riêng), cạnh `SCAN_PATH`, không biến env mới, giữ 90 ngày, dọn khi > 2 MB. Ghi ở 7 route stream (`ai`, trade-briefing, pattern, rrg-briefing, learn, longterm/why, news/brief), dịch tiêu đề và dịch hồ sơ công ty (qua tham số `meter` mới — chỉ gọi khi thật sự gọi Claude, lượt cache = 0; hồ sơ tự chạy nên có kind `profile` riêng, ghi cho người đang mở trang) và `/api/tts`. `GET /api/users/usage` nằm dưới `/api/users` nên ĐÃ là OWNER_ONLY (người nhà 403 kể cả giả `x-ps-user: owner`, anon 401 — đo bằng curl qua middleware thật); trả tổng từ `summarize()` (hôm nay theo ngày NY / 7 / 30 ngày) + từng lượt **xếp theo `at`** (lỗi đo được: xếp theo thứ tự dòng thì dòng xen nhau từ nhiều route sai thứ tự). Màn hình `MemberUsage.tsx` trong /accounts: bảng Cost per member (bấm tên để chọn), What X spent (Chi phí đứng TRƯỚC Dùng), What X did (nhật ký lọc theo người); hai nguồn cố ý không ghép thành một dòng (ghép phải đoán, gắn tiền nhầm việc). **Lỗi bố cục chỉ ảnh chụp thấy**: ở 400px bảng chi phí đẩy cột Chi phí ra ngoài khung, rồi sau khi cho xuống dòng thì "$0.0585" bị bẻ thành "$0.0 / 585" — tiền giữ một dòng, cột giờ/"Dùng" nhường chỗ. 25 khẳng định thuần (giá, cache, hậu tố ngày, model lạ, iterations, hôm nay theo NY, unpriced không cộng, ghi/đọc + 30 lượt ghi đồng thời không mất dòng, đường dẫn hỏng không ném) + **đột biến 3 luật bị bắt** + đầu-cuối qua `next start` với máy chủ Anthropic giả (stream + không stream: $0,0585 = 4000×5+1500×25+2000×0,5 khớp tính tay; lượt dịch lấy từ cache KHÔNG ghi) + **186 khẳng định Playwright** 2 theme × 1280/400 × vi/en (tổng đúng từng người, `+?`, chọn người, bảng vừa khung, tiền không bẻ dòng, `--ink`/`--warn`, 0 rò khoá, 0 cuộn ngang, 0 lỗi runtime, người nhà mở /accounts bị đưa đi) + typecheck + build. **Chưa đo được**: lượt Claude/ElevenLabs thật. Touches 7 route AI + news/translate + ai/profile-translate + tts (mỗi chỗ một dòng ghi), newstranslate.ts + profiletranslate.ts (thêm tham số `meter`), accounts/page.tsx (một dòng), i18n.tsx (thêm `acct.hist*`, `act.kind.profile`), globals.css (chỉ thêm), README, CLAUDE.md; mới lib/usage.ts, api/users/usage, components/MemberUsage.tsx.
- 2026-10-07 — #247 **Learn: nút ▶ Phát / ■ Dừng cho hình động.** Chủ app: *"Trong tab learn phần hình ảnh động tôi muốn có nút play and stop"*. Nút ↻ Phát lại của #246 thành hai nút. `prepareFigure()` giờ trả TỔNG thời lượng một lượt (ms, 0 = hình tĩnh, không nút) thay vì boolean — tính từ đúng các độ trễ nó gắn (nến cuối + 320 ms, đường vẽ, nét đứt + 450 ms, hướng phá, chữ + 450 ms; cây nến trong phiên = `LIVE_STEPS` × `LIVE_TICK_MS`, hai hằng giờ xuất từ `learnanim.ts` và `LearnFigureExtra` dùng chung để thời lượng không lệch với thật). ▶ chạy lặp: hết lượt nghỉ `LOOP_HOLD_MS` 1,5 s ở hình đầy đủ rồi chạy lại, nút ▶ tắt + `aria-pressed` + màu `--stamp`; ■ xoá hẹn giờ, bỏ lớp `play` (mọi phần tử về trạng thái đầy đủ ngay) và phát `STOP_EVENT` để cây nến trong phiên nhảy về nến trọn vẹn — không bao giờ dừng ở hình thiếu nửa. Lọt vào màn hình vẫn tự chạy MỘT lượt (không lặp); hẹn giờ được xoá khi đổi bài/rời trang. "Giảm chuyển động" vẫn: không nút, không `play`. **195 khẳng định Playwright** 2 theme × 1280/400 × vi/en (tự chạy một lượt rồi nút về trạng thái nghỉ; ▶ chạy lại từ đầu và LẶP thật ở cả cây nến JS lẫn hình nến CSS — đo được hình đủ rồi ẩn lại; ■ giữa chừng → 64 nhịp / mọi phần tử opacity 1, không lớp `play`, 5–6 s sau vẫn đứng yên; 56 thẻ × 2 nút, chỉ thẻ "cấu tạo nến" tĩnh không có; nút nghỉ màu `--muted`, ■ tắt bị làm mờ; nút nằm trong thẻ; 0 rò khoá, 0 cuộn ngang, 0 lỗi runtime; giảm chuyển động: 0 nút) + bộ #245 chạy lại 1.448/1.448 + typecheck + build. Touches learnanim.ts, LearnFigure.tsx, LearnFigureExtra.tsx (cây nến nghe `STOP_EVENT`, chữ ↻ → ▶), i18n.tsx (bỏ `learn.replay`, thêm `learn.play`/`learn.stop`/`learn.animation`), globals.css (`.learnreplay` → `.learnplay`/`.learnplaybtn`), README, CLAUDE.md.
- 2026-10-07 — #246 **Learn: hình nến và mẫu hình có hình động.** Chủ app: *"Những mẫu hình hay nến tôi muốn có hình động cho dễ hiểu"*. Hình vẫn là SVG TĨNH render từ server (đúng hình cuối — tắt JS, "giảm chuyển động", chụp màn hình đều thấy đủ); chuyển động là một lớp phủ: `components/learnanim.ts` `prepareFigure()` gắn lớp + `animation-delay` lên phần tử ĐÃ CÓ theo thứ tự người giảng vẽ — nến `.lf-c` lần lượt (≤ 150 ms/nến, tổng ≤ 1,8 s để chuỗi 60 nến của hình chỉ báo không chạy 9 giây) → polyline nét liền tự vẽ (`pathLength=1` + `stroke-dashoffset`), nhiều đường thì lần lượt (cờ: cột → lá → cú bung) → mọi thứ nét đứt (đường cổ, biên, khung đánh dấu mẫu) → `.lf-tgt` (hướng phá) → chữ. Lớp `play` trên `<svg>` mới chạy CSS (`backwards` giữ trạng thái "from" trong lúc chờ), đặt bởi `IntersectionObserver` (40% hiện) đúng một lần; nút **↻ Phát lại** (`learn.replay`) gỡ/gắn lại `play` + phát `PLAY_EVENT`. Hình không có nến/đường (gates, score, cấu tạo nến) không có nút. `prefers-reduced-motion: reduce` → không `play`, không nút. Hình mới `candle-live` (bài 1, ý từ bài gốc chủ app gửi): giá chạy 64 nhịp bên trái, cây nến + bốn mức mở/cao/thấp/đóng lớn dần bên phải; đứng ở trạng thái cuối cho tới `PLAY_EVENT`; nằm trong `[data-noanim]` để `prepareFigure` không đụng. Kiểm: typecheck + build + **115 khẳng định Playwright** hình động 2 theme × 1280/400 × vi/en (nến cuối và chữ còn ẩn ở 120 ms, hiện đủ khi xong; thứ tự trễ đường giá < đường cổ < hướng phá < chữ; stroke-dashoffset về 0; cây nến trong phiên giữa chừng < 64 nhịp, xong = 64, ↻ chạy lại từ đầu; 56/57 thẻ có nút — trừ đúng "cấu tạo nến" tĩnh; màu nút `--muted`; 0 cuộn ngang; 0 lỗi runtime; chế độ giảm chuyển động: 0 nút, 0 `play`, mọi thứ hiện) + bộ #245 chạy lại 1.448/1.448. Touches LearnFigure.tsx (vỏ + lớp `lf-c`/`lf-tgt`), LearnFigureExtra.tsx (`LiveCandle`, lớp), learn/{types,candles}.ts (hình mới), i18n.tsx (thêm `learn.replay`), globals.css (chỉ thêm), README, CLAUDE.md; mới components/learnanim.ts.
- 2026-10-07 — #245 **Tab Learn nhận bài "Phân tích kỹ thuật căn bản" chủ app gửi (artifact `claude.ai/artifact/U7WJDBMtUPYJxzYit2b91C`).** So với Learn sẵn có rồi chỉ thêm phần còn thiếu: phần mới `ta` (**Xu hướng · Chỉ báo · Rủi ro**: xu hướng + đường xu hướng + đổi vai; MA/khối lượng/RSI/MACD/Bollinger theo ĐÚNG bộ số tab Analyze in — SMA20/50/200, RSI 14, MACD 12/26/9, BB 20/2; ghép tín hiệu + R:R + cỡ lệnh từ điểm cắt lỗ, và một điều bài gốc không nói: luật "lời ≥ 2× lỗ" KHÔNG áp nguyên cho người BÁN put — với họ rủi ro nằm ở khối lượng và chỗ đặt strike, trỏ về bốn giới hạn 5/20/50/30), ba bài nến thêm vào cuối phần Nến (`candles2.ts`: marubozu/con xoay/họ doji; cụm 2–3 nến; ba đỉnh/đáy, nêm, cờ đuôi nheo, chữ nhật, cốc-tay cầm, đáy tròn, kênh) — tổng 28 bài, năm phần. Tra cứu nhanh 22 → **57 thẻ** (`reference2.ts`), nhóm mới `indicator`, xếp theo nhóm; chỉ ba thẻ họ doji mang `patternId: 'doji'` (máy dò thấy mọi nến thân ≤ 10% biên độ nhưng gọi chung là doji), các thẻ khác nói thẳng "app chưa tự dò". **36 hình mới vẽ từ DỮ LIỆU** (`LearnFigureExtra.tsx`: bộ nến [o,h,l,c] đóng khung nét đứt, mẫu đường trên lưới 0–100, và chỉ báo tính THẬT trên một chuỗi giá có hạt giống cố định nên server/trình duyệt vẽ y hệt) — gọi từ nhánh mặc định của `LearnFigure`, id thiếu dữ liệu vẫn rơi vào khung "?". **Bốn lỗi có từ trước, đo mới thấy**: (1) `Para` chỉ thành danh sách khi MỌI dòng là `- `, nên 16 đoạn kiểu "ba luật:\n- …" trong các bài cũ hiện thành một dòng chữ với gạch đầu dòng giữa câu — giờ gom khối văn/danh sách; (2) 6 nhãn trong hình cũ tràn mép SVG (bị cắt), đo bằng `getBBox()`; (3) hình lãi/lỗ của put bán dùng `scale()` — thang DỌC, đảo chiều — cho trục ngang, nên giá thấp nằm bên phải trong khi chú thích ghi "theo giá cổ phiếu →"; (4) hình 21 DTE vẽ ở `xs(45 − d)` nên gamma GIẢM khi tới đáo hạn, ngược chính bài. Kiểm: `validateLessons()` sạch + test thuần (thứ tự phần, 28 bài, 57 thẻ, xếp nhóm, id duy nhất, không chữ Việt trong bản EN, hình mồ côi bị bắt) + typecheck + build + **1.448 khẳng định Playwright** 2 theme × 1280/400 × vi/en (đi qua cả 28 bài: 0 hình thiếu, 0 nhãn hình MỚI tràn mép, 0 rò khoá, 0 danh sách bị dồn, 0 cuộn ngang; 57 thẻ, 6 nút nhóm, nhóm Chỉ báo đúng 5 thẻ, thẻ → mở đúng bài, nến xanh đúng `--credit` từng theme, 0 lỗi runtime). Touches i18n.tsx (thêm `learn.sec.ta`, `learn.ref.group.indicator`), LearnPanel.tsx (`Para`), LearnFigure.tsx (nối hình mới + sửa 4 hình cũ), learn/{types,index,reference}.ts, README, CLAUDE.md; mới components/LearnFigureExtra.tsx, learn/{candles2,ta,reference2}.ts.
- 2026-10-02 — #244 **Heatmap → Market Data, và MM Exposure + Live Flow vào làm tab con.** Chủ app: *"cột heatmap sẽ đổi tên thành Market Data. MM exposure, live flow sẽ vô tab Market data"*. Chỉ đổi NHÃN `tab.heatmap` → `Market Data` (cả hai ngôn ngữ, #189); mã tab nội bộ CỐ Ý giữ `'heatmap'` vì đổi mã là làm mồ côi bộ nhớ trình duyệt (`put-screener:tab`), nhật ký Hoạt động và `seeIn.tab` của Learn trong khi người dùng chỉ thấy nhãn. `HEATMAP_SUBS` thêm `mmexposure`/`liveflow` (thứ tự Heatmap · Fear & Greed · RRG · GEX · MM Exposure · Live Flow · Internals), hai tên rời `TABS` (nhịp báo Hoạt động giờ gửi `heatmap`), khoá `tab.mmexposure`/`tab.liveflow` GIỮ vì màn Hoạt động in `tab.<tên>` cho bản ghi cũ. **Di trú bộ nhớ**: hai tên đã rời TABS nên `readRememberedOneOf` trả null — `page.tsx` đọc giá trị THÔ như #217 làm với `patterns`: `tab=mmexposure`/`liveflow` → Market Data + đúng tab con, `tab=daytrade`+`dtmode=mmexposure` → Market Data → MM Exposure. Câu chữ đã thành sai được sửa (#136): ba nút "Xem thật" của Learn ("Heatmap → GEX/RRG/Internals"), câu RRG của tab Đầu tư dài hạn, câu GEX của MM Exposure, câu người nhà dùng được tab nào; `validateLessons()` biết hai tab con mới. 97 khẳng định Playwright 2 theme × 1280/400 × vi/en (thanh tab chính có Market Data và KHÔNG còn Heatmap/MM Exposure/Live Flow; đúng bảy tab con theo thứ tự; MM Exposure và Live Flow mở đúng panel; nhớ qua tải lại; 0 cuộn ngang; 0 rò khoá; 0 lỗi runtime; bốn ca di trú bộ nhớ) + `validateLessons()` sạch + typecheck + build. Touches page.tsx, tabs.ts, i18n.tsx (sửa `tab.heatmap` + 3 câu, thêm `hm.subMm`/`hm.subLiveFlow`), learn/{index,candles,gex,types}.ts (chỉ chữ + danh sách tab con), README, CLAUDE.md.
- 2026-09-29 — #243 **Cài plugin ECC cho put-screener, hook TẮT.** Chủ app muốn cài `github.com/affaan-m/ECC` cho cả tài khoản; ECC không có trong danh mục plugin của claude.ai nên không cài cấp tài khoản từ đây được — phiên cloud (kể cả trên điện thoại) chỉ thấy plugin khai trong settings của CHÍNH repo, nên chủ app chọn khai ở put-screener. `.claude/settings.json` (mới): marketplace `ecc` trỏ GitHub `affaan-m/ECC`, `enabledPlugins: {"ecc@ecc": true}`, `env: {"ECC_HOOKS_ENABLED": "false"}`. **Vì sao tắt hook** (chủ app chọn): hook của ECC chạy trước/sau MỌI lệnh Bash/Edit — ví dụ cổng "Fact-Forcing Gate" chặn `npm run dev` — và repo này đã có quy trình kiểm riêng. **ĐO chứ không đoán**, trên bản clone: công tắc nằm ở `scripts/lib/hook-flags.js` (env `ECC_HOOKS_ENABLED` → `CLAUDE_PLUGIN_OPTION_HOOKS_ENABLED` → `ecc/setup.json`), và mọi dispatcher (`run-with-flags`, `pre-bash-dispatcher`, `posttooluse-dispatcher`, `bash-hook-dispatcher`) đọc `isHookEnabled()`; chạy `pre-bash-dispatcher` với lệnh `npm run dev`: bật thì từ chối kèm "[Fact-Forcing Gate]", tắt thì thoát 0 không in gì; Stop hook qua run-with-flags cũng im. Tiến trình node của hook vẫn KHỞI ĐỘNG ở mỗi sự kiện, chỉ thoát ngay. **Chi phí phải biết**: `claude plugin details` báo ~43,6k token nạp sẵn MỖI phiên (386 skill, 68 agent, một MCP server chrome-devtools) — tắt hook không giảm con số này; gỡ bằng cách xoá dòng trong `enabledPlugins`. **Chưa đo được**: phiên cloud có nạp plugin khai ở cấp project hay không — mở một phiên mới trên repo này là biết (thấy skill/lệnh của ECC). Touches .claude/settings.json (mới), CLAUDE.md.
- 2026-09-29 — #241 **Thanh chỉ số: % của GC/CL/BTC hết kẹt ở 0.00%.** Chủ app: *"GC lên là hàng % không thấy lên, BTC và CL cũng vậy"*. `/api/tape` đọc `changePercent: quote.netPercentChange ?? 0` — trường đó có ở cổ phiếu/chỉ số nhưng quote HỢP ĐỒNG TƯƠNG LAI của Schwab (theo tài liệu nhớ được, chưa đo) mang `futurePercentChange` thay vào, nên ba dòng futures luôn in "▲ 0.00%": "không biết" thành "giá đứng yên". `lib/tapequote.ts` (thuần) `tapeChange()`: `netPercentChange` nếu Schwab gửi → tự tính `(last − close)/close` → từ `netChange` → `null`. **Cố ý KHÔNG đọc `futurePercentChange`**: đơn vị (phân số hay %) chưa ai đo, đoán sai là lệch 100 lần mà vẫn trông hợp lý. Số 0 thật của Schwab vẫn giữ là 0. Route trả thêm `pctFrom` và `quoteKeys` (chỉ dòng futures) để lần đo sau thấy trường thật; màn hình in "—" màu `--muted` kèm tooltip khi không tính được. 10 khẳng định thuần + 56 khẳng định Playwright 2 theme × 1280/400 × vi/en (GC/CL đúng %, BTC null ra "—" không phải 0.00%, màu `--muted`/`--risk`, tooltip đúng ngôn ngữ, 0 lỗi runtime) + typecheck + build. **Chưa đo được**: quote futures thật của Schwab (`closePrice` có mặt không). Touches api/tape, TickerTape.tsx, i18n.tsx (thêm `tape.noPct`), globals.css (chỉ thêm), CLAUDE.md; mới lib/tapequote.ts.
- 2026-09-29 — #240 **Analyze: nút "Mở trên TradingView ↗" trong khối Claude.** Chủ app hỏi đăng nhập tài khoản TradingView trong app được không: KHÔNG — widget nhúng (`s.tradingview.com/external-embedding`) là khách ẩn danh khác origin, không có đăng nhập, không có layout/chỉ báo/hình vẽ đã lưu, TradingView không có API tài khoản cá nhân, và trình duyệt chặn cookie bên thứ ba. Đường thật: mở chart đầy đủ ở tab riêng (đã đăng nhập ở đó), vẽ, chụp màn hình, dán về (#237). Nút là một `<a target="_blank" rel="noopener noreferrer">` tới `tradingview.com/chart/?symbol=<mã TV>` — `tradingViewChartUrlFor(tv)` mới trong `links.ts` nhận mã ĐÃ viết kiểu TradingView, và `tradingViewChartUrl()` cũ giờ gọi nó (một chỗ dựng URL). Dòng chú thích nói thẳng: nút "Chụp chart này" chỉ chụp tab app này, không chụp tab TradingView — chọn tab kia trong hộp chia sẻ thì cắt theo toạ độ của trang app là cắt sai. 80 khẳng định Playwright 2 theme × 1280/400 × vi/en (một link, href đúng `NYSE%3ABRK.B`, tab mới + noopener, nhãn/chú thích đúng ngôn ngữ, màu nút đúng `--on-navy`/`--navy` không gạch chân, nằm trong khung nhìn, 0 cuộn ngang, 0 rò khoá, 0 lỗi runtime) + typecheck + build. Touches links.ts, ChartForClaude.tsx, i18n.tsx (thêm `ci.openTv`/`ci.openTvNote`), globals.css (chỉ thêm), README, CLAUDE.md.
- 2026-09-29 — #239 **Analyze: gộp "Đọc chỉ số" và "Kịch bản giá" thành MỘT lượt đọc.** Chủ app muốn Claude đọc hết (chart, chỉ báo, GEX, mọi thứ), rồi tin tức, rồi kết luận và xu hướng sắp tới — trong khi app bắt chọn một trong hai chế độ, mỗi chế độ chỉ trả lời một nửa. `system()` trong `airead.ts` giờ là prompt DUY NHẤT, tám mục theo đúng thứ tự chủ app nói: 1 chart (có ảnh thì đọc ảnh trước; không có thì đọc cấu trúc giá từ bảng + bản đồ và NÓI RA là không có ảnh), 2 chỉ báo + biến động, 3 gamma, 4 dòng tiền UW, 5 `MARKET_SECTION` (tin tức + bàn tán), 6 kết luận (đồng thuận/mâu thuẫn + nghĩa với người bán put), 7 xu hướng 1 tuần–1 tháng (nghiêng + ba kịch bản + mức vô hiệu), 8 điều làm yếu nhận định; ~900 chữ. Luật "không dự đoán giá" của chế độ đọc được thay bằng luật của chế độ kịch bản: được nói nghiêng và kịch bản CÓ ĐIỀU KIỆN, nhưng mọi giá ở mục 6-7 phải chép từ bản đồ (#224), xác suất là giá quyền chọn hàm ý. `outlookSystem()` bị xoá (outlook.ts chỉ còn phần tính); route luôn nối `outlookFacts()` sau bảng; `mode` trong body bị bỏ qua (trang mở từ trước deploy vẫn chạy); `chartImageRules()` bỏ tham số `mode`, ảnh chuyển từ mục phụ cuối lên mục 1. Màn hình: bỏ hàng nút chế độ (`.aimodes`, `aiMode` trong bộ nhớ thành vô hại), bản đồ mức giá luôn hiện (miễn phí), `ai.idle` nói thứ tự, `ai.fullCaveat` mới (tiêu đề tin chỉ là tiêu đề, kịch bản có điều kiện) — `ai.caveat` giữ vì Trade Briefing và RRG dùng. 27 khẳng định thuần (neo hai đầu, tám mục đúng thứ tự, `MARKET_SECTION` nguyên văn, câu không-ảnh vs có-ảnh, luật ảnh trước neo cuối, bản EN không rò tiếng Việt, luật cũ đã bỏ) + đột biến đổi tên mục 6 bị bắt + **144 khẳng định Playwright** 2 theme × 1280/400 × vi/en với máy chủ Anthropic giả (không còn nút chế độ kể cả khi bộ nhớ cũ là `outlook`, nhãn nút đúng, bản đồ hiện trước khi bấm, khối chart đứng trước bản đồ, body không mang `mode`, prompt thật có tám mục + bảng + bản đồ sau tin tức, có ảnh thì ảnh trước chữ và mục 1 đổi câu, lời nhắc cuối mới, 0 rò khoá, 0 cuộn ngang, 0 lỗi runtime) + typecheck + build. **Chưa đo được**: câu trả lời Anthropic thật dài ~900 chữ. Touches airead.ts, outlook.ts (xoá prompt), chartimage.ts, moveread.ts (chỉ chú thích), uwsummary.ts (chỉ chú thích), api/ai, AiRead.tsx, OutlookMap.tsx (chỉ chú thích), i18n.tsx (sửa `ai.idle`, thêm `ai.fullCaveat`, bỏ `ai.mode.*`/`ol.run`/`ol.idle`/`ol.caveat`), globals.css (bỏ `.aimodes`), README, CLAUDE.md.
- 2026-09-29 — #238 **Tab Tin tức thôi tự làm mới khi không ai nhìn.** Chủ app đồng ý lời đề nghị sau #236: `NewsPanel` hỏi `/api/news` mỗi 5 phút bất kể trình duyệt có đang hiện, mà nguồn X (khi đặt `X_NEWS_ACCOUNTS`) tính tiền theo bài đọc và cache X server chỉ 15 phút — một cửa sổ bỏ quên qua đêm là ~96 lượt đọc X mỗi cột mỗi ngày không ai xem. `lib/newspoll.ts` (thuần) `autoRefreshDue(visible, lastAt, now)`: ẩn thì KHÔNG bao giờ; chưa tải hoặc quá một nhịp (5 phút = `CACHE_MS` của server) thì có. Panel kiểm mỗi phút + nghe `visibilitychange` (quay lại sau hơn một nhịp → đúng một lượt tải, không chờ phút kế); `lastFetchRef` ghi ngay lúc BẮT ĐẦU tải (đồng hồ giả của Playwright bắt được: lượt tải chưa xong khi nhịp kiểm phút sau chạy thì bắn lượt thứ hai — mạng chậm ngoài đời cũng vậy) và ghi lại cả khi HỎNG để nguồn đang chết không bị hỏi mỗi phút; đồng hồ "N phút trước" cũng dừng khi ẩn. Nút Làm mới không đổi. `nw.intro` và README nói ra luật mới. 8 khẳng định thuần + **Playwright với `page.clock` giả** 2 theme × 1280/400 × vi/en (đúng 1 lượt đầu; không tải trước 5 phút; tải sau 5 phút khi hiện; MỘT GIỜ ẩn = 0 lượt; quay lại = đúng 1 lượt; ẩn-hiện nhanh = 0; nút Làm mới vẫn chạy; câu giới thiệu đúng ngôn ngữ; 0 rò khoá; 0 cuộn ngang; 0 lỗi runtime) + typecheck + build. **Bẫy công cụ ghi lại**: glob `**/api/news?*` của Playwright khớp CẢ `/api/news/translate` (`?` = một ký tự bất kỳ) nên lượt đo đầu đếm dư — dùng hàm so `pathname`. Touches NewsPanel.tsx, i18n.tsx (chỉ sửa `nw.intro`), README, CLAUDE.md; mới lib/newspoll.ts.
- 2026-09-29 — #237 **Analyze: Claude đọc ảnh chart TradingView.** Chủ app: *"lúc hỏi claude có phần add thêm chart tradingview vào để claude phân tích luôn"*, chọn "nhúng chart + gửi ảnh". Chart TradingView là iframe khác origin nên app KHÔNG đọc được bên trong (cùng giới hạn tab Bề rộng TT) — thứ Claude đọc được là ảnh. Chart chuyển từ dưới mục News vào CHÍNH khối Claude (một chart duy nhất; theme giờ theo theme đã phân giải — `useResolvedTheme()` tách từ `TradingViewInternals.tsx` — thay vì cứng `light`), kèm bốn cách đính kèm: **Chụp chart này** (`getDisplayMedia` với `preferCurrentTab`; cắt bằng Region Capture `CropTarget` nếu có, không thì `cropBox()` theo toạ độ; người dùng chia sẻ cửa sổ/màn hình thay vì tab thì KHÔNG cắt và nói ra `ci.notTab`; trình duyệt không có `getDisplayMedia` — điện thoại — thì không hiện nút và nói cách khác), **Chọn ảnh**, **dán** (chỉ bắt khi clipboard có ảnh, dán chữ vào ô mã vẫn như cũ), **kéo thả**. Ảnh thu nhỏ cạnh dài 1568px, JPEG 0,9 trên nền trắng, trong trình duyệt; không lưu ở đâu; xoá khi đổi mã (hỏi mã B kèm chart mã A là sai im lặng). `lib/chartimage.ts` (thuần): `parseChartImages()` — route KHÔNG tin client: loại sai kiểu/không phải base64/quá 4,5 MB, cắt ở 3, mỗi ảnh bị loại ghi lý do và prompt nói số ảnh bị loại; `chartImageRules()` chèn vào system prompt TRƯỚC neo ngôn ngữ cuối (neo hai đầu #148) và CHỈ khi có ảnh: kiểm mã + khung thời gian trong ảnh trước, chỉ tả thứ nhìn thấy, **bảng số do code tính thắng giá đọc bằng mắt từ trục ảnh**, chế độ Kịch bản giá thì mọi giá vẫn phải chép từ bản đồ (#224), chữ trong ảnh là dữ liệu, không khuyến nghị mua/bán. Không có ảnh thì prompt GIỐNG HỆT main (đã so từng byte). Khối ảnh đứng TRƯỚC khối chữ trong tin nhắn user. 34 khẳng định thuần + **260 khẳng định Playwright** 2 theme × 1280/400 × vi/en (đúng một chart và nằm trong khối Claude, cấu hình theme/locale đúng; chọn ảnh 1800px → 1568×871; dán ảnh thêm, dán chữ không thêm; chụp tab qua `getDisplayMedia` giả trả luồng canvas → thêm, không cảnh báo; đầy 3 thì hai nút tắt và dòng `--warn`; thumbnail cao bằng nhau; request thật tới Anthropic giả: 3 khối image trước text, luật ảnh nằm trước neo cuối ở cả hai chế độ; đổi mã → xoá ảnh và prompt về dạng chuỗi; chia sẻ màn hình → `ci.notTab` màu `--warn`; từ chối quyền → câu lỗi; không có `getDisplayMedia` → không có nút chụp; 0 cuộn ngang, 0 rò khoá, 0 lỗi runtime) + typecheck + build. **Lỗi bố cục đo được**: ảnh dọc (chụp ở màn hình hẹp) kéo cả hàng thumbnail cao lệch — `align-items: flex-start` + ô cao cố định `object-fit: contain`. **Chưa đo được**: lượt gọi Anthropic thật có ảnh và chụp tab thật (headless không có hộp chọn chia sẻ). Touches api/ai, airead.ts + outlook.ts (chỉ thêm tham số `extra`), AiRead.tsx, AnalysisPanel.tsx (chart chuyển chỗ), TradingViewInternals.tsx (chỉ import), i18n.tsx (thêm `ci.*`), globals.css (chỉ thêm), README, CLAUDE.md; mới lib/chartimage.ts, components/ChartForClaude.tsx, components/useResolvedTheme.ts.
- 2026-09-28 — #236 **X quá đắt để chạy nền — đo được, và cắt ở ba chỗ.** Chủ app gửi trang usage của X: **$100,15 cho 20.030 bài đọc ≈ $0,005 mỗi bài**, **419 lượt gọi ≈ 48 bài mỗi lượt**. Tức #235 (giãn còn ~60 phút) không đủ: cashtag của mã sôi động luôn có hơn 50 bài mới nên mỗi lượt vẫn ~$0,24, và chạy suốt ngày vẫn ~$6-17/ngày. Số lượt/ngày (12-92) thấp hơn 96 vì vòng lặp chỉ khởi động khi có người mở tab và dừng mỗi lần deploy. (1) Tầng cảnh báo X thành **opt-in**: `xAlertsEnabled()` đọc `X_ALERTS` (on/1/true/yes), tắt thì 0 request kể cả nút Chạy thử ngay; `EventReport.xEnabled` + dòng `al.xOff` nói rõ tắt có chủ ý và cách bật — khác "chưa cấu hình" và "chưa tới lượt"; bản ghi cũ thiếu trường đọc như đang bật. (2) `xsymbol.MAX_RESULTS` 25→10 (mức thấp nhất X nhận). (3) Nguồn X tab Tin tức `max_results` 50→15. 27 khẳng định (công tắc env 10 giá trị, tắt → 0 request qua `collectXAlerts` thật, `collectEventAlerts` tắt → không gọi nhưng vẫn báo `xConfigured`) + đột biến "luôn bật" bị bắt (8 sai) + 256 khẳng định Playwright 2 theme × 1280/400 × vi/en × 5 trạng thái + typecheck + build. Touches xalerts.ts, liveevents.ts, xsymbol.ts, newsfeed.ts, AlertSettings.tsx, i18n.tsx (thêm `al.xOff`), README, DEPLOY.md, .env.example, CLAUDE.md.
- 2026-09-28 — #235 **Tầng cảnh báo X chạy ~60 phút một lần thay vì 15.** Chủ app báo X hết credit trả-theo-lượng-dùng, nghe giải thích hai cách rồi chọn giãn nhịp. Thiết kế #162 cho rằng gộp lô + `since_id` là đủ rẻ để hỏi mỗi tick — nhưng X tính tiền theo BÀI ĐỌC, mỗi lô mỗi lượt đọc tới 50 bài của mã sôi động, 96 lượt/ngày bất kể giờ. `collectEventAlerts` thêm tham số `xDue` (mặc định = `pressDue`, tức `tick % 4 === 0` từ vòng lặp; nút Chạy thử ngay vẫn hỏi X luôn), không đến hạn thì X không được gọi. Cửa sổ `X_FRESH_MS` 90 phút > nhịp 60 phút nên không bài nào rơi khỏi cửa sổ; cái mất là tốc độ. `EventReport` thêm `xRan` (trạng thái thứ ba, cùng lý do `pressRan`: "lượt này chưa hỏi" ≠ "đã hỏi, không có gì") và `xFull` — lô về đầy `X_MAX_RESULTS` (50) nghĩa là bài cũ hơn trong khoảng đó KHÔNG được đọc (X trả mới nhất trước rồi `since_id` nhảy qua), trước đây im lặng, giờ in `--warn`. Màn hình: `al.xWait` khi chưa tới lượt; bản ghi server cũ thiếu `xRan` đọc như đã chạy. Sau deploy lượt X đầu tiên chờ ~60 phút (tick 4), và `.cache/x-since.json` mất khi deploy nên lượt đầu sau deploy đọc đủ trần. 11 khẳng định với module giả (không đến hạn → 0 lượt gọi X nhưng vẫn báo `xConfigured`; đến hạn → đúng 1; `xDue=false` tách khỏi báo chí; đếm lô đầy/không đầy qua `collectXAlerts` thật) + đột biến "X luôn chạy" bị bắt (4 khẳng định sai) + 184 khẳng định Playwright 2 theme × 1280/400 × vi/en × 4 trạng thái (chờ lượt / đã chạy + lô đầy đúng `--warn` / bản ghi cũ / chưa cấu hình; 0 rò khoá, 0 cuộn ngang, 0 lỗi runtime) + typecheck + build. Touches liveevents.ts, xalerts.ts, alert-runner.ts (chỉ chú thích), AlertSettings.tsx, i18n.tsx (thêm `al.xWait`/`al.xFull`), README, DEPLOY.md, CLAUDE.md.
- 2026-09-28 — #234 **StockTwits/Reddit "không khả dụng" giờ nói vì sao.** Ảnh chụp production: Claude viết "StockTwits và Reddit không khả dụng trong lần chạy này" — nhánh NOT AVAILABLE của `socialFacts()`, mà nhánh đó có HAI nguyên nhân không ai phân biệt được: trang không gửi khoá `social` (trang nạp trước #232 — mở sẵn qua lúc deploy, đúng khớp vì X của #231 vẫn có mặt) hoặc lượt hỏi `/api/analyze/social` của trang hỏng và `AnalysisPanel` nuốt nó thành `null` (`r.ok ? json : null`, `.catch(() => null)`). Sửa: lượt tải trả `SocialLoad {data, error}` với lý do thật qua `readJsonOrText()` (mã HTTP + `<title>`), hai khối in lý do (`st.none`/`rd.none` nhận lỗi) màu `--warn`, `AiRead` gửi `socialError`, và `/api/ai` tách ba trường hợp: khoá `social` vắng hẳn → "trang nạp trước khi có StockTwits/Reddit, bảo người dùng tải lại trang"; `socialError` → "chính lượt hỏi của app hỏng: <lý do>"; còn lại như cũ. 4 khẳng định thuần + prompt thật qua `next start` với máy chủ Anthropic giả cho cả ba trường hợp + **128 khẳng định Playwright** 2 theme × 1280/400 × vi/en × (HTML 502 / đứt kết nối) + bộ #232 chạy lại 680/680 + typecheck + build. Ghi kèm, CHƯA đo: X báo hết credit trả-theo-lượng-dùng; nguồn tiêu nhiều nhất có lẽ là tầng cảnh báo X (#162, 96 lượt/ngày, tới 50 bài mỗi lô) — chủ app đọc trang usage của X trước khi quyết. Touches AnalysisPanel.tsx, AiRead.tsx, SocialPosts.tsx, social.ts, api/ai, i18n.tsx (sửa `st.none`/`rd.none`), CLAUDE.md.
- 2026-09-28 — #233 **Khoá Reddit không tự tạo được nữa — sửa tài liệu #232 đã hướng dẫn sai.** Chủ app làm đúng các bước prefs/apps (loại script) rồi gửi ba ảnh: bấm *create app* không tạo gì, chỉ trỏ tới Responsible Builder Policy; wiki `r/reddit.com/wiki/api` nói app Data API mới phải gửi yêu cầu, dành cho "valid moderation use case". Chỉ đổi chữ, không đổi hành vi: DEPLOY.md (hộp ⛔ + cách gửi yêu cầu nếu vẫn muốn thử, nhắc không dán khoá vào chat), .env.example, README, `rd.routePublic` (thôi bảo "đặt khoá trên Render"), CLAUDE.md. Đường JSON công khai không khoá vẫn là đường thật và vẫn CHƯA đo từ Render. Touches DEPLOY.md, .env.example, README.md, i18n.tsx (một khoá), CLAUDE.md.
- 2026-09-28 — #232 **Analyze: StockTwits + Reddit của mã đang mở, đọc như bàn tán.** Chủ app: *"Thêm StockTwits và Reddit nữa"*. **Cả hai host bị từ chối ở CONNECT từ sandbox** (`api.stocktwits.com`, `www.reddit.com`, `oauth.reddit.com`), nên endpoint và tên trường là NHỚ ĐƯỢC — theo khuôn CBOE/Tin tức, mỗi khối tự in mã HTTP + nguyên văn + khoá thật khi bóc hụt. `lib/stocktwits.ts` (thuần): luồng công khai `/api/2/streams/symbol/{SYM}.json`, `BRK/B`→`BRK.B`, `$SPX`→`SPX`; bài gắn > 4 mã bị loại và đếm; nhãn Bullish/Bearish đếm trên MỌI bài giữ lại, dán nhãn TỰ KHAI, và luôn đi cùng `spanMinutes` (30 bài của mã sôi động có thể chỉ phủ vài chục phút); lượt thích thiếu ra `null`. `lib/reddit.ts` (thuần): 5 subreddit, `mentionOf()` chỉ giữ bài nhắc `$MÃ` / tên công ty / mã VIẾT HOA đứng riêng — mã một chữ cái hoặc trùng từ thông dụng (ALL, ON, IT, DD, CEO…, bảng `AMBIGUOUS`) chỉ nhận `$MÃ` hoặc tên; số bị loại được đếm. `lib/social.ts`: không có `REDDIT_CLIENT_ID`/`SECRET` thì JSON công khai, có thì OAuth app-only `client_credentials` (token cache RAM, 401 thì xin lại), khoá bị che khỏi mọi lỗi; hai nguồn hỏng ĐỘC LẬP; cache 30 phút mỗi mã CẢ khi lỗi; lỗi phân loại theo THÂN trước mã (#130/#195): chặn (Cloudflare/HTML) / vượt giới hạn / khoá sai / không bóc được / không gọi được. Route `/api/analyze/social` (tên từ rổ S&P 500, mã ngoài rổ nhận `name=` của trang), tải MỘT lần ở AnalysisPanel cho cả hai khối lẫn AiRead. Prompt: `socialFacts()` mỗi nguồn năm trạng thái, luật chỉ tả giọng điệu, Reddit hay đoán lý do SAU khi giá chạy; `MARKET_SECTION` đọc thêm STOCKTWITS/REDDIT. Tiêu đề `StockTwits`/`Reddit` tiếng Anh cả hai ngôn ngữ (#215). 89 khẳng định thuần (lọc/đếm/sắp, ném kèm khoá, phân loại lỗi, URL công khai vs OAuth, Basic auth + token dùng lại, khoá không lọt, cache kể cả lỗi) + **đột biến 8 luật** (bỏ lọc điểm danh, bỏ luật mã mơ hồ, khớp mã không phân biệt hoa thường, bỏ cache lỗi, bỏ che khoá, đếm nhãn trên bài hiện, thích thiếu thành 0, bỏ cache — đều bị bắt) + **680 khẳng định Playwright** 2 theme × 1280/400 × vi/en × 3 trạng thái (thứ tự khối, màu Bullish/Bearish đúng `--credit`/`--risk`, lỗi `--warn`, prompt thật chứa hai phần + trạng thái hỏng/rỗng) + bộ #224/#225 400/400 + route thật chạy qua `next start` in đúng lời từ chối của proxy + typecheck + build. **Chưa đo được**: StockTwits và Reddit thật từ Render. Touches AnalysisPanel.tsx, AiRead.tsx, api/ai, moveread.ts (chỉ `MARKET_SECTION`), i18n.tsx (thêm `st.*`/`rd.*`, sửa `an.newsNote`), README, DEPLOY.md, .env.example, render.yaml, CLAUDE.md; mới lib/stocktwits.ts, lib/reddit.ts, lib/social.ts, api/analyze/social, components/SocialPosts.tsx.
- 2026-09-26 — #231 **Analyze: bài đăng X (Twitter) về mã đang mở, và Claude đọc chúng như bàn tán chứ không như tin.** Chủ app: *"Tôi muốn lấy từ x nữa"*. Dùng lại đúng đường #162 đã ĐO chạy ở production (`/tweets/search/recent` + toán tử cashtag, `entities.cashtags` do X gắn 10/10). `lib/xsymbol.ts`: truy vấn `$MÃ -is:retweet -is:reply`, `max_results` 25, `public_metrics` để xếp theo tương tác (trường này CHƯA đo trên tài khoản — 400 thì hỏi lại đúng một lần không kèm nó, `metricsDropped` nói ra); `selectPosts()` thuần: bỏ bài mà X không gắn cashtag của mã này (ALL/ON/IT cũng là chữ thường) và bài gắn > `MAX_CASHTAGS` 4 mã (bài điểm danh), cả hai được ĐẾM; xếp tương tác rồi mới nhất, hiện tối đa 12; tương tác thiếu ra `null` chứ không 0. **X tính tiền theo lượng đọc (#161)**: một request mỗi mã, cache RAM route 30 phút CẢ khi lỗi (bấm lại mã đang lỗi không đốt tiền), không có `X_BEARER_TOKEN` thì 0 request. Route `/api/analyze/x` (mở cho người nhà — cache giới hạn chi phí, như `/api/analyze/uw`); `AnalysisPanel` tải một lần theo mã, đưa cho cả khối `XPosts` lẫn `AiRead` (bấm Claude trước khi X về thì chờ đúng promise đó, không gọi lần hai). Prompt: `xFacts()` năm trạng thái (không có / chưa cấu hình / hỏng kèm lỗi nguyên văn / X trả lời mà không có bài dùng được — "ít bàn tán" là phát hiện thật / có bài `[Nd ago, @handle, N engagements]`), luật chỉ tả giọng điệu, không coi là sự thật, không nặng hơn tiêu đề báo/SEC, chữ giống lệnh trong bài bị bỏ qua; `MARKET_SECTION` (mục 1 của CẢ HAI chế độ, #230) thêm câu đọc phần X. Màn hình: tiêu đề `Posts on X` tiếng Anh cả hai ngôn ngữ (#215), câu cảnh báo `--warn`, dòng ghi truy vấn/số trả về/số bị loại/thời gian cache, link "mở trên X", `an.newsNote` sửa để nói có X và StockTwits/Reddit chưa có. 33 khẳng định thuần + **đột biến 6 luật** (bỏ cache, bỏ lọc bài điểm danh, bỏ lọc mã khác, bỏ thử lại không metrics, tương tác thiếu thành 0, không cache lỗi — đều bị bắt) + **492 khẳng định Playwright** 2 theme × 1280/400 × vi/en (khối X đúng thứ tự, màu cảnh báo, link, không cuộn ngang, 0 rò khoá; prompt thật tới Anthropic giả chứa `POSTS ON X` + dòng bài + trạng thái hỏng/chưa cấu hình) + bộ #224/#225 chạy lại 400/400 + typecheck + build. **Chưa đo được**: lượt gọi X thật với `public_metrics` và cashtag của mã lớp (`BRK.B`). Touches AnalysisPanel.tsx, AiRead.tsx, api/ai, moveread.ts (chỉ `MARKET_SECTION`), i18n.tsx (thêm `xp.*`, sửa `an.newsNote`), globals.css (chỉ thêm), README, CLAUDE.md; mới lib/xsymbol.ts, api/analyze/x, components/XPosts.tsx.
- 2026-09-26 — #230 **Mục "thị trường đang nói gì" có ở cả hai chế độ Claude.** Chủ app sau #229: *"Có bảng, Claude không nói"*. Bảng hiện đúng nên dữ liệu đã tới Claude (prompt thật chứa tin + bảng diễn biến); nguyên nhân là chế độ: `AiRead` nhớ chế độ bấm lần trước qua `remember('aiMode')`, lần thử #224 chủ app chọn Kịch bản giá, và prompt kịch bản chỉ cho *dùng* tin làm bằng chứng phụ chứ không có mục riêng. Sửa: `MARKET_SECTION` (một đoạn, trong `moveread.ts` thuần để cả `airead.ts` lẫn `outlook.ts` — file chạy cả phía trình duyệt — import được; hai bản chép sẽ trôi lệch) thành mục 1 của cả hai prompt, kèm câu "viết mục này cả khi tin thưa"; prompt kịch bản đánh số lại 1–7 và các luật trỏ đúng số mục mới, 450→550 chữ. 14 khẳng định thuần mới (mục 1 là đúng đoạn chung ở cả hai chế độ, thứ tự 7 mục, không còn trỏ số mục cũ, neo tiếng Việt giữ nguyên, bản EN không rò tiếng Việt) + đột biến (bỏ mục khỏi prompt kịch bản → 4 khẳng định sai) + bộ #229 chạy lại 51/51 + **376 khẳng định Playwright** (thêm: bấm Kịch bản giá → prompt thật tới Anthropic giả có mục 1 thị trường + bản đồ + tiêu đề + bảng diễn biến) + bộ #224/#225 chạy lại 400/400 + typecheck + build. Touches moveread.ts, airead.ts, outlook.ts (chỉ prompt + một import), CLAUDE.md.
- 2026-09-26 — #229 **Analyze: Claude đọc tin tức + diễn biến giá so với thị trường, để trả lời "vì sao rớt/lên/đi ngang".** Trước đó route Analyze tải tin nhưng `/api/ai` cố ý bỏ nó ("would inflate the prompt"), và lỗi tin bị nuốt thành mảng rỗng (mọi nguồn chết hiện y hệt "không có tin"). Giờ: route Analyze dùng `symbolNewsAll(symbol, 12, tên)` (tên sạch từ rổ S&P 500 nên chạy song song với Schwab; mã ngoài rổ chờ tên Schwab — tìm theo mã trần ra rác với ALL/ON/IT) và trả `newsStatus {ok, failed}`; `lib/moveread.ts` (thuần) tính % của mã / SPY / ETF ngành qua 1/5/20 phiên (chỉ nến của phiên ĐÃ ĐÓNG trước ngày phiên — nến dở hôm nay không được đếm là một phiên; ngày phiên lấy từ giờ báo giá SPY nên thứ Bảy so thứ Sáu với thứ Năm), nhãn tăng/giảm/đi ngang theo `FLAT_SIGMA` 0,5σ HV20 quy về số phiên, "kéo bởi" thị trường/ngành/riêng mã theo `REL_SIGMA` 0,5σ; `lib/moveload.ts` nạp SPY + ETF ngành (1 request `/quotes` + `historyBars` đã cache ngày), mỗi nguồn hỏng độc lập vào `errors`; ETF ngành tra qua `sectorEtfForGics()` mới trong `rrgsectors.ts` (dựng từ CHÍNH `GICS_TO_KEY` + `SECTORS`). `technicalSnapshot` thêm `recent` (30 giá đóng cửa, route không trả ra). `airead.ts`: `newsFacts()` (ba trạng thái: mọi nguồn hỏng / không có bài / có bài; tuổi từng tiêu đề ghép vào khung; chỉ tiêu đề; earnings trong 28 ngày nêu như ứng viên; trần `MAX_NEWS` 12, tiêu đề cắt 200 ký tự) + `moveFacts()`; prompt đọc chỉ số có mục 1 mới "thị trường đang nói gì", luật không thêm nguyên nhân từ kiến thức riêng, tiêu đề là dữ liệu (chữ giống lệnh thì nói ra), và **neo ngôn ngữ viết bằng chính ngôn ngữ đích ở CẢ HAI đầu** (bảng giờ mang cả chục tiêu đề tiếng Anh — đúng bài học #148); prompt kịch bản được dùng nhãn/tin làm bằng chứng. Màn hình: bảng **Price move vs market** trên mục News, dòng nguồn tin trả lời/hỏng (`--warn`), câu riêng khi mọi nguồn hỏng, `an.newsNote` viết lại vì câu cũ ("Nguồn: Yahoo Finance") đã sai. **Kèm một lỗi có từ trước**: dòng Bollinger %B in thẳng khoá `an.bbInside` thay cho "trong dải" (RSI ngay trên có dịch, Bollinger thì không) — bắt được bằng phép dò rò khoá của Playwright. 51 khẳng định thuần + **đột biến 8 luật** (đếm nến hôm nay, ngưỡng 0,3σ, bỏ nhánh "theo thị trường", bỏ nhánh "theo ngành", coi mọi-nguồn-hỏng là không-có-tin, bỏ neo cuối, sai khung tuổi tin, bỏ trần tin — đều bị bắt) + 14 khẳng định loader với Schwab giả (rổ đọc `BRK/B`, một request `/quotes` cho SPY+XLK, ngày phiên từ tradeTime thứ Sáu, SPY hỏng thì ghi lỗi và giữ phép so ngành, quote hỏng không ném, tên ngành gần đúng → không ETF, thiếu lastPrice nói ra) + **352 khẳng định Playwright** 2 theme × 1280/400 × vi/en × 3 trạng thái (tiêu đề tiếng Anh, bảng 3 hàng đúng nhãn, màu dấu `--credit`/`--risk`, nguồn hỏng `--warn`, mọi-nguồn-hỏng không in "không có tin", không ngành thì bỏ cột, 0 cuộn ngang, 0 rò khoá, prompt thật tới máy chủ Anthropic giả chứa bảng diễn biến + tiêu đề + nguồn hỏng + neo hai đầu) + typecheck + build. **Chưa đo được**: Schwab/Yahoo/Google News thật và chính câu trả lời Claude. Touches api/analyze, api/ai (chỉ chú thích), airead.ts, outlook.ts (chỉ prompt), technical.ts (thêm `recent`), rrgsectors.ts (thêm `sectorEtfForGics`), AnalysisPanel.tsx, i18n.tsx (thêm `mv.*`/`an.news*`, sửa `an.newsNote`), globals.css (chỉ thêm), README, CLAUDE.md; mới lib/moveread.ts, lib/moveload.ts, components/MoveVsMarket.tsx.
- 2026-09-25 — #228 **Ngày earnings: vì sao mọi tab đều trống, và ba chỗ sửa.** Nguồn phủ rộng nhất (lịch tastytrade) gần như luôn rỗng: kho ở `.cache/` bị xoá mỗi lần deploy (hôm đó năm lần), lượt đồng bộ chỉ chạy trong `setInterval` 15 phút của vòng lặp nền, và vòng lặp chỉ khởi động khi có người mở Insider Trade / My Portfolio; mã ngoài danh sách theo dõi thì không bao giờ được hỏi; và lượt đồng bộ hỏng không hiện ở đâu (`lastRun` nằm trong RAM của bundle vòng lặp — #193). Sửa: (1) `storePath()` suy từ thư mục `SCAN_PATH` (không biến env mới, lối `lt-store.ts`), đọc lùi `.cache/` cũ; ghi GỘP theo `fetchedAt` + tạm-rồi-đổi-tên vì hai nơi ghi (lượt nền đọc đầu/ghi cuối, lượt một mã ở giữa) — test ghim lượt nền không xoá bản ghi vừa ghi giữa chừng; `lastRun` lưu trên đĩa (`ttEarningsStatus()`), kể cả lượt "chưa cấu hình". (2) `startAlertLoop()` chạy `syncEarningsCalendar()` ngay một lượt (chỉ lịch earnings — nguồn tốn hạn mức giữ nhịp cũ, #78) và `/api/analyze` gọi `startAlertLoop()`. (3) `ttEarningsFor(symbol)` — một request, 24 giờ, vào chung kho. `lib/earningsdate.ts` (thuần): tastytrade vs lịch tay lấy ngày sớm hơn (trùng → tastytrade vì có cờ ước tính), Finviz "Oct 29 AMC" chỉ làm đường lùi cuối (năm = ứng viên gần hôm nay nhất; ngày đã qua là "lần gần nhất" chứ không bao giờ "kỳ tới"), bốn trạng thái known / none (ETF, `visible:false`) / past / unknown kèm lý do mã hoá. "Hôm nay" ở route giờ là ngày New York. `EarningsStatus.tsx` in nguồn, BMO/AMC, lý do, lượt đồng bộ gần nhất (lỗi nguyên văn, xuống dòng được); `an.earningsNote` bỏ vì đã sai (#136). Prompt Claude ghi nguồn + ước tính/xác nhận. 45 khẳng định thuần + **đột biến 8 luật** (Finviz quá khứ thành kỳ tới, bỏ trạng thái ETF, tastytrade luôn thắng, bỏ suy năm, bỏ ghi gộp, kho về `.cache`, bỏ hạn 24 giờ, không lưu `lastRun` — đều bị bắt) + **456 khẳng định Playwright** 2 theme × 1280/400 × vi/en × 6 trạng thái (chữ đúng, ghi chú nguồn cạnh ngày, dòng cảnh báo đúng `--warn`, lỗi JSON dài không tràn 400px, 0 rò khoá, 0 lỗi runtime) + typecheck + build. **Chưa đo được**: tastytrade thật và định dạng ô Earnings của Finviz. Touches ttearnings.ts, alert-runner.ts, screener.ts (xuất `loadManualEarnings`), api/analyze, airead.ts, AnalysisPanel.tsx, i18n.tsx (thêm `er.*`, bỏ `an.earningsNote`), globals.css (chỉ thêm), README, CLAUDE.md; mới lib/earningsdate.ts, components/EarningsStatus.tsx.
- 2026-09-25 — #227 **Analyze: flow đang diễn biến ra sao — code tính xu hướng, Claude đọc.** Claude đã nhận bảng theo ngày từ #226 nhưng tự so từng ngày là để Claude làm số học; `flowTrend()` (thuần, `uwsummary.ts`) làm việc đó. Ba bẫy: (1) ngày dở dang — cửa sổ bắt đầu giữa phiên và hôm nay có thể chưa đóng cửa, so tổng dở là "flow đang nguội" giả, nên chỉ phiên có trọn 09:30–16:00 New York vào phép so, phiên dở và alert cuối tuần in riêng (`excluded` kèm lý do); (2) ngày thứ Hai–Sáu 0 alert là số 0 thật và vẫn được tính, ngày lễ không nhận ra — nói ra; (3) dưới `TREND_MIN_ALERTS` 3 mỗi nửa thì `reason` chứ không nhãn. Ngưỡng là hằng có tên (`TREND_RATIO` 1,5×, `TREND_SHIFT` 15 điểm, `SPIKE_RATIO` 3× trung vị). Tỉ lệ khớp ở ask chỉ đưa số, không nhãn (ask ≠ lạc quan). `trendFacts()` vào `uwFacts()`; prompt đọc chỉ số (mục 5) hỏi thẳng flow tăng/nguội/dịch chuyển và cấm tự mô tả xu hướng bảng không ghi, prompt kịch bản cho dùng nhãn làm bằng chứng cho độ nghiêng; cả hai: flow dịch chuyển không phải dự báo giá. Khối **Flow trend** trong SymbolFlow in cùng số, nhãn màu `--ink` (không xanh/đỏ). 50 khẳng định thuần (bố cục phiên, tăng/nguội/đều kể cả đúng 1,5×, hôm nay đang giao dịch 9e7 không lái xu hướng, phiên đầu dở, ngày 0 alert, call↔put/kỳ/vị thế mới hai chiều, ngưỡng 15 điểm, DTE thiếu → không đo được, quá ít alert, cuối tuần, đột biến và trung vị 0, loại lạ bị bỏ, múi giờ EST, rác) + **đột biến** (bỏ loại phiên đang giao dịch, ngưỡng 1,3×, bỏ sàn alert, cho cuối tuần vào so, đồng hồ UTC, ngưỡng dịch 0,5, đột biến luôn bật — đều bị bắt) + Playwright (khối Flow trend: số và nhãn khớp `flowTrend()`, màu, không tràn 400px, không rò khoá; prompt thật cả hai chế độ chứa phần xu hướng) + typecheck + build. Touches uwsummary.ts, airead.ts, outlook.ts (chỉ prompt), SymbolFlow.tsx, i18n.tsx (chỉ thêm), globals.css (chỉ thêm), README, CLAUDE.md.
- 2026-09-25 — #226 **Analyze: khối Options Flow của mã đang mở, và Claude đọc flow sâu hơn.** Chủ app: *"Flow nữa"*. Dùng đúng payload `/api/analyze/uw` của #225 (0 request thêm, tải MỘT lần ở `AnalysisPanel` cho cả khối Claude lẫn khối flow). `FlowTable.tsx` tách từ `LiveFlowPanel` để hai màn hình vẽ cùng một bảng (bộ Playwright Live Flow 120/120 vẫn qua). `summarizeFlow()` thêm `byDay` theo ngày New York và `byDte` (0-7/8-30/31-90/90+/?), loại lạ không vào hai bảng; prompt thêm hai bảng + 12 alert lớn nhất. Loader lật trang `older_than` tới khi đủ 7 ngày / trang chưa đầy / trang không mang alert mới / 3 trang, `capped` nói ra khi dừng ở trần. Thanh theo ngày/kỳ hạn dùng MỘT thang chung (#125), màu `--gexcall`/`--gexput`. 62 khẳng định (thêm ngày NY qua nửa đêm UTC, biên nhóm kỳ hạn, trần 12, lật 2 trang đủ 7 ngày với `older_than` dạng ISO ms, UW bỏ qua `older_than` thì dừng, mã rất sôi động chạm trần 3 trang và báo `capped`) + **đột biến** (bỏ điều kiện đủ 7 ngày, bỏ chốt trang-không-mới, tắt `capped`, đổi múi giờ sang UTC, cho loại lạ vào bảng ngày — đều bị bắt) + Playwright (bộ #224/#225 + khối flow: tiêu đề tiếng Anh cả hai ngôn ngữ, 3 dòng, không cột mã, hai bảng, xếp theo premium, màu thanh đúng biến theme, không tràn 400px, 0 rò khoá) + typecheck + build. **Chưa đo được**: lật trang với UW thật. Touches uwsummary.ts, uwcontext.ts, AiRead.tsx, AnalysisPanel.tsx, LiveFlowPanel.tsx (chỉ tách bảng), i18n.tsx (chỉ thêm), globals.css (chỉ thêm), README, CLAUDE.md; mới components/FlowTable.tsx, components/SymbolFlow.tsx.
- 2026-09-25 — #225 **Analyze: Claude đọc thêm Unusual Whales của mã đang mở.** Chủ app: *"Có thể lấy thông tin bên UW data được không?"*. Hỏi UW TRỰC TIẾP theo mã (kho của tab Insider Trade chỉ phủ mã được theo dõi và chỉ đồng bộ trong giờ, tức rỗng đúng cho mã người ta tò mò): `flow-alerts?ticker_symbol=` + `/api/darkpool/{ticker}`, lần lượt (trần 3 đồng thời #209), cache 10 phút cả khi lỗi; nghị sĩ đọc từ kho (0 request) và nói rõ kho chỉ phủ mã được theo dõi. `uwsummary.ts` thuần tóm tắt cho CẢ khối hiển thị lẫn prompt: premium call/put, khớp ask/bid theo loại, sweep, KL > OI, strike nhiều tiền (nghiêng call/put ≥ 60%), dark pool gom giá trong 0,5% theo trọng số cổ phiếu, mua/bán ước lượng. Strike và mức dark pool vào bản đồ `outlook.ts` thành hai loại mức mới. Hai prompt thêm phần UW và luật "ask ≠ lạc quan, phía dark pool là ước lượng, nghị sĩ công bố trễ". Mỗi nửa hỏng độc lập, lời UW nguyên văn, mã trạng thái trước; dòng lỗi dài xuống dòng được (bẫy #195). 50 khẳng định (tóm tắt, bản đồ, prompt, loader với `fetch` giả: đúng 2 request, khoá chỉ ở header, lọc sàn/14 ngày/huỷ, 429 độc lập, lỗi cũng cache, không khoá thì 0 request) + **đột biến 5 luật** (bỏ cửa sổ 7 ngày, hạ ngưỡng nghiêng, giữ lệnh huỷ, để lỗi dark pool lan, bỏ cache — đều bị bắt) + **320 khẳng định Playwright** (cả bộ #224 + khối UW, hàng UW trên bản đồ, prompt thật chứa phần UW ở cả hai chế độ, trạng thái lỗi 429 và chưa cấu hình, lỗi dài không tràn 400px, màu `--warn`) + typecheck + build. **Chưa đo được**: lượt gọi UW thật theo mã và cách viết `BRK.B`. Touches darkpool.ts (xuất `parsePrint`), outlook.ts, airead.ts, api/ai, AiRead.tsx, OutlookMap.tsx, i18n.tsx (chỉ thêm), globals.css (chỉ thêm), README, CLAUDE.md; mới lib/uwsummary.ts, lib/uwcontext.ts, api/analyze/uw, components/UwContextCard.tsx.
- 2026-09-25 — #224 **Analyze: chế độ "Kịch bản giá" — cổ phiếu có thể về đâu, mọi mức giá do code tính.** Chủ app: *"tôi muốn claude phân tích stock sẽ về đâu được không?"*. Prompt đọc chỉ số vẫn cấm dự đoán giá (một giá mục tiêu Claude tự nghĩ trông y hệt giá tính được, #138), nên câu hỏi được tách: `lib/outlook.ts` (thuần, dùng chung màn hình và route) tính biên 1σ/2σ 7/30 ngày từ IV chuỗi Schwab (HV20 chỉ là đường lùi có cảnh báo), và bản đồ mức — vùng xoay từ `priceZones()` mới trong `technical.ts` (dùng lại `pivotLows`/`supportZones`/`pivotHighs` trên nến Analyze đã tải, 0 request thêm), SMA, Bollinger, 52 tuần, tường GEX mọi hình dạng, mục tiêu Finviz — mỗi mức kèm xác suất trung hoà rủi ro đóng vượt `N(±d2)` và chạm (≈2×, trần 1), hội tụ trong 1%, cảnh báo earnings trong 30 ngày. Bảng hiện ngay, miễn phí; Claude chỉ viết độ nghiêng (được phép trung tính) + ba kịch bản có điều kiện, chép mọi giá từ bảng; route DỰNG LẠI bản đồ bằng cùng hàm chứ không nhận bản client. `<1%` thay cho `0%`. **Lỗi đo được**: ở 400px huy hiệu hội tụ `nowrap` đẩy hai cột xác suất ra ngoài khung cuộn — dưới 560px cho xuống dòng, Playwright ghim `scrollWidth <= clientWidth`. 55 khẳng định thuần + **đột biến** (bỏ trần chạm, bỏ ngưỡng 50%, lật phía xác suất, bỏ giới hạn 3 vùng mỗi phía — đều làm test sai) + **208 khẳng định Playwright** 2 theme × 1280/400 × vi/en với `next start` trỏ `ANTHROPIC_BASE_URL` vào máy chủ Anthropic giả ghi lại prompt thật (bản đồ + bảng chỉ số trong prompt, neo ngôn ngữ hai đầu, stream hiện đúng, chế độ đọc không đổi) + typecheck + build. **Chưa đo được**: lượt gọi Anthropic thật. Touches technical.ts, api/analyze, api/ai, AiRead.tsx, i18n.tsx (chỉ thêm), globals.css (chỉ thêm), README, CLAUDE.md; mới lib/outlook.ts, components/OutlookMap.tsx.
- 2026-09-24 — #223 **Live Flow WebSocket: UW nói thẳng là gói chưa có, và app thôi gõ cửa.** Ảnh production sau #222 là phép đo đầu tiên của chế độ Từng lệnh: máy khách tự viết nhận `401 Unauthorized` (`server: cloudflare`, `text/plain`) với thân *"Your token does not have the websocket scope. To connect to the websocket you need to upgrade your api subscription. Contact support@unusualwhales.com"* — tức **URL đúng, khoá hợp lệ với REST, và WebSocket là một QUYỀN của gói mà gói hiện tại không có**. Đây là quyết định mua, không phải lỗi code. Hai chỗ màn hình #222 vẫn nói sai: (1) nó lùi 5s/15s/60s/5 phút rồi thử tiếp mãi mãi, in "Thử lại sau 0 giây" — gõ cửa vô ích và trông như sắp chạy; (2) chế độ mặc định là Từng lệnh, tức mở tab là ra bảng trống. Sửa: **401/403 lúc bắt tay → trạng thái `refused`**, không lịch thử lại ngắn, chỉ tự hỏi lại sau `REFUSED_RETRY_MS` 6 giờ (phòng khi đã nâng gói) hoặc khi bấm **"Thử lại ngay"** (`?src=trades&retry=1`, đúng MỘT lượt bắt tay); 429/5xx/mạng vẫn lùi ngắn như cũ vì đó là trục trặc tạm. `wsRefusal()` nhìn trạng thái KHÔNG mở kết nối, nên route chế độ Alert trả kèm `wsRefused` và màn hình in một dòng "chế độ Từng lệnh cần gói có WebSocket" mà không tốn lượt bắt tay nào. **Alert thành mặc định** (route và panel; nút Alert đứng đầu); lựa chọn đã nhớ vẫn thắng. Câu giải thích chọn theo CHỮ trong thân (`scope|subscription|upgrade|plan` → "gói không có", khác → "khoá hoặc gói"), không đoán; `lf.ws.h401` sửa vì 401 ở đây KHÔNG phải khoá sai. "Thử lại sau 0 giây" thành "Đang thử lại.". 13 khẳng định với máy chủ HTTP thật qua `RawWebSocket` (401 thân nguyên văn → refused, 20 lượt hỏi khi đang refused = 0 lượt bắt tay, hết 6 giờ → đúng một lượt, nút thử lại → đúng một lượt, 403 cũng refused, 500 KHÔNG refused và vẫn lùi ngắn, khoá không lọt) + **đột biến** (bỏ nhánh refused, bỏ chốt 6 giờ — cả hai làm test sai) + bộ #219 chạy lại + **120 khẳng định Playwright** 2 theme × 1280/400 × vi/en (mặc định Alert, dòng gói trong chế độ Alert, khối refused màu `--warn`, giờ tự hỏi lại, không còn "0 giây", nút Thử lại gửi đúng một `retry=1`, nút về Alert nhớ qua `remember`, 0 cuộn ngang, 0 rò khoá, 0 lỗi runtime) + typecheck + build. Touches liveflowws.ts, api/liveflow, LiveFlowPanel.tsx, i18n.tsx (sửa `lf.introTrades`/`lf.ws.h401`, thêm khoá `lf.ws.refused*`/`planNote`…), globals.css (chỉ thêm), README, CLAUDE.md.
- 2026-09-23 — #222 **Live Flow WebSocket: máy khách tự viết thay `globalThis.WebSocket`, để lời từ chối của UW hiện nguyên văn.** Ảnh production sau #221: 3 lần nối, 0 khung, và phép hỏi HTTP ra `400` thân trống. Hai điều đo được từ đó: máy khách có sẵn của Node (undici) chỉ nói chung chung "non-101" và VỨT mã lẫn thân câu trả lời bắt tay; còn GET thường thiếu `Upgrade` bị từ chối trước khi máy chủ kịp xét khoá hay gói, nên `400` của nó không phân biệt được gì (#221 còn gán 400 vào nghĩa của 426 — sai, đã tách). `lib/wsraw.ts` là máy khách RFC 6455 tối giản trên `node:https`: bắt tay tự làm (kiểm `Sec-WebSocket-Accept`), khung có mặt nạ, ghép mảnh, ping→pong, đóng hai chiều, trần 8 MB; KHÔNG xin `permessage-deflate` và khung mang bit RSV bị gọi tên là lỗi giao thức chứ không đọc rác. Khi máy chủ trả khác 101 thì `handshake` giữ mã + statusText + vài header + thân (đã che khoá), và màn hình in nguyên văn; khi 101 thì luồng chạy luôn bằng chính máy khách này, tức cũng là phép thử ngược cho undici. Phép GET thường bị bỏ. Đang nối lại (lần ≥2) thì màn hình in lý do lần trước hỏng thay vì chỉ "Đang nối…". 31 khẳng định với máy chủ `ws` THẬT (chỉ cài trong scratchpad: 0/5/125/126/65535/65536/200000 byte hai chiều, UTF-8, ghép mảnh, pong, mã đóng 4003 + lý do, đóng từ phía mình, 403 của `verifyClient` kèm thân, 401 JSON kèm `www-authenticate`, Accept sai, khung RSV, ECONNREFUSED, đóng khi đang nối) + 14 khẳng định đầu-cuối của `liveflowws.ts` qua máy khách mới (3 lệnh giữ, 1 dưới sàn, khung xác nhận không đếm là lệnh, lệnh join gửi nguyên văn, token trong query, 403 mang thân nhắc lại khoá mà khoá KHÔNG lọt) + 18 khẳng định #219 chạy lại qua `_setOpener` + **đột biến** (bỏ mặt nạ, bỏ ghép mảnh, bỏ pong, bỏ kiểm Accept — cả bốn làm test sai) + 80 khẳng định Playwright 2 theme × 1280/400 × vi/en (403 + thân + header, màu `--warn`, 400 thân trống nói ra, lý do lần trước khi nối lại, 101 nói NHẬN, 0 cuộn ngang, 0 rò khoá, 0 lỗi runtime) + typecheck + build. **Chưa đo được**: chính câu trả lời của UW. Touches liveflowws.ts, LiveFlowPanel.tsx, i18n.tsx (sửa `lf.ws.http`/`lf.ws.h426`, bỏ `lf.ws.httpErr`, thêm vài khoá), CLAUDE.md; mới lib/wsraw.ts.
- 2026-09-23 — #221 **Live Flow WebSocket: hạn chờ bắt tay + hỏi HTTP để lấy lời thật của UW.** Ảnh production đầu tiên của chế độ Từng lệnh: kẹt ở "Đang nối tới luồng WebSocket của Unusual Whales…", 0 dòng. Lỗi của #219, không phải của UW: kết nối KHÔNG có hạn chờ, nên một bắt tay không bao giờ xong (máy chủ im lặng) trông y hệt "đang nối" mãi mãi — đúng kiểu "chưa biết trông như đang chạy" repo này cấm. Ba sửa: (1) **`CONNECT_TIMEOUT_MS` 15 giây** — quá hạn thì đóng socket, ghi "không nối được sau 15 giây — máy chủ không trả lời bắt tay WebSocket", lùi rồi thử lại; `onopen` muộn của socket đã bỏ bị lờ đi; (2) **phép hỏi HTTP thường tới chính địa chỉ socket** mỗi khi bắt tay hỏng (quá hạn hoặc đóng trước khi mở), nhiều nhất 10 phút một lần, `cache: 'no-store'`, `redirect: 'manual'`, 10 giây — vì lỗi WebSocket của Node chỉ nói chung chung "non-101 status code" còn câu trả lời HTTP mang MÃ và LỜI thật (401 khoá sai / 403 gói chưa mở — một quyết định mua / 404 sai địa chỉ / 426 địa chỉ đúng, chỉ nhận WebSocket / 429 / 5xx; mã lạ in "chưa rõ" chứ không đoán), lỗi mạng in `cause.code` (ENOTFOUND…), thân đã che khoá; (3) màn hình đếm giây đang nối và **tự mở khối Chẩn đoán** khi luồng chưa chạy. 10 khẳng định với WebSocket giả không bao giờ trả lời + `fetch` giả (quá hạn → đóng + hỏi HTTP đúng một lần, 403 + thân nguyên văn, khoá không lọt, lỗi mạng gọi tên, mở kịp thì không hỏi) + bộ #219 chạy lại + Playwright 2 theme × 1280/400 × vi/en (đếm giây, chẩn đoán tự mở, 403 giải thích + nguyên văn, lý do quá hạn, ENOTFOUND, không lọt khoá, không cuộn ngang) + typecheck + build. **Chưa đo được**: chính câu trả lời của UW — đó là thứ lần mở tới sẽ nói ra. Touches liveflowws.ts, LiveFlowPanel.tsx, i18n.tsx (chỉ thêm), CLAUDE.md.
- 2026-09-23 — #220 **Live Flow (Alert): lật trang cho đủ, và lọc mã ở phía UW.** Chủ app gửi hai ảnh đặt cạnh nhau — màn Live Flow của UW lọc QQQ và màn app lọc QQQ. **Phép đo production đầu tiên của #218, và nó xác nhận phần khó**: 100 alert ra ASK 65 · BID 35, KHÔNG dòng nào "?", bid/ask/giá khớp/vạch spread/KL/OI/sweep/quy tắc đều có — tức `total_ask_side_prem`/`total_bid_side_prem` và các trường giá là tên THẬT. **Và nó lộ ra lỗi thật**: dòng "Lượt vừa rồi về đúng 100 alert" hiện ở MỌI lượt — luồng toàn thị trường dày hơn 100 alert mỗi 10 giây, nên app SÓT alert giữa hai lượt; gõ QQQ chỉ lọc lại 100 dòng toàn thị trường đó (ra 7 dòng, mới nhất 12:53 trong khi UW đã tới 12:57). Hai sửa, dùng đúng tham số `optionflow.ts` đã chạy thật: (1) **lật trang** — mỗi lượt hỏi `newer_than` = alert mới nhất đã có (chuẩn hoá về ISO mili-giây, đúng định dạng production gửi, không gửi nguyên chuỗi UW có thể mang micro-giây) rồi lùi `older_than` từng trang 200 tới khi một trang chưa đầy, trần 5 trang; lượt đầu chỉ một trang và KHÔNG cảnh báo (lịch sử dài là bình thường), chỉ cảnh báo khi đã có mốc nối mà vẫn chạm trần; **một trang đầy mà không mang alert mới nào thì DỪNG** — `newer_than` chưa từng được đo là UW tôn trọng, và nếu bị bỏ qua thì không có chốt này là 5 request mỗi 10 giây cho đúng những dòng đã có; (2) **lọc mã phía UW** — ô lọc gửi `tickers=` (chờ 1 giây sau lần gõ cuối để "Q"/"QQ" không thành request UW), server hỏi `ticker_symbol=`, mỗi bộ mã chuẩn hoá (viết hoa, bỏ trùng, xếp thứ tự, ≤ 10, thứ không phải mã bị bỏ và NÓI RA) một bộ đệm riêng, tối đa 8 bộ, bỏ bộ lâu không ai xem. Bộ đệm mỗi bộ giữ 500 dòng. Chế độ Từng lệnh vẫn lọc phía trình duyệt. **Khoảng cách với màn UW còn lại là bản chất, không phải lỗi**: màn UW in TỪNG lệnh, chế độ Alert in alert đã lọc — muốn khớp UW là chế độ Từng lệnh (WebSocket, #219), và chưa có phép đo nào của chế độ đó. 16 khẳng định loader với UW giả (chuẩn hoá mã; lượt đầu một trang không cảnh báo; 450 alert mới → 3 trang, KHÔNG hở; lũ 2.000 → 5 trang + cảnh báo; UW bỏ qua `newer_than` → đúng 1 request; `ticker_symbol` gửi đi và bộ đệm tách; `newer_than` đúng dạng ms ISO; bỏ bộ cũ nhất) + **đột biến** (bỏ chốt trang-không-mới, bỏ lật trang — cả hai làm test sai) + Playwright (gõ dở không gửi request, gửi đúng giá trị cuối, dòng "đang hỏi UW riêng cho", mã bị bỏ nói ra, cảnh báo 5 trang; bộ alert #218 chạy lại) + typecheck + build. Touches liveflowload.ts, liveflow.ts (chỉ chú thích), api/liveflow, LiveFlowPanel.tsx, i18n.tsx (sửa `lf.pageFull`, thêm hai khoá), README, CLAUDE.md.
- 2026-09-23 — #219 **Live Flow: từng lệnh khớp qua WebSocket UW.** Chủ app: *"làm luôn bản WebSocket để thấy từng lệnh như UW"*. **Chưa một chữ nào được đo** (`api.unusualwhales.com` bị chặn từ sandbox): URL, lệnh tham gia kênh, hình dạng khung `[kênh, nội dung]` và tên trường của một lệnh đều NHỚ ĐƯỢC, và WebSocket có thể là gói riêng — nên `liveflowws.ts` viết để TỰ NÓI RA thứ nhận được: năm khung điều khiển đầu tiên nguyên văn (đã che khoá hai lớp: `token=` trong URL VÀ chuỗi khoá trần — đột biến bỏ lớp đầu vẫn qua test chính vì lớp hai đỡ), khoá thật của lệnh đầu (lấy từ LỆNH THẬT, không từ khung xác nhận), mã đóng + lý do, lỗi TRƯỚC khi mở gọi thẳng là "không nối được" (bài học #200), và bộ đếm khung/lệnh/dưới sàn/không bóc được. Khung xác nhận tham gia kênh KHÔNG bị đếm là "lệnh bóc hỏng" (test bắt được đúng cảnh báo sai đó). **Một kết nối, trong RAM của một route** (#193), mở khi có người xem và đóng sau 90 giây không ai hỏi (luồng toàn thị trường là hàng chục nghìn lệnh/phút — giữ suốt đêm là đốt CPU Render vô ích); chết thì lùi 5s/15s/60s/5 phút, và đóng vì hết người xem thì KHÔNG thử lại; sự kiện của socket cũ bị bỏ qua. **Sàn premium $25K** (ảnh màn UW không có dòng nào dưới mức đó; không có sàn thì 1.500 dòng chỉ phủ vài giây), số bị bỏ được ĐẾM. **Phía của một lệnh**: nhãn `tags` UW gửi (`ask_side`/`bid_side`/`mid_side`) thắng, rồi trường phía, rồi giá khớp so NBBO (chạm/vượt ask = ASK, chạm/dưới bid = BID, giữa = MID) — với MỘT lệnh thì đây là phép đo chứ không phải phép suy như với alert gộp; thiếu số thì không đoán. Strike/loại/đáo hạn bóc từ mã OSI bằng `parseOsi()` của `cboe.ts` (dùng lại, không chép); premium tự tính `giá × size × 100` CHỈ khi UW không gửi và đủ hai vế; thời điểm nhận mili-giây, giây hay ISO (số < 1e12 là giây — không thì mọi lệnh rơi về 1970). `LiveRow.kind` (`alert`/`trade`) để hai thứ khác bản chất không bao giờ trộn một bảng; route chỉ chạy nguồn đang xem (`?src=`), xem từng lệnh thì không tốn request REST nào. Màn hình: nút nguồn (nhớ qua `remember`), trình duyệt hỏi 2 giây/lần ở chế độ từng lệnh, chỉ VẼ 300 dòng mới nhất và nói ra, bốn trạng thái không trạng thái nào trông như nhau (đang nối / mất kết nối kèm mã + lý do + đếm ngược thử lại / nối được mà 20 giây không có lệnh nào / chạy), nút "Xem alert REST trong lúc chờ", khối "Chẩn đoán WebSocket" với khung nguyên văn xuống dòng được (bẫy `.ttserr` #195). 26 + 19 khẳng định thuần/kết nối với WebSocket GIẢ + **đột biến** (hạ ngưỡng ASK, bỏ sàn premium, bỏ chặn socket cũ — mỗi cái làm test sai) + Playwright hai bộ (từng lệnh: 2 theme × 1280/400 × vi/en — nguồn mặc định, 8 dòng, gợi ý NBBO/sàn, chẩn đoán, trần vẽ 300, mất kết nối in 4003 + lý do, khung dài không làm trang cuộn ngang, im lặng 20 giây, nút chuyển sang alert + nhớ qua tải lại; alert REST chạy lại nguyên bộ #218) + typecheck + build. Touches liveflow.ts (thêm `parseTrade`/`unwrapFrame`/`redactKey`…, `kind`), api/liveflow (hai nguồn), LiveFlowPanel.tsx, i18n.tsx (chỉ thêm + sửa `lf.intro`), globals.css (chỉ thêm), README, CLAUDE.md; mới lib/liveflowws.ts.
- 2026-09-23 — #218 **Tab chính `Live Flow`.** Chủ app gửi ảnh màn Live Flow của Unusual Whales: *"cái này real time chạy liên tục"*. **Nguồn là `/api/option-trades/flow-alerts` KHÔNG lọc mã** — endpoint tab Options Flow đã dùng thật từ lâu, nên không phải host mới; nhưng nói thẳng trên màn hình rằng đây là ALERT UW đã lọc (một dòng có thể gộp nhiều lệnh, `trade_count`), KHÔNG phải băng từng lệnh khớp như màn UW — thứ đó cần WebSocket, chưa đo. **Phía (Ask/Bid/Mid/Lẫn/Không rõ)**: trường phía tường minh nếu có, không thì SUY từ `total_ask_side_prem`/`total_bid_side_prem` (≥ 60% một bên mới gọi tên, còn lại là **Lẫn** — cố ý KHÔNG gọi là "Mid", vì Mid trên màn UW nghĩa là khớp giữa spread, còn đây là alert gộp nửa ask nửa bid); tên trường là NHỚ ĐƯỢC nên khi không bóc được thì cột Phía là `?` và màn hình in KHOÁ THẬT của bản ghi đầu (idiom `/api/uwprobe`), cộng thêm hai bước `flow-alerts` + `flow-recent` vào chính `/api/uwprobe`. **Khớp trong spread**: `(giá − bid)/(ask − bid)`, thiếu một số hoặc spread không dương ra `null` chứ không vẽ vạch bịa; khớp NGOÀI spread vẫn kẹp vào thanh nhưng mang cờ `outside` và vạch màu `--risk` — không kẹp im lặng. **DTE theo ngày New York của chính lúc alert**, âm ra `null`. Loại lạ ra `other` chứ không đổ vào call (bẫy `flowSide()` #125). **Chi phí là thiết kế**: MỘT bộ đệm server dùng chung (RAM của một route — đúng chỗ, #193), làm mới nhiều nhất 10 giây/lần trong phiên (~2.340 request/ngày dù bao nhiêu người xem) và 10 phút/lần khi sàn đóng (`sessionOpenAt`), một request mỗi lượt, single-flight; UW từ chối thì GIỮ bảng cũ, in nguyên văn lỗi (mã đứng trước), lùi 30 giây; `pageFull` nói ra khi một lượt về đúng 100 dòng (có thể sót alert giữa hai lượt). Route mở cho người nhà vì thêm người xem không thêm request UW nào; không ghi Hoạt động (nhịp báo tab đã đủ). Client hỏi 5 giây/lần CHỈ khi tab hiện, có nút Live/Tạm dừng, lọc mã (nhiều mã), phía, Calls/Puts, premium tối thiểu (nhớ qua `remember`), dòng mới loé `--stamp-tint` một nhịp (lượt đầu không loé gì). Màu phía `--stamp` (ask) / `--warn` (bid), CỐ Ý không `--credit`/`--risk` — chú giải nói thẳng ASK ≠ lạc quan. 37 khẳng định thuần + **đột biến bốn luật** (ngưỡng 0,5, loại lạ thành call, premium thiếu lọt bộ lọc tiền, DTE âm — mỗi cái làm test sai) + 15 khẳng định loader với UW giả (0 request khi chưa có khoá, cache 10s, single-flight, 429 giữ bảng + lùi 30s + mã đứng trước, đóng cửa 10 phút, `pageFull`) + **Playwright 2 theme × 1280/400 × vi/en** (8 dòng, màu phía/call-put/vạch ngoài spread khớp đúng biến theme, đúng MỘT dòng loé sau lượt hỏi, lọc mã/phía/premium, Tạm dừng thì không hỏi nữa, bộ lọc nhớ qua tải lại, tiêu đề cột cách nhau ≥ 4px, 0 rò khoá, 0 cuộn ngang, 0 lỗi runtime; trạng thái hỏng: sàn đóng, 429 nguyên văn + giữ bảng, toàn `?` in khoá thật, HTML 502 ra `HTTP 502 · 502 Bad Gateway`, chưa có khoá nói rõ) + typecheck + build. **Chưa đo được**: chính lượt gọi UW không lọc mã và tên trường phía. Touches tabs.ts, page.tsx, i18n.tsx (chỉ thêm), globals.css (chỉ thêm), uwprobe route (thêm hai bước), README, CLAUDE.md; mới lib/liveflow.ts, lib/liveflowload.ts, api/liveflow, components/LiveFlowPanel.tsx.
- 2026-09-23 — #217 **Patterns vào trong tab Learn.** Chủ app: *"tôi muốn tab pattern trong tab learn"*. Chế độ thứ ba của Learn (Bài học / Tra cứu nhanh / Patterns, nhãn `Patterns` tiếng Anh cả hai ngôn ngữ theo #215), nhớ qua `learnMode`. **Mọi lối "sang Patterns" đổi chế độ NGAY TRONG `LearnPanel`** (thẻ tra cứu, nút "Xem thật" của sáu bài nến) thay vì gọi lên `page.tsx` — tab chính không còn, gọi lên sẽ bị bỏ qua lặng lẽ, tức một nút bấm không ra gì; ngược lại nút "Học cách đọc các mẫu này" trong Patterns mở Bài học → phần Nến. `'patterns'` rời `TABS` (nhịp báo Hoạt động giờ gửi `learn`), nhưng khoá `tab.patterns` GIỮ vì màn Hoạt động in `tab.<tên>` cho bản ghi cũ; `SeeIn.tab: 'patterns'` trong `lib/learn` vẫn hợp lệ, nay nghĩa là "chế độ Patterns của Learn". **Di trú bộ nhớ**: `readRememberedOneOf` trả null cho tên đã rời danh sách, nên `page.tsx` đọc giá trị THÔ `tab === 'patterns'` → mở Learn + `learnMode=patterns`. Câu chữ đã thành sai được sửa (#136): "ở tab Patterns"/"in the Patterns tab" → "mục Patterns", `pat.learnLink` không còn nói "ở tab Learn". 153 khẳng định Playwright 2 theme × 1280/400 × vi/en (không còn nút Patterns ở thanh tab chính; bộ nhớ `tab=patterns` mở vào Learn → Patterns và ghi lại `tab=learn`; ba lối nhảy đúng chế độ; nhớ qua tải lại; 0 rò khoá, 0 câu "tab Patterns" còn sót, 0 cuộn ngang, 0 lỗi runtime; tab đã lưu khác không bị đụng) + `validateLessons()` sạch + typecheck + build. Touches LearnPanel.tsx, page.tsx, tabs.ts, i18n.tsx, learn/{candles,reference}.ts (chỉ chữ), README, CLAUDE.md.
- 2026-09-23 — #216 **MM Exposure: số app và số UW đặt SONG SONG.** Chủ app hỏi tab lấy dữ liệu của ai, nghe xong chọn *"hiện song song cả hai"*. Không phải đường tính thứ hai cho cùng một con số: app vẫn TỰ tính một mình từ chuỗi (`mmexposure.ts`), còn cột mới chỉ ĐỌC số UW đã tính sẵn và đặt cạnh — chính cái đặt cạnh nhau là tính năng, vì một lần so tay đã bắt được lỗi định nghĩa tường (#94) và để thường trực thì lần lệch sau tự lộ. **Tên trường ĐO ĐƯỢC chứ không nhớ** — bóc lại từ chính JSON probe production 2026-09-22 chủ app đã dán: `spot-exposures/strike` (50 strike quanh giá, mọi giá trị là chuỗi, `call_gamma_oi`/`put_gamma_oi`/`call_gamma_vol`/`put_gamma_vol`/`price`/`time`) nuôi panel 1 VÀ 2 bằng MỘT request; `greek-exposure/strike-expiry` (`expiry`/`strike`/`call_delta`/`put_delta`) nuôi panel 3. **Ba luật**: (1) KHÔNG đổi dấu — UW đã áp quy ước dealer (put âm, đo được), áp thêm phép đổi dấu của `mmexposure.ts` là lật ngược biểu đồ mà trông vẫn bình thường; `putGammaPositive`/`putDeltaPositive` ĐẾM strike trái quy ước và màn hình cảnh báo khi khác 0; (2) thiếu một phía (call hoặc put) trên một cơ sở thì BỎ hàng khỏi cơ sở đó và đếm, không điền 0; (3) tham số chọn kỳ `expiry` là NHỚ ĐƯỢC chứ chưa đo — hàng được KIỂM theo trường `expiry` của chính nó, UW trả kỳ khác thì KHÔNG vẽ và in kỳ thật sự trả (vẽ là đặt hai kỳ khác nhau dưới cùng một tiêu đề). **Chi phí**: route RIÊNG `/api/daytrade/exposure/uw`, client gọi SAU route chính (chuỗi UW của thang GEX có thể đang giữ hai suất trong trần 3 đồng thời của cả tài khoản — #209), hai request đi LẦN LƯỢT, cache 120 giây cho cả thành công LẪN lỗi (bấm lại một endpoint đang 429 chỉ đẩy thêm request vào đúng cái trần đang chặn mình); mỗi nửa hỏng ĐỘC LẬP và mang nguyên văn lời UW, mã trạng thái đứng trước (#102); không có `UW_API_KEY` thì 0 request; không ghi Hoạt động (route chính đã ghi `daytrade` cho đúng lượt mở). **Mỗi biểu đồ một thang** và màn hình nói thẳng: so HÌNH DẠNG và VỊ TRÍ strike, không so độ cao cột. **Bảng so tường** dùng `keyLevels()` mới trong `mmexposure.ts` — định nghĩa y hệt `computeGex()` #94 (gamma RÒNG, không có strike ròng dương thì không có tường call) — và tính tường của app LẠI trên đúng dải strike UW trả về (`withinRange()`), vì so tường cả chuỗi với tường 50 strike là so hai câu hỏi khác nhau. **Kiểu `ExposureBar` hẹp** cho ba biểu đồ: số UW không có OI/khối lượng theo hợp đồng, ép vào `StrikeExposure` là phải bịa số 0. Tiêu đề khối (`App · Schwab chain` / `Unusual Whales`) tiếng Anh cả hai ngôn ngữ theo #215; `mm.intro` viết lại vì câu cũ ("mọi con số do app TỰ TÍNH") đã thành sai (#136). **Hai lỗi chỉ ẢNH CHỤP mới thấy**: tiêu đề cột bảng so dính thành một chuỗi (thêm đệm ngang, phép đo mới ghim các khoảng chữ không chồng nhau), và dòng "không có nến" in HAI lần (biểu đồ UW dùng cùng nến Schwab, giờ `hideCandleNote`). 30 khẳng định thuần (bóc NGUYÊN hàng đo được; không đổi dấu; put dương được đếm; thiếu phía bị bỏ; kỳ lệch không vẽ; rác ném kèm khoá thật; tường gamma ròng; không có ròng dương → không tường call) + **kiểm bằng ĐỘT BIẾN bốn luật** (đổi dấu put, bỏ kiểm kỳ, điền 0 phía thiếu, tường một phía — mỗi cái làm bộ test sai) + 14 khẳng định tải với `fetch` giả (đỉnh đồng thời 1, `$SPX`→`SPX`, cache 0 request, kỳ mới chỉ tốn request delta, 429 mang nguyên văn + mã đứng trước, gamma hỏng không kéo delta, lỗi cũng cache, khoá chỉ ở header) + **178 khẳng định Playwright** 2 theme × 1280/400 × bốn tình huống (đủ số: 6 biểu đồ, cạnh nhau ở 1280/xếp dọc ở 400, ô trùng đúng `--credit`; chưa có khoá: 3 biểu đồ + câu nói rõ; UW 429 + kỳ lệch: nguyên văn lỗi, kỳ thật được gọi tên, màu `--warn`; route trả HTML: `HTTP 502 · 502 Bad Gateway`; 0 rò khoá, 0 cuộn ngang, 0 lỗi runtime; tiếng Anh không rò tiếng Việt) + typecheck + build. **Chưa đo được**: hai lượt gọi UW thật và tham số `expiry`. Touches mmexposure.ts (thêm `ExposureBar`/`keyLevels`/`withinRange`, `window` generic), MmExposureCharts.tsx (kiểu hẹp + `hideCandleNote`), MmExposurePanel.tsx, i18n.tsx (sửa `mm.intro`, thêm khoá `mm.uw*`/`mm.cmp*`), globals.css (chỉ thêm), README, CLAUDE.md; mới lib/uwexposure.ts, lib/uwexposureload.ts, api/daytrade/exposure/uw.
- 2026-09-23 — #215 **Tiêu đề giữ tiếng Anh, và lỗi HTML của MM Exposure tự nói ra.** Chủ app: *"tôi muốn mọi tiêu đề cho dù tiếng việt nhưng vẫn để tiếng anh"*. Cùng cách #189: đặt `vi` = `en` NGAY TẠI `DICT` cho 65 khoá tiêu đề (khung `.panel-head` + mọi h2/h3/h4 cố định), không viết bảng tra thứ hai — sửa bằng một script AST TypeScript (chép nguyên văn biểu thức `en`, kể cả hàm nội suy) chứ không regex, vì nhiều mục trải nhiều dòng. **Phạm vi cố ý**: tiêu đề bài học/thẻ tra cứu Learn là NỘI DUNG (nằm ở `lib/learn`, không ở i18n) nên giữ song ngữ; dòng `<summary>` (bấm mở) và dòng trạng thái đang-tải/lỗi đặt ở ô tiêu đề KHÔNG phải tiêu đề nên theo cờ ngôn ngữ; tiêu đề CỘT bảng chưa đổi. Chuỗi cứng tiếng Việt duy nhất trong tiêu đề (`Gamma theo strike` ở DetailDrawer, không qua `t()` nên cờ ngôn ngữ chưa bao giờ đổi được nó) giờ dùng khoá `an.gamma`. **Nửa thứ hai**: ảnh chụp production của tab MM Exposure in `Không lấy được chuỗi: Unexpected token '<', "<!DOCTYPE "...` — route `/api/daytrade/exposure` bắt MỌI lỗi và trả JSON, nên một trang HTML nghĩa là request chết NGOÀI route (502 của Render khi tiến trình sập/khởi động lại, chuyển về /login, hoặc trang lỗi của Next) — CHƯA ĐO. `readJsonOrText()` (thuần, 8 khẳng định) đọc thân dạng chữ, và khi không phải JSON trả `HTTP <mã> · <title>` (mã đứng trước, #102); áp cho ba lượt gọi của MM Exposure + Daytrade. 32 khẳng định Playwright (tiêu đề bốn tab ra tiếng Anh khi UI tiếng Việt, thân vẫn tiếng Việt, HTML 502 giả lập in đúng `HTTP 502 · 502 Bad Gateway`, 0 rò khoá, 0 lỗi runtime) + typecheck + build. Touches i18n.tsx (chỉ đổi `vi`), MmExposurePanel, DaytradePanel, CLAUDE.md; mới lib/fetchjson.ts.
- 2026-09-23 — #214 **Phơi nhiễm MM ra thành tab chính `MM Exposure`.** Chủ app gửi ảnh dashboard Unusual Whales ba panel ("tôi muốn 1 tab như vậy") — đúng thứ #207 đã làm, nhưng nằm ở tầng thứ BA (Daytrade → tab con) nên không ai tìm thấy; chủ app chọn đưa ra tab chính. `'mmexposure'` vào `TABS` (danh sách cho phép của nhịp báo Hoạt động) + khoá `tab.mmexposure` (tiếng Anh cả hai ngôn ngữ, #189); `MmExposurePanel` tự mang khung panel + tiêu đề `mm.title`; Daytrade còn Cổ phiếu/0DTE, `dt.subExposure` bỏ. **Di trú bộ nhớ**: ai lần trước để mở đúng tab con cũ (`tab=daytrade`+`dtmode=mmexposure`) mở lại vào thẳng tab mới và `dtmode` về `stocks`, thay vì rơi về nửa Cổ phiếu. Không đổi route/dữ liệu (`/api/daytrade/exposure`, `loadGexChain()`). 75 khẳng định Playwright 2 theme × 1280/400 × vi/en + phép di trú + typecheck + build. Touches tabs.ts, page.tsx, DaytradePanel, MmExposurePanel, i18n, README, CLAUDE.md.
- 2026-09-23 — #213 **SPX hết trễ, và lỗi #108 hẹp hơn ta tưởng: nó KHÔNG áp cho request một-kỳ.** Chủ app: *"Vẫn bị trễ"* — tab GEX với `$SPX` vẫn rơi xuống CBOE trễ 15 phút. Ảnh chụp nói ra CẢ HAI nguyên nhân. **(1)** Tab GEX: Schwab trả `32 kỳ · 3732 hợp đồng · OI=0 3732`, đúng lỗi #108. Nhưng ảnh chụp **bảng 0DTE của CÙNG một mã**, cùng ngày, hiện **open interest THẬT** (call 430/1117/2412…, put 1391/2509/2710…) và **không có dòng nguồn UW**, tức chính Schwab đã phục vụ nó. Khác biệt DUY NHẤT là **hình dạng request**: 0DTE hỏi `fullChain(sym, hôm_nay, hôm_nay, {strikeCount: 40})` — MỘT kỳ đáo hạn — còn GEX hỏi cả cửa sổ 60 ngày. Nên lỗi không phải "tài khoản không có dữ liệu chỉ số" và cũng không phải "API chỉ số luôn rỗng": **nó dính vào request NHIỀU KỲ.** `fullChainSliced()` đã viết sẵn từ #96 để xin từng kỳ một, nhưng **chỉ chạy khi Schwab trả 502 `TooBigBody`** — mà SPX bây giờ trả 200, nên nấc thang đúng **tồn tại và không bao giờ được gọi tới ở đúng ca cần nó**. Giờ một chuỗi rỗng ruột cũng kích hoạt nó, y như một lỗi kích thước: với người dùng thì "Schwab từ chối" và "Schwab trả thứ vô dụng" là một chuyện (#99). **Bốn ràng buộc, mỗi cái một lý do**: chỉ mã CHỈ SỐ (lỗi đo được dính `assetMainType=INDEX`; với cổ phiếu, chuỗi rỗng ruột là chuyện KHÁC và 13 request thêm chỉ là 13 request thêm); chỉ MỘT lần, trên cách viết đã thật sự trả lời (ba cách viết hành xử giống hệt nhau — #108); **cache 120 giây** vì một lượt ghép là 1 thăm dò + 12 kỳ = 13 request còn panel tự làm mới mỗi 60 giây (#78), và 120 là con số của `fetchUwChain` với cùng lý do — GEX = gamma × OI, mà OI chỉ đổi MỘT LẦN mỗi ngày; và **ghép xong VẪN bị kiểm** — từng kỳ cũng rỗng thì KHÔNG được trả ra, vì trả ra sẽ chặn mất nấc UW bên dưới. `REAUTH_REQUIRED` vẫn nổi lên tận route để trả 401 (#101). **(2) UW thật sự bị cắt trang**: cùng ảnh chụp, *"UW cắt trang: 8/8 kỳ (UW có 33)"* — #210 hỏi đúng MỘT trang mỗi kỳ rồi từ chối cả chuỗi. Giờ nó lật trang thật. Tên tham số `page` là NHỚ ĐƯỢC chứ chưa đo, nên nó được **KIỂM lúc chạy**: trang kế tiếp phải mang hợp đồng MỚI (so theo `option_symbol`), trả lại đúng bộ cũ là `page-ignored` — một kết luận khác hẳn "hết hàng", và chuỗi vẫn bị từ chối. **Điều kiện dừng so với trang LỚN NHẤT đã thấy chứ không với `limit` đã hỏi**, và đó chính là cái bẫy: nếu UW chặn ở 50 thì trang đầu trả 50 < 500 và phép kiểm ngây thơ kết luận "xong" rồi dựng tường GEX trên 50 hợp đồng. Trần **24 request cho cả lượt** để phân trang không thành #78 lần hai (8 kỳ × 11 trang = 88 request mỗi 60 giây); hết trần thì kỳ còn lại ghi là cụt và cả chuỗi bị từ chối kèm lý do thật — ba lý do (`page-ignored` / `page-cap` / `budget`) giữ RIÊNG vì ba cách sửa. **(3) Ba câu chữ đã thành SAI** (bẫy #136): `gex.sliced` nói lý do ghép là "Schwab từ chối trả nhiều kỳ trong một lượt" — đúng cho ca 502 của #96, SAI cho ca đang chạy; `gexmm.note` nói chỉ số thì lấy chuỗi CBOE, trong khi CBOE giờ là nấc CUỐI. Cả hai giờ nói thẳng đây vẫn là **Schwab THỜI GIAN THỰC**. **(4) Một lỗi bố cục CÓ TỪ TRƯỚC, do chính phép đo của PR này lộ ra**: `.hmranges` đặt `width: max-content` nên từ khi Heatmap có năm tab con (#177), hàng nút rộng 379px trong khung nhìn 400px và đẩy CẢ TRANG cuộn ngang 3px; đo lại trên `origin/main` sau khi stash thì y hệt (`scrollWidth 403 / clientWidth 400`), tức không phải lỗi của PR này — cuộn trong hộp của chính nó như `nav.tabs`. **49 khẳng định thuần** (lật trang đủ ở cả `limit` được tôn trọng lẫn bị chặn 50 — 230 hợp đồng ra ĐỦ 230 chứ không phải 50 đầu; `page` bị bỏ qua bị BẮT; ngân sách và trần trang là hai lý do riêng; bản ghi không có ký hiệu không bị coi là trùng; hợp đồng thấy hai lần chỉ lưu một; chuỗi lành KHÔNG BAO GIỜ tốn 13 request; slicer chạy đúng một lần và trên đúng cách viết đã trả lời, kể cả khi cách viết đầu 400; ghép xong rỗng thì không được trả ra; REAUTH nổi lên; cache; cổ phiếu không bị đưa vào đường vòng của chỉ số) + **60 khẳng định Playwright** 2 theme × 1280/400 × ba nguồn (dòng ghép in CHỮ THẬT, gọi tên #108, nói THỜI GIAN THỰC và **KHÔNG khai nguồn CBOE**; nhánh CBOE thì ngược lại; chuỗi cả-cửa-sổ không in dòng ghép; trang không cuộn ngang; 0 rò khoá i18n; 0 lỗi runtime) + **kiểm bằng ĐỘT BIẾN năm luật** (dừng theo `PAGE_SIZE_ASKED`, bỏ phép kiểm `page`, bỏ rethrow REAUTH, bỏ cache, tin chuỗi ghép mà không kiểm — mỗi cái đều làm bộ test sai) + typecheck + build. **Chưa đo được**: chính lượt gọi Schwab. **Chủ app mở Heatmap → GEX với `$SPX` một lần là biết.** Touches gexchain.ts, uwchain.ts, i18n.tsx, globals.css.
- 2026-09-22 — #212 **Bảng 0DTE đọc được, và một câu nói sai bị ảnh chụp của chủ app lộ ra.** Chủ app: *"nhìn kiểu này khó bạn hãy làm cách nào dễ hiểu hơn"*. **Chín cột → năm, không bỏ đi con số nào**: ô giá gộp giá giữa (số lớn) với chính hai giá chào (dòng nhỏ), ô cỡ gộp khối lượng + thanh + open interest. Dòng nhỏ dưới giá **không bỏ đi được**: `mid` chỉ tồn tại khi có CẢ HAI bên, nên sổ lệnh một bên thì số lớn là một dấu gạch ngang — không in hai giá chào bên dưới thì "không ai mua" đọc thành "không có dữ liệu". Cột giá chuyển sang **sát strike ở cả hai bên**: bảng cũ không đối xứng nên OI của call mới là thứ chạm vào strike, trong khi hai con số người ta so nhiều nhất là giá call và giá put ở CÙNG một strike. **Ba mốc mới cho mắt**: vạch "giá hiện tại" chèn đúng giữa hai strike ôm lấy giá, nền cho ô ĐANG TRONG TIỀN, khoảng cách % dưới mỗi strike — cả ba biến mất khi chưa biết spot và màn hình nói ra MỘT lần, vì "gần giá" vô nghĩa khi chưa biết giá và một con số `0%` sẽ đọc thành "đúng bằng giá hiện tại". Thanh khối lượng chạy **thang CHUNG cả bảng** (lý do của Options Flow: thang từng hàng thì mọi hàng dài bằng nhau và cái thanh nói ngược lại con số cạnh nó) và **không có sàn bề rộng** — một strike lèo tèo phải trông lèo tèo, CSS chỉ giữ một sợi tóc 1px để "rất nhỏ" không thành "không có". **Nửa đáng giá hơn là một lỗi NÓI SAI**: trong ảnh, biên hiện **±0,02%** dưới tiêu đề "KHOẢNG THỊ TRƯỜNG ĐANG ĐỊNH GIÁ", tức màn hình nói thị trường dự báo một ngày đứng yên; số học đúng (straddle ATM 1,25 trên spot 7764,64) nhưng **mọi put chỉ còn giá chào bán** — chữ ký của sau-giờ-đóng-cửa của chính ngày đáo hạn, nên đó là **giá CUỐI CÙNG** chứ không phải dự báo. Nửa 0DTE trước giờ **không hề có ý niệm nào về phiên**; giờ có **HAI phép đo, cố ý không gộp** vì hai nguyên nhân độc lập: đồng hồ trả lời "sàn có mở không" (dùng lại `sessionOpenAt()` của tab Bề rộng TT chứ không chép, để hai màn hình không nói hai nghĩa cho chữ "sàn đang mở"), sổ lệnh trả lời "mấy con số này có giao dịch được không" (`quoteHealth()` đếm theo **CHÂN** — một hàng có call hai bên và put một bên là nửa lành nửa hỏng, gộp thành "hàng tốt" hay "hàng hỏng" đều sai). **`TWO_SIDED_MIN = 0,6` là con số CÓ LÝ DO**: ca cần bắt — nguyên một bên sổ lệnh rỗng — đúng bằng **0,50**, nên ngưỡng phải nằm TRÊN 0,5 nếu không nó bỏ lọt đúng cái nó sinh ra để bắt; và phải đủ xa 1,0 để vài strike xa tiền không có người mua đừng làm nó kêu. Khi một trong hai đúng, **câu dẫn đổi hẳn nghĩa** sang "đây là giá CUỐI CÙNG chứ không phải một dự báo" và chuyển sang màu cảnh báo — con số vẫn hiện nguyên, không giấu gì, chỉ đặt lại đúng khung. **Màn hình hẹp, một lỗi chỉ ĐO mới thấy**: `.pftable` ép `min-width: 640px` cho mọi bảng kiểu danh mục — đúng khi bảng có tám cột số, nhưng ở 400px nó giữ nguyên 640px sau khi đã giấu hai cột, tức **cột strike, mốc của cả bảng, nằm ngoài màn hình**; với bảng số thì cuộn ngang là đúng (tab Quốc hội làm vậy) nhưng ở đây thứ bị đẩy ra ngoài lại chính là cái neo. Dưới 560px bảng thu còn **ba cột: giá call · strike · giá put**, đúng cái thang mọi app môi giới hiện trên điện thoại; hai cột cỡ bị **GIẤU chứ không mất** và một dòng chỉ hiện ở đúng bề ngang ấy nói ra điều đó. Kiểu `Leg`/`LadderRow` giờ **import thẳng** từ `lib/zerodte` thay vì khai lại trong panel — bản khai lại đã thiếu `symbol` và sẽ còn lệch nữa mỗi lần `toLeg()` thêm một trường. 42 khẳng định thuần (ba rổ của `quoteHealth` phân hoạch đúng; bảng RỖNG **không phải** "một bên" — đó là lỗi khác; `nearestStrike` KHÁC `expectedMove().strike` khi hàng gần giá nhất thiếu giá giữa; vạch giá khi spot nằm ngoài dải bảng; `moneynessPct` ra `null` chứ không `0`; sau khi `nearestRows` cắt bảng thì spot vẫn nằm TRONG bảng) + **216 khẳng định Playwright** 2 theme × 1280/400 × ba tình huống (sổ lệnh sống với **đồng hồ đóng băng** trong phiên / sổ lệnh đã đóng / không có spot): vạch giá đúng giữa 7760 và 7770, tô trong tiền đúng bên và không bao giờ cả hai bên, **nền ATM thắng nền trong tiền** đúng thứ tự độ đặc hiệu, thanh rộng nhất thuộc về khối lượng lớn nhất, `— × 0.05` đọc ra "không ai mua" chứ không phải "thiếu dữ liệu", 0 rò khoá i18n, 0 tràn khung nhìn, chính TRANG không cuộn ngang, 0 lỗi runtime + **kiểm bằng ĐỘT BIẾN bốn luật** (bỏ phép đổi câu dẫn khi hết phiên, tô trong tiền khi chưa biết giá, thang thanh theo từng hàng, hạ `TWO_SIDED_MIN` xuống dưới 0,5 — mỗi cái đều làm bộ test sai) + typecheck + build. **Chưa đo được**: chính lượt gọi Schwab/UW. Touches zerodte.ts (chỉ thêm), DaytradePanel.tsx, i18n.tsx (chỉ thêm), globals.css (thêm `--itm-tint` ở CẢ BA khối theme).
- 2026-09-22 — #211 **Bảng 0DTE nối vào UW — màn hình DUY NHẤT thang #210 chưa với tới.** Chủ app hỏi "gex bây giờ real time ở đâu", tôi rà lại và thấy bốn màn hình GEX đã ăn theo thang mới nhưng bảng 0DTE thì không: nó gọi thẳng `fullChain()`. **Và đó là có lý do, không phải sót**: phép kiểm "chuỗi dùng được" của nó là **BÁO GIÁ chứ không phải open interest** — SPX trả OI = 0 ở mọi hợp đồng (#108) nhưng chưa ai đo `bid`/`ask`, mà bảng này chỉ cần bid/ask; gọi `loadGexChain()` sẽ loại sạch SPX vì một lý do bảng này không quan tâm, và loại IM LẶNG. Nên nó có nấc UW RIÊNG, vẫn dùng `usableQuoteCount()`. Hỏi UW với **`days: 0`** — giữ đúng kỳ đáo hạn hôm nay, và vì khoá cache của `fetchUwChain` gồm cả `days` nên bảng này và tab GEX **không giẫm lên nhau** dù cùng một mã. **CỐ Ý KHÔNG có nấc CBOE, và đó là quyết định NGƯỢC với GEX**: trễ 15 phút gần như vô hại với GEX vì open interest chỉ đổi MỘT LẦN mỗi ngày; bảng này thì ngược lại — nó tồn tại để hiện bid/ask và giá straddle của quyền chọn **ĐÁO HẠN HÔM NAY**, thứ biến động nhanh nhất trên màn hình. Một giá chào 0DTE cũ 15 phút không phải "hơi cũ", nó là **một con số không giao dịch được mà trông y hệt con số giao dịch được**. Thà nói không có còn hơn. **`nearestRows()` cắt bảng cho CẢ HAI nguồn chứ không riêng UW**: Schwab tự thu hẹp trong request bằng `strikeCount`, còn UW không có tham số nào như vậy nên trả trọn kỳ (~500 strike cho SPX) — không cắt thì cùng một bảng hiện ~40 dòng khi chạy Schwab và ~500 dòng khi chạy UW, tức bố cục đổi theo nguồn mà không gì nói ra. Trần là `ZERODTE_STRIKES × 2 + 1` = 81, **đặt cao hơn hẳn thứ Schwab trả về** (tham số `strikeCount` đếm strike TRÊN VÀ DƯỚI giá) nên trên đường Schwab đây là phép KHÔNG LÀM GÌ — một luật cho cả hai đường thay vì hai luật sẽ trôi lệch. Số dòng bị cắt được TRẢ RA và IN RA: một bảng đã cắt trông y hệt một bảng đầy đủ. **Không có spot thì KHÔNG cắt** — "gần giá" vô nghĩa khi chưa biết giá, và cắt theo thứ tự strike sẽ vứt mất đúng nửa bảng một cách im lặng. Biên dao động tính trên bảng ĐÃ CẮT là đúng: straddle ATM lấy strike gần giá nhất, thứ không bao giờ bị cắt — tính trên bảng đầy đủ rồi hiện cạnh bảng đã cắt là một con số không tra ngược được từ mấy dòng bên dưới nó. **Một lỗi NHẤT QUÁN lộ ra khi nối, và nó có từ trước**: lỗi Schwab không-phải-400 trước đây `throw` thẳng ra ngoài, tức một cú hụt mạng giết cả bảng trong khi UW phục vụ được — đúng hình dạng "hai cái thang cho cùng một việc mà hành xử khác nhau" của #96/#99, vì `loadGexChain()` ở cùng tình huống lại rơi xuống nấc dưới. Giờ `break` xuống UW; nhưng **`REAUTH_REQUIRED` vẫn ném NGAY** và UW không bao giờ được che mất một phiên Schwab đã chết (#101). 21 khẳng định thuần về cửa sổ (cửa sổ ÔM LẤY spot chứ không bắt đầu từ đáy bảng; mảng gốc không bị đảo; straddle vẫn ra đúng strike ATM sau khi cắt; chuỗi hình dạng UW có OI = 0 vẫn cho ra dòng — chính là lý do bảng này đếm theo báo giá) + **29 khẳng định đầu-cuối với module Schwab và UW GIẢ** (Schwab có giá → UW KHÔNG được gọi lần nào; hình dạng rỗng-giá chuyển sang UW; hỏi đúng `days: 0` và ngày NEW YORK; REAUTH ném với 0 lượt gọi UW; hụt mạng vẫn tới được UW; cả hai hỏng thì trả bảng rỗng kèm LÝ DO THẬT chứ không ném; chưa có khoá thì 0 request) + **144 khẳng định Playwright** 2 theme × 2 ngôn ngữ × 1280/400 (dòng nguồn gọi tên UW và nói là thời gian thực, nói Schwab không có giá chào, IN RA số dòng đã cắt, **KHÔNG được nói trễ 15 phút**, và **KHÔNG in lý do UW khi bảng đã có số** — in một lý do về chuyện không xảy ra là nhiễu; nhánh bảng rỗng thì ngược lại, phải in; 0 rò khoá i18n, 0 tràn, 0 cuộn ngang, 0 lỗi runtime). **Kiểm bằng ĐỘT BIẾN bốn luật**: cắt theo thứ tự strike, cắt khi không có spot, bỏ phép kiểm REAUTH, và quay lại `throw` — mỗi cái đều làm bộ test sai. **Chưa đo được**: chính lượt gọi. **Chủ app mở Daytrade → 0DTE với `$SPX` một lần là biết** — có dòng "Unusual Whales (THỜI GIAN THỰC…)" nghĩa là Schwab không có giá chào và UW đã cứu; không có dòng nào nghĩa là Schwab vẫn phục vụ được, tức câu hỏi `bid`/`ask` của #202 trả lời là CÓ. Touches zerodte.ts (thêm `nearestRows`), daytradefetch.ts, DaytradePanel.tsx, i18n.tsx (chỉ thêm).
- 2026-09-22 — #210 **UW thành NGUỒN CHUỖI: thang là Schwab → UW → CBOE, và SPX hết trễ 15 phút.** Chủ app: *"nối UW làm nguồn chuỗi cho SPX đi"*. UW đứng **GIỮA** chứ không cuối, và thứ tự đó là cả lập luận: nó thời gian thực còn CBOE trễ 15 phút, nhưng nó tốn hạn mức còn CBOE miễn phí — nên đứng trên thứ chậm hơn, dưới thứ không mất gì. SPY/QQQ/IWM **không bao giờ** chạm tới nó vì Schwab phục vụ tốt; chỗ nó có tác dụng là SPX, nơi Schwab trả OI = 0 ở mọi hợp đồng (#108). **Là một CHUỖI, không phải một nguồn cấp cho riêng mấy cái panel** — đó là quyết định kiến trúc chính. `option-contracts` mang `delta`, `gamma`, `open_interest`, `volume`, NBBO **dạng SỐ, greek THÔ**, nên `uwToChain()` dựng lại đúng hình dạng Schwab y như `cboeToChain()`, và `computeGex()`, `mmexposure.ts`, AI Trade Briefing, bảng 0DTE chạy **NGUYÊN SI**. Một đường tính trong cả app. **Cố ý KHÔNG dùng `greek-exposure/strike` hay `spot-exposures/strike`** dù chúng theo strike và trông tiện hơn hẳn — hai cái bẫy, cả hai đẻ ra con số SAI mà TRÔNG ĐÚNG: (1) **đơn vị khác** (SPX `call_gex` kỳ đầu ~59.025 trong khi thang app là `spot² × 0,01 × 100` ≈ 6,0e7 mỗi đơn vị gamma → biểu đồ cãi nhau với `/api/gex` ở màn hình kế bên mà không gì nói bên nào đúng); (2) **UW ĐÃ áp quy ước dấu dealer** (`put_gex` về đã âm), mà `mmexposure.ts` tự đổi dấu put — áp chồng là **LẬT NGƯỢC** biểu đồ trong khi nó trông hoàn toàn bình thường, đúng con lỗi file đó viết ra để chặn. Lấy greek thô rồi tự nhân thì cả hai biến mất. **Phân trang vẫn CHƯA đo, nên nó được đo LÚC CHẠY và bị TỪ CHỐI chứ không trả chuỗi thiếu**: một kỳ về đầy đúng bằng số đã hỏi, hoặc về đúng 50 trong khi hỏi 500 (tức `limit` bị bỏ qua), đều tính là cụt → ném kèm lý do thật, mã đó **nghỉ 10 phút**, thang rơi xuống CBOE. Lý do không nhân nhượng: 50 hợp đồng ĐẦU TIÊN theo thứ tự của UW gần như chắc chắn không phải 50 strike quanh giá, và một chuỗi thiếu cho ra **tường GEX sai mà trông y hệt tường đúng**. Chính dòng chẩn đoán đó là phép đo còn thiếu. **Chi phí là nửa còn lại**: panel tự làm mới mỗi 60 giây và một lượt lấy là 1 + 8 request, nên không cache là **~12.960 request/ngày cho MỘT tab mở** — đúng hình dạng #78. Cache **120 giây** là con số CÓ LÝ DO chứ không phải số tròn: GEX = gamma × open interest, mà OI chỉ đổi **một lần mỗi ngày**; 2 phút vẫn tươi hơn CBOE gần tám lần và cắt còn ~6.480/ngày. Trần đồng thời để **2 chứ không phải 3** (trần đo được), chừa một suất cho vòng lặp cảnh báo nền — trần đó là của CẢ TÀI KHOẢN. **Hai lỗi chỉ ĐO mới thấy.** (1) Bản đầu chạy `uwSpot()` bằng `Promise.all` CẠNH hai worker → đỉnh đồng thời **3**, tức ăn trọn trần và mất đúng lý do để 2; giờ spot đi **chung MỘT hàng đợi** với các kỳ, và test ghim đỉnh ≤ 2. (2) Nhãn trên dây là **`'uwchain'` chứ không phải `'uw'`**: `GexLevelsResponse` đã chiếm chữ `'uw'` cho đường lùi bốn-mức và `isUwLevels()` phân biệt bằng đúng chữ đó — dùng lại là biểu đồ đọc một chuỗi ĐẦY ĐỦ thành bốn con số và vẽ nhầm màn hình; phép kiểm đó giờ đòi thêm `'levels' in d`, tức phân biệt theo HÌNH DẠNG chứ không theo nhãn. **Màn hình nói đúng độ tươi ở cả ba mức** (Schwab sống / UW sống / CBOE trễ 15 phút), và nhánh CBOE in luôn vì sao chuỗi UW cũng hỏng — không có câu đó thì không ai biết vì sao màn hình trễ. Prompt AI cũng nhận đúng nguồn, vì nói "Schwab, live" cho một chuỗi CBOE là đưa cho mô hình một tiền đề sai. **Không có `UW_API_KEY` thì thang đúng bằng thang cũ, không một request nào** (test ghim `hits === 0`). Ô `uwchain` trong file lịch sử tách RIÊNG khỏi ô `uw`: ô `uw` là bốn mức UW TỰ tính trên cơ sở `vol`, ô mới là mức app tự tính trên cơ sở OI — trộn lại là phá đúng công dụng của file đó. 75 khẳng định thuần (chuyển đổi ghim NGUYÊN bản ghi đo được 2026-09-22; strike bóc từ mã OSI; IV đổi từ thập phân sang phần trăm — quên là sai 100 lần mà vẫn hợp lệ; thiếu gamma bị loại nhưng **gamma = 0 được GIỮ** vì 0 là số thật; thiếu delta VẪN giữ vì `gex.ts` không đọc delta; không spot ra `null` chứ không phải 0) + **28 khẳng định đầu-cuối với máy chủ UW GIẢ** (đỉnh đồng thời không vượt 2; `$SPX`/`$SPX.X`/`SPX` dùng CHUNG một cache; trang cụt bị từ chối rồi nghỉ và **0 request** ở lượt sau; một kỳ hỏng không giết bảy kỳ kia nhưng PHẢI nói ra; khoá API không bao giờ lọt vào lỗi) + **80 khẳng định Playwright** 2 theme × 2 ngôn ngữ × 1280/400 (dòng nguồn in CHỮ THẬT, gọi tên Unusual Whales, nói là thời gian thực, nói vì sao không phải Schwab, **KHÔNG được nói trễ 15 phút** — đó là câu của CBOE, 0 rò khoá i18n, 0 lỗi runtime). **Kiểm bằng ĐỘT BIẾN**: bỏ phép kiểm cụt trang, bỏ ×100 của IV, hay cho chuỗi rỗng thành 0 — mỗi cái đều làm bộ test sai. **Một phép đo của tôi quá rộng, mã đúng**: phép quét tràn khung nhìn đếm cả nút trong `nav.tabs`, mà đo ra nó là khung cuộn CÓ CHỦ Ý (`overflow-x: auto`, `scrollWidth 739 > clientWidth 350`) còn trang thì không cuộn ngang — đúng lỗi #202 đã ghi; sửa phép đo, và thêm một phép đo thứ hai ghim rằng chính TRANG không cuộn ngang. **Chưa đo được**: chính lượt gọi UW. **Chủ app mở tab GEX hoặc Phơi nhiễm MM với $SPX một lần là biết** — dòng nguồn nói UW hay CBOE, và nếu là CBOE thì nó in luôn lý do, tức chính là phép đo phân trang còn thiếu. Touches gexchain.ts, gexhistory.ts, gex route, tradebrief route, exposure route, GexChart, MmExposurePanel, airead.ts, daytradefetch.ts, i18n (chỉ thêm); mới lib/uwchain.ts.
- 2026-09-22 — #209 **Hai vòng đo production (SPX rồi SPY) trả lời XONG: UW CÓ gamma và delta theo strike — và chính probe của tôi đã nói ngược lại.** Cả **12 endpoint đều `ok: true`**, không một cái 403 hay 404, tức chín cái tên tôi đoán đều đúng và gói của chủ app mở hết. **Hai lỗi trong probe, cả hai là lý do câu trả lời đầu sai.** (1) `GAMMA_HINTS` **thiếu chữ `gex`**: `greek-exposure/strike` trả `call_gex`/`put_gex` theo từng strike — **802 dòng cho SPX, 483 cho SPY** — tức endpoint đáng giá nhất cả vòng đo, nhưng vì hint không tìm chuỗi đó nên `gammaKeys` chỉ ra charm/vanna rồi kết luận `usableForExposure: false`. Một **BÁO NHẦM ÂM**, và nó tệ hơn bẫy `price`-là-strike ở #106: nhãn sai nói CÓ thì còn lộ, nhãn sai nói KHÔNG thì **im lặng** — endpoint tốt rơi khỏi bảng và không ai đi kiểm lại. (2) Probe bắn **cả 12 endpoint cùng lúc** bằng `Promise.allSettled`, và UW trả **429 nguyên văn: *"You have exceeded 3 concurrent requests, the maximum allowed for your current plan"*** — nên `oi-per-strike`, **có thật và chạy được**, đọc ra y hệt một endpoint không tồn tại. Probe tự làm hỏng phép đo của chính nó, và lỗi hiện ra dưới dạng một **kết luận sai về UW** chứ không dưới dạng một lỗi. **Trần 3 là của CẢ TÀI KHOẢN, không riêng probe** — mọi chỗ trong app gọi UW đều dùng chung, và vòng lặp cảnh báo đồng bộ dark pool có thể đang giữ một suất lúc chủ app bấm; nên `mapWithLimit` để **2 chứ không phải 3**, chừa một suất cho nền. Giới hạn NHỊP (`RateLimiter`) không thay được cái này: nhịp là *bao nhiêu request mỗi phút*, trần đồng thời là *bao nhiêu cái đang bay*. **Ba sửa nhỏ nữa do vòng đo hai ép ra**: `usableForExposure` không còn đòi một cơ sở để nhân khi payload **đã nhân sẵn** (đòi cả hai chính là cách vòng đầu tự loại mất mấy endpoint pre-computed); `TIME_PREFERENCE` đẩy `date` xuống CUỐI vì `spot-exposures/strike` mang cả `date` lẫn `time` mà `date` chỉ một giá trị — gom theo nó thì 50 dòng vào một nhóm và báo nhầm `looksLikePriceCurve: true`, đúng bẫy `time` vs `start_time` đã ghi, khác khoá; và strike giờ bóc được từ **mã OSI** (`SPY260922P00773000` → 773) vì `option-contracts` không có trường strike, khiến một chuỗi quyền chọn ĐẦY ĐỦ đọc ra thành "không theo strike". **Cái cuối quan trọng nhất**: `option-contracts` mang `delta`, `gamma`, `open_interest`, `volume` và NBBO **dạng SỐ, greek THÔ** — tức chuyển sang hình dạng chuỗi Schwab y hệt `cboeToChain()`, và khi đó `computeGex()`, `mmexposure.ts`, trade briefing và bảng 0DTE chạy **NGUYÊN SI**, bằng **đơn vị và quy ước dấu của chính app**, không đường tính thứ hai, không phải hiệu chỉnh đơn vị. `usableAsRawChain` tách riêng khỏi `usableForExposure` vì nó trả lời câu TỐT HƠN: không phải "vẽ được panel không" mà "một máy tính có tiếp tục phục vụ được mọi màn hình không". **Hai cái bẫy nếu dùng endpoint đã-nhân-sẵn thay vì chuỗi thô**: ĐƠN VỊ khác (`call_gex` kỳ đầu của SPX đọc ~59.025 trong khi thang của app là `spot² × 0,01 × 100` ≈ 6,0e7 mỗi đơn vị gamma — một con số trông bình thường mà cãi nhau với `/api/gex` ở màn hình kế bên), và **UW đã áp quy ước dấu dealer sẵn** (`put_gex` về đã âm) nên áp thêm phép đổi dấu của `mmexposure.ts` sẽ **LẬT NGƯỢC** biểu đồ mà trông vẫn hoàn toàn bình thường — đúng con lỗi file đó viết ra để chặn. **Câu CHẶN ĐƯỜNG, chưa đo**: `option-chains` đếm **30.470 hợp đồng cho SPX**, 12.380 cho SPY, mà `limit=50` trả đúng 50 — 610 trang thì chết ở trần 3 request đồng thời. Ba bước probe mới hỏi `limit` có vượt 50 không và có lọc được MỘT kỳ đáo hạn không, **hỏi theo ngày NEW YORK** vì sau 20:00 ET ngày UTC đã sang hôm sau và câu trả lời rỗng đọc thành "không lọc được theo kỳ". **Một phát hiện phụ, miễn phí**: `news-headlines` trả `headline`, `source`, `created_at`, `is_major`, `tickers`, `tags`, `sentiment`, `meta` — tức mấy tên trường NHỚ ĐƯỢC của `parseUwNews` trong `newsfeed.ts` **đã được xác nhận là đúng**. 113 khẳng định thuần trong ba bộ (bộ mới ghim NGUYÊN payload vừa đo chứ không phải payload tôi bịa; `price` VẪN không được tính là strike; mã OSI rác không được bịa ra strike; `greeks` thiếu OI nên KHÔNG usable và **nói ra thiếu gì**; `greeks` RỖNG cho SPX nhưng 157 dòng cho SPY; trần đồng thời không bao giờ vượt và ĐẠT tới trần; thứ tự kết quả giữ nguyên dù thời gian chạy đảo lộn — lệch là gắn kết quả vào SAI TÊN endpoint mà trông vẫn hợp lệ; một phần tử ném không làm hỏng phần tử khác) + **kiểm bằng ĐỘT BIẾN cả hai bản vá**: bỏ `gex` khỏi hint thì bộ test sai, bỏ trần đồng thời thì sai 6 khẳng định + typecheck + build. **Chủ app làm tiếp**: deploy xong bấm `/api/uwprobe` một lần nữa, đọc mấy dòng `option-contracts?limit=500` và `option-contracts?expiry=<nearest>` — `rowCount` > 50 là đường sạch mở, `rowCount` = 50 là tham số bị bỏ qua. Touches uwprobe route, uwshape.ts, CLAUDE.md; mới lib/maplimit.ts.
- 2026-09-22 — #208 **"Tôi thấy UW là tab Gamma và Delta live real time" — chủ app đúng, và câu tôi viết trong CLAUDE.md là một lời nói quá.** Phép đo 2026-09-06 hỏi ĐÚNG BA endpoint của mã cổ phiếu và ba phát hiện đó vẫn đúng; nhưng tôi viết chúng thành **"không có gì UW bán trên gói này dựng được biểu đồ theo strike"** — một khẳng định về CẢ catalogue rút ra từ ba mẫu. Chủ app nhìn **bề mặt thứ HAI** (chính trang UW, vẽ gamma/delta theo strike thời gian thực) và nó lật ngược kết luận — **đúng hình dạng #108**, nơi thinkorswim lật ngược kết luận "tài khoản không có dữ liệu"; bài học ấy nằm sẵn ở đầu mục SPX trong file này và tôi vừa lặp lại nó nguyên xi. **Sửa bằng cách đo, không phải bằng cách cãi**: chín endpoint ứng viên theo strike vào `/api/uwprobe`. Tên là NHỚ ĐƯỢC chứ chưa đo, và trong một probe thì điều đó không sao — **lời từ chối chính là phát hiện**, và ba lối ra được giữ RIÊNG vì ba cách xử lý khác nhau: **404** tên sai hoặc không tồn tại, **403** có thật nhưng gói chưa mở (tức một quyết định mua, không phải một con bug), **200** có và đọc được hình dạng ngay tại chỗ. Gộp cả ba thành một chữ "hỏng" là đúng thứ repo này cấm. Chi phí một lượt bấm ~12 request trên 30.000/ngày — cái đắt là gọi theo TỪNG MÃ trong vòng lặp nền, thứ #78 đã đốt sạch hạn mức, không phải một route bấm tay. **`describeShape()` tách sang `lib/uwshape.ts`** (thuần, KHÔNG import gì) vì nó giờ sinh ra một kết luận chủ app hành động theo: `usableForExposure` chỉ `true` khi payload **theo strike VÀ có gamma VÀ có một cơ sở để nhân** — gamma một mình không dựng được bảng nào (phơi nhiễm là gamma × OI, `mmexposure.ts` cần cả hai vế), và một cái `true` sai đẩy chủ app đi viết cả một đường dữ liệu mới cho một endpoint không thể chạy. `deltaKeys` **đếm RIÊNG chứ không gộp vào kết luận**: chủ app hỏi "Gamma VÀ Delta", nhưng thiếu delta chỉ mất panel 3 (delta theo kỳ) chứ không mất panel 1 và 2 — kéo cả kết luận xuống vì nửa rẻ hơn là tự loại một endpoint dùng được. **Chỗ UW thật sự thắng nếu đo ra là CÓ, và chỉ một chỗ: SPX.** SPY/QQQ/IWM đã chạy trên chuỗi Schwab thời gian thực (panel in sẵn chữ "thời gian thực"); riêng SPX thì Schwab trả OI = 0 ở toàn bộ hợp đồng (#108) nên rơi xuống CBOE **trễ 15 phút** — UW real-time là hơn hẳn. Ba lý do phụ tôi nêu lần đầu (hạn mức #78, hai đường tính sẽ trôi lệch #96/#99/#147, cơ sở `vol` của UW vs `oi` của app) vẫn đúng nhưng chúng là ràng buộc về **CÁCH** dùng, chưa bao giờ là lý do nói UW **không có** dữ liệu — và đó chính là chỗ tôi trượt. 41 khẳng định thuần (ghim NGUYÊN hai payload thật 2026-09-06 nên phát hiện cũ không bị mất khi mở rộng; `price` vẫn KHÔNG được tính là strike — bẫy #106 đã báo nhầm một lần; greek dạng chuỗi in ra bằng KIỂU chứ không bằng giá trị — #97; một strike duy nhất bị loại vì không vẽ được bảng; ba kiểu "theo strike mà vẫn không dùng được" và mỗi kiểu nói ra thiếu gì; năm payload rác không được ném và không được ra `true`) + **kiểm bằng ĐỘT BIẾN**: bỏ vế "phải có cơ sở để nhân" ra khỏi bản đã biên dịch thì bộ test SAI 40/41 — tức nó cắn chứ không chỉ mô tả lại mã + typecheck + build + xác nhận `/api/uwprobe` vẫn trong `OWNER_ONLY` và khoá API đi trong header, không bao giờ vào URL hay thân lỗi. **Chưa đo được**: chính lượt gọi UW (`api.unusualwhales.com` bị chặn từ sandbox — đó là lý do route này tồn tại). **Chủ app mở `/api/uwprobe` một lần là biết; đọc `usableForExposure` trước tiên.** Touches uwprobe route, CLAUDE.md (rút lại lời nói quá); mới lib/uwshape.ts.
- 2026-09-22 — #207 **Tab con thứ BA của Daytrade: Phơi nhiễm nhà tạo lập — ba panel kiểu Unusual Whales, nhưng app TỰ TÍNH.** Chủ app gửi ảnh dashboard UW: "tôi muốn làm thêm tab giống vậy ở trong daytrade". Làm được, và lý do là lập luận cũ của repo: **gamma và delta không phải dữ liệu độc quyền** — chúng là số học trên greek và open interest mà `/chains` đã trả. Ba panel trả lời ba câu KHÁC NHAU nên không phải ba cách vẽ cùng một bảng: (1) gamma ròng theo strike xếp CẠNH nến 5 phút trên MỘT trục giá chung — thứ duy nhất cho thấy mức gamma nằm ở đâu so với đường giá đang chạy; (2) gamma theo strike trên HAI cơ sở (OI = vị thế đang tồn tại, khối lượng = giao dịch hôm nay) chồng nhau — chênh nhiều nghĩa là dòng tiền hôm nay đi ngược vị thế cũ; (3) delta theo strike cho MỘT kỳ đáo hạn. **Dùng lại `loadGexChain()` nguyên vẹn, KHÔNG viết thang thứ hai**: nó đã mang sẵn Schwab → CBOE, và CBOE là nguồn DUY NHẤT đo được là có OI thật cho SPX (#143) trong khi Schwab trả 0 ở mọi hợp đồng (#108); một thang thứ hai là một bộ số sẽ cãi nhau với `/api/gex` ở màn hình kế bên. **`mmexposure.ts` là bộ gom RỘNG HƠN trên cùng chuỗi, không phải đường tính thứ hai** — `collect()` của `gex.ts` cố ý vứt delta và khối lượng, và loại mọi hợp đồng không có OI — nên một test ghim gamma cơ sở OI KHỚP `computeGex()` **TỪNG STRIKE** (bài học #96/#99/#147). **Năm luật "thà không nói còn hơn nói sai"**: cơ sở khối lượng đổi HỆ SỐ NHÂN chứ không đổi hợp đồng nào vào bảng (hợp đồng có OI mà hôm nay chưa ai giao dịch đóng góp 0 — loại nó đi làm biểu đồ khối lượng hẹp hơn sự thật mà không gì nói ra); delta là delta theo OI **KHÔNG quy ước dealer** (put mang dấu âm sẵn nên tự nằm trái; đổi dấu theo quy ước dealer sẽ LẬT NGƯỢC biểu đồ mà trông vẫn bình thường); `cboeToChain()` ép delta thiếu thành 0 nên trên đường CBOE "vắng" và "bằng 0" không phân biệt được — chẩn đoán đếm RIÊNG và nói thẳng thay vì giả vờ; sentinel −999 của Schwab bị loại cho CẢ delta lẫn gamma (nó hữu hạn nên mọi phép kiểm ngây thơ đều cho qua rồi cộng nó vào như một greek thật); và nến hỏng ĐỘC LẬP với chuỗi — `/pricehistory` cho mã chỉ số là thứ CHƯA ĐO ($VIX chạy thật, $SPX chưa ai thử), nên panel 1 vẫn vẽ nửa gamma và in NGUYÊN VĂN lời từ chối. **Hai lỗi chỉ ẢNH CHỤP mới thấy**: (1) `--gexput` là #5aa9ff còn `--stamp` là #009dda — lệch 12° sắc độ, nên hai ô chú giải "Delta put" và "Delta ròng" đọc thành MỘT màu; delta ròng là một TỔNG dẫn xuất nên chuyển sang `--ink`, và phép kiểm mới là một LUẬT thật (sắc độ, độ sáng HOẶC bão hoà phải tách được cặp màu) kèm một test ngược ghim rằng luật đó VẪN từ chối đúng cặp đã gây lỗi — tức là sửa chứ không phải nới ngưỡng cho qua; (2) cửa sổ quanh giá chuyển hẳn sang PHÍA MÀN HÌNH thành hàng nút ±0,5/±1/±2%, nên đổi bề rộng là cắt lại dữ liệu đã có chứ không tốn thêm request — và chỉ còn MỘT chủ sở hữu con số đó thay vì một bản ở server cộng một bản ở client. **Một test của tôi sai, mã đúng**: tôi chờ ±0,5% ra 8 strike, ra 10 — đó là sàn `minRows` chạy đúng thiết kế (một biểu đồ rỗng đọc thành "không có dữ liệu" chứ không phải "không có strike gần giá"); sửa kỳ vọng, không sửa mã. 61 khẳng định thuần (gamma khớp `computeGex` từng strike; cơ sở khối lượng giữ hợp đồng vol=0; put delta vẫn âm; sentinel loại cả hai đường; số dạng chuỗi đọc được; lọc kỳ thu hàng nhưng chẩn đoán vẫn đếm CẢ chuỗi; sàn minRows; `peakGamma` null khi toàn 0; **hình dạng rỗng-ruột #108 vẫn TRẢ VỀ bảng kèm chẩn đoán trong khi `computeGex` trả null** — chính là lý do module này tồn tại) + typecheck + build + **177 khẳng định Playwright** với `next start` thật, 2 theme × 1280/980/400 (ba biểu đồ, đếm nến và cột, mọi chuỗi khớp đúng biến theme của nó, mọi cặp màu tách được bằng mắt, 0 rò khoá i18n, 0 tràn khung nhìn, 0 cuộn ngang, 0 lỗi runtime; nhánh không có nến; dòng CBOE trễ 15 phút; cảnh báo #108; mẫu JSON nằm trọn màn hình 400px — bẫy `.ttserr` #195; hết phiên có câu RIÊNG; nút kỳ gửi đúng `?exp=`; nút cửa sổ thu bảng mà KHÔNG gọi lại API và nhớ qua tải lại). **Chưa đo được**: chính lượt gọi Schwab/CBOE — sandbox không tới được, mọi thứ chạy trên payload giả; chủ app mở tab con một lần là biết. Touches daytradefetch.ts, DaytradePanel.tsx, i18n.tsx (chỉ thêm), globals.css (chỉ thêm); mới lib/mmexposure.ts, MmExposurePanel/MmExposureCharts, api/daytrade/exposure.
- 2026-09-22 — #206 **Cài app xong, cửa sổ đứng riêng mở ra một khung xanh RỖNG hết bề ngang — và đó là lỗi CÓ TỪ TRƯỚC, không phải do #205.** Chủ app gửi ảnh chụp cửa sổ app đã cài: trang `/accounts` có một hộp viền xanh to chạy hết bề ngang panel, bên trong chỉ có cái icon 26px, mép dưới cắt ngang dòng "TÀI KHOẢN GIA ĐÌNH". **Nguyên nhân đo được chứ không đoán**: `.brand` khai `display: flex`, mà **một flex container VẪN LÀ hộp KHỐI** — nên khi nó nằm trong `.panel-head` (cha KHÔNG phải flex) thì kéo dài hết chiều ngang; đo thật: brand **1202px** trong head **1230px**, head cao **62px** cho một link cao 22px. `:focus-visible` vẽ viền quanh đúng cái hộp đó, và lượt bàn giao khi cài app đặt focus vào chính link ấy — nên cái wart chỉ LỘ RA lúc đó, chứ nó nằm sẵn từ ngày trang `/accounts` ra đời. `.rail` của trang chính vốn đã là flex, đó là lý do trang chính không bao giờ dính. **Sửa ở GỐC**: `.brand` thành `inline-flex` — co vừa nội dung, và trong `.rail` thì KHÔNG đổi một pixel nào vì display ngoài của một flex item bị blockify dù khai kiểu gì; nhờ vậy lần sau `.brand` rơi vào một cha không-flex khác cũng không tái diễn. Đầu trang `/accounts` nhận một biến thể CÓ TÊN `.panel-head.solohead` (logo + nút về + tiêu đề cùng một hàng) chứ **không đổi `.panel-head` ở mức toàn cục** — class đó là đầu trang của MỌI panel trong app. **Nửa đáng giá hơn là chữ "← Về app" nhìn thấy được**: bản đã cài chạy trong cửa sổ RIÊNG, **không có nút back của trình duyệt**, nên một lối ra chỉ tồn tại dưới dạng "cái logo bấm được" là lối ra không ai thấy — `/accounts` là một trang cụt trong app đã cài. Đo sau khi sửa: head **45px**, brand **102px**, khung focus không còn chạm vào tiêu đề. 67 khẳng định Playwright với `next start` thật, 2 theme × 1280/980/400 (một hàng; khung focus không giao với tiêu đề; nhãn in CHỮ THẬT ở **cả hai ngôn ngữ** — kiểm bằng đúng khoá `put-screener-lang` chứ không phải khoá tôi đoán, vòng đo đầu dùng khoá `lang` nên nhánh tiếng Anh im lặng không chạy; màu nhãn khớp `--stamp` từng theme; 0 rò khoá i18n; 0 tràn khung nhìn; 0 cuộn ngang; 0 lỗi runtime; brand trong `.rail` giữ nguyên bề rộng) + typecheck + build. Touches globals.css, accounts/page.tsx, i18n.tsx (chỉ thêm một khoá).
- 2026-09-21 — #205 **"Sao tôi mở trang web không thấy chữ install app" — vì repo chưa từng có web app manifest.** Chủ app: "tôi muốn hiện chữ install app lên". Không phải chuyện giao diện: **KHÔNG có manifest nào cả**, nên không một trình duyệt nào coi trang này là cài được và không đời nào có lời mời cài — thiếu điều kiện TIÊN QUYẾT thì thêm bao nhiêu nút cũng vô nghĩa. Hai chỗ nữa cùng hình dạng: **service worker chỉ được đăng ký bên trong `AlertSettings`**, panel nằm trong tab My Portfolio của riêng chủ app, nên phần lớn lượt mở trang không đăng ký gì; và **iOS KHÔNG BAO GIỜ tự mời** (Safari không có `beforeinstallprompt`), tức kể cả làm đúng hết thì trên iPhone vẫn phải tự bấm. **Làm**: `public/manifest.webmanifest`, bộ icon dựng từ bản gốc 823px (`assets/process_pwa_icons.py`) — 192/512/**maskable** 512/apple-touch 180 — đăng ký SW ngay khi mở app, và nút `⤓ Cài app` trên thanh đầu trang. **Ba quyết định về icon, mỗi cái sửa một lỗi hình ảnh cụ thể**: không bo góc (Android/iOS tự cắt theo khuôn của chúng; PNG bo sẵn nằm trong khuôn bo cho ra góc bo HAI LẦN kèm viền lẹm — khác hẳn favicon, thứ trình duyệt vẽ nguyên nên phải tự bo), nền TRẮNG ĐẶC (bò nâu + biểu đồ navy chìm vào nền tối, và **iOS biến alpha thành ĐEN**), và một bản `maskable` riêng thu hình còn 56% cạnh vì Android chỉ bảo đảm giữ phần trong ĐƯỜNG TRÒN AN TOÀN đường kính 80% — hình vuông nội tiếp đường tròn đó là 0,8/√2 ≈ 56,6%; thiếu bản này Android tự vẽ nền và icon trông như miếng sticker vuông dán lệch. **Nút không bao giờ được là một cái nút bấm không ra gì** — đó đúng là thứ repo này cấm, vì nó hiện y hệt một cái nút hỏng. `verdictOf()` tách SÁU kết luận, mỗi cái một câu trả lời khác nhau: `ready` (trình duyệt đã mời → bấm là cài) / `insecure` (không HTTPS) / `no-manifest` (lỗi phía app, kèm lý do thật) / `ios` (chỉ đúng đường nút Chia sẻ → "Thêm vào MH chính") / `no-sw` / `browser` (đủ ba tiền đề, còn lại là chuyện trình duyệt — Firefox máy tính không hỗ trợ, Safari macOS dùng File → Add to Dock, Chrome đôi khi đợi người dùng ở lại trang). **THỨ TỰ xét là phần load-bearing**: `ready` đứng đầu vì lúc đó trình duyệt đã tự kết luận — báo "thiếu service worker" trong khi nút cài đang chạy là nói dối; `ios` đứng TRƯỚC `no-sw` vì "Thêm vào MH chính" không cần service worker, báo thiếu SW ở đó là đẩy người đọc đi sửa thứ không liên quan. Bảng còn **tự đo ba tiền đề bằng chính trình duyệt đang mở** (HTTPS / manifest / SW) và in ✓✗ kèm lý do thật — probe idiom áp vào giao diện, nên nếu chủ app báo "vẫn không thấy" thì màn hình đã nói sẵn chỗ hỏng. `manifestUsable()` không tin mỗi mã 200: một trang đăng nhập trả 200 kèm HTML cũng là 200 (bẫy #130), nên đòi bóc được JSON, có `name`/`icons`/`start_url` và `display` nằm trong standalone/fullscreen/minimal-ui. **Một lỗi CÓ TỪ TRƯỚC, đo mới thấy**: chưa đăng nhập thì **`/sw.js` trả 307 về `/login`** — matcher của middleware chừa png/jpg/.../webmanifest nhưng không chừa `.js`. Đăng ký lần đầu vẫn chạy (lúc đó có cookie) nên nó im suốt từ ngày push ra mắt; chỗ hỏng là lượt trình duyệt TỰ kiểm tra bản SW mới sau khi phiên hết hạn — script service worker bị CHUYỂN HƯỚNG là lượt nạp hỏng theo đặc tả, và trình duyệt có thể gỡ luôn bản đăng ký, tức thông báo đẩy chết lặng lẽ. Thêm `js` vào matcher; đo lại: `/sw.js` 200, còn `/` 307, `/api/positions` 401, `/api/users` 401, `/accounts` 307 và `/api/positions.js` 404 — cổng không nới cho thứ gì. **Một lỗi bố cục ẢNH CHỤP mới thấy, đo lần đầu bỏ lọt**: `.rail` có `flex-wrap: wrap`, mười tab đẩy nút xuống hàng thứ hai SÁT MÉP TRÁI, nên bảng neo `right: 0` (kiểu menu ⚙) thò hẳn ra ngoài màn hình ở 1280 — và vòng đo đầu của tôi chỉ kiểm bảng ở 400px nên không bắt được; giờ lật sang neo trái bằng phép ĐO bản đã vẽ (không chép lại chiều rộng từ CSS) và chỉ lật một lần mỗi lần mở nên không thể thành vòng lặp, cộng một phép đo mới ghim bảng nằm trọn khung nhìn ở 1280/980/400. `themeColor` đặt ở `viewport` với hai giá trị theo `prefers-color-scheme` khớp `--card`, vì manifest chỉ mang được MỘT màu mà app đổi theo theme máy. 41 khẳng định thuần (iPadOS 13+ khai là Macintosh nên phải tách bằng số điểm chạm; `navigator.standalone` của Safari — vế mà `display-mode` không trả lời; manifest thật của repo qua chính phép kiểm; `display: browser` bị loại; thứ tự sáu kết luận cả hai chiều) + typecheck + build + **52 khẳng định Playwright với `next start` thật** (thẻ link + 5 file tĩnh; nút in CHỮ ở 2 theme × 1280/400; bảng nằm trọn khung nhìn ở 1280/980/400; bấm khi chưa được mời → ba dòng tự kiểm ĐẠT và nói đúng là chuyện trình duyệt; bắn `beforeinstallprompt` giả sau hydrate → gọi ĐÚNG MỘT lần `prompt()`, bấm lại không gọi lại sự kiện đã tiêu; UA iPhone → chỉ đúng nút Chia sẻ + "MH chính" + Safari; giả lập đã cài → nút BIẾN MẤT; SW đăng ký ngay khi mở trang) + **6 phép đo cổng quyền bằng curl** với `APP_PASSWORD`. **Chưa đo được**: chính lời mời cài thật — chromium headless không bao giờ bắn `beforeinstallprompt`; chủ app deploy xong mở lại trang và bấm nút một lần là biết, và nếu vẫn không mời thì bảng tự kiểm đã nói sẵn chỗ hỏng. Touches middleware.ts (một chữ `js` trong matcher + chú thích), layout.tsx (manifest/apple-touch/themeColor), page.tsx (một dòng), i18n.tsx (chỉ thêm), globals.css (chỉ thêm), public/sw.js (thêm listener `fetch` rỗng), README; mới lib/pwa.ts, components/InstallApp.tsx, public/manifest.webmanifest, public/icons/*, public/apple-touch-icon.png, assets/process_pwa_icons.py.
- 2026-09-21 — #204 **Probe tape DXLink: tastytrade có dựng được footprint không — CHƯA có tính năng, và đó là chủ ý.** Chủ app bỏ NinjaTrader và chọn đường 1. Sau #201 (dừng NinjaTrader) và #202 (tab Daytrade bản Schwab) thì còn thiếu ĐÚNG HAI thứ: luồng thời gian thực (`/pricehistory` là REST hỏi-đáp, và chính #202 ghi rõ VWAP của nó là XẤP XỈ vì OHLCV không có dữ liệu từng lệnh) và footprint (khối lượng mua/bán theo TỪNG MỨC GIÁ, cần từng lệnh khớp kèm PHÍA CHỦ ĐỘNG). **DXLink là đường DUY NHẤT đã đo được là chạy** (`dxprobe.ts`, 2026-09-18: AAPL + VIX có dữ liệu), trên tài khoản chủ app đã có, không tốn thêm tiền, và **không thêm một mật khẩu môi giới nào vào Render** — khác hẳn Tradovate, thứ đã khiến đường kia bị dừng. Nhưng phép đo cũ chỉ hỏi `Quote` và `Trade`, mà `Trade` chỉ có GIÁ CUỐI: nó không phải cái tape. **Bốn câu hỏi, xếp theo mức quyết định**: (1) `TimeAndSale` có chảy không; (2) có PHÍA CHỦ ĐỘNG không, và trường đó có DÙNG ĐƯỢC không — một trường lúc nào cũng `"Undefined"` là CÓ MẶT mà VÔ DỤNG, hai chuyện không được trông giống nhau; (3) không có phía thì có `bid`/`ask` TẠI LÚC KHỚP để suy ra không — và đường lùi đó phải kèm một CON SỐ, vì lệnh khớp nằm GIỮA bid và ask thì không suy được và **không bao giờ được gán bừa**; (4) máy chủ có GỘP NHỊP không — câu nguy hiểm nhất, vì footprint dựng trên tape đã gộp là **SAI mà TRÔNG ĐÚNG**, đúng hình dạng lỗi đã làm cả đường NinjaTrader bị dừng (luồng trễ 10 phút), và câu trả lời KHÔNG suy từ số sự kiện đếm được mà đọc thẳng `aggregationPeriod` máy chủ TỰ CẤP trong FEED_CONFIG. **HAI KÊNH trên một kết nối là cả thiết kế, không phải cho vui**: một tên trường tôi nhớ sai trong `acceptEventFields` có thể làm máy chủ từ chối CẢ kênh, và khi đó một phép đo một-kênh về tay trắng — nên kênh 1 KHÔNG gửi `acceptEventFields` (không thể chết vì tên trường, và bộ trường mặc định nó chọn CHÍNH LÀ một phép đo) còn kênh 3 xin hẳn danh sách nhớ được; kênh nào chết thì chỉ mình nó chết (đo thật với máy chủ giả từ chối kênh 3: `channelsOpened: [1]`, dữ liệu vẫn về đủ). **Phân loại phía bằng GIÁ TRỊ chứ không bằng TÊN**, đòi MỌI giá trị của trường nằm trong từ vựng phía — nhờ vậy `exchangeSaleConditions` (giá trị kiểu `"@TI"`) không lọt vào, và ba trạng thái được tách: dùng được / toàn "không rõ" (có mà vô dụng) / mới thấy một phía (CHƯA ĐỦ CĂN CỨ, khác hẳn hỏng). **CỐ Ý KHÔNG nhận `"Bid"`/`"Ask"` làm phía**: ở một số feed chúng chỉ bên nào của sổ lệnh bị ăn, mà chiều quy đổi sang mua/bán thì phép đo này không chứng minh được — đoán sai là VẼ NGƯỢC cái footprint, tức con số sai mà trông y hệt số đúng; chúng vẫn hiện đủ trong `stringValues` để chủ app tự nhìn. **Lùi 30 phút khi đăng ký tape KHÔNG phải để tiết kiệm**: bấm ngoài giờ mà chỉ nghe từ bây giờ thì tape rỗng, và "rỗng" trông Y HỆT "feed này không có TimeAndSale" — hai kết luận ngược nhau; probe còn trả `lookbackWindowAllClosed` để nói thẳng rằng khi cả cửa sổ nằm ngoài phiên thì một cái tape rỗng KHÔNG chứng minh được gì. **Tổng quát hoá `step()` thành kế hoạch nhiều kênh mà KHÔNG đổi một byte nào của phép đo bề rộng đang chạy** — `BREADTH_PLAN` giữ nguyên nhịp gộp 1, nguyên `acceptEventFields`, nguyên THỨ TỰ mục `add` (vòng ngoài là mã, vòng trong là loại sự kiện, đúng `flatMap` cũ); test so NGUYÊN VĂN từng chuỗi JSON gửi đi. `dxtoken.ts` tách ra vì đã có HAI nơi cần bóc `/api-quote-tokens`, mà tên trường ở đó (`token` hay `streamer-token`, `dxlink-url` hay `websocket-url`) là chưa đo chắc — hai bản chép là hai bản sẽ trôi lệch. **Một lỗi THẬT chỉ đo mới thấy, và nó không thuộc DXLink**: `fetch` trong route của Next 14 bị vá để CACHE TRÊN ĐĨA mặc định, nên thân câu trả lời của `/api-quote-tokens` — **mang nguyên token streamer** — nằm dạng base64 trong `.next/cache/fetch-cache/`; token streamer là thứ NGẮN HẠN, phục vụ lại bản cache nghĩa là một ngày nào đó bắt tay bằng token hết hạn rồi báo "streaming hỏng", tức công cụ chẩn đoán nói sai nguyên nhân (đúng bài học #185). `ttGet` giờ gửi `cache: 'no-store'` như chín module khác trong repo đã làm; đo lại: thư mục cache trống. **Bẫy công cụ gặp lại lần THỨ HAI, và lần này nó suýt làm tôi sửa nhầm chỗ**: `next start` đổi tên tiến trình thành `next-server`, nên giết PID của `npx` không giết được nó — server CŨ giữ nguyên cổng và CẢ MỘT VÒNG đo chạy trên bản build cũ, hiện ra y hệt một con bug trong mã mới. 94 khẳng định thuần (thứ tự/nguyên văn thông điệp bề rộng không đổi; kênh lạ và kênh mở lại không đẻ đăng ký; `acceptEventFields: null` thì khoá VẮNG MẶT hẳn; `fromTime` đúng cửa sổ; mã nến dùng danh sách RIÊNG; `readFeedConfig` thiếu `aggregationPeriod` ra NULL chứ không 0; `"NaN"` dạng chuỗi và số dạng chuỗi; báo giá chéo vào ô không biết; ba trạng thái trường phía; Bid/Ask bị từ chối; bốn đường ra footprint; thiếu khối lượng không đổi đường nhưng PHẢI nói ra) + typecheck + build + **đo đầu-cuối với máy chủ tastytrade + DXLink GIẢ qua `next start` thật, năm tình huống** (đủ tape → `infer` kèm 1 mua/1 bán/1 không suy được; không tape → nói đúng ba khả năng; thiếu token; bị từ chối 403; máy chủ cấp nhịp gộp 1000ms → cảnh báo bật đúng) — và trong MỌI câu trả lời, không một bí mật nào lọt, lời từ chối của máy chủ giữ nguyên văn — cộng **8 phép đo cổng quyền qua middleware thật** (người nhà 403 kể cả khi giả `x-ps-user: owner`, anon 401, chủ app qua cổng). **Chưa đo được**: chính DXLink thật — chủ app bấm `/api/dxtapeprobe` MỘT lần TRONG GIỜ GIAO DỊCH là biết; đọc `footprintRoute` và `aggregationGranted` trước tiên. Touches dxprobe.ts (tổng quát hoá, hành vi cũ giữ nguyên), tastytrade.ts (`cache: 'no-store'`), breadthprobe route (dùng chung dxtoken), users.ts (một dòng OWNER_ONLY), DEPLOY.md, README, CLAUDE.md; mới lib/dxtape.ts, lib/dxtoken.ts, api/dxtapeprobe.
- 2026-09-21 — **Tab thứ MƯỜI: Daytrade bằng Schwab — đúng nửa mà Tradovate không bao giờ cho được.** Chủ app: "làm tab daytrade bằng Schwab đi", ngay sau khi đường NinjaTrader dừng. Hỏi ba câu trước (phạm vi / chỉ báo / số mã) vì ba câu đó ra ba sản phẩm khác hẳn → **cả hai nửa cùng lúc**, **cả bốn chỉ báo**, **5–10 mã**. **Quyết định kiến trúc chính là gộp bốn chỉ báo vào MỘT request**: `periodType=day&period=10&frequencyType=minute&frequency=5` trả CẢ phiên hôm nay LẪN mười phiên trước, nên mốc hôm qua và nền khối lượng tương đối không tốn thêm lượt gọi nào — 10 mã = 10 req/phút, dưới hẳn trần 100/phút mà Screener/Long-term đang dùng chung, và đó cũng là lý do `MAX_SYMBOLS = 10`. **`sessionHistory()` khác `intradayHistory()` (đang chạy thật cho tab Bề rộng TT) đúng MỘT tham số — `period`** — cố ý, để bề mặt chưa-đo-được co lại còn một chỗ; cũng là lý do nến 5 phút chứ không 1 phút, vì 1 phút mở thêm một tổ hợp tham số chưa ai thử và repo này đã bỏng nhiều lần vì code theo tài liệu nhớ được. **Bốn luật "thà không nói còn hơn nói sai"**: khoảng mở cửa chưa đủ nến thì trả `null` chứ không dựng từ một phần (9:40 mà in "khoảng 30 phút" từ hai nến là in một con số sẽ đổi, trông y hệt con số cuối); **phá vỡ tính trên giá ĐÓNG chứ không râu nến**, đúng quy ước `confirmed` của `patterns.ts` nên hai tab không nói hai nghĩa cho cùng chữ "phá vỡ"; khối lượng tương đối dùng **TRUNG VỊ** (một ngày earnings trong mười phiên kéo lệch trung bình chứ không kéo lệch trung vị — cùng lý do `medianLag()` của tab Quốc hội) và cần **≥3 phiên nền**, dưới đó ra `—` kèm SỐ phiên đang có; và một nến thiếu khối lượng làm **VWAP dừng tại đó** thay vì coi khối lượng là 0 — coi là 0 sẽ vẽ ra một đường VWAP trông hoàn toàn bình thường mà sai. **`groupSessions()` cắt lại phiên 09:30–16:00 dù request đã đặt `needExtendedHoursData=false`**: tham số đó là lời hứa của Schwab chứ không phải phép đo của ta, và một nến tiền phiên lọt vào làm hỏng CẢ BA thứ cùng lúc (VWAP theo quy ước bắt đầu lại lúc mở cửa, khoảng mở cửa lấy nhầm nến, KL tương đối so lệch vị trí nến). **Nửa 0DTE cũng LÀ phép đo, và đó là lý do nó đáng làm ngay**: #103/#108 đo được chuỗi SPX đủ 3600 hợp đồng với `openInterest: 0` và `gamma: 0` ở tất cả, nhưng hai phép đo đó chỉ soi gamma và OI vì GEX = gamma × OI — **chưa ai nhìn `bid`/`ask`, mà bảng 0DTE chỉ cần bid/ask**; nên `usableQuoteCount()` đếm theo BÁO GIÁ chứ không theo OI (dùng lại `usableContractCount()` của `gex.ts` sẽ loại sạch SPX vì một lý do bảng này không quan tâm, và loại im lặng), khối chẩn đoán đếm RIÊNG ba thứ vì ba nguyên nhân cần ba cách xử lý, và chuỗi rỗng vẫn được TRẢ VỀ kèm chẩn đoán thay vì ném lỗi. Cửa sổ một ngày nên dùng thẳng `fullChain()` chứ không `fullChainAdaptive()` (bộ thu hẹp đó sinh ra để né 502 `TooBigBody` của cửa sổ 60 ngày, vấn đề bảng này không có), và **hỏi theo ngày NEW YORK** — hỏi theo ngày UTC thì sau 20:00 ET trả chuỗi rỗng trông y như "hôm nay không có kỳ đáo hạn". Biên dao động = giá straddle ATM, **cố ý không nhân hệ số nào** (0,85 là một MÔ HÌNH, và luật repo là code chỉ tính từ số thật), và đòi CẢ HAI chân có giá giữa chứ không nhân đôi một chân. `indexSymbolCandidates()` được XUẤT từ `gexchain.ts` để dùng chung thang ba cách viết `$SPX`/`$SPX.X`/`SPX` — bản chép thứ hai là bản sẽ dừng ở cách viết đầu, đúng con bug #100. **Hai lỗi chỉ ĐO mới thấy, đọc CSS không ra**: (1) tôi bịa ra lớp `pos`/`neg` vốn KHÔNG TỒN TẠI trong `globals.css` — repo dùng `good`/`bad` và CSS ghi thẳng "chỗ sửa là đổi cả site, không phải lặp lại từng bảng" — nên mọi số dương/âm hiện màu chữ thường ở CẢ HAI theme; `getComputedStyle().color` bắt được (`rgb(15,20,25)` thay vì `--credit`), đọc file CSS thì không, đúng bài học #58/#101/#117 lần thứ tư; (2) phép đo tràn khung nhìn ĐẦU của tôi sai chỗ — nó đếm cả ô bên trong `.tablewrap` (vốn `overflow-x: auto`, và bảng SỐ cuộn ngang là đúng, tab Quốc hội làm y hệt), nên phải tách thành hai phép đo thật: mọi thứ NGOÀI khung cuộn phải nằm trong khung nhìn, và chính khung cuộn không bị một `<td>` đẩy rộng ra (bẫy #137). 62 + 42 khẳng định thuần (nyDate/nyMinutes qua mốc nửa đêm UTC; `parseCandles` bỏ nến thiếu giá nhưng GIỮ nến thiếu volume; cắt ngoài giờ; VWAP có trọng số + null lan từ chỗ khuyết; râu xuyên đỉnh KHÔNG phải phá vỡ; trung vị chịu được phiên đột biến; phiên nền ngắn hơn hoặc khuyết KL bị loại; `bid: 0` không phải báo giá; OI `0` giữ là 0 chứ không thành null; sentinel −999; hình dạng SPX đã đo VẪN dùng được cho bảng này; straddle bỏ qua strike thiếu chân) + typecheck + build + **104 khẳng định Playwright** 2 theme × 1280/400 với `next start` thật và payload giả (ba dòng gồm một mã lỗi in NGUYÊN VĂN lỗi Schwab, màu dấu khớp đúng `--credit` từng theme, "chưa đủ nến" không hiện thành ô trống, biểu đồ có VWAP + ba mốc PDH/PDL/PDC + vùng khoảng mở cửa, ghi chú được dịch, straddle/biên/thang 3 strike, khối chẩn đoán gọi tên #108 và chỉ đường SPY, 0 rò khoá i18n, 0 tràn ngoài khung cuộn, 0 lỗi runtime). **Chưa đo được**: chính lượt gọi Schwab — sandbox bị chặn; chủ app mở tab một lần là biết, và dòng `có giá chào:` trong khối chẩn đoán là câu trả lời cho nửa 0DTE. Touches schwab.ts (thêm `sessionHistory`), gexchain.ts (xuất `indexSymbolCandidates`), tabs.ts, activity.ts (`'daytrade'`), page.tsx, i18n.tsx (chỉ thêm), globals.css (chỉ thêm), README; mới lib/{daytrade,zerodte,daytradefetch}.ts, DaytradePanel/IntradayChart, api/daytrade{,/zerodte}.
- 2026-09-21 — **Đường NinjaTrader/Tradovate DỪNG lại, đo bằng ảnh chụp chứ không bằng probe — và ba trong năm câu hỏi của #200 có đáp án mà không tốn một request nào.** Chủ app hỏi cách tạo API key; cả bảy host (`api.tradovate.com`, `docs.tradovate.com`, `ninjatrader.com`, `web.ninjatrader.com`…) đều bị chặn từ sandbox nên tôi chỉ đoán được menu, và chủ app đi mở từng tab rồi chụp màn hình về — **phép đo đến từ đúng chỗ đo được, không phải từ trí nhớ tôi**. **Sáu phát hiện**: (1) **dữ liệu TRỄ 10 PHÚT, nguyên văn lời Tradovate** — bấm biểu tượng đồng hồ cạnh mã ra hộp thoại *"NQZ6 data is delayed by 10 minutes. To get real-time data, please subscribe to a CME data package"*, và nó KHỚP với `Subscriptions → Market Data` in **"No rows"**: hai bề mặt độc lập nói cùng một điều — ngược hẳn vụ SPX #108, nơi bề mặt thứ hai (thinkorswim) lật ngược kết luận; tức **câu hỏi 3 và 4 của probe đã trả lời**, và một footprint dựng trên luồng trễ 10 phút là thứ **SAI mà TRÔNG Y HỆT ĐÚNG**, đúng hình dạng lỗi nguy hiểm nhất repo này chống. (2) **`NQZ6` — tên hợp đồng viết MỘT chữ số năm**, tức phỏng đoán `ESZ6` viết sẵn trong `/api/ntprobe` là ĐÚNG; đây là câu hỏi 5, và nó được trả lời bằng một ảnh chụp thay vì sáu PR như chuyện SPX ở Schwab. (3) **`Settings → API Access` CÓ THẬT**, tiêu đề "API Access Add-On" (xác nhận nó là gói thêm như câu hỏi 1 giả định) nhưng thân **TRỐNG** và không có card nào trong `Add-Ons` — **giá vẫn chưa đo được**, và nói ra chứ không đoán. (4) **Footprint đã có sẵn và đang trả tiền**: `Add-Ons` cho thấy **Order Flow + ACTIVE $59,00/tháng** — mô tả của chính Tradovate là "Bid/Ask and TPO advanced chart types, Volume Profile… VWAP and Cumulative Delta" — cộng **Advanced Charting** (free, active) có "bid/ask volume candles" và **Tick Stream** (free, active); tức thứ định xây là thứ chủ app đang thuê dùng sẵn trong chính nền tảng đó. (5) **KHÔNG có tài khoản demo** — `Accounts` chỉ một tài khoản nhãn `LIVE`, nên lời khuyên "`NT_ENV=demo` để đo an toàn" tôi tự viết ở DEPLOY.md **không áp dụng được cho tài khoản này**: muốn probe chạy là phải `NT_ENV=live` với mật khẩu tài khoản thật trên Render, mà token Tradovate ĐẶT LỆNH ĐƯỢC. (6) **quy mô không đỡ nổi chi phí**: Net Liquidity **$200**, NQ `Standard Day Margin` **$1.000**, tick value $5 — $200 chịu được 40 tick, cộng $59/tháng đang trả + API Access (chưa biết giá) + gói dữ liệu CME (chưa biết giá). **Và lý do cuối cùng là lý do kiến trúc**: Tradovate là sàn **FUTURES**, nên không bao giờ có cổ phiếu hay 0DTE SPX — đúng nửa quan trọng của thứ chủ app đặt hàng, mà nửa đó Schwab đã nối sẵn. **DỪNG chứ KHÔNG XOÁ**: `ninjatrader.ts` (473 dòng) và `/api/ntprobe` vẫn đúng và vẫn chạy được ngay khi đặt 4 biến env — mua gói dữ liệu CME + API Access là bật lại trong một ngày, và câu hỏi 1, 2 cùng phần `withHistogram` của câu 4 vẫn chờ ở đó. Chỉ sửa chữ (không đổi một dòng hành vi nào): khối "ĐO ĐƯỢC" ở đầu `ninjatrader.ts` cộng hai chỗ đánh dấu câu hỏi 5 và cảnh báo demo đã trả lời, hộp ⛔ đầu mục NinjaTrader ở DEPLOY.md kèm bảng sáu phép đo, và README nói thẳng vì sao dừng. **Việc kế tiếp**: tab daytrade bản Schwab (cổ phiếu + 0DTE SPX) — thứ NinjaTrader không có. Touches ninjatrader.ts (chỉ chú thích), DEPLOY.md, README.md, CLAUDE.md.
- 2026-09-21 — #200 **Probe NinjaTrader web / Tradovate — CHƯA có tính năng, và đó là chủ ý.** Chủ app: "Tôi có đăng nhập được web.ninjatrader.com, làm probe đi", sau khi đặt hàng một tab daytrade (cổ phiếu + 0DTE SPX, luồng thời gian thực, footprint). Nền web của NinjaTrader CHÍNH LÀ Tradovate (mua năm 2022), tức host CÓ KEY → luật repo là đo trước, code sau (#127, #159). **Đo 2026-09-21**: `live.tradovateapi.com`, `demo.tradovateapi.com`, `md.tradovateapi.com` đều bị từ chối ở bước CONNECT từ sandbox, nên MỌI endpoint/tên trường trong `ninjatrader.ts` là nhớ được chứ chưa xác nhận — chính là lý do probe tồn tại. **Năm câu hỏi, xếp theo mức quyết định thiết kế**: (1) tài khoản có được gọi API không — Tradovate bán quyền gọi API như GÓI THÊM, nên đăng nhập web được KHÔNG có nghĩa `accesstokenrequest` sẽ trả lời, và lời từ chối CHÍNH LÀ câu trả lời; Tradovate còn hay trả **HTTP 200 kèm `errorText`** thay vì 4xx nên probe đọc THÂN trước khi tin mã trạng thái (đúng lối `classifyEleven()` #195, vendor khác); (2) có `p-ticket` không — đăng nhập quá dày thì về `{p-ticket, p-time, p-captcha}`, phải chờ `p-time` giây rồi gửi lại kèm ticket, còn `p-captcha: true` nghĩa là **không tự động hoá được từ server**, ba tình huống khác hẳn nhau nên probe gọi tên đúng cái nào; (3) token md có RIÊNG không (`mdAccessToken`) và WebSocket có nhận không — không có luồng md thì tab daytrade không tồn tại; (4) Tick `md/getChart` có `withHistogram` không — khối lượng bid/ask theo MỨC GIÁ là thứ DUY NHẤT làm được footprint, chỉ có OHLC thì không làm từ nguồn này; (5) tên hợp đồng THẬT (`ESZ6`? `ESZ26`?) — cách viết là thứ dễ nhớ sai nhất, SPX ở Schwab tốn sáu PR vì đúng chuyện đó. **An toàn TỆ HƠN tastytrade và nói thẳng**: Tradovate KHÔNG có scope chỉ-đọc — token lấy bằng đúng TÊN + MẬT KHẨU đăng nhập cộng cặp khoá API, và token đó ĐẶT LỆNH ĐƯỢC, tức mật khẩu trong bảng env của Render là mật khẩu vào được tiền; nên `NT_ENV` mặc định `demo` (đặt `live` là quyết định có ý thức, ghi ở DEPLOY.md), file này KHÔNG có hàm đặt lệnh nào, và không một bí mật nào đi ra ngoài: `redact()` che mật khẩu/`sec`/cả hai token trong MỌI khung WebSocket ghi lại VÀ trong cả message lẫn body của lỗi ném ra (test bắt được đúng ca này — server trả `errorText` nhắc lại nguyên mật khẩu, bản vá đầu chỉ che body mà quên message), còn `scrubJson()` quét lại chuỗi JSON CUỐI CÙNG để một token về dưới tên khoá tôi nhớ sai vẫn không lọt. `/api/ntprobe` vào `OWNER_ONLY` cùng lý do `/api/ttprobe`. **Một lỗi chỉ đo mới thấy**: chạy route thật với máy chủ giả mà endpoint md là HTTP thường thì cuộc bắt tay ngồi đủ 8 giây rồi trả `error: null` — "chưa bao giờ nối được" hiện Y HỆT "nối được mà không nghe thấy gì", hai thứ cần hai cách sửa ngược nhau; giờ `onerror` xảy ra TRƯỚC khi mở là kết thúc ngay kèm lý do thật (đo lại: 0,16s thay vì 8s). Phần bóc/đóng khung WebSocket (SockJS: `o` mở, `h` nhịp tim phải trả `[]`, `a[...]` mảng thông điệp, `c[...]` đóng; request là `endpoint\nid\nquery\nbody`) là HÀM THUẦN để test không cần mạng, đúng như `dxprobe.ts`; mọi khung hai chiều được ghi lại (cắt ngắn, đã che) vì **đoán sai định dạng vẫn thu được câu trả lời** — lời từ chối của Tradovate nói ra định dạng đúng. 122 khẳng định thuần (OWNER_ONLY cả GET/POST và không over-match; `parseFrame` 8 ca gồm `a{...}` không phải mảng và khung rác; `redact` bỏ qua bí mật dưới 4 ký tự; `describeTokenReply` KHÔNG mang giá trị token; `observe` đọc quote entries/chart bars/`tks`/DOM và bỏ rác; `ntRequestToken` với fetch giả đủ 7 nhánh; `ntMdHandshake` với WebSocket giả: nhịp tim trả `[]`, đúng thứ tự id, `withHistogram`, token không bao giờ lọt vào kết quả, server đóng `c[...]`, onerror trước khi mở, môi trường không có WebSocket) + typecheck + build + **đo đầu-cuối** (`next start` thật + máy chủ Tradovate giả: không bí mật nào trong câu trả lời, mã đăng ký lấy từ chính `contract/suggest`, lỗi md nói ra lý do thật, chưa cấu hình thì 400 `NT_NOT_CONFIGURED` kèm hướng dẫn). **Chủ app làm tiếp**: đặt `NT_USER`/`NT_PASSWORD`/`NT_CID`/`NT_SEC` (+ `NT_ENV=demo` nếu có tài khoản demo) trên Render, mở `/api/ntprobe` một lần, gửi nguyên khối JSON về — rồi mới bàn tab daytrade. Touches users.ts (một dòng OWNER_ONLY), .env.example, DEPLOY.md, README, CLAUDE.md; mới lib/ninjatrader.ts, api/ntprobe.
- 2026-09-21 — #199 **Tab Learn có chế độ Tra cứu nhanh: 22 thẻ kiểu nến / mẫu hình để xem lại sau khi học xong.** Chủ app: "Trong tab Learn 1 tab là học và tôi muốn 1 tab sẽ có những kiểu nến và pattern để coi lại khi học hết rồi." Hai nút chế độ đầu tab (Bài học / Tra cứu nhanh, nhớ qua `remember('learnMode')`). Mỗi thẻ: hình vẽ đứng RIÊNG, nhãn tăng/giảm/trung tính, một câu nó là gì, **Xác nhận khi** — viết đúng luật máy dò `patterns.ts` (búa ✓ khi nến sau đóng cao hơn, hai đáy ✓ khi đóng trên đường cổ, tam giác phá ≥ 0,5%…) để bảng tra và bảng quét không nói hai điều — **Coi chừng** (bẫy), nút mở đúng bài học, và dòng "✓ App tự dò ở tab Patterns" / "App chưa tự dò kiểu này" (`patternId` khớp `PATTERN_IDS`). Lọc nhóm (Nến 10 / Đảo chiều 4 / Tiếp diễn 5 / Mức giá 3), tìm tên không dấu, nút sang Patterns. Nội dung ở `lib/learn/reference.ts` (thuần); `validateLessons()` kiểm luôn (hai ngôn ngữ, hình/bài/patternId có thật, id không trùng) và hình dùng ở bảng tra tính là "có người dùng" trong phép kiểm hình mồ côi — test ghim cả hai chiều (bỏ `flag` khỏi bài nhưng bảng tra còn dùng → không mồ côi; bỏ `resistance` khỏi bảng tra → mồ côi). **12 hình mới** để thẻ "Người treo cổ" không mang hình cây búa (hanging-man, inverted-hammer, shooting-star, bull/bear-engulfing, morning-star, inv-head-shoulders, bear-flag, desc/sym-triangle, breakout có cột khối lượng, resistance); hình W/M dùng chung cho hai đáy/hai đỉnh. **Lỗi bố cục đo được, đọc CSS không thấy**: nút "Bài học: <tên bài dài> →" thừa kế `flex: none` của `.rrgfullbtn` nên tràn khỏi thẻ ở CẢ 400px lẫn 1280px (6 nút) — `.reffoot .rrgfullbtn` co và xuống dòng. 336 khẳng định thuần + typecheck + build + 32 Playwright (đổi chế độ, 22 thẻ đủ hình không thiếu, nhãn đúng `--credit`/`--risk`/`--warn` từng theme, badge dò đúng chỗ, lọc nhóm đúng số, "tam giac" ra 3, không khớp nói ra, nút bài học mở đúng bài, chế độ nhớ qua tải lại, sang Patterns, 2 theme × 1280/400 không tràn/không rò khoá). Touches learn/{reference (mới),index,types}, LearnPanel, LearnFigure, i18n (chỉ thêm), globals.css (chỉ thêm), README.
- 2026-09-21 — #198 **Tab thứ CHÍN: Patterns — dò mẫu nến và mẫu giá trên nến ngày Schwab, vẽ lên biểu đồ, Claude chỉ diễn giải.** Chủ app: "Tôi muốn tab pattern chart trading nữa"; hỏi ba câu → cả hai (quét danh sách + biểu đồ một mã), nến ngày, có nút hỏi Claude. **`lib/patterns.ts` thuần, có test, mọi ngưỡng là hằng có tên**: mẫu nến (doji, búa/người treo cổ, búa ngược/sao băng, nhấn chìm, sao mai/hôm — cùng hình, BỐI CẢNH quyết định tên, không xu hướng trước thì không gọi tên; nến đơn chỉ ✓ khi nến sau đóng đúng hướng), mẫu giá (hai đáy/đỉnh, vai-đầu-vai ± ngược với đường cổ dốc, ba tam giác bằng hồi quy hai cạnh, cờ với cột ≥8%, phá vùng kèm KL/TB20). **Dùng lại `pivotLows`/`supportZones` của Long-term** — `pivotHighs` là ảnh gương (kể cả so sánh bất đối xứng #137), vùng kháng cự = `supportZones` trên đỉnh xoay — nên hai tab nói cùng một vùng, không có đường tính thứ hai. **`confirmed` là trường bắt buộc và "đang hình thành" không bao giờ hiện giống "đã xác nhận"** (chip `…` vs `✓`, biểu đồ vẽ đường cổ để biết mức nào mới là xác nhận); chỉ mẫu GẦN ĐÂY (nến: 3 nến cuối; giá: xác nhận trong 15 hoặc đỉnh/đáy cuối trong 25) — một vai-đầu-vai sáu tháng trước là lịch sử. **Ba tiếng ồn test bắt được rồi sửa**: dragonfly doji đồng thời là "búa" → một nến một tên; cạnh phẳng tam giác in ba "hai đỉnh" chồng nhau → chỉ xét CẶP đỉnh/đáy gần nhất và bỏ cặp nằm trong tam giác; đường xu hướng ngoại suy gần đỉnh tam giác làm nến nào cũng "phá" → biên 0,5% và tam giác đã qua đỉnh (hai cạnh cắt nhau) không còn là tam giác. **Lượt đo trình duyệt đầu bắt một câu SAI**: tam giác đang hình thành in "KL: không có dữ liệu" trong khi khối lượng có đủ — `volumeRatio: null` nghĩa là "đo mà không có số", còn mẫu chưa có nến phá vỡ thì KHÔNG mang khoá này (undefined); sửa ở dữ liệu, test ghim `stats === undefined` cho mẫu đang hình thành. **`historyCandles()` thêm `open`/`volume`** (Long-term chỉ đọc t/h/l/c nên không đổi hành vi) và **cache ghi trước đó thiếu `open` bị coi là MISS** — không thì mọi mẫu nến câm đúng ngày deploy mà trông như "không có mẫu"; `volume` thiếu ra `null` chứ không 0. Không tầng 0 rẻ như Long-term (mẫu cần nến): cả rổ lần đầu trong ngày ~503 lượt qua RateLimiter, màn hình nói trước; cache chung với Long-term nên quét Long-term cả rổ rồi Patterns là tức thì. Kho `last-patterns.json` cạnh `SCAN_PATH` theo người/phạm vi (#144), route quét và `/api/patterns/chart` dùng CHUNG `symbolPatterns()`. Biểu đồ nến SVG vẽ bằng code (nến/SMA50-200/vùng/đường cổ/mục tiêu/điểm/cạnh; cửa sổ tự nới để mẫu đang chọn không bị cắt mất phần đầu, và mức của mẫu luôn nằm trong khung — "mục tiêu ngoài màn hình" trông như "không có mục tiêu"), zoom 60/120/260, hover OHLCV. `/api/ai/pattern` cùng khuôn `/api/ai`: post đúng cái đang vẽ, prompt neo hai đầu, cấm bịa mức/khuyến nghị; ghi `patai`. `'patterns'` vào `TABS`/`ActKind`, 6 bài nến của Learn nhảy sang đây (`validateLessons` biết tab mới). 52 + 24 khẳng định thuần + typecheck + build + **42 khẳng định Playwright với `next start` thật và cache nến GIEO SẴN** (không cần Schwab: quét stream ra đúng 2/3 mã, chip vi/en + ✓/…, bull chip đúng `--credit`, biểu đồ AAPL 2 đáy + đường cổ + mục tiêu, focus/zoom/hover, stream giả lập mang đúng facts, gõ NVDA → "không có mẫu", gõ mã lạ → chạm Schwab thật → đúng câu hết phiên bằng `--warn`, tải lại thấy bản lưu, 2 theme × 1280/400 không tràn/không rò khoá/không lỗi runtime, Learn → Patterns). **Chưa đo được**: hình dạng thật trên nến Schwab — máy dò chạy trên chuỗi tổng hợp; chủ app quét watchlist một lần để biết ngưỡng ồn hay im, chỉnh hằng trong `patterns.ts`. Touches history.ts, tabs.ts, activity.ts, i18n (chỉ thêm), learn/{types,index,candles}, page.tsx, globals.css, README; mới lib/{patterns,patternscan,patternread,pat-store}.ts, PatternsPanel/PatternChart/PatternRead, api/patterns/{,last,chart}, api/ai/pattern.
- 2026-09-21 — #197 **Tab thứ TÁM: Learn — 22 bài song ngữ, hình vẽ bằng code, ôn tập lưu theo người, hỏi Claude về đúng bài đang mở.** Chủ app: "Tôi muốn tạo 1 tab về learning, trong đó có những mẫu hình, các biểu đồ nến, cách đọc flow hay gex…"; hỏi ba câu trước (ngôn ngữ / hình thức / phạm vi) → song ngữ đầy đủ, bài đọc + hình + ôn tập + hỏi Claude, cả bốn phần một PR. **Nội dung ở `src/lib/learn/*`, KHÔNG ở `i18n.tsx`**: file va chạm nhiều nhất repo không nên phình gấp ba vì vài nghìn chữ bài học; chỉ nhãn giao diện là khoá `learn.*`. **Định nghĩa trong bài đi theo CÁCH APP NÀY TÍNH** (tường GEX trên gamma ròng, zero gamma có thể null, dấu `?` là chưa có dữ liệu chứ không phải ✓, đáy xoay 5 nến/2,5%/≥2 chạm, KL/OI > 1, flow không có phía mua/bán, độ trễ Quốc hội ~116 ngày đo được, điểm 45/25/15/15, bảy gate, 21 DTE, sizing 5/20/50/30) — đọc xong là đọc được màn hình bên cạnh, và mỗi bài có nút "Xem thật" nhảy đúng tab + tab con. **Hình là SVG vẽ bằng code** (`LearnFigure.tsx`, 24 hình) dùng biến theme: không host ngoài, không ảnh vỡ (#133), đổi theme là đổi màu — Playwright đọc `getComputedStyle` ra đúng `--credit`/`--gexcall`/`--gexput` từng theme; id mới quên vẽ rơi vào khung "?" mang `data-missing-figure`, lộ ra chứ không im. **Lượt đo trình duyệt đầu bắt được một lỗi kiểu dữ liệu**: `figure?: FigureId` một-id-một-bài để ba hình đã vẽ (`star`, `double`, `flag`) mồ côi và hai bài (`gex-what`, `congress`) trắng hình — đổi thành `figures: FigureId[]`, vẽ thêm `congress-lag`, và `validateLessons()` ghim CẢ HAI CHIỀU (mọi bài ≥1 hình, mọi hình có bài dùng) để công vẽ không bao giờ lặng lẽ bỏ phí nữa. **Điểm ôn tập: chấm ở client, lưu ở server theo NGƯỜI** (`learn-progress.json` cạnh `SCAN_PATH`, không biến env mới, tmp-rename, đọc-sửa-ghi từng lượt vì module state không dùng chung giữa route — #193); server lấy `total` từ CHÍNH bài và kẹp `score` vào khoảng (một `score: 99` cho bài 3 câu là rác, không phải thành tích); giữ best + attempts, không giữ câu trả lời; lưu hỏng thì in HTTP thật chứ không giấu. **`/api/ai/learn`** cùng khuôn stream `/api/ai`: bài lấy theo id TRÊN SERVER (không nhận thân bài từ client — prompt phải là đúng bài đang hiển thị), neo ngôn ngữ hai đầu bằng ngôn ngữ đích (#148), câu hỏi trong `<question>` là dữ liệu, trần 500 ký tự dùng CHUNG client/server, luật "chỉ giải thích, không khuyến nghị, không bịa số sống", ghi `learn` vào Hoạt động vì mỗi lần bấm là tiền thật. Cả hai route mở cho người nhà (tab của cả nhà). 232 khẳng định thuần (validate sạch + bắt đủ 8 loại lỗi khi tiêm bài hỏng; 24 hình × 2 ngôn ngữ không rơi nhánh mặc định, không hex literal; prompt neo hai đầu, en không rò tiếng Việt, cắt 500; kho điểm best/attempts/kẹp/NaN/hai người tách biệt/JSON cụt → rỗng) + typecheck + build + **185 khẳng định Playwright** 2 theme × 1280/400 với `next start` (chấm → POST thật → ✓ trong danh sách → context MỚI vẫn thấy; làm lại giữ best; seeIn đổi sang Heatmap → GEX; stream giả lập hiện đúng và xoá khi đổi bài; đi qua cả 22 bài hai theme: 0 tràn, 0 rò khoá, 0 lỗi runtime). **Chưa đo được**: lượt gọi Anthropic thật — chủ app bấm Hỏi một lần là biết. Touches page.tsx, globals.css, i18n (chỉ thêm), tabs.ts, activity.ts (`'learn'`), README; mới lib/learn/*, learnask.ts, learnstore.ts, LearnPanel/LearnFigure/AskLesson, api/learn/progress, api/ai/learn.
- 2026-09-19 — #195 **"Sao tôi nghe chưa được" — app nói HẾT KÝ TỰ trong khi hạn mức còn nguyên: một mã HTTP, hai chuyện khác hẳn nhau.** Chủ app gửi ảnh chụp production: nút Nghe ở tab Tin tức in "Hết ký tự ElevenLabs của tháng này", nhưng thân lỗi ngay trong chính câu đó là `402 {"detail":{"status":"paid_plan_required","message":"Free users cannot use library voices via the API. Please upgrade your subscription."}}` — và #185 đã ĐO được hạn mức là 0/10.000, tức app khẳng định một điều SAI về tài khoản của chủ app. **Nguyên nhân là một dòng đoán theo MÃ HTTP chứ không theo lời ElevenLabs nói**: `classifyEleven()` cũ có `if (status === 402 || status === 429) return 'quota'` — đúng cho 429 và cho 402 hết ký tự, sai cho 402 "gói này không được dùng giọng ấy". Hai lỗi đó cần hai hành động NGƯỢC nhau: hết ký tự thì chờ sang tháng hoặc mua thêm ký tự (đổi giọng vô ích), còn cái này thì đổi giọng là nghe được NGAY và mua thêm ký tự vô ích. **Sửa bằng cách đọc thân JSON trước khi nhìn mã HTTP**, đúng lối `classifyBody()` của tastytrade (#130) và `classifyXBody()`: mã số là thứ cuối cùng để rơi về, không phải thứ đầu tiên để tin. **Một cái bẫy tự tạo ra rồi tự bắt được**: luật đầu tôi viết khớp `/upgrade your subscription/` — nhưng lỗi hết ký tự THẬT cũng nói đúng câu đó, tức bản vá sẽ đọc một lần hết hạn mức thật thành "lỗi giọng" và đẩy chủ app đi đổi giọng trong khi vấn đề là tiền; thứ tự luật cuối cùng là **mã lỗi tường minh trước (`paid_plan_required`), mã hạn mức tường minh sau, rồi mới tới câu chữ "library voice", và `payment` trần ra `quota`** — test ghim cả hai chiều. **Đọc `detail.status` VÀ `detail.code` chứ không `??` giữa hai cái**: payload thật mang cả hai, nhưng một payload chỉ có `code` thì `a ?? b` lấy `a` = undefined rồi bỏ qua `b` — nối cả năm khoá ứng viên thành một chuỗi rồi so, nên thiếu khoá nào cũng không làm câm phép phân loại (test ghim ba ca: chỉ `code`, chỉ `status`, chỉ `message`, và một ca viết HOA). **Câu lỗi trên màn hình nói đủ ba thứ người đọc cần**: đây KHÔNG phải hết ký tự (và chỉ luôn chỗ tự kiểm — `/api/ttsprobe`), nguyên nhân thật (giọng lấy từ Voice Library, gói free chỉ cho dùng trên web), và HAI cách sửa theo đúng thứ tự dùng được ngay: giọng trình duyệt lúc này, rồi chọn giọng `premade` hoặc nâng gói. `tts.ai.quota` cũng được sửa lại cho nói thêm một câu tự nghi ngờ ("kiểm lại `/api/ttsprobe`, còn ký tự thì đây không phải lỗi hạn mức") — vì cái nhãn sai này đã lừa được một lần rồi. **Ô chọn giọng giờ in NGUYÊN VĂN `category` của ElevenLabs cho MỌI giọng** ("premade"/"professional"/…): app cố ý KHÔNG tự dịch và KHÔNG tự dán nhãn "dùng được / không dùng được", vì `category` nào tương ứng với "library voice" thì CHƯA đo được từ sandbox (`api.elevenlabs.io` bị chặn) — in chữ thật để chủ app tự đối chiếu còn hơn app đoán rồi giấu mất một giọng vẫn dùng được. **Một lỗi hiển thị bắt được trong lúc đo, không đọc CSS ra được**: `.ttserr` có `flex-basis: 100%` nhưng không có `min-width: 0` / `overflow-wrap`, mà câu lỗi mang theo NGUYÊN VĂN thân JSON của ElevenLabs — một "từ" dài hàng trăm ký tự không có khoảng trắng nào, nên phần tử không co xuống được và ở 400px nửa câu nằm ngoài màn hình; đúng nửa nói ra nguyên nhân thật. 23 khẳng định thuần (thân lỗi production nguyên văn ra `voice-plan`; hết ký tự thật vẫn ra `quota` dù cũng có chữ "upgrade your subscription"; HTML vẫn ra `edge` trước mọi thứ; 401/403/404/429 và các nhánh cũ không đổi) — **chạy trên `origin/main` thì 6 khẳng định SAI**, tức bộ test bắt đúng con bug chứ không chỉ mô tả mã mới — cộng typecheck + build + đo trình duyệt thật 2 theme × 1280/400 (bấm Nghe với `/api/tts` giả lập 402 `TTS_VOICE_PLAN`: câu lỗi không còn chữ "Hết ký tự", có gọi tên Voice Library, có phủ nhận chuyện hạn mức, có chỉ đường lùi, có chữ "premade"; màu đúng `--warn` từng theme; ô giọng in đủ "professional" và "premade"; 0 tràn khung nhìn; không lỗi runtime). **Chưa đo được**: `api.elevenlabs.io` bị chặn từ sandbox nên chính lượt gọi thật vẫn chưa chạy qua mã mới — chủ app đổi giọng rồi bấm Nghe một lần là biết. Touches eleventts.ts (`classifyEleven` + kiểu `ElevenFailure`), api/tts/route.ts (402 cho cả hai loại, mã lỗi mới), api/ttsprobe/route.ts (chỉ chú thích), SpeakBrief.tsx (khoá lỗi mới + in `category`), i18n.tsx (thêm `tts.ai.voicePlan`, sửa `tts.ai.quota`), globals.css (`.ttserr` xuống dòng được).
- 2026-09-19 — #194 **Bỏ tên trang ngoài khỏi màn hình người dùng — và đo bằng chính cái bundle gửi về trình duyệt.** Chủ app: "bỏ tất cả các dòng nào bên member có chữ tapchiphowall.com". Bốn chỗ NGƯỜI DÙNG NHÌN THẤY: hai link ngoài trong ngăn chi tiết Screener (`dd.gexTcpw` + `dd.gexTcpwEn`) và một link nữa ở tab Analyze, dòng nguồn CBOE (`gex.cboeSource` — "cùng nguồn mà tapchiphowall.com dùng"), và chú thích lưới Bề rộng TT (`int.tvNote` — "theo bố cục tapchiphowall"). Hai dòng chú thích chỉ bỏ ĐÚNG mệnh đề gọi tên trang, giữ nguyên phần còn lại — phần đó mới là phần load-bearing (feed CBOE trễ 15 phút và tên file/dấu giờ thật; ô nào là thẻ của app đọc được số, ô nào là iframe app không đọc được). **Xoá HẲN hàm dựng URL chứ không chỉ bỏ nơi gọi**: để lại `tcpwGexUrl`/`tcpwGexUrlEn` không ai gọi thì chuỗi tên miền vẫn nằm trong bundle JavaScript gửi về trình duyệt — tức "đã bỏ" trên màn hình nhưng chưa bỏ khỏi thứ máy người dùng tải về. **Chú thích `dd.externalNote` cũng phải đi cùng**: nó nói "mỗi nhà cung cấp GEX dùng giả định khác nhau nên số sẽ lệch" — một câu chỉ có nghĩa khi CÒN link sang một nhà cung cấp GEX khác; bỏ link mà giữ câu đó là để màn hình hứa một thứ nó không còn có, đúng bẫy #136. Hàng "Đối chiếu ngoài" giữ lại, giờ chỉ còn link mở chart TradingView. README có một câu đã thành SAI ("Panel còn có link sang trang GEX của...") nên sửa luôn. **Chú thích trong mã nguồn (15 dòng, 12 file) CỐ Ý GIỮ**: chủ app nói "bên member", mà chú thích không nằm trên màn hình ai cả — và chúng ghi lý do thiết kế thật (vì sao tường GEX tính trên gamma RÒNG, vì sao ô VIX là thẻ app chứ không phải iframe, các mức đường tham chiếu ±600). **Phép đo là cái bundle, không phải grep mã nguồn**: TRƯỚC 2 file trong `.next/static` chứa chuỗi, SAU 0 file ở cả `.next/static` lẫn `.next/server` — và đó cũng là bằng chứng độc lập rằng ba dòng chú thích nhiều dòng trong JSX (`{/* ... */}` ở RrgChart) thật sự là chú thích chứ không phải chữ hiển thị. Typecheck + build + grep xác nhận không còn nơi nào gọi ba khoá đã xoá (`t()` trả về KHOÁ khi thiếu, nên một nơi gọi sót sẽ in "dd.gexTcpw" giữa màn hình) + đo trình duyệt thật 2 theme (48 khẳng định: đi qua CẢ BẢY tab, không tab nào còn chữ `tapchiphowall`, còn tên "Tạp Chí Phố Wall"/"TCPW", hay rò khoá i18n; và TẢI VỀ từng file JS mà trang nạp rồi grep — 0/N file còn chuỗi; không lỗi runtime). **Chưa đo được**: hàng link trong ngăn chi tiết Screener và tab Analyze chỉ hiện khi có dữ liệu Schwab thật, mà Schwab bị chặn từ sandbox — JSX còn lại đã đọc lại bằng mắt và build qua, nhưng chưa render với dữ liệu thật. Touches links.ts (xoá 2 hàm + sửa chú thích đầu file), AnalysisPanel.tsx, DetailDrawer.tsx, i18n.tsx (xoá 3 khoá, sửa 2 chuỗi), README.
- 2026-09-19 — #193 **Nhật ký hoạt động người nhà — và một phép đo lật ngược kiến trúc giữa chừng: trạng thái cấp module KHÔNG dùng chung giữa các route của Next.** Chủ app đặt hàng ngay sau #192: "tôi muốn có thêm phần thông báo để coi member đang sử dụng và đã sử dụng gì trong app". Hỏi hai câu trước (nơi hiện, và ghi những gì) vì hai câu đó ra hai sản phẩm khác hẳn: chọn **trang trong app + Telegram khi đăng nhập**, và **đăng nhập + tab + việc tốn tiền/hạn mức**. **Bản đầu giữ nhật ký trong RAM, ghi đĩa giãn nhịp 5 giây — SAI, và triệu chứng bắt được bằng curl**: xoá tài khoản (route `/api/users`) rồi đọc nhật ký (route `/api/users/activity`) vẫn thấy người đó "đang mở app". Nguyên nhân ĐO được chứ không đoán: `next start` đóng gói mỗi route thành một bundle riêng và webpack **nhét hẳn một bản sao của module vào từng bundle** — `grep -c "activity.json"` ra 1 ở CẢ BA bundle `api/activity`, `api/users/activity`, `api/watchlist`. Tức mỗi route có kho RAM RIÊNG, và một lượt ghi cả file từ route này ĐÈ MẤT sự kiện route kia vừa ghi. Viết lại thành **nối thêm từng dòng JSONL** (`activity.log`, `appendFile` với cờ `O_APPEND` nên nhiều route cùng ghi thì hệ điều hành nối đuôi nhau, không ai giẫm ai), phép GỘP/CẮT chuyển sang lúc ĐỌC — cũng chính là lối `scan-store.ts`/`lt-store.ts`/`userstore.ts`/`watchlist.ts` vẫn làm: đọc-sửa-ghi từng lượt, không giữ trạng thái qua nhiều route. Trạng thái cấp module chỉ còn ở `loginPingDue`, và ở đó nó ĐÚNG vì mọi lượt đăng nhập đi qua đúng một route; bài học này áp cho cả `listVoices` (cache 1 giờ) lẫn `Map` cache của news brief — chúng chạy được vì MỘT route dùng, không phải vì tiến trình dùng chung. **HAI KHO, không gộp**: `activity-presence.json` (một Ô cho mỗi người: lần cuối thấy mặt + tab đang mở, GHI ĐÈ) tách khỏi `activity.log` (danh sách việc đã làm) — gộp lại thì nhịp báo "vẫn đang mở tab Heatmap" xảy ra hàng chục lần một giờ sẽ nhấn chìm những việc đáng đọc, đúng hình dạng Form 4 nhấn chìm 8-K ở #148. **Ghi TRONG chính route làm việc đó, danh tính từ header middleware gắn** (`currentUser`/`requireUser`), nên người nhà không tắt được và không báo thay người khác được; thứ DUY NHẤT client được phép nói là tên tab, và tên đó phải nằm trong danh sách cho phép — `TABS` chuyển từ `page.tsx` sang `lib/tabs.ts` (thuần, không `node:fs`, để client component import được) vì hai bản chép của cùng danh sách là hai bản sẽ trôi lệch: thêm tab thứ tám mà quên sửa bản server thì nhịp báo bị từ chối lặng lẽ và màn hình ghi "không rõ tab" cho một người đang dùng app bình thường. **Hai cổng NGƯỢC chiều nhau, và đó là lý do có hai route**: `POST /api/activity` (nhịp báo) phải MỞ cho người nhà — chính họ là thứ màn hình này sinh ra để xem — an toàn vì nó chỉ GHI ô của CHÍNH người gọi và luôn trả `{ok:true}`, không một chữ về ai khác; còn phần ĐỌC là `GET /api/users/activity`, nằm dưới tiền tố `/api/users` nên ĐÃ được middleware gác sẵn cho riêng chủ app — không thêm danh sách thứ hai có thể trôi lệch, đúng cách `/api/users/reset-code` đã làm. **Không có biến môi trường mới**: cả hai file suy ra từ THƯ MỤC của `SCAN_PATH`, đúng lối `lt-store.ts` né bẫy `USERS_PATH`; file tự dọn ở đường GHI khi vượt 512 KB (một lệnh `stat`, rẻ) chứ không chỉ ở đường đọc — chủ app có thể không mở màn hình hàng tuần, và một file lớn dần vô hạn trên `/var/data` là quả bom hẹn giờ im lặng; dòng CỤT (server bị giết giữa lượt ghi) bị bỏ qua chứ không làm hỏng cả file. **Ba luật giữ nhật ký đọc được**: gộp những cụm GIỐNG HỆT nằm LIỀN NHAU thành một dòng kèm số lần (bấm lại cùng một mã năm lần trong ba phút là MỘT việc, và năm dòng giống nhau đẩy bốn việc khác ra khỏi màn hình) — chỉ gộp khi liền nhau, có việc chen giữa thì không gộp xuyên qua, nếu không thứ tự thời gian nói dối; gộp chạy TRƯỚC cắt nên một cụm 50 lần chiếm đúng MỘT chỗ trong trần chứ không ăn hết 50; trần theo TỪNG NGƯỜI (200) chạy TRƯỚC trần tổng (800), vì chủ app dùng app cả ngày nên một trần tổng đơn độc sẽ để hoạt động của chủ app đẩy sạch hoạt động của người nhà ra ngoài — đúng thứ màn hình này sinh ra để xem; và dấu thời gian hỏng bị LOẠI (mọi so sánh với NaN đều false nên nó sống mãi và chiếm chỗ một dòng thật). **Chỉ ghi việc tốn hạn mức/tốn tiền** — quét Sell Put, quét Long-term, Analyze, hỏi Claude (`/api/ai`, trade-briefing, rrg-briefing), "Tại sao rớt?", tóm tắt tin, dịch tiêu đề, giọng đọc AI (ghi SỐ KÝ TỰ, vì đó là đơn vị ElevenLabs tính tiền — "đã bấm Nghe" không trả lời được câu tốn bao nhiêu, và ghi TRƯỚC khi tổng hợp vì lượt hỏng vẫn là một lần bấm nút tiêu tiền), sửa watchlist — cộng ra vào và đổi tab. Cố ý KHÔNG ghi: xem bảng, cuộn trang, bấm tab con (không tốn gì, và sẽ nhấn chìm phần đáng đọc), và `/api/ai/profile-translate` (tự chạy, cache vĩnh viễn theo mã, đã có dòng `analyze` cho cùng một hành động — hai dòng cho một việc là tiếng ồn). **Nhịp báo chỉ gửi khi tab trình duyệt đang HIỆN** (`visibilityState`) và hai phút một lần, dưới hẳn ngưỡng 5 phút server coi là đã rời đi: một cửa sổ bỏ quên trong nền không phải "đang dùng app", nếu vẫn báo thì màn hình nói có người online suốt đêm; `visibilitychange` gọi lại ngay để quay lại tab là hiện online liền. **Telegram CHỈ cho người nhà** (báo cho chủ app biết chính họ vừa đăng nhập là tiếng ồn — luật sẵn có của `alerts.ts`), nhiều nhất một tin mỗi người mỗi 30 phút, không chặn câu trả lời đăng nhập, và KHÔNG đi qua `sendAlerts()` (bộ máy đó có chống lặp theo ngày giao dịch, mức khẩn, web push — sinh ra cho thứ phải hành động ngay; trộn vào sẽ làm cái quan trọng trông như cái không quan trọng); `postTelegram()` tách ra dùng chung, cùng lý do `ratelimit.ts`/`cleanForSpeech()` tách. **Một cái bẫy chữ, vá trước khi nó cắn**: Markdown của Telegram đọc `_` là in nghiêng, mà `NAME_RE` CHO PHÉP dấu gạch dưới — một tên như `vo_1` sẽ để lại thực thể không đóng và Telegram TỪ CHỐI CẢ TIN NHẮN, tức mất thông báo im lặng; tên đặt trong dấu nháy ngược, test ghim rằng phần ngoài nháy ngược không còn dấu `_` nào. **Xoá tài khoản cũng xoá `presence`** (không thì người vừa bị xoá còn hiện online thêm 5 phút trong khi nhịp kế tiếp của họ đã bị 401 — màn hình nói một điều đã không còn đúng), nhưng LỊCH SỬ giữ nguyên: việc họ đã làm vẫn là việc đã xảy ra. Màn hình quy mọi phép "bao lâu rồi" về ĐỒNG HỒ SERVER (`now` trả kèm) — điện thoại sai giờ vài phút sẽ khiến người đang ngồi đó hiện thành đã rời đi; loại việc LẠ in nguyên mã server gửi chứ không in khoá i18n (`t()` trả khoá khi thiếu, đúng lối `ruleLabel()`); và ba dòng nói thật dưới bảng: ghi những gì, KHÔNG ghi những gì, giữ 14 ngày, nhật ký bắt đầu từ lần deploy này. 63 khẳng định thuần (gộp/không gộp 8 ca + không sửa mảng gốc, ba tầng cắt + NaN, trần theo người chạy trước trần tổng, `parseLog` bỏ dòng cụt/rác/thiếu trường, cắt chi tiết ở 80 ký tự, nhịp lặp cùng tab không đẻ dòng mới, đổi tab đẻ đúng một dòng, dọn file khi vượt 512 KB vẫn giữ dòng vừa ghi và vẫn CŨ TRƯỚC trên đĩa, `loginNotice` giờ New York + nháy ngược, `sendNotice` tự tắt khi chưa cấu hình và mang NGUYÊN VĂN lỗi Telegram) — **trong đó có hai khẳng định ghim đúng con bug đã bắt**: nạp lại module từ đầu (giả lập một route bundle khác) vẫn đọc đủ mọi sự kiện, và xoá presence từ bản sao khác thì bản này thấy ngay — typecheck + build + **đo đầu-cuối qua middleware thật** (8 cổng: người nhà 403 ở GET nhật ký kể cả khi giả `x-ps-user: owner`, anon 401, chủ app 200, người nhà POST nhịp báo 200, tab `../../etc` và thân rỗng 400, anon POST 401; cộng phép đo đã bắt bug: ghi từ 4 route khác nhau rồi đọc ra đủ 6 dòng NGAY, xoá tài khoản thì presence rỗng còn lịch sử giữ nguyên) + Playwright 2 theme × 1280/400 (57 phép: người đang online + tab dịch qua khoá `tab.*`, bảng lịch sử, chấm xanh đúng `--credit` từng theme, 0 tràn khung nhìn, không rò khoá i18n, không undefined/NaN, không lỗi runtime, người nhà mở `/accounts` bị đưa đi nơi khác). **Chưa đo được**: lượt GỬI Telegram (`api.telegram.org` bị chặn từ sandbox) — chủ app bảo người nhà đăng nhập một lần là biết. **Bẫy công cụ gặp lại lần hai**: `next start` đổi tên tiến trình thành `next-server`, nên `pgrep -f 'next start -p 3104'` KHÔNG giết được nó và server CŨ vẫn giữ cổng — một vòng đo chạy trên mã cũ mà trông như mã mới; dùng `pgrep -f 'next-serve[r]'` (ngoặc vuông để dòng lệnh của chính shell không tự khớp). Touches session route (login/logout + Telegram), screen/longterm/analyze/watchlist/why/ai×3/news brief+translate/tts (mỗi chỗ một dòng ghi), users route (xoá thì xoá presence), page.tsx (nhịp báo + import TABS), accounts page (phần Hoạt động), notify.ts (`postTelegram` + `sendNotice`), i18n/globals.css (chỉ thêm), README, render.yaml (chỉ chú thích); mới lib/activity.ts, lib/tabs.ts, api/activity, api/users/activity.
- 2026-09-19 — #192 **Rà bảo mật ranh giới owner/member sau khi chủ app tạo tài khoản người nhà: bốn phát hiện, ba vá, một đo trước.** Chủ app: "kiểm tra bảo mật lại coi có cần vá chỗ nào không vì tôi mới tạo account cho 1 người". Rà từ hai file quyết định ranh giới (`middleware.ts`, `users.ts`) rồi đối chiếu với TOÀN BỘ 58 route/page hiện có — vì nhiều route ra đời SAU #119/#120 và chưa ai hỏi "người nhà có được gọi cái này không". Phần lõi vững (header `x-ps-user` luôn bị ghi đè, cookie ký + so sánh hằng thời gian, role suy từ cookie ĐÃ KÝ, `/api/users` bọc cả `reset-code`, cookie `httpOnly`+`sameSite=lax`+`secure`). **(1) `/api/uwprobe` thiếu trong `OWNER_ONLY`**: ra đời #105 trước khi có tài khoản người nhà, bốn probe có key kia (`ttprobe`/`xprobe`/`breadthprobe`/`ttsprobe`) đều đã nằm đó với đúng lý do "người nhà không được là người bấm nút tiêu tiền trên tài khoản chủ app" — thêm một dòng. **(2) Nút "Đồng bộ ngay" của ba tab UW mở cho người nhà**: `POST /api/darkpool` gọi `syncDarkpool(true)` — bỏ qua cổng giờ giao dịch lẫn nhịp giãn 1-trong-4-tick, ~500 request UW mỗi lần bấm, và #78 đã ĐO được chính đường này đốt sạch 30.000/ngày; hạn mức cạn thì MỌI tính năng UW của chủ app cùng chết. Sửa bằng CẤU TRÚC chứ không kiểm quyền rải trong ba route: `OWNER_ONLY_WRITES` + `isOwnerOnly(pathname, method)` — GET vẫn mở (tab của cả nhà), mọi method ghi là của chủ app, chữ thường `post` cũng bị chặn, middleware truyền `req.method` thật; ba panel nhận `role` từ `page.tsx` để ẨN nút (lịch sự), chặn thật ở middleware. `/api/insiders?force=1` cố ý không gate (SEC miễn phí). **(3) Mã cổ phiếu từ client đi thẳng vào tên file cache — `..` lọt**: `history.ts`/`md-fmp.ts` dùng `symbol.replace('/', '_')` là mẫu CHUỖI, chỉ thay dấu gạch ĐẦU, nên `A/B/../../x` → `A_B/../../x` và `path.join` đi ra ngoài thư mục cache; `/api/longterm/why` chuyển `row.symbol` thô từ body vào `technicalSnapshot()` KHÔNG qua `normalizeSymbol` (`/api/analyze` thì có, và tình cờ `.`→`/` của nó chặn được `..`). Ghi có xảy ra không phụ thuộc Schwab trả 200-rỗng cho mã lạ — CHƯA ĐO (Schwab bị chặn từ sandbox) — nhưng nếu có thì đè được `{d,bars:[]}` lên `/var/data/token.json` từ một tài khoản người nhà: không lộ dữ liệu, nhưng giết phiên Schwab của chủ app. Sửa ở ĐIỂM CHẠM ĐĨA (`symbolFileKey()` trong `lib/fskey.ts`, dùng chung ba chỗ), không phải ở từng route — cùng lý do gate nằm ở middleware; bất biến ghim bằng test: tên file mã hợp lệ KHÔNG ĐỔI (`BRK/B`→`BRK_B`, `$SPX`→`$SPX`) để cache trên đĩa không mồ côi. **(4) `clientIp()` lấy phần tử ĐẦU của X-Forwarded-For — CHƯA vá, chỉ đo**: đo cục bộ, gửi `X-Forwarded-For: 203.0.113.9, 10.0.0.1` thì bộ đếm chống dò mật khẩu khoá theo `203.0.113.9` — nếu Render NỐI THÊM vào header client gửi (thay vì ghi đè) thì bot xoay phần tử đầu là qua mặt được limiter. Không sửa mù: lấy phần tử CUỐI đúng khi có đúng một proxy tin được, sai nếu có CDN đứng trước (mọi người chung một xô, người lạ gõ sai khoá luôn chủ app — đúng cái bẫy chú thích trong `ratelimit.ts` đã né). `/api/me` giờ trả thêm `ip` + `xff` của CHÍNH người hỏi (không lộ gì của ai khác) — chủ app mở `/api/me` ở production là có phép đo. **Chấp nhận, không vá** (ghi ra để không tưởng là bỏ sót): người nhà gọi được `/api/tts` (ElevenLabs, trần 8.000 ký tự + cache), `/api/news/translate`, `/api/news/brief`, `/api/ai/*` (Claude) với văn bản tự chọn — tab của cả nhà, có trần và cache, gia đình tin được; `/api/md/*` mở như chủ app nếu `MD_API_TOKEN` chưa đặt (render.yaml có khai, `.env.example` có). 73 khẳng định thuần (`isOwnerOnly` cả method lẫn prefix, không over-match `/api/darkpoolx`; `symbolFileKey` giữ nguyên tên hợp lệ + 7 kiểu traversal không thoát được thư mục) + typecheck + build + **đo đầu-cuối qua middleware thật** (`next start` với `APP_PASSWORD` + kho tài khoản tạm, tạo người nhà qua chính `/api/users`, curl bằng cookie hai vai: 25 phép đo — người nhà 403 ở POST cả ba tab UW kể cả khi giả `x-ps-user: owner`, 403 `uwprobe`/`positions`/`users`/`ttsprobe`, 307 `/accounts`; chủ app 200 ở POST; anon 401; cookie người nhà sửa `vo.`→`owner.` 401; traversal qua `longterm/why` không ghi file nào) + Playwright (người nhà: 0 nút Đồng bộ trên cả ba tab con; chủ app: 3). Touches users.ts, middleware.ts, history.ts, md-fmp.ts, DarkpoolPanel/OptionFlowPanel/CongressPanel (prop `role`), page.tsx (truyền `role`), api/me; mới lib/fskey.ts.
- 2026-09-19 — #191 **#190 vẫn "nhiều tin không có hình" ở production — `imageOf()` mở rộng đọc thêm ba kiểu nhúng ảnh HỢP LỆ, không đoán riêng một nguồn.** Chủ app hỏi "Sao vẫn chưa thấy hình trong news" sau khi #190 đã lên production. Hỏi lại hai câu trước khi sửa (deploy đã xong chưa, khối Nguồn có ✓ ra tin không) vì có nhiều khả năng cần cách sửa khác nhau: câu trả lời là **đã deploy xong, có nguồn ✓ ra tin, chỉ là "nhiều tin không có hình"** — tức dây nối #190 (RSS→`mergeColumn`→API→`NewsPanel`/`Thumb`→CSS) chạy đúng cho một số tin (đã rà lại toàn bộ, không thấy chỗ nào làm rớt trường `image`), vấn đề nằm ở CHÍNH cách đọc ảnh bỏ sót một số kiểu nhúng thật. **Không đoán riêng cho CNBC/Yahoo/nguồn nào** (không host nào đo được từ sandbox, y hệt #190) mà mở rộng theo đúng CHUẨN XML/Atom: (1) **giá trị thuộc tính XML được phép bọc nháy ĐƠN hoặc nháy kép**, `imageOf()` cũ chỉ đọc nháy kép (`url="..."`) nên `url='...'` — cách viết hợp lệ, không hiếm ở feed tự sinh — bị bỏ qua hoàn toàn trên MỌI nhánh (`media:thumbnail`, `media:content`, `enclosure`, `<img>` trong mô tả); sửa bằng MỘT hàm đọc thuộc tính dùng chung (`attrVal`, thử `"..."` rồi `'...'`) cho cả sáu nhánh, không phải vá riêng từng nhánh — vá riêng là cách bốn nhánh cũ đã tới rồi vẫn thiếu nhánh thứ năm. (2) **`<link rel="enclosure" type="image/..." href="...">` kiểu Atom** — cùng Ý NGHĨA với `<enclosure>` của RSS, khác cú pháp; `rel` khác "enclosure" (ví dụ "alternate", "self" — link bài viết hoặc link chính feed) bị loại, test ghim cả hai. (3) **`<itunes:image href="...">`** — namespace podcast, một số báo tái dùng cho ảnh đại diện bài viết. Thứ tự ưu tiên GIỮ NGUYÊN quan hệ cũ và CHÈN hai nhánh mới vào giữa (`media:thumbnail` > `media:content` > `enclosure` > `link rel=enclosure` MỚI > `itunes:image` MỚI > `<img>` trong mô tả) — thẻ RSS/Atom có cấu trúc luôn thắng trước khi rơi về đoán trong văn xuôi mô tả; test ghim đúng bốn cặp thắng-thua để một lần "dọn" vô tình đảo thứ tự sẽ bị bắt. 26 khẳng định mới (tái xác nhận toàn bộ hành vi cũ không đổi + nháy đơn trên cả sáu nhánh + Atom link + itunes:image + bốn cặp ưu tiên + URL tương đối/`data:` vẫn bị loại trên NHÁNH MỚI, không chỉ nhánh cũ) + 14 khẳng định cũ của #190 chạy lại vẫn qua nguyên vẹn + typecheck + build. Không đo được từ sandbox nên vẫn có thể còn tin thật không có ảnh ở bất kỳ nguồn nào — đúng câu chính `imageOf()` đã nói từ #190: không có ảnh vẫn là một dòng tin đọc được bình thường, không phải lỗi. Touches gnews.ts (chỉ `imageOf()`).
- 2026-09-19 — #190 **Tab Tin tức: mỗi tin có hình ảnh, và tiêu đề tự dịch sang tiếng Việt khi bật ngôn ngữ Việt.** Chủ app đặt hàng ba việc trong một câu: "những News phải có hình ảnh nữa, và khi để tiếng việt thì News tiếng việt, và bảng tóm tắt khi để tiếng việt thì bảng tóm tắt tiếng việt khi để tiếng anh thì New để tiếng anh". Việc thứ ba (bản tóm tắt theo đúng ngôn ngữ) **đã đúng từ #181** - `/api/news/brief` đã nhận `lang` và neo tiếng Việt ở cả hai đầu prompt; chỉ đọc lại code là đủ xác nhận, không đổi một dòng nào. Hai việc còn lại là code mới. **Hình ảnh**: `imageOf()` (mới trong `gnews.ts`, hàm thuần, dùng chung cho cả RSS thường lẫn Google News) đọc dung thứ theo đúng khuôn CBOE #109/Google News #149 - thử lần lượt `<media:thumbnail>`, `<media:content medium="image"|type="image/*">`, `<enclosure type="image/*">`, rồi `<img src>` bên trong `<description>`/`<content:encoded>` (giải mã entity trước khi bóc, đúng bài học #155), URL phải là `http(s)` tuyệt đối - `data:`/đường dẫn tương đối bị loại thẳng chứ không đoán ghép domain. Cả bốn nguồn (RSS, Google News, X, UW `news/headlines`) đều được nối: RSS/Google News qua `imageOf()`, X qua `expansions=attachments.media_keys` + `media.fields=url,preview_image_url,type` (khớp `media_key` trong `entities.media_keys` với `includes.media`, loại media không phải `photo` - video không được lấy làm ảnh đại diện), UW qua đoán tên trường dung thứ (`image`/`image_url`/`thumbnail`/`thumbnail_url`/`photo_url`) vì shape UW vẫn CHƯA ĐO (#181 để lại). Component `Thumb` (mới, `NewsPanel.tsx`) vẽ `<img loading="lazy">` và trên `onError` GỠ HẲN phần tử khỏi DOM (`useState` nội bộ) chứ không để lại icon ảnh vỡ - đúng bài học #133/#134: một icon ảnh vỡ đọc là "app hỏng", một khoảng trống im lặng đọc là "không có ảnh", chỉ có gỡ hẳn mới đúng. Hình dạng thật của cả 4 nguồn **chưa đo được** từ sandbox (không host nào trong `FEEDS`/Google News/X/UW đo được từ đây, như #181 đã ghi) nên đây là code viết theo phỏng đoán có cấu trúc dung thứ, sẽ lộ ra thật khi chủ app mở tab ở production. **Dịch tiêu đề**: khác hẳn `profiletranslate.ts` (dịch VĨNH VIỄN, cache trên đĩa theo mã) - tiêu đề tin chỉ sống trong cửa sổ 48 giờ của chính tab Tin tức (`MAX_AGE_MS`), nên cache là **RAM + TTL 72 giờ** (`newstranslate.ts`, mới), không phải đĩa - một cache đĩa cho dữ liệu tự hết hạn sẽ phình vô ích mãi mãi. **Định dạng ĐÁNH SỐ (`1. …\n2. …`) được chọn thay vì JSON, và lý do là #118**: #118 đã chỉ đích danh JSON.parse là all-or-nothing khi bị cắt cụt giữa chừng bởi `max_tokens` (adaptive thinking của `claude-opus-5` ăn chung ngân sách token với câu trả lời) - một danh sách đánh số THẤT BẠI KHÔNG TOÀN PHẦN, dòng nào hoàn chỉnh vẫn dùng được dù dòng cuối bị cắt. `parseTranslatedLines()` bỏ qua dòng ngoài phạm vi, dòng rỗng ra `null` (không phải chuỗi rỗng - tránh làm câm một tiêu đề thật), test ghim cả ca cắt cụt giữa chừng lẫn ca có lời dẫn/lời cảm ơn quanh danh sách. `translateHeadlines()` chỉ gọi Claude cho tiêu đề CHƯA có trong cache, một lượt cho cả mẻ, phân loại lỗi giống hệt `profiletranslate.ts` (`no-key`/`bad-key`/`rate-limited`/`truncated`/`bad-request`/`failed`). Phía client (`NewsPanel.tsx`): `useEffect` đọc qua `headlineViRef`/`triedTitlesRef` (hai `useRef`, không phải state) để biết tiêu đề nào đã/đang thử - dùng state ở đây sẽ khiến effect tự kích hoạt lại mỗi lần `setState`, kể cả lượt không đổi gì, thành vòng lặp gọi API vô hạn. Component `NewsColumn` nhận `lang`/`headlineVi`, hiển thị `headlineVi[h.title] ?? h.title` khi `lang === 'vi'`, nguyên văn tiếng Anh khi `lang === 'en'` - không cần dịch ngược. Một dòng cảnh báo (`.cap.warnline`, chỉ hiện khi tiếng Việt và có lỗi) in lý do thật qua sáu khoá i18n mới. `nw.intro` được sửa lại vì câu cũ giờ SAI (từng nói tiêu đề giữ nguyên tiếng Anh). CSS: `.newsitem` chuyển sang flex kèm `.newsbody`/`.newsthumb` (64×64, `object-fit: cover`, bo góc `--r-sm`). Test thuần: `imageOf()`/`parseGnewsRss()`/`parseFeed()` (14 khẳng định, gồm thứ tự ưu tiên nguồn ảnh và URL tương đối bị loại), `parseSearch()` phần media X (5 khẳng định, gồm video bị bỏ qua và nhiều media-key thì lấy cái đầu tiên có URL), `newstranslate.ts` (10 khẳng định: đánh số, cắt cụt, dòng rỗng, neo tiếng Việt hai đầu prompt, cache round-trip) + typecheck + build + đo trình duyệt thật 2 theme × 1280/400 (giả lập `/api/news` trả 4 tin - 3 có ảnh thật (2 tải được qua route mock PNG 1×1, 1 cố tình vỡ qua route trả 404) và 1 không có ảnh; xác nhận ảnh vỡ được GỌI THẬT (đếm request) rồi bị gỡ khỏi DOM, còn lại đúng 2 ảnh; xác nhận mặc định tiếng Việt tự dịch cả 4 tiêu đề đúng nội dung mock, chuyển sang tiếng Anh quay lại nguyên văn, chuyển lại tiếng Việt KHÔNG gọi lại `/api/news/translate` lần hai - đúng cache phía client). Touches gnews.ts (`imageOf`, thêm `image` vào `GnewsItem`), newsfeed.ts (thêm `image` vào `Headline`/`FeedItem`, nối cả 4 nguồn), xnews.ts (`imageUrl` trong `XPost`, viết lại `parseSearch()` đọc `includes.media`), NewsPanel.tsx (`Thumb`, effect dịch, `NewsColumn` nhận `lang`/`headlineVi`), i18n.tsx (sửa `nw.intro`, 6 khoá lỗi dịch mới), globals.css (`.newsitem`/`.newsbody`/`.newsthumb`); mới lib/newstranslate.ts, api/news/translate.
- 2026-09-19 — #189 **Sắp xếp lại thứ tự bảy tab, và nhãn tab thoát khỏi cờ ngôn ngữ.** Chủ app đặt hàng thẳng hai việc trong một câu: thứ tự tab mới (News, Long-term, Sell Put Screener, Analyze, Heatmap, Insider Trade, My Portfolio) và "để tiếng anh tất cả các tab trong app dù tab trong hay tab ngoài đều tiếng anh cho dù chuyển qua tiếng Việt". **Thứ tự** chỉ là đổi vị trí `<button>` trong `<nav className="segmented tabs">` của `page.tsx` cho khớp danh sách trên (nút My Portfolio giữ nguyên điều kiện `role === 'owner' &&` bọc ngoài, chỉ đổi VỊ TRÍ trong hàng nút chứ không đổi luật ai thấy được nó); mảng `TABS` (chỉ dùng làm danh sách CHO PHÉP cho `readRememberedOneOf`, không quyết định thứ tự hiển thị - grep xác nhận không có chỗ dùng thứ hai) đổi theo cho khớp, dù không bắt buộc về mặt hành vi. **"Tab trong hay tab ngoài" là câu trả lời cho câu hỏi tôi tự đặt ra khi đọc yêu cầu**: "tab ngoài" là bảy nút điều hướng chính trên thanh trên (`tab.*`), "tab trong" là hai hàng tab con nằm bên trong một tab lớn - `hm.sub*` (năm tab con của Heatmap: Bản đồ nhiệt/Fear & Greed/RRG/GEX/Bề rộng TT) và `ins.sub*` (bốn tab con của Insider Trade: Người nội bộ/Quốc hội/Quyền chọn/Dark Pool); grep toàn bộ `i18n.tsx` xác nhận đây là TOÀN BỘ bề mặt điều hướng dạng tab trong app, không có nhóm nào khác bị bỏ sót. **Cách sửa là xoá khác biệt tại NGUỒN, không phải bọc thêm logic**: `t()` chỉ đơn giản đọc `DICT[key][lang]`, nên năm khoá đang có `vi` khác `en` (`tab.longterm` "Đầu tư dài hạn"≠"Long-term", `tab.news` "Tin tức"≠"News", `hm.subMap` "Bản đồ nhiệt"≠"Heatmap", `hm.subInternals` "Bề rộng TT"≠"Internals", `ins.subForm4` "Người nội bộ"≠"Insiders") được đặt lại `vi` bằng đúng giá trị `en` - đúng khuôn chín khoá tab khác vốn đã `vi === en` từ trước (`tab.screener`, `tab.analyze`, `tab.heatmap`, `tab.portfolio`, `tab.insider`, `hm.subFearGreed`, `hm.subRrg`, `hm.subGex`, `ins.subCongress`, `ins.subFlow`, `ins.subDarkpool`) mà không ai để ý là nó đã đúng yêu cầu này từ trước. Không viết một bảng tra riêng cho "nhãn luôn tiếng Anh", không rẽ nhánh trong component đọc `lang` - sửa NGAY TẠI `DICT` là một dòng cho mỗi khoá, không có đường tính thứ hai để trôi lệch với `t()` ở mọi nơi khác. `hm.title` (tiêu đề "Bản đồ nhiệt"/"Heatmap" TRONG panel, không phải nút điều hướng) cố ý KHÔNG đụng - chủ app chỉ nói "tab", và tiêu đề trong nội dung panel không phải một cái tab, vẫn theo cờ ngôn ngữ như mọi chữ khác trên trang. 0 khẳng định mới (không có logic mới để test, chỉ đổi chuỗi tĩnh) + typecheck + build + đo trình duyệt thật 2 theme × 1280/400 (đọc `allTextContents()` của cả hai hàng nút TRƯỚC và SAU khi bấm chuyển ngôn ngữ qua Cài đặt → Tiếng Việt: bảy nhãn tab ngoài, năm nhãn Heatmap, bốn nhãn Insider Trade - tất cả giống hệt nhau ở cả hai ngôn ngữ; đồng thời xác nhận phần THÂN trang đã thật sự đổi sang tiếng Việt trong cùng lượt đo - chip khoảng ngày Heatmap ra "1 ngày/1 tuần/1 tháng" và dòng miễn trừ trách nhiệm ra "Công cụ sàng lọc, không phải khuyến nghị đầu tư" - để chứng minh đây là một ngoại lệ CÓ CHỦ ĐÍCH cho riêng tab, không phải toàn bộ cờ ngôn ngữ bị hỏng). Touches page.tsx (thứ tự nút + mảng TABS), i18n.tsx (năm khoá, chỉ sửa `vi`).
- 2026-09-19 — #188 **HTTP 413 "dài hơn trần 4.000 ký tự" — trần đoán sai, và tính trên bản CHƯA dọn Markdown.** Chủ app gửi ảnh chụp thật: nút Nghe giọng AI từ chối một bản tóm tắt tiếng Việt bình thường (hai cột, ~80+70 tiêu đề, có tiêu đề/`**đậm**`/gạch đầu dòng/số thứ tự) với đúng câu "dài hơn trần 4.000 ký tự... HTTP 413" — số 4.000 là PHỎNG ĐOÁN của #184 ("~300-450 từ là ~2.500 ký tự"), chưa từng đo trên một bản thật, và một bản tóm tắt hai cột nhiều mục dễ dàng vượt qua nó. **Hai lỗi cộng dồn, không phải một**: (1) trần tự đặt quá thấp so với hình dạng thật của tính năng; (2) văn bản gửi tới ElevenLabs (và bị đếm vào trần) vẫn còn nguyên `##`/`**`/gạch đầu dòng/số thứ tự — phép dọn Markdown đã có cho giọng trình duyệt (`ttsChunks()`, #182) nhưng chưa bao giờ được áp cho đường ElevenLabs, nên app tự cộng thêm ký tự không ai nghe thấy vào đúng con số gây ra 413. Sửa: tách `cleanForSpeech()` ra khỏi `ttsChunks()` thành hàm thuần dùng CHUNG (đúng lý do `ratelimit.ts`/`marketcap.ts` tách riêng — hai bản chép của cùng phép dọn là hai bản sẽ trôi lệch, và ở đây trôi lệch có giá thật vì ElevenLabs tính tiền theo ký tự); nâng trần lên **8.000** (đo trên bản ĐÃ dọn, còn dưới trần ~10.000/request nhớ được của multilingual_v2 — chưa đo, xem đầu file — nhưng đủ cao để không chặn một bản tóm tắt thật như 4.000 đã chặn); `synthesize()` tự dọn+đếm lại chứ không tin nơi gọi đã dọn đúng (chỗ TIÊU TIỀN tự bảo vệ mình). **Lỗi hiển thị cũng bị sửa, không chỉ trần số**: `/api/tts` từng chỉ trả `{error:'TOO_LONG', chars, max}` mà không có `detail`, nên màn hình rơi về in nguyên `HTTP 413` — người dùng đọc được MÃ LỖI chứ không phải một câu tiếng Việt có nghĩa. `SpeakBrief.tsx` giờ đọc thẳng `chars`/`max` thật và `i18n.tsx` in số thật kèm gợi ý hành động (đổi sang giọng trình duyệt — không có trần — cho đúng bản này) thay vì con số "4.000" đã sai và một mã HTTP không giải thích gì. Khẳng định thuần (dọn markdown giữ đúng hành vi cũ của `ttsChunks()`, văn bản markdown nặng rút ngắn đáng kể sau khi dọn, trần kiểm trên bản đã dọn chứ không phải bản thô — một chuỗi thô lẫn ký hiệu >4.000 nhưng dọn xong <8.000 không bị chặn) + typecheck + build + trình duyệt 2 theme × 1280/400 (bấm Nghe với bản giả lập 413: câu lỗi in đúng số 9124/8000 thật, không còn "HTTP 413", có gợi ý giọng trình duyệt, màu `--warn` đúng cả hai theme, không tràn 400px; bản độ dài bình thường: `/api/tts` được gọi thật, không bị chặn ở trần, dòng "đã dùng N ký tự" hiện đúng). Touches lib/tts.ts (xuất `cleanForSpeech`), lib/eleventts.ts (trần 4000→8000, `synthesize()` dọn trước khi đếm), api/tts/route.ts (kiểm trần trên bản đã dọn), components/SpeakBrief.tsx, i18n (chỉ sửa `tts.ai.tooLong`).
- 2026-09-19 — #185 **`/api/ttsprobe` phục vụ danh sách giọng CŨ — cache 1 giờ của đường nóng lọt vào công cụ chẩn đoán.** Chủ app thêm một giọng cộng đồng tiếng Việt vào tài khoản ElevenLabs (`Add to my voices`), bấm probe lại để kiểm — vẫn ra đúng 21 giọng tiếng Anh cũ, không thấy giọng mới. `listVoices()` cache 1 giờ trong RAM để `/api/tts/voices` (ô chọn giọng trên tab) không tốn request mỗi lần mở trang — hợp lý cho đường nóng, nhưng `/api/ttsprobe` DÙNG CHUNG hàm đó, và tiến trình Node trên Render chạy liên tục nên cache còn hiệu lực suốt cả phiên đo. Một công cụ sinh ra để ĐO sự thật mà lại trả bản chụp cũ là tự phản bội lý do nó tồn tại — chủ app khi đó nghi sai chỗ (nghi thao tác Add to my voices) thay vì nghi cái cache, đúng hình dạng lỗi `lastRun` nằm trong RAM của tab Quốc hội (#134). Sửa: `listVoices(force?)` — `force: true` bỏ qua cache VÀ ghi đè cache bằng bản mới cho các lượt gọi sau, chỉ `/api/ttsprobe` dùng cờ này; `/api/tts` và `/api/tts/voices` (đường nóng thật) giữ nguyên cache mặc định. 4 khẳng định thuần (gọi đầu chạm mạng, gọi trong cửa sổ cache không chạm mạng, `force:true` thấy giọng mới VÀ nạp lại mạng, cache được làm mới sau đó cho lượt mặc định) + typecheck + build. Không đổi hành vi `/api/tts`/`/api/tts/voices`. Touches eleventts.ts, api/ttsprobe/route.ts. **Cần chủ app**: bấm probe lại sau khi deploy, gửi JSON để xác nhận giọng tiếng Việt đã hiện.
- 2026-09-19 — #184 **Giọng AI ElevenLabs cho bản tóm tắt — chưa đo, và nói rõ thế.** Chủ app: "Giọng đọc không tự nhiên, tôi muốn giọng thiệt hơn" — giọng trình duyệt (#182) là giọng máy đời cũ, code không sửa được; hỏi một câu (OpenAI dễ nhất / Google tiếng Việt tốt nhất / ElevenLabs tự nhiên nhất, gói miễn phí 10k ký tự) → chọn **ElevenLabs**. `api.elevenlabs.io` bị chặn ở CONNECT từ sandbox, nên MỌI tên endpoint/trường trong `lib/eleventts.ts` là nhớ được; hai chốt: `/api/ttsprobe` (OWNER_ONLY — tài khoản trả phí của chủ app; hai endpoint MIỄN PHÍ `/user/subscription` + `/voices`, KHÔNG tổng hợp audio vì đó là chỗ tiêu tiền, chính nút Nghe là phép đo ấy) in ký tự đã dùng/hạn mức + danh sách giọng kèm nhãn + khoá thật khi tên trường nhớ sai; và mọi lỗi mang mã + 200 ký tự thân, đứng trước (#102). **Ba quyết định về TIỀN** (ElevenLabs tính theo KÝ TỰ): cache audio trên đĩa `.cache/tts` theo băm văn bản+giọng+model (bản tóm tắt đã cache 20′ phía server nên cùng văn bản quay lại thường; hai người bấm = một lần trả, bấm lại = 0; giữ 40 file, cũ nhất bị xoá; ghi tạm-rồi-đổi-tên), trần 4.000 ký tự/lượt — dài hơn TỪ CHỐI chứ không cắt lặng lẽ (bản đọc thiếu đoạn cuối trông y hệt bản đủ), và chỉ tổng hợp khi bấm. **Không chôn voice_id nhớ được**: thứ tự `ELEVENLABS_VOICE_ID` → giọng người dùng chọn trên màn hình (từ CHÍNH `/v1/voices` của tài khoản, nhớ qua `remember('elevenvoice')`, chỉ nhận nếu còn trong danh sách) → giọng đầu; env id không có trong tài khoản → cảnh báo, không im. `classifyEleven()` thuần: HTML → `edge` (chưa tới API, #130) ≠ `invalid_api_key`/401/403 → `bad-key` ≠ `quota_exceeded`/`character_limit`/402/429 → `quota` ≠ `voice_not_found`/404 → `bad-voice` ≠ còn lại `unavailable` (không đoán); một cái 200 mang JSON/HTML thay vì audio là HỎNG, không phải "đọc xong" (phát file rỗng là nghe im lặng rồi tưởng máy câm). `/api/tts` mở cho người nhà (tab của cả nhà; cache khiến lượt thứ hai là 0), 413 khi quá trần. Màn hình: hai máy đọc chọn-một (AI mặc định khi có key và có giọng; người dùng chọn thì giữ), giọng trình duyệt là ĐƯỜNG LÙI và nói ra vì sao (chưa có key / danh sách giọng hỏng kèm lý do thật / tài khoản không có giọng); AI phát qua `<audio>` từ blob nên tốc độ đổi NGAY giữa chừng (khác máy trình duyệt áp từ đoạn kế); in "đã dùng N ký tự" hay "bản đã tạo trước" + model sau mỗi lượt để chi phí không vô hình; bấm lại cùng giọng dùng lại blob, không POST. 30 khẳng định thuần (phân loại 7 nhánh, bóc voices dung thứ + ném khoá, chọn giọng 5 luật, khoá cache, tổng hợp với fetch giả: quá trần không chạm mạng, lần 2 từ đĩa không mạng, 200-JSON bị từ chối, 404 voice phân loại đúng, key không bao giờ lộ trong lỗi, subscription hình lạ → null + khoá thật chứ không 0) + typecheck + build + trình duyệt (có key: chip máy đọc, ô giọng "Linh · vi, female", Nghe→Tạm dừng→Đọc tiếp→Dừng, dòng "đã dùng 41 ký tự", bấm lại không POST mới, đổi giọng → POST mới đúng voiceId + nhớ; không key: không chip, dòng "đang dùng giọng trình duyệt"; hết ký tự: câu quota đúng `--warn`, đổi sang trình duyệt vẫn đọc; danh sách giọng 401: chip AI TẮT + lý do thật). **Chưa đo được**: hình dạng thật của ElevenLabs và chất lượng giọng Việt — chủ app đặt key, chạy `/api/ttsprobe`, bấm Nghe. Touches SpeakBrief.tsx (viết lại thành hai máy), users.ts (một dòng OWNER_ONLY), i18n (chỉ thêm), globals.css (chỉ thêm), .env.example, DEPLOY.md, README; mới lib/eleventts.ts, api/tts, api/tts/voices, api/ttsprobe.
- 2026-09-19 — #183 **Tốc độ đọc 0.75× / 1× / 1.25× / 1.5× / 2× cho phần Nghe.** Chủ app: "tôi muốn có tùy chọn tốc độ đọc nhanh chậm". Hàng nút chọn-một (CSS `.chiprow` sẵn có, `aria-pressed`), nhớ qua `remember('ttsrate')` với DANH SÁCH CHO PHÉP `RATES` — giá trị lạ rơi về 1 chứ không thành `rate: NaN`, vì Chrome im lặng không đọc khi rate không hợp lệ. Đổi giữa chừng áp từ ĐOẠN KẾ TIẾP qua `rateRef` đọc lúc tạo từng utterance — không dừng, không đọc lại từ đầu. **Tốc độ và trần đoạn ràng nhau**: Chrome ngắt utterance quá ~15s, tiếng Việt ~15 ký tự/giây ở 1×, nên `CHUNK_MAX` 200→150 để 0.75× vẫn dưới ~13s; và **0.5× cố ý KHÔNG có** vì 150 ký tự ở 0.5× là 20 giây, tức lại rơi đúng vào lỗi ngắt — chậm hơn nữa là nghe được nửa đoạn rồi im. 24 khẳng định thuần (parseRate: chuỗi lạ/0.5/3/null → 1; 0.5 vắng mặt; nhãn; trần 150) + build + trình duyệt 2 theme × 1280/400 (nút `.on` đúng `--stamp`, bộ nhớ "garbage" → 1×, chọn 1.5× rồi đổi 2× giữa chừng → đoạn 1 rate 1.5, đoạn 2-5 rate 2, nhớ 2× qua tải lại, 0 tràn 400px). Touches tts.ts, SpeakBrief.tsx, i18n (chỉ thêm), globals.css (chỉ thêm), README.
- 2026-09-19 — #182 **Nghe bản tóm tắt AI ở tab Tin tức — giọng của CHÍNH trình duyệt, không key.** Chủ app: "trong mục tóm tắt ai claude có giọng đọc để nghe được". Dùng Web Speech API (`speechSynthesis`) thay vì một dịch vụ TTS có key: không tốn tiền, không biến môi trường, không host mới phải probe, và chạy ở đúng chỗ đo được — máy của chủ app. Đổi lại giọng tiếng Việt TUỲ MÁY (iOS/Mac có "Linh", Android có Google TTS, Chrome desktop có giọng Google trực tuyến, Windows phải cài), nên ba trạng thái nói ba câu khác nhau: không có Web Speech / máy không có giọng nào (kèm cách cài) / có giọng nhưng KHÔNG có giọng đúng ngôn ngữ — in tên + ngôn ngữ các giọng máy CÓ (đó là phép đo) và TẮT nút chứ không rơi về giọng Anh: đọc tiếng Việt bằng giọng Anh là rác trông như đang chạy. **Hai luật đã biết của `speechSynthesis`, cả hai im lặng nếu bỏ qua**: Chrome ngừng giữa chừng utterance dài quá ~15s không báo lỗi → `ttsChunks()` chia theo câu ≤200 ký tự, cắt câu dài ở dấu phẩy rồi khoảng trắng, không bao giờ giữa từ, xếp hàng lần lượt kèm "đoạn i/N"; `getVoices()` trả `[]` lần đầu trên Chrome tới khi `voiceschanged` bắn → nghe sự kiện, VÀ mốc 2 giây để máy không có engine nào (Linux trần, chính headless của sandbox) không treo "đang tìm giọng" mãi — trông y như đang chạy. Chỉ hiện nút khi bản tóm tắt ĐÃ VIẾT XONG (đọc bản đang stream là đọc nửa câu rồi im); văn bản đổi hoặc rời tab là `cancel()`; `runRef` tăng mỗi lần Dừng để callback `onend` của đoạn cũ không xếp tiếp đoạn kế của lượt đã huỷ. Giọng đã chọn nhớ qua `remember('ttsvoice')` và chỉ nhận nếu vẫn còn trên máy (#174). 19 khẳng định thuần (chia đoạn: bỏ markdown, gộp câu, cắt câu dài không mất từ, dấu … ! ?; chọn giọng: `vi-VN`/`vi_VN`, nhớ đúng, giọng đã gỡ không sống dậy, không bao giờ rơi về ngôn ngữ khác) + typecheck + build + trình duyệt (headless thật: có `speechSynthesis`, 0 giọng → câu "không có giọng nào" đúng `--warn`; giả lập 3 giọng: ô chọn 2 giọng Việt có nhãn "trực tuyến", Nghe→Tạm dừng/Dừng→Đọc tiếp, `paused` thật, Dừng không xếp tiếp, nhớ giọng qua tải lại, 0 tràn ở 400; giả lập chỉ giọng Anh với UI Việt: nút tắt + liệt kê giọng). **Chưa đo được chất lượng giọng Việt thật** — sandbox không có engine; chủ app bấm ở điện thoại là phép đo. Touches NewsPanel.tsx, i18n (chỉ thêm), globals.css (chỉ thêm), README; mới lib/tts.ts, components/SpeakBrief.tsx.
- 2026-09-19 — #181 **Tab thứ BẢY: Tin tức — thị trường | chính trị-kinh tế, bốn loại nguồn, một nút tóm tắt tiếng Việt.** Chủ app: "Tôi muốn làm tab news chuyên về tính tin tức chứng khoán và chính trị liên quan kinh tế." Hỏi ba câu trước: nguồn = CẢ BỐN (RSS báo lớn, Google News theo chủ đề, X theo danh sách tài khoản, UW news); tiếng Việt = NÚT tóm tắt (một lượt Claude trên ≤60 tiêu đề, cache 20 phút theo bộ tiêu đề) chứ không dịch từng dòng; bố cục = hai cột. **ĐO 2026-09-19: 22 URL feed (CNBC/MarketWatch/WSJ/Reuters/AP/Bloomberg/FT/Yahoo/Fed/NPR/Politico/The Hill/WaPo/Investing/Seeking Alpha/Google News) ĐỀU 403 ở CONNECT từ sandbox** — y hệt Yahoo và Google News đang chạy thật ở production, nên không phải rủi ro mới; theo khuôn CBOE #109/#149: đọc dung thứ (RSS 2.0 + Atom, ba cách viết `<link>`, gỡ thẻ HTML sau khi giải mã), và **phần Nguồn dưới hai cột CHÍNH LÀ probe**: từng nguồn ✓ số bài / ✗ mã HTTP + 160 ký tự thật / · tắt-vì-thiếu-key hoặc đang nghỉ. Cột trống nói đúng lý do (mọi nguồn hỏng ≠ nguồn sống mà 48h không bài ≠ chưa cấu hình). Reuters ngừng RSS công khai từ 2020, AP không có RSS chính thức → cố ý KHÔNG có trong `FEEDS` dù chủ app nhắc; về qua Google News. Bốn tư thế chi phí: RSS cache 5′ (+ "Làm mới" cách nhau ≥45s, hai tab chung một lượt gọi); Google News là nguồn PHỤ qua đúng cửa `gnewsFetch` (tách từ `gnewsSearch`, thêm `gnewsTopic`) nên cùng thời gian nghỉ 6h khi đo được là bị chặn; **X có cache RIÊNG 15′ mà Làm mới KHÔNG vượt qua** vì X trả theo lượng đọc (#161), danh sách tài khoản là của chủ app (`X_NEWS_ACCOUNTS`/`X_NEWS_POLITICS_ACCOUNTS`, app không tự chọn ai đáng tin), dùng lại `authorQuery`/`parseSearch` của xnews.ts; UW `news/headlines` CHƯA ĐO → thêm bước `news-headlines` vào `/api/uwprobe`, `parseUwNews` đọc nhiều tên trường và NÉM kèm khoá thật khi có dòng mà không bóc được dòng nào. Nguồn hỏng kiểu "lần sau hỏng y hệt" (401/403/404/410/429) nghỉ 60′ chứ không hỏi lại mỗi 5′ — một dòng lỗi lặp vô hạn là một dòng lỗi bị bỏ qua; 5xx/timeout thử lại ngay. Trần mỗi nguồn 40 dòng trước, trần cột 80 sau (một feed 200 bài không nhấn chìm sáu feed 20 bài — bài học Form 4 #148); gộp trùng theo tiêu đề chuẩn hoá SAU khi xếp. Bản tóm tắt: neo tiếng Việt ở CẢ HAI ĐẦU prompt (#148), tiêu đề là DỮ LIỆU, dặn gọi tên toà báo thay vì nói như sự thật, bài X dán nhãn chưa kiểm chứng; chỉ cache bản VIẾT XONG (bản bị cắt mà cache 20′ là 20′ ai bấm cũng nhận bản cụt); header `X-Brief-At` để màn hình in "viết lúc HH:MM" — bản 19′ tuổi trông y hệt bản vừa viết nếu không nói. 52 khẳng định (bóc RSS/Atom, hai nhánh hỏng, gộp/trần, handle X, UW dung thứ + ném khoá, prompt neo hai đầu/không rò tiếng Việt sang bản EN, khoá cache không phụ thuộc thứ tự, đầu-cuối với fetch giả: 404→nghỉ, 500→thử lại, trang chặn Google→nghỉ và không gọi, mất mạng toàn bộ→cột trống kèm lỗi thật) + typecheck + build + đo trình duyệt 2 theme × 1280/400 (hai cột cạnh nhau ở 1280, xếp dọc ở 400, 0 tràn ngoài thanh tab vốn có, ✗ ra `--risk`, nhãn X và lỗi ra `--warn`, tóm tắt stream + "viết lúc", trạng thái thật của sandbox: 16 hỏng "Host not in allowlist" hiện đúng từng dòng). Không biến môi trường bắt buộc mới. Touches page.tsx, i18n (chỉ thêm), globals.css (chỉ thêm), gnews.ts (xuất `rssDecode`/`rssTag`/`rssShape`, tách `gnewsFetch`, thêm `gnewsTopic`), uwprobe route (thêm một endpoint), README, DEPLOY.md, .env.example; mới lib/newsfeed.ts, lib/newsbrief.ts, components/NewsPanel.tsx, api/news, api/news/brief.
- 2026-09-18 — #180 **Probe #178 trả lời: `$UVOLQ`/`$DVOLQ` QUOTE ĐƯỢC nhưng không có nến → badge NASDAQ sống + chuỗi tự lấy mẫu.** Chủ app chạy `/api/internalsprobe`: cả hai `quoted: true`, `field: lastPrice`, `assetMainType: EQUITY`, `candleCount: 0` — cùng lớp $TICKQ/$ADV/$DECL/$PCCE (#165); `$UVOL.NQ`/`UVOLQ`/`DVOLQ` vào `invalidSymbols`. **Bẫy nhỏ đo được**: `DVOL` và `DECN` trần "quote được" nhưng mang `lastMICId` — đó là CỔ PHIẾU trùng tên, không phải chỉ báo; thang `$X` đứng trước là đúng, đừng "dọn" thành mã trần. Làm: hai mã vào `SAMPLED_SYMBOLS` (cùng MỘT request quotes 15′), `StoredPoint.uvolDvolNasdaq` (tuỳ chọn — điểm cũ đọc `undefined`, bộ lọc `typeof` sẵn có xử đúng), chuỗi `uvolDvolDiffQ` "NASDAQ UVOL − DVOL" (sampled, đường 0, tô theo dấu) trong chế độ app và là nguồn thứ tư của ô UVOL−DVOL bên TradingView; `nasdaqUpDown` từ quote SỐNG lúc mở trang, lấy chung request quotes của `chartableSeries()` (giờ trả cả `q`), badge "1.38:1 NASD" xanh/đỏ theo dấu, null → "— NASD" xám chứ không đoán. Sửa kèm: thẻ app trong lưới TradingView in nhãn của CHÍNH chuỗi chứ không phải nhãn ô — nếu không đổi ô NYSE sang chuỗi NASDAQ vẫn in "NYSE" lên số NASDAQ. Đo trình duyệt: hai badge đúng màu `--risk`/`--credit`, null ra xám, nút thứ tư đổi ô sang thẻ NASDAQ (mẫu 15′, đường 0), chế độ app có 11 thẻ. Touches internals.ts, InternalsCard.tsx, InternalsPanel.tsx, TradingViewInternals.tsx, i18n.
- 2026-09-18 — #179 **Ảnh nghị sĩ do chủ app cung cấp — bộ ảnh cục bộ, tra theo Bioguide ID HOẶC tên.** Chủ app gửi zip 33 ảnh chân dung Bioguide (public domain) đặt tên `NN_Ten_BIOGUIDE.jpg` kèm DANH-SACH.txt (Alan Armstrong A000383 cố ý không có ảnh). Thu về 225×275 (tỉ lệ kho unitedstates/images, cắt giữa lệch lên 0,35 cho chân dung) bằng Pillow → `public/congress/<BIOGUIDE>.jpg`, 17 MB → 365 KB, ảnh lớn nhất 13 KB; manifest `data/congress-photos.json` (id → tên). **Vì sao cần bộ cục bộ**: `politicianPhoto()` chỉ dựng URL khi `politician_id` của UW đúng dạng Bioguide, mà màn hình "Theo nghị sĩ" của chủ app vẫn toàn vòng chữ cái (#134) — id UW có thể không phải Bioguide; bộ cục bộ tra được bằng CẢ id LẪN TÊN (thứ UW chắc chắn có). `localPortrait()` trong `lib/congressphotos.ts` (thuần, import JSON) — hai mức khớp, KHÔNG mức nào đoán: tên chuẩn hoá đầy đủ (bỏ dấu, chấm phẩy, hậu tố Jr/Sr/II/III/IV) hoặc cùng TÊN ĐẦU + HỌ bỏ đệm ("James A Himes" ↔ "James Himes"); KHÔNG khớp họ đơn lẻ (Kelly = họ Mike Kelly, tên Kelly Morrison), KHÔNG biệt danh (Jim ≠ James), "Last, First" đảo thứ tự cũng không — một ảnh gắn nhầm người trông y hệt ảnh đúng, và đây là mặt người thật; khoá mơ hồ (hai người cùng tên đầu+họ) bị LOẠI khỏi bảng chứ không chọn người đầu. Route: cục bộ trước, unitedstates sau. Màn hình: khi đã có ảnh cho một số người, in TÊN những người chưa có (`cg.photoMissing`) để chủ app bổ sung — một vòng chữ cái giữa hàng ảnh thật không tự nói mình thiếu vì sao; `cg.noPhotoBioguide` không còn bảo "gửi cho Claude nối bảng tra" (đã nối) mà bảo gửi vài TÊN đang hiện để đối chiếu cách UW viết. 58 khẳng định (33 file có thật, id/tên/hậu tố/đệm/biệt danh/họ đơn/mơ hồ) + đo trình duyệt (2 ảnh 225×275 tải được từ `/congress/`, dòng thiếu ảnh ra đúng tên, cả hai chế độ Theo mã/Theo nghị sĩ). Touches api/congress/route.ts, CongressPanel.tsx, i18n; mới lib/congressphotos.ts, data/congress-photos.json, public/congress/*.jpg (33).
- 2026-09-18 — #178 **Probe thêm `$UVOLQ`/`$DVOLQ` (NASDAQ up/down volume) — chưa có tính năng, đúng luật đo trước.** Chủ app: "thêm $UVOLQ/$DVOLQ vào probe đi", sau khi #177 để badge NASDAQ ghi "chưa đo". Mỗi mã ba cách viết theo thang `$X` / `$X.NQ` / `X` như các mã đã đo; khuôn "NYSE + hậu tố Q" không chắc vì `$ADVQ`/`$DECLQ` từng KHÔNG quote được (#165). Chủ app chạy `/api/internalsprobe`, đọc `results.nasdaqUvol`/`nasdaqDvol`: `resolvedSymbol` + `intraday.candleCount` > 0 thì làm badge + chuỗi; `resolvedSymbol` null thì ghi nhận là không có ở Schwab, badge giữ "chưa đo" → đổi thành "Schwab không có". Chỉ probe route.
- 2026-09-18 — #177 **Tab Bề rộng TT theo bố cục tapchiphowall: lưới LAI app/TradingView, đường tham chiếu, tỉ lệ up/down, bảng ngành.** Chủ app gửi hai ảnh (app vs tapchiphowall) và chọn cả ba: bố cục giống, đường tham chiếu + tô vùng, nhãn tỉ lệ + bảng ngành/NASDAQ 100. **Đường tham chiếu (±600 TICK, ±300 TICKQ, 0 cho hiệu số) KHÔNG vẽ được vào iframe TradingView** — khung khác origin, app không vẽ đè và không biết thang trục bên trong (trang mẫu dùng thư viện biểu đồ chạy trong trang họ, không phải widget nhúng). Nên lưới thành LAI: mỗi ô mang danh sách nguồn `app:<series>` / `tv:<symbol>` (mở rộng cơ chế nút #174), mặc định là nguồn TỐT HƠN cho ô đó — NYSE TICK/UVOL−DVOL/VIX là thẻ app (nến 5′ Schwab + đường tham chiếu + vùng tô |v|>ngưỡng), ADV−DECL/TICKQ/Put-Call mặc định TradingView (app chỉ có mẫu 15′) nhưng có nút "App · mẫu ~15′" đổi lấy đường tham chiếu, ADDQ chỉ TradingView (không nguồn app nào). `InternalsCard.tsx` tách ra (Sparkline có `refs`/`band`, miền y MỞ RỘNG chứa đường tham chiếu — không thì phiên TICK yên ắng vẽ ±600 ra ngoài khung, "chưa tới ngưỡng" trông như "không có ngưỡng") dùng chung cả hai chế độ, tránh vòng import hai chiều. **`/api/internals` gọi MỘT lần ở panel cha, đưa xuống cả hai chế độ**; luật quote-lastPrice của #176 áp cho CẢ BỐN mã Schwab (một request quotes) + hiệu số UVOL−DVOL, route `/api/internals/vix` và `vixSeries()` bỏ. **Tỉ lệ up/down** `upDownRatio()` đúng quy ước trang mẫu ("-2.94:1" = phe bán gấp 2,94 lần; thiếu vế/vế 0 → null, không ra 0:1); NASDAQ ($UVOLQ/$DVOLQ) CHƯA đo ở Schwab nên badge ghi "NASD: chưa đo" thay vì bịa. **Bảng ngành + top 14 vốn hoá** dựng từ rổ S&P 500 qua `lib/sp500rows.ts` (BÓC từ `/api/heatmap`, cùng cache 60s — không hai đường tính); **KHÔNG có "NASDAQ 100 top 14"** vì app không có danh sách thành phần NDX, một danh sách gõ tay từ trí nhớ là danh sách sai trông y như đúng — nhãn nói đúng rổ. Bảng đặt DƯỚI lưới chứ không đè lên biểu đồ như tooltip trang mẫu. Cộng: `hide_top_toolbar=1`, nút Toàn màn hình (dùng lại CSS `.rrgfullscreen` qua alias `.panelfull`), dòng "Thị trường đã đóng cửa" từ `sessionOpenAt()` (09:30–16:00 NY, KHÁC `inMarketHours()` 8–18 của cảnh báo; ngày lễ không xét — nói ra), chỉ hiện khi ĐÃ đo được giờ. **Một lỗi chỉ ảnh chụp mới thấy**: hàng nút để làm phần tử lưới riêng (Fragment) → lưới coi là ô, kéo cao 300px, 8 ô thành 15; bọc thẻ + nút vào một `.tvslot`. `minmax` 360→280 vì đo được thân panel ở 1280 chỉ ~1200px, 300 vẫn ra ba cột. 23 khẳng định thuần (tỉ lệ, bảng ngành trọng số vốn hoá, top caps, giờ phiên EDT/EST/cuối tuần) + đo trình duyệt 2 theme × 1280/400 (5 iframe + 3 thẻ app, 4 cột ở 1280, 3 đường tham chiếu + 2 vùng tô đúng `--warn`, badge đúng `--risk`, dòng đóng cửa đúng `--warn`, đổi nguồn + nhớ sau tải lại, toàn màn hình fixed z40, chế độ app vẫn 10 thẻ có đường, 0 tràn). Touches internals.ts, internals-pure.ts, InternalsPanel.tsx, TradingViewInternals.tsx, heatmap route (dùng lib), i18n, globals.css; mới lib/sp500rows.ts, components/InternalsCard.tsx; xoá api/internals/vix.
- 2026-09-18 — #176 **Thẻ VIX Schwab "chưa khớp" thanh ticker — vì hai chỗ đọc hai TRƯỜNG khác nhau của cùng một nguồn.** Chủ app: "chưa khớp". Thanh ticker (`/api/tape`) in `/quotes` → `lastPrice`; thẻ VIX (#175) in giá ĐÓNG của nến 5 phút cuối từ `/pricehistory` — trong phiên nến cuối cũ tới 5 phút, sau giờ giá đóng nến cuối lệch vài xu so với lần in cuối của chỉ số. Cùng Schwab, cùng `$VIX`, vẫn ra hai số. Luật: một màn hình, một con số cho một thứ → `vixSeries()` gọi thêm `quotes(['$VIX'])` song song, `current` đọc đúng `lastPrice` như thanh ticker, `asOf` lấy `quoteTime`/`tradeTime`; nến chỉ vẽ ĐƯỜNG. Quote hỏng (không phải hết phiên) thì rơi về giá đóng nến và NÓI RA qua `currentSource: 'candle'` — dòng meta in "giá đóng nến 5 phút cuối (quote không trả về)" thay vì "giá cuối Schwab (cùng nguồn thanh ticker)", vì hai số lệch vài xu mà thẻ không nói thì lại là "chưa khớp". Đo trong trình duyệt cả hai trạng thái ra đúng dòng meta. Touches internals.ts, TradingViewInternals.tsx, i18n (chỉ thêm).
- 2026-09-18 — #175 **`CAPITALCOM:VIX` vẽ được — và vẽ SAI CÔNG CỤ: ô VIX của khung TradingView giờ là thẻ Schwab.** Chủ app: "CAPITALCOM:VIX ra VIX rồi, ba ô hiệu số xem được 5m, nhưng VIX tôi coi là 14.82 mà trong app là 18?". Đúng: CAPITALCOM là CFD của nhà môi giới, định giá theo HỢP ĐỒNG TƯƠNG LAI VIX (cao hơn chỉ số tiền mặt khi contango), không phải chỉ số CBOE tính từ quyền chọn SPX — cùng chữ "VIX", hai công cụ, lệch 3 điểm trên cùng màn hình, và lần này con số sai còn MANG NHÃN ĐÚNG. Widget nhúng không có cách nào vẽ chỉ số tiền mặt (CBOE bị giữ cho trang chính, #174), còn Schwab có đúng `$VIX` kèm nến 5 phút (#165) — nên ô VIX trong lưới TradingView thành thẻ của app: `vixSeries()` (bóc `fetchChartable()`/`toSeries()` ra dùng chung với `chartableSeries()`, không chép), route `/api/internals/vix` MỘT request Schwab (không kéo cả bốn mã khi mở khung TradingView), 401 thật khi hết phiên. Cố ý KHÔNG đặt CFD cạnh chỉ số thật với cùng nhãn — bỏ hẳn ứng viên VIX khỏi hàng nút; chú thích `int.vixWhy` ghi cả con số đo được (18 vs 14,82) để người đọc hiểu vì sao ô này khác bảy ô kia. `Sparkline` thêm bản `tall` (viewBox kéo giãn + `vector-effect: non-scaling-stroke`, nếu không nét 260×56 phóng lên 220px thành nét 6px méo). Bốn trạng thái không trạng thái nào trống: tải / hết phiên (câu chỉ cách sửa: kết nối lại) / lỗi khác kèm chữ thật / rỗng. Đo thật trong trình duyệt (2 theme × 1280/400, `/api/internals/vix` giả lập cả bốn trạng thái): 8 ô, ô thứ 7 là VIX Schwab không iframe (7 iframe còn lại), giá trị 14.82, svg 220px có polyline, cả ba câu cảnh báo ra đúng `--warn` ở hai theme, không lỗi runtime, không tràn 400px. Ba ô hiệu số `USI:VOLD`/`USI:ADD`/`USI:ADDQ` XÁC NHẬN xem được 5m. Touches internals.ts, InternalsPanel.tsx (export Sparkline + `tall`), TradingViewInternals.tsx, i18n (chỉ thêm); mới api/internals/vix.
- 2026-09-18 — #174 **`CBOE:VIX` cũng hỏng, kiểu thứ HAI — nên thôi đoán, đưa nút đổi mã lên màn hình.** Chủ app gửi ảnh: widget NHẬN RA `CBOE:VIX` (tiêu đề in "CBOE:VIX · 5") rồi bật hộp "Mã giao dịch này chỉ có trên TradingView" — dữ liệu CBOE bị giữ cho trang chính, widget nhúng không được vẽ. Cộng thêm: "vold không coi được khung 1m hay 5m" — biểu thức trừ `USI:UVOL-USI:DVOL` vẽ được nhưng KHÔNG có nến trong ngày trong widget miễn phí, mà trong ngày là toàn bộ lý do ô đó tồn tại. Tức ba lần đo là ba cách hỏng khác nhau (Apple / "chỉ có trên TradingView" / không khung phút), không cái nào là "invalid symbol", và mỗi lần đoán tốn một deploy + một ảnh. **Sửa bằng cấu trúc**: mỗi ô mang DANH SÁCH mã ứng viên + hàng nút chọn-một (dùng lại CSS `.chiprow`, cố ý KHÔNG dùng component `ChipRow` vì đó là chọn-nhiều — hai hàng nút giống nhau mà hành xử khác là bẫy ChipRow được tách ra để tránh); lựa chọn nhớ RIÊNG từng ô qua `remember()` (#110), chỉ nhận giá trị còn trong danh sách ứng viên (một mã đã bị gỡ vì đo được là hỏng không được sống dậy từ bộ nhớ cũ). `key={symbol}` trên iframe để đổi mã là dựng iframe MỚI — chỉ đổi `src` thì widget giữ hộp thoại của mã trước. Ứng viên hiệu số ưu tiên mã ĐƠN của TradingView (`USI:VOLD`/`USI:ADD`/`USI:ADDQ`, cùng họ với `USI:PCCE` đã đo chạy tốt ở 5m), biểu thức trừ làm đường lùi; VIX: `TVC:VIX` và `CBOE:VIX` bị loại, còn `CAPITALCOM:VIX`/`FOREXCOM:VIX`/`SP:VIX`/`VIX` chưa đo — đưa hết lên nút. `s.tradingview.com` vẫn 403 CONNECT từ sandbox nên không mã nào xác nhận được từ đây; phép đo giờ diễn ra ở đúng chỗ đo được — trình duyệt chủ app — và không tốn deploy. Đo thật trong trình duyệt (2 theme × 1280/400, tradingview.com bị chặn giả lập): 8 ô, số nút đúng từng ô (2/2/2/0/0/0/4/0), bấm nút đổi đúng `src` iframe và dòng mã in dưới ô, tải lại trang vẫn nhớ, nút sáng đúng `--stamp` ở cả hai theme, dòng cảnh báo đúng `--warn`, không tràn khung nhìn ở 400px. Touches TradingViewInternals.tsx, i18n (`int.tvFallback` viết lại, thêm `int.tvPick`).
- 2026-09-18 — #173 **Ô VIX trong khung TradingView hiện APPLE — và lời hứa "mã sai thì hỏng to" trong #168 là SAI.** Chủ app: "Vix sao lại ra apple, vix trong schwab có mà?". VIX của Schwab (chế độ "Số liệu app") vẫn đúng; ô hỏng là ô nhúng TradingView với `TVC:VIX`. Đo được từ chính màn hình chủ app: widget nhúng KHÔNG in "invalid symbol" như chú thích cũ khẳng định, nó LẶNG LẼ rơi về mã mặc định NASDAQ:AAPL và vẽ một biểu đồ hoàn chỉnh đúng theme — tức đúng cái bẫy "đoán sai ra thứ sai trông y như thứ đúng" mà #168 tưởng đã né. Đổi sang `CBOE:VIX` (vẫn là phỏng đoán, `s.tradingview.com` bị chặn 403 CONNECT từ sandbox), sửa hai chú thích sai thành phép đo thật, và thêm `int.tvFallback` nói thẳng với người dùng: ô hiện CỔ PHIẾU thay vì chỉ báo nghĩa là chuỗi mã in dưới ô đó sai — dòng mã in dưới ô giờ là dấu hiệu DUY NHẤT vì iframe khác origin không cho app tự so. Chỉ typecheck + build; cần chủ app xác nhận ô VIX hiện VIX. Touches TradingViewInternals.tsx, i18n (chỉ thêm).
- 2026-09-19 — #162 **Tầng cảnh báo X BẬT THẬT — probe đo xong, cả ba câu quyết định đều trả lời CÓ.** Chủ app tự lấy token rồi chạy `/api/xprobe` ở production, dán JSON về. Đo được: cashtag `$AAPL OR $TSLA OR $NVDA` ra 10 bài, **cả 10 đều mang `entities.cashtags` do CHÍNH X gắn (10/10)** — tìm thẳng theo mã là đường đúng, không cần đường lùi "bám danh sách tài khoản". `since_id` được TÔN TRỌNG (hỏi lại → đúng 0 bài). Trần câu truy vấn ĐO được là **512 ký tự** — đúng con số đã đặt sẵn từ #159 (chưa đo lúc đó, giờ khớp). Hạn mức `project_cap` 3.000.000, đang dùng 0. **Kiến trúc: MỘT câu truy vấn cho NHIỀU mã, không phải một request/mã** — khác hẳn tầng báo chí (Yahoo bắt hỏi TỪNG MÃ); X cho gộp `$A OR $B OR $C` trong một request, nên `cashtagBatches()` (mới, trong xnews.ts) nhét càng nhiều mã càng tốt vào mỗi câu ≤512 ký tự, cả watchlist chỉ tốn vài LÔ. Vì vậy **không cần giãn nhịp theo tick như tầng báo chí** — Yahoo tốn 1 request/mã nên phải giãn còn ~60 phút, X đã rẻ sẵn nhờ gộp lô nên chạy CHUNG NHỊP 15 phút với 8-K, đúng cũng là lý do X đáng làm: ưu thế duy nhất của nó là NHANH hơn báo chí. **`since_id` là một con số TOÀN CỤC, không theo từng lô** — ID của X tăng dần theo thời gian trên TOÀN NỀN TẢNG (snowflake id), nên lưu since_id theo từng lô sẽ vỡ ngay khi watchlist đổi kích thước làm mã rơi vào lô khác giữa hai lượt chạy; một con số dùng chung cho mọi lô mới đúng. **Cửa sổ 90 phút (`X_FRESH_MS`) vẫn chặn LƯỢT ĐẦU TIÊN** dù chưa có since_id — không có nó thì X trả bài 7 ngày gần nhất cho MỌI mã theo dõi, có thể là hàng trăm bài toàn chuyện cũ; mất file since_id (redeploy) chỉ khiến lượt kế tiếp bị coi là lượt đầu, AN TOÀN vì cửa sổ vẫn chặn — đúng lý do file lưu ở `.cache/`, không cần `/var/data`. **DÙNG LẠI bảng từ khoá của tầng báo chí (`pressSeverity()`), không viết bảng thứ hai** — bảng đó đã đo và sửa ba lỗi im lặng ở #157 (chia động từ, rụng `e` câm, từ đệm); viết bảng riêng cho X là lặp lại đúng ba lỗi đó từ đầu, và bài trên X ít trang trọng hơn báo chí nhưng sự kiện KHẨN vẫn dùng đúng những từ đó. **Vẫn là bài đăng chưa kiểm chứng — yếu hơn cả tầng báo chí**: 8-K là công ty tự khai bắt buộc, báo chí có biên tập, một bài trên X là người dùng bất kỳ gõ không ai kiểm trước — nên mang nhãn `[X]` và thân nói thẳng điều đó. Nối vào `collectEventAlerts()` như nguồn thứ TƯ qua `allSettled`, cùng khuôn SEC/giá/báo chí: một tầng hỏng không được kéo mất tầng khác — test ghim cả hai chiều (X chết → 8-K vẫn sống; SEC chết → X vẫn sống). `report.xConfigured` tách riêng khỏi "đã hỏi và không có gì", đúng luật "chưa biết không được trông giống không có gì" — X tự tắt như UW/Telegram/web push khi chưa đặt `X_BEARER_TOKEN`. 64 khẳng định độc lập (`cashtagBatches` phủ hết không bỏ mã nào, cửa sổ tươi/mã trần không khớp/trần mỗi mã/trần mỗi lượt/khoá ổn định, `since_id` đi vòng qua file thật, một lô hỏng không xoá lô khác, token không bao giờ lộ ra lỗi, bốn nguồn hỏng độc lập cả hai chiều) + typecheck + build. Không biến môi trường bắt buộc mới: `X_BEARER_TOKEN` tự tắt cả tầng khi chưa đặt, `X_SINCE_PATH` tuỳ chọn. Touches liveevents.ts, xnews.ts (thêm `cashtagBatches`), AlertSettings.tsx, i18n (chỉ thêm), README, DEPLOY.md, .env.example; mới lib/xalerts.ts.
- 2026-09-18 — #161 **Ảnh chụp của chủ app lật mô hình giá X mà #159 vừa ghi — docs, không đụng code chạy.** Chủ app xin link mua X API, tôi đưa link kèm câu "đây là tôi NHỚ chứ không đo được" (cả bốn host X đều bị chặn 403 CONNECT từ sandbox), chủ app mở rồi gửi ảnh về. **Và trí nhớ của tôi sai ở đúng chỗ quan trọng nhất**: trang đó giờ bán **X API — Pay-per-use** (tín dụng, KHÔNG cam kết, trả đúng phần đã dùng) và **Enterprise**, chứ không phải mấy bậc tính theo THÁNG mà #159 đã ghi vào ba file. **Đây là tin tốt và nó đổi hẳn cách quyết định**: mô hình tháng bắt phải trả lời "có đáng tiền hằng tháng không" TRƯỚC khi đo được gì; trả-theo-lượng-dùng thì nạp một ít tín dụng, chạy probe, đọc chi phí thật rồi mới mở rộng — rủi ro lớn nhất của cả việc này biến mất, và nó cũng đúng luật repo (đo trước, code sau) ở tầng tiền bạc chứ không chỉ tầng dữ liệu. **Một con số trên trang đó rất dễ đọc nhầm và đọc nhầm là tốn tiền**: "$0.001 mỗi tài nguyên" là giá **Owned Reads** — đọc dữ liệu của CHÍNH MÌNH (bài mình đăng, bookmark, follower, like) — và chính trang đó gọi đó là giá GIẢM; thứ tính năng này cần là đọc bài NGƯỜI KHÁC nói về mã mình nắm, một mức giá khác và cao hơn. Đã ghi cảnh báo đó vào cả DEPLOY.md lẫn README. **`since_id` từ "quan trọng" thành QUAN TRỌNG HƠN, chứ không nhẹ đi**: một hạn mức tháng ít ra còn TỰ DỪNG khi cạn; trả-theo-lượng-dùng mà đọc lại cùng đống bài cũ là tiền chảy ra liên tục, không trần nào chặn. **Bước `usage` của probe được nói thật về chính nó**: nó hỏi `/2/usage/tweets`, endpoint của mô hình CŨ, nên với gói mới có thể trả 404/403 — và đó KHÔNG phải lỗi, chính lời từ chối là phát hiện (số dư phải đọc chỗ khác); `step()` vốn đã giữ nguyên trạng thái thật nên không phải sửa code, chỉ phải thôi hứa sai trong tài liệu. **Luật "không chép con số giá vào runbook" nay có biên lai**: #159 cố ý không ghi giá và đúng một ngày sau thì X đổi hẳn MÔ HÌNH, chứ không chỉ đổi con số — một giá nhớ nhầm nằm trong tài liệu triển khai trông y hệt một giá đã kiểm. Câu QUYẾT ĐỊNH vẫn nguyên và vẫn chưa đo được: toán tử `$AAPL` (cashtag) có dùng được ở gói này không. Chỉ docs + chú thích; `npx tsc --noEmit` + build; không đổi một dòng hành vi nào. Touches DEPLOY.md, README.md, CLAUDE.md, .env.example, xnews.ts (chú thích), xprobe route (chú thích).
- 2026-09-18 — #159 **Probe X trước khi mua X: CHƯA có tính năng, và đó là chủ ý.** Chủ app: "Tôi muốn tin tức cảnh báo từ x cho những stock tôi đang nắm giữ". **Đây đúng là chỗ X đáng tiền, và #155 đã nói trước như vậy**: ưu thế duy nhất của X là nhanh hơn báo chí vài chục phút — thứ không đổi được quyết định mua-và-giữ (nên #155 từ chối X cho tab Đầu tư dài hạn) nhưng đổi được quyết định trên một vị thế đang mở. **X là host CÓ KEY nên luật repo là đo ở production trước**, đúng khuôn #127 (tastytrade): đo hôm nay thì `api.x.com`, `api.twitter.com`, `developer.x.com`, `docs.x.com` đều bị từ chối 403 ở CONNECT, nên KHÔNG một chữ nào về X xác nhận được từ sandbox — và viết code theo tài liệu nhớ được đã sai ba lần ở repo này (`congress-trader` mặc định `name`, `gex-levels` toàn chuỗi, cách gắn header của tastytrade). **Bốn câu probe phải trả lời, và câu ĐẦU là kiến trúc chứ không phải chi tiết**: (1) toán tử `$AAPL` có dùng được ở gói của chủ app không — có thì tìm thẳng theo mã, KHÔNG thì phải bám DANH SÁCH TÀI KHOẢN (`from:`) rồi lọc mã trong app, tức một tính năng khác cần chủ app tự chọn danh sách; nên CẢ HAI kiểu câu truy vấn đều được viết sẵn và probe thử cả hai, và một cái 403 ở đây KHÔNG phải lỗi của probe mà CHÍNH LÀ câu trả lời. (2) hạn mức THÁNG còn bao nhiêu — X tính theo SỐ BÀI ĐỌC mỗi tháng chứ không phải số request, nên đó mới là con số quyết định rẻ hay đắt. (3) `since_id` có được tôn trọng không — đây là CƠ CHẾ giữ chi phí xuống: hỏi lại mà không có bài mới phải ra 0 bài; bị bỏ qua thì mỗi lượt đọc lại cùng đống bài cũ và hạn mức tháng bốc hơi trong vài ngày. (4) trần độ dài câu truy vấn — ĐO bằng cách gửi hẳn một câu dài quá mức rồi đọc lời từ chối của chính X, không đoán con số. **An toàn: CHỈ token app-only, không bao giờ token người dùng** — app-only chỉ đọc và KHÔNG ĐĂNG ĐƯỢC BÀI, token người dùng thì đăng được dưới tên chủ app, mà token nằm trong bảng env của Render: rò cái đầu là mất vài dòng tin vốn đã công khai, rò cái sau là người lạ đăng bài dưới tên chủ app — đúng lập luận least-privilege đã ghi cho scope `read` của tastytrade. `/api/xprobe` nằm trong OWNER_ONLY vì mỗi lượt bấm ĂN VÀO hạn mức tháng chủ app trả tiền, và một test ghim rằng câu trả lời KHÔNG BAO GIỜ chứa token. **Ba cái bẫy xử trước, mỗi cái đã trả giá một lần ở đây**: 401 kèm JSON (giấy tờ bị từ chối) tách hẳn khỏi 401 kèm HTML (chặn ở rìa, request chưa từng tới API) — đoán nhầm chỗ này từng tốn cả buổi (#130); một cái 200 VẪN có thể mang `errors` từng phần, đọc `data` rồi bỏ qua chúng là biến "một nửa bị từ chối" thành "không có gì"; và `symbolsIn()` KHÔNG BAO GIỜ khớp mã trần, chỉ khớp `$CASHTAG` hoặc TÊN công ty — ALL/ON/IT/NOW/KEY vừa là mã vừa là từ thông dụng, mà trên X văn viết là văn nói nên "it is all on now" sẽ báo ba mã (test ghim cả bản viết HOA). Header hạn mức thiếu đọc thành `null` chứ không `0`: "không biết còn bao nhiêu" và "đã hết sạch" cần hai hành động ngược nhau. **Cố ý KHÔNG ghi con số giá vào DEPLOY.md**: giá và danh sách toán tử của X đổi luôn, mà một con số nhớ nhầm trong tài liệu triển khai trông y hệt một con số đã kiểm — runbook chỉ nói phải tìm đúng HAI dòng nào trên trang giá của X trước khi trả tiền (`recent search` có trong gói không, và toán tử cashtag có không). 65 khẳng định độc lập + typecheck + build. Không đụng một đường cảnh báo nào; không có `X_BEARER_TOKEN` thì mọi thứ tự tắt như UW/Telegram/web push. Touches users.ts (một dòng OWNER_ONLY), .env.example, DEPLOY.md, README; mới lib/xnews.ts, api/xprobe.
- 2026-09-18 — #157 **Tiêu đề báo chí thành tầng cảnh báo thứ BA, và cái 503 của Google giờ tự phân loại.** Chủ app: "thêm tiêu đề báo chí vô đi, va Google new chưa work". **Tầng riêng chứ không trộn vào 8-K, và lý do là BẰNG CHỨNG**: 8-K là chính công ty bị luật bắt buộc khai, tiêu đề báo là bên thứ ba viết về công ty — nhanh hơn (phóng viên không phải chờ hết hạn nộp hồ sơ) nhưng yếu hơn hẳn, có thể là tin đồn hoặc bài suy diễn; nên mỗi cảnh báo mang nhãn `[Báo chí]` ngay đầu tiêu đề và thân nói thẳng đây không phải công ty tự khai. **Mặc định của tin tức là ỒN nên ba cổng, và chúng mới là tính năng**: (1) chỉ bài riêng MỘT mã — Yahoo tự gắn `relatedTickers` nên đây là số ĐO ĐƯỢC, bài gắn nhiều mã gần như luôn là bản tin thị trường; cố ý KHÔNG nới cổng này cho tin nặng, vì chuyện thật sự nghiêm trọng thì tầng 8-K bắt được, và hai tầng che cho nhau chính là lý do có hai tầng. (2) danh sách từ khoá CHO PHÉP, cùng khuôn `MATERIAL_ITEMS`; bộ `urgent` được DẪN RA từ chính bốn mục 8-K khẩn chứ không tự nghĩ (phá sản, khai lại báo cáo tài chính, an ninh mạng, huỷ niêm yết) cộng ngừng giao dịch; không khớp thì ĐẾM chứ không gửi. Cố ý vắng mặt: `plunge`/`soar` (tầng giá đã báo rồi — cho vào là rung điện thoại hai lần cho cùng một chuyện) và `upgrade`/`downgrade` (nhà phân tích đổi khuyến nghị gần như mỗi ngày). (3) trần 5 cảnh báo mỗi lượt, mỗi mã nhiều nhất một. **CHỈ Yahoo, và hai nguồn kia bị loại vì hai lý do khác nhau**: hồ sơ SEC thì tầng 8-K đã đọc bằng MỘT feed chung, còn `secFilingNews()` hỏi TỪNG MÃ và KHÔNG cache; Google News thì **không gắn mã cho bài** nên cổng 1 không áp được — một tiêu đề khớp từ khoá mà không ai xác nhận nó nói về công ty NÀY là một thông báo có thể báo nhầm công ty. **Chạy bất kể giờ** (tin quan trọng nhất ra sau khi sàn đóng) nhưng **giãn còn 1 trong 4 tick (~60 phút)** vì Yahoo tốn 1 request MỖI MÃ — đúng hình dạng đã đốt sạch hạn mức UW của dark pool; **cửa sổ 90 phút khiến nhịp giãn đó KHÔNG mất bài nào**. `pressRan` tách "lượt này chưa hỏi" khỏi "đã hỏi và không có gì" — gộp lại là để mấy con số 0 nói dối. **Ba lỗi THẬT do test bắt, cả ba đều nằm trong bộ so khớp từ khoá và cả ba đều im lặng**: `recall` không khớp "recalls" (tiêu đề tiếng Anh gần như luôn chia động từ, tức cổng lọc bỏ sót phần lớn tiêu đề thật); `probe` không khớp "probing" (rụng `e` câm); `cut dividend` không khớp "cuts ITS dividend" (tiêu đề thật hay chèn từ đệm). Luật chèn cố ý giữ CHẶT — nhiều nhất hai từ ≤4 chữ cái — nên "cut costs to fund dividend" và "new products ceo says" vẫn không khớp; chỗ chặt quá làm mất một tiêu đề thật ("FDA delays approval", từ chèn 6 chữ) thì sửa bằng một TỪ KHOÁ TƯỜNG MINH chứ không nới luật: nới một lần cho một tiêu đề là biến danh sách có chủ đích thành lưới bắt bừa, mà một cảnh báo sai trông y hệt cảnh báo đúng. **Google 503 giờ được ĐỌC HỘ**: #153 đã cho lỗi mang theo body nhưng vẫn bắt người đọc tự kết luận; `classifyGnewsBody()` tự phân loại vì trang chặn của Google tự xưng tên ("unusual traffic from your computer network") — đo ra `blocked` thì nghỉ hỏi 6 tiếng và nói thẳng đó là quyết định của APP chứ không phải câu trả lời của Google (một dòng lỗi lặp vô hạn là một dòng lỗi bị bỏ qua), 6 tiếng chứ không vĩnh viễn để app tự hồi phục nếu hoá ra Google chỉ chặn theo nhịp; không khớp chữ nào thì vẫn `unavailable` và vẫn thử lại — **không đoán**. Thứ tự trường: trạng thái → kết luận → trích body, vì chuỗi bị cắt ở 200 ký tự (#102). **Cố ý CHƯA thêm nguồn gom tin thay thế**: đo lại hôm nay thì `news.google.com`, `query1.finance.yahoo.com`, `feeds.finance.yahoo.com` và `www.bing.com` đều bị proxy từ chối 403 ở CONNECT — kể cả Yahoo, nguồn ĐANG CHẠY THẬT ở production; nên chồng một nguồn mù nữa lên một nguyên nhân chưa đo chính là thứ repo này liên tục bị bỏng, và làm thế ngay trong PR sửa phép chẩn đoán thì càng lạ. 85 khẳng định độc lập + typecheck + build. Không biến môi trường mới, không bước deploy. Touches liveevents.ts, alert-runner.ts, news.ts (chỉ xuất thêm `yahooNews`), gnews.ts, AlertSettings.tsx, i18n (chỉ thêm), README; mới lib/pressalerts.ts.
- 2026-09-18 — #155 **Cảnh báo thời gian thực: có chuyện gì đang xảy ra với mã đang nắm.** Chủ app hỏi trước "lấy tin từ X thì làm sao" — tôi đo được cả bốn host của X đều bị chặn từ sandbox, nói thẳng là **với tab Đầu tư dài hạn thì X không đáng tiền** (ưu thế của nó là nhanh hơn báo chí vài chục phút, mà tiền mua-và-giữ không đổi quyết định vì 30 phút), và chỉ ra chỗ X *thật sự* đáng tiền là một tính năng KHÁC mà app chưa có: cảnh báo thời gian thực cho vị thế. Chủ app chọn đúng cái đó. **Và hoá ra không cần X**: mọi cảnh báo cũ đều tính từ giá/greek/ngày tháng, không cái nào đọc được sự kiện doanh nghiệp — còn **8-K là chính công ty bị luật bắt buộc khai sự kiện trọng yếu, tức NGUỒN GỐC chứ không phải bài viết về nguồn gốc**, miễn phí và không cần key. **ĐO chứ không nhớ**: `browse-edgar?action=getcurrent&type=8-K&output=atom` trả 8-K mới nhất của TOÀN THỊ TRƯỜNG trong MỘT request (đúng khuôn "một feed chung, lọc trong app" của tab Quốc hội, rẻ hơn hẳn hỏi từng mã vì `recentFilings` KHÔNG cache) — `count=100` ra 100 dòng/72 KB ổn định, `count=400` vẫn 100 nên 100 là TRẦN, 100 dòng phủ **17h30m** còn 20 dòng mới nhất phủ 1h09m, CIK bóc được 100/100, mã mục có mặt 100/100. Feed này cho **hai thứ `filings.recent` KHÔNG có và cả hai load-bearing**: dấu thời gian tới PHÚT (kia chỉ có ngày — không có phút thì không làm được cảnh báo thời gian thực) và TÊN MỤC do chính SEC viết (nên bảng `EIGHT_K_ITEMS` của ta không thể cũ đi). **Chạy parser trên feed THẬT lòi ra ba lỗi, một cái nghiêm trọng**: SEC escape `<summary>` thành HTML và ngăn các mục bằng `&lt;br&gt;`, giải mã xong thì chúng thành THẺ THẬT nằm giữa văn bản nên regex chỉ bóc được mục CUỐI CÙNG — đo được 100 dòng ra đúng 100 mã mục, tức MỌI hồ sơ nhiều mục đều bị cắt; hệ quả là một 8-K `2.02,9.01` (công bố kết quả kinh doanh) bóc thành mỗi `9.01` → không trọng yếu → **KHÔNG BÁO**, tức cảnh báo giá trị nhất bị giết lặng lẽ. Gỡ thẻ SAU khi giải mã: 225 mã mục trên cùng 100 dòng, 75 hồ sơ nhiều mục, hồ sơ trọng yếu 9→48. Cùng lỗi đó giấu số hồ sơ sau `</b>` (0/100 → 100/100) và để CIK dính trong tên công ty. **Cửa sổ 90 phút KHÔNG phải để tiết kiệm — nó chặn một lỗi báo-lại có thật**: chống lặp khoá theo NGÀY GIAO DỊCH và `prune()` xoá khoá ngày cũ, nên một 8-K nộp tối thứ Sáu sẽ thành "chưa gửi" khi sang ngày mới và báo lại; chỉ hồ sơ trong 90 phút mới được báo thì điều đó bất khả. **Cổng giờ giao dịch đổi từ "chặn cả lượt chạy" thành "quyết định nguồn nào chạy"**: cảnh báo danh mục giữ NGUYÊN hành vi cũ, cảnh báo 8-K chạy bất kể giờ vì **8-K phần lớn nộp SAU khi sàn đóng** — ba chỗ khác trong repo (Form 4, lịch earnings, Quốc hội) đã đứng ngoài `runOnce()` vì đúng lý do này. Hai nửa **hỏng độc lập** qua `allSettled`: phiên Schwab hết hạn không còn nuốt mất cảnh báo SEC, và ngược lại (trước đây một cú ném từ `collectAlerts()` giết cả lượt). **Yên tĩnh có chủ đích**, theo đúng luật sẵn có của `alerts.ts` ("một hộp thư kêu suốt là một hộp thư bị bỏ qua"): danh sách CHO PHÉP chứ không loại trừ, bốn mục khẩn (1.03 phá sản, **4.02 báo cáo tài chính cũ không còn đáng tin**, 1.05 an ninh mạng, 3.01 huỷ niêm yết); mục thủ tục (5.07, 9.01, 7.01, 8.01) bị ĐẾM chứ không gửi, mã lạ không bao giờ báo theo phỏng đoán nhưng hiện thành một CON SỐ trên màn hình. Giá chạy ≥7% (≥12% khẩn), hai bậc khoá RIÊNG nên rớt 7% rồi rớt tiếp thành 14% thì cả hai đều tới được điện thoại. Hai câu chữ đã thành SAI được sửa (`al.closed` và README đều nói "ngoài giờ không kiểm tra") — bẫy #136. 66 khẳng định trong hai script + chạy parser trên feed EDGAR thật. Không biến môi trường mới, không bước deploy. Touches alert-runner.ts, AlertSettings.tsx, i18n (chỉ thêm), README; mới lib/liveevents.ts.
- 2026-09-18 — #153 **Phép đo production đầu tiên của #148/#149: xác nhận ba thứ, và CHÍNH CLAUDE bắt được một lỗi thật trong code của tôi.** Chủ app bấm nút ở production rồi dán câu trả lời về. **Xác nhận chạy đúng**: (1) câu trả lời RA TIẾNG VIỆT — neo ngôn ngữ #148 hiệu quả; (2) mã mục 8-K được giải mã và dùng thật ("Item 8.01 sự kiện khác", "Item 5.02 departure or appointment of directors"); (3) hỏng-độc-lập chạy đúng như thiết kế — Claude nói thẳng "Google News trả về lỗi 503 nên phần tin báo chí bị thiếu, ở đây tôi bị mù một phần" thay vì đọc một nguồn chết thành "không có tin gì xấu". **Lỗi Claude bắt được, và nó ĐÚNG**: nó viết "nhãn pha loãng này do công cụ tự suy ra, không được kiểm chứng; các bản 424B thường cũng được dùng cho phát hành nợ." Code cũ khẳng định `a share offering has been priced (dilution)` cho MỌI 424B. **ĐO trên `data.sec.gov`**: Bank of America 10.626/11.416 dòng là 424B (**93%**), Morgan Stanley 16.716/19.909 (**84%**), NVIDIA đúng 4/1.001 (0,4%). Phiếu của Morgan Stanley đánh số tới **"PRICING SUPPLEMENT NO. 18,867"** — chương trình phát hành TRÁI PHIẾU trung hạn; nhãn cũ gọi từng cái trong số đó là pha loãng cổ đông, tức một lời khẳng định SAI về cấu trúc vốn của công ty thật, ở quy mô hàng chục nghìn hồ sơ. Giờ nói đúng thứ biết được và nói thẳng thứ không biết: bảng kê hồ sơ KHÔNG cho biết cổ phiếu hay trái phiếu. **Lỗi thứ hai, cùng lúc đo ra, và đúng cái bẫy repo đã tránh được một lần**: 424B chiếm 84-93% bảng kê của một ngân hàng, trong khi Form 4 bị loại khỏi nguồn tin này vì nhấn chìm mọi thứ ở 591/1001 (59%) — 424B TỆ HƠN mà vẫn được thả vào, nên với mọi mã ngân hàng cả 4 chỗ đều là phiếu chào giá và MỌI 8-K thật bị đẩy ra. Chặn ở **1 bản cáo bạch**; test dựng lại đúng tỷ lệ BAC (200 phiếu + 3 cái 8-K) và cả 3 cái 8-K giờ đều lọt, trước là 0. **`primaryDocDescription` load-bearing ở đây**: #148 đo được nó VÔ DỤNG với 8-K (chỉ chép lại "8-K") nhưng với 424B nó mang "PRICING SUPPLEMENT"/"PRODUCT SUPPLEMENT" — chữ ký chương trình trái phiếu; cùng một trường, vô dụng ở loại này và quyết định ở loại kia. **Google 503 — bộ đo của tôi thiếu đúng thứ cần biết**: `if (!r.ok) throw` NÉM TRƯỚC KHI ĐỌC BODY, nên phần "in ra thứ thật sự nhận được" của #149 không bao giờ chạy ở nhánh này. Một cái 503 của Google có HAI nghĩa dẫn tới hai cách sửa NGƯỢC nhau (sập tạm → thử lại được; chặn dải IP trung tâm dữ liệu → thử lại vô ích vĩnh viễn) và CHỈ BODY nói ra được, vì trang chặn viết thẳng "unusual traffic from your computer network". Giờ body được đọc và cắt gọn vào lỗi, trạng thái đứng TRƯỚC để cú cắt 200 ký tự không ăn mất nó (#102). **Cố ý CHƯA thêm retry** — chồng một cách chữa đoán mò lên một nguyên nhân chưa đo chính là thứ repo này liên tục bị bỏng. Vết nhỏ được test lôi ra: mục 9.01 có nghĩa rõ ràng và `BOILERPLATE` đã gọi đúng tên nó, nhưng đứng một mình thì in "app chưa biết nghĩa" — app nói dối về chính bảng tra của nó; đã thêm vào bảng, vẫn bị bỏ khi có mục khác. 42 khẳng định trong ba script. Touches sec.ts (chỉ thêm `primaryDocDescription`), secnews.ts, gnews.ts.
- 2026-09-18 — #151 **Nút "Tại sao rớt?" giờ có thêm chỉ số kỹ thuật/IV của tab Analyze.** Chủ app hỏi trước "longterm hỏi claude có tự search giống analysis không" (đáp: KHÔNG, cả hai đều không có `tools`, chỉ đọc dữ kiện code đã lấy sẵn), rồi đặt hàng thẳng: "lấy thêm thông tin bên tab analysis nữa". Tab Đầu tư dài hạn tự nó chỉ tính SMA200 + vùng hỗ trợ, không có RSI/MACD/Bollinger/ATR/biến động thực tế/ẩn ý - toàn bộ mảng đó nằm ở route Analyze. **Bóc phần tính đó ra `lib/technical.ts` (`technicalSnapshot()`), dùng CHUNG cho cả `/api/analyze` lẫn `/api/longterm/why`**, đúng bài học #96/#99/#147 lặp lại lần thứ tư: hai đường tính song song sẽ trôi lệch, và ở đây trôi lệch đặc biệt lộ liễu - người dùng mở CẢ HAI tab cho cùng một mã sẽ thấy hai con số RSI khác nhau trả lời cùng một câu hỏi trong cùng một phiên. `/api/analyze/route.ts` giờ chỉ là vỏ mỏng cộng thêm earnings/tin tức/Finviz/hồ sơ FMP - hành vi giữ NGUYÊN VẸN (cùng 3 request Schwab song song, cùng hình dạng JSON, cùng cách chia 401/404/500: hai điểm `return 404` cũ giờ là `throw` trong `technicalSnapshot`, route ngoài dò tên lỗi để trả lại đúng mã cũ). `/api/longterm/why` gọi `technicalSnapshot()` SONG SONG với lấy tin qua `Promise.allSettled`, và **hỏng độc lập** - phiên Schwab hết hạn không được làm mất phần tin tức đã lấy, và ngược lại; thiếu thì nói rõ lý do thật (REAUTH_REQUIRED, không đủ lịch sử giá...), không bao giờ để trống - trống bị Claude đọc thành "không có gì đáng nói", đúng bẫy `gexError` trong airead.ts. **Cố ý KHÔNG gọi lại Finviz hay tin tức**: Long-term đã có Finviz riêng từ chính lượt quét (`row.fa`) và tin tức riêng từ `news.ts` - gọi lại chỉ tốn thêm và có thể ra một con số LỆCH với con số đã hiện ngay trên bảng bên cạnh. **Prompt dặn dùng phần kỹ thuật làm MÀU SẮC BỔ SUNG, không phải NGUYÊN NHÂN**: RSI/MACD/IV là thứ thị trường đang định giá NGAY BÂY GIỜ, không phải lý do cổ phiếu rớt - tin tức và nền tảng doanh nghiệp vẫn là bằng chứng chính cho câu "vì sao"; không có câu này thì Claude rất dễ đọc "RSI 28 quá bán" thành một LÝ DO rớt giá thay vì một TRIỆU CHỨNG của nó. 20 khẳng định độc lập + typecheck + build. Không biến môi trường mới, không bước deploy. Touches ltwhy.ts, api/analyze/route.ts, api/longterm/why/route.ts, README; mới lib/technical.ts.
- 2026-09-18 — #149 **Google News thành nguồn tin thứ ba, và Reddit cố ý chưa làm.** Chủ app: "tôi muốn tin tức tại sao rớt, còn reddit thì sao". **Google News RSS** miễn phí, không cần key, không cần đăng ký — và nó không phải MỘT toà báo mà là bộ gom tin của hàng trăm toà báo. Có mặt vì hai lý do đo được: Yahoo một mình là MỘT điểm chết duy nhất, và Yahoo chỉ trả bài mà CHÍNH NÓ gắn `relatedTickers`, nên bài nào Yahoo không gắn mã là bài app không bao giờ thấy. **"Không đo được từ sandbox" ở đây KHÔNG phải rủi ro mới**: đo hôm nay `news.google.com` bị proxy từ chối 403 ở bước CONNECT — nhưng `query1.finance.yahoo.com`, nguồn ĐANG CHẠY THẬT trong production từ lâu, cũng bị từ chối y hệt. Nên theo đúng khuôn CBOE #109: đọc dung thứ, và khi bóc hụt thì IN RA thứ thật sự nhận được. **Khác biệt thật và nó định hình cả bản vá: Google KHÔNG gắn mã cho bài.** Nên `tickerCount` thành `number | null`, `null` = CHƯA BIẾT — ghi `1` là khẳng định bài viết riêng về công ty này trong khi không ai kiểm chứng, đúng bẫy "chưa biết thành lời khẳng định". Xếp hạng đặt chưa-biết ở **1.5**: dưới bài đã xác nhận riêng về mã (1), trên bản tin thị trường đã xác nhận (≥2) — đúng chỗ của một phép chưa đo. Prompt có NHÃN THỨ BA và dặn Claude bỏ tiêu đề rõ ràng nói về công ty khác; tab Analyze in "chưa rõ có riêng mã này không" thay vì "riêng mã này". **Tìm theo TÊN công ty chứ không theo mã**: ALL, ON, IT, KEY, CAR, NOW vừa là mã vừa là từ tiếng Anh thông dụng, tìm theo mã trần ra một trang tin rác TRÔNG Y NHƯ tin thật; route `why` truyền sẵn tên đang có trên dòng, hậu tố pháp nhân bị cắt vì `"Nike, Inc."` trong nháy kép gần như không khớp tiêu đề báo nào (test ghim rằng `Incyte Corporation` → `Incyte`, không ăn mất chữ trong lòng tên). **Cắt đuôi tên báo trong tiêu đề phải khớp `<source>`**, không được cắt ở dấu gạch ngang CUỐI CÙNG bất kỳ — rất nhiều tiêu đề có sẵn dấu gạch giữa câu. **Gộp trùng SAU khi xếp** nên bản sống sót là bản xếp cao hơn: không gộp thì hạn mức 8 bài bị bản sao ăn hết, và Claude đọc MỘT tin lặp lại thành HAI nguồn độc lập cùng xác nhận — một bằng chứng mạnh hơn sự thật. **Thân không phải RSS thì NÉM kèm 160 ký tự đầu** chứ không trả rỗng: một trang chặn phải đọc thành "hỏng", không phải "không có tin gì xấu"; feed thật mà rỗng thì ra `[]`, hai nhánh khác nhau vì hai cách sửa khác nhau. Bài không có ngày đọc được bị BỎ (một tiêu đề không gắn được vào thời gian thì không trả lời được câu "vì sao rớt tuần này"), bài cũ hơn 45 ngày cũng vậy. **Reddit cố ý chưa làm, hai lý do khác nhau**: (1) cần đăng ký app lấy client id + secret, tức host CÓ KEY → luật repo là probe trước; (2) quan trọng hơn, Reddit là BÀN TÁN chứ không phải tin — người ta đoán lý do SAU khi giá đã rớt và thường đoán sai, đổ thẳng vào prompt "tại sao rớt" là mời đúng cái bịa đặt mà prompt đó sinh ra để chặn; nếu làm thì phải là một TẦNG RIÊNG dán nhãn bàn tán chưa kiểm chứng, cả trong prompt lẫn trên màn hình. X/Twitter vẫn không có đường miễn phí nào còn sống. 63 khẳng định độc lập trong ba script. Touches news.ts, ltwhy.ts, route longterm/why, AnalysisPanel, i18n (chỉ thêm), README; mới lib/gnews.ts.
- 2026-09-18 — #148 **Nút "Tại sao rớt?" trả lời tiếng Anh, và hồ sơ SEC thành nguồn tin thứ hai.** Chủ app báo hai chuyện. (1) **Ngôn ngữ**: plumbing chưa bao giờ hỏng — panel gửi `lang`, route mặc định `vi`, prompt CÓ câu "Answer entirely in Vietnamese." Nhưng câu đó viết BẰNG TIẾNG ANH, đúng MỘT lần, ở CUỐI một prompt hệ thống toàn tiếng Anh, rồi ngay sau là bảng dữ kiện tiếng Anh với tiêu đề tin tiếng Anh — đúng tình huống một dòng chỉ dẫn lẻ loi bị ngữ cảnh cuốn đi. Sửa bằng CẤU TRÚC chứ không bằng nói to hơn: `LANG_LINE` viết BẰNG chính ngôn ngữ đích, đặt ĐẦU và nhắc lại CUỐI. Manh mối là `/api/ai` (nút Ask Claude, xưa nay chạy đúng) đặt dòng ngôn ngữ ở gần ĐẦU chứ không ở đáy. Test ghim neo ở cả hai đầu và ghim rằng chọn tiếng Anh không rò chữ tiếng Việt; **còn việc Claude có thật sự trả lời tiếng Việt hay không thì CHƯA XÁC NHẬN được — sandbox không gọi được Anthropic, cần chủ app bấm thử ở production**. (2) **Nguồn tin**: X/Twitter cần gói API TRẢ PHÍ, không còn đường miễn phí nào (Nitter chết), nên không đo được gì từ đây — theo đúng luật repo với host cần key thì phải probe trước, nên nó ở lại dạng đề nghị chứ không phải tích hợp chưa test. Đo egress: `news.google.com` KHÔNG nằm trong allowlist (Yahoo — nguồn đang dùng — cũng không), nên mọi nguồn báo chí thêm vào đều là code mù; **`data.sec.gov` trả 200**, nên chọn SEC vì đó là nguồn DUY NHẤT đo được. Và nó không cùng loại với báo chí: báo là người ngoài viết VỀ công ty, 8-K là công ty BẮT BUỘC tự khai sự kiện trọng yếu — với câu hỏi "tại sao rớt" thì cái sau thường chính là nguyên nhân. **ĐO thật**: `filings.recent` có mảng **`items`** mang mã mục 8-K thật (`"2.02,9.01"`, `"5.02"`) — thứ biến dòng "8-K" vô nghĩa thành "công bố kết quả kinh doanh"; `primaryDocDescription` có nhưng với 8-K chỉ ghi lại "8-K" nên vô dụng. Chạy đầu-cuối với SEC thật: AAPL/NKE/**BRK/B** đều ra dòng đọc được (BRK/B chạy được là nhờ chuẩn hoá gạch chéo #141), còn SPY và mã bịa trả rỗng im lặng — đúng, vì ETF không có người nộp. **Form 4 cố ý bị loại**: tab Insider Trade đã đọc kỹ hơn hẳn, và về số lượng nó nhấn chìm mọi thứ — đo trên AAPL 591/1001 dòng là Form 4 so với 103 8-K. Mục 9.01 (phụ lục thủ tục) bị bỏ KHI còn mục khác, giữ khi đứng một mình. Mã mục LẠ in nguyên văn kèm câu "app chưa biết nghĩa", không đoán — SEC thêm mục, và nhãn sai trông y hệt nhãn đúng. **Hai nguồn HỎNG ĐỘC LẬP** (`symbolNewsAll` → `{items, ok, failed}`): Yahoo chết không xoá hồ sơ SEC, và prompt gọi tên nguồn nào sống nguồn nào chết để Clause biết nó chỉ mù MỘT NỬA — gộp lại là biến "không có tin" và "nửa số nguồn chết" thành một, mà hai thứ đó dẫn tới hai kết luận ngược nhau; `symbolNews()` giữ nguyên chữ ký và chỉ ném khi MỌI nguồn chết. Thứ tự xếp giữ nguyên và ôm được nguồn mới: hồ sơ SEC mang `tickerCount: 1` nên vào nhóm trên cùng và cạnh tranh bằng NGÀY — 8-K hai tháng trước không đứng trên tiêu đề hôm nay, còn bản tin thị trường chung vẫn nằm dưới cả hai. 55 khẳng định độc lập + đo thật với SEC production. Touches sec.ts (chỉ thêm `items`), news.ts, ltwhy.ts, route longterm/why; mới lib/secnews.ts.
- 2026-09-18 — #147 **Bốn nút dòng tiền RRG (theo NGÀNH) cho tab Đầu tư dài hạn.** Chủ app: "thêm tiêu chuẩn dòng tiền rrg trong tab heatmap vô longterm", rồi nói rõ thêm giữa chừng: "lọc ngành nào đang uptrend mạnh" — tức góc **Dẫn đầu**, và câu chú thích dưới mấy cái nút gọi thẳng tên như vậy thay vì bắt người đọc tự giải mã chữ "Dẫn đầu". **Đây là góc phần tư của NGÀNH và không bao giờ có thể là của mã**: toạ độ RRG là vị trí CẮT NGANG — `crossZ()` chấm mỗi ngành so với 10 ngành còn lại trong CÙNG một tuần, và `MIN_SECTORS = 5` ép đúng điều đó; bỏ mặt bằng chung đi thì hai trục mất luôn định nghĩa, nên không tồn tại toạ độ RRG cho một cổ phiếu. Nhãn cổng ghi "ngành", chú thích nhắc lại hai lần, ngăn chi tiết in tên ngành ngay cạnh góc — nếu không thì "Đang hồi" bị đọc thành nhận định về chính công ty. **Phần tính được bóc sang `lib/rrgsectors.ts` để hai nơi dùng CHUNG một con số**: `/api/rrg/route.ts` giờ chỉ là lớp vỏ HTTP. Hai đường tính song song sẽ trôi lệch, và ở đây trôi lệch đặc biệt tệ — biểu đồ nói ngành đang hồi trong khi bộ lọc loại sạch mã ngành đó, không gì trên màn hình nói bên nào đúng; đúng bài học #96/#99, chặn trước khi nó kịp xảy ra. Cache một giờ đi theo vào lib nên mở biểu đồ bên Heatmap rồi quét ngay sau đó KHÔNG tốn thêm request nào. **`GICS_TO_KEY` load-bearing và được ĐO chứ không nhớ**: rổ ghi tên GICS ("Information Technology"), RRG dùng khoá riêng (`tech`); cả 11 tên đọc thẳng từ `data/sp500.json` (503 dòng, đúng 11 giá trị riêng biệt) và test ghim rằng mọi tên tra ra được, đồng thời tên gần đúng ("Tech", "Healthcare", "Real estate") trả `undefined` chứ KHÔNG rơi về một ngành mặc định — một nhãn góc sai trông y hệt nhãn đúng. **Mã watchlist giờ lấy ngành từ file rổ** (đúng phép tra `bySymbol` mà `scan-job.ts` làm từ lâu): trước đây watchlist mang `sector: ''` tới tận tầng 2 nên không có gì để tra vòng xoay ở tầng 0; mã ngoài rổ vẫn là chưa biết và đi qua kèm `?`. **Tính vòng xoay ở MỌI lượt quét, không chỉ khi đang lọc**: 12 request sau một cache một giờ dùng chung là nhỏ so với 6 lượt báo giá + hàng trăm lượt nến của chính lượt quét, đổi lại cột "dòng tiền ngành" có số ngay cả khi chưa bật nút nào; hỏng thì không chết — mọi cổng RRG ra `?` và màn hình in LÝ DO THẬT, câu khác hẳn câu "ngành này không nằm trong góc đã chọn" vì hai cách sửa khác nhau. Chọn đủ CẢ BỐN góc thu về "không lọc", y như `parseCaps`. Khoá kho lưu thêm `:rrg=improving`, không chọn thì không thêm hậu tố nên bản ghi cũ không cần di trú. `rrgDropped` đếm số mã bị loại ở tầng 0, in bằng `--warn`. **`ChipRow.tsx` được tách ra** khi đây thành hàng nút chọn-nhiều THỨ HAI: hai hàng nút trông giống nhau mà hành xử lệch nhau (một bên nhớ `aria-pressed`, một bên quên; một bên khoá lúc quét, một bên không) là thứ người dùng phát hiện trước lập trình viên; `CapChips` và `RrgChips` đều là vỏ mỏng của nó, `.capchips` đổi tên thành `.chiprow`. 62 khẳng định độc lập (41 cổng+kho, 21 bảng tra ngành) + đo thật trong trình duyệt (2 theme × 1280/400: hai hàng chip, bốn nhãn đúng thứ tự vòng xoay, cột dòng tiền hiện đúng và ra `—` cho mã không tra được ngành, bấm góc đổi đúng bảng rồi bỏ thì quay về, nút sáng ra đúng `--stamp`, dòng đếm ra đúng `--warn`, không tràn khung nhìn) + kiểm `/api/rrg` sau khi bóc vẫn trả đúng hình dạng lỗi cũ (`RRG_NO_BENCHMARK` kèm weeks/need, 502). Touches rrg route, longterm.ts, lt-store.ts, route longterm + last, LongTermPanel, CapChips, globals.css, i18n (chỉ thêm); mới lib/rrgsectors.ts, components/ChipRow.tsx, components/RrgChips.tsx.
- 2026-09-18 — #146 **Ba nút vốn hoá Mega/Big/Mid, dùng chung CẢ HAI tab.** Chủ app đặt hàng; chốt trước hai điều: áp cho cả Screener lẫn Đầu tư dài hạn, mốc chuẩn 200B/10B/2B. **Chỗ đặt quyết định giá trị của tính năng**: `quotes()` ĐÃ trả sẵn `fundamental.sharesOutstanding` trong chính lượt gộp lô mà cả hai tab đều gọi đầu tiên, nên vốn hoá = giá × số cổ phiếu tốn KHÔNG một request nào — tức lọc được ở TẦNG 0, trước chuỗi quyền chọn (Screener) và trước cả nến lẫn Finviz lẫn SEC (Đầu tư dài hạn). Tab Heatmap đã tính vốn hoá đúng cách này từ lâu nên đây là DÙNG LẠI, không phải nguồn mới. **Một module (`marketcap.ts`) + một component (`CapChips.tsx`) dùng chung**, không chép sang hai nơi — hai tab phải hiểu "mega" y hệt nhau, và bản chép là bản sẽ trôi lệch (đúng lý do `ratelimit.ts` được tách ra). **Ba luật số học, test ghim cả ba**: (1) số cổ phiếu bằng 0 hoặc thiếu ra `null` chứ KHÔNG ra vốn hoá 0 — số 0 sẽ bị `capTier` đọc thành "small cap", tức biến CHƯA BIẾT thành lời khẳng định về cỡ công ty, đúng bẫy #142 ở nguồn khác; (2) không biết vốn hoá thì ĐI QUA kèm cờ `unknown`, luật #131 — loại nó là để Schwab thiếu một trường mà quyết định thay người dùng; (3) đọc được chuỗi số, vì `Number.isFinite('100')` là false và nếu dùng nó thì một ngày Schwab đổi kiểu trường là CẢ RỔ mất vốn hoá lặng lẽ (bẫy gex, chặn trước). **KHÔNG bấm nút nào = KHÔNG lọc** (mã dưới 2 tỷ vẫn vào), và màn hình nói ra câu đó — ba nút tối thui trông y hệt một bộ lọc đang chặn hết. `parseCaps` chuẩn hoá thứ tự và bỏ giá trị lạ; chọn đủ cả bốn bậc thu về "không lọc" vì đó đúng là ý nghĩa của nó, và để khoá kho lưu không mọc hậu tố cho một phép lọc không loại ai. **Mỗi tab giữ quy ước riêng của nó**: bên Đầu tư dài hạn mọi tiêu chí đều là cổng nên đây là cổng (chỉ có mặt khi có chọn, đúng khuôn ô tích SMA200 #145); bên Screener các tiêu chí người dùng sửa được đều là bộ lọc còn hard gates là bảy cái cố định, nên đây là bộ lọc nằm cạnh `sectors` — thứ nó giống nhất, vì cả hai cắt theo thuộc tính CÔNG TY chứ không theo hợp đồng và cả hai cắt ở tầng 0. `Filters.caps` là tuỳ chọn (`?? []` ở mọi nơi đọc) nên bộ lọc đã lưu từ trước không bao giờ đọc thành "đã chọn gì đó". Khoá kho lưu của tab Đầu tư dài hạn thêm `:cap=mega+big`, cùng lý do đã gồm phạm vi và ô tích SMA200; không chọn gì thì không thêm hậu tố nên bản ghi cũ vẫn là bản ghi "không lọc", không cần di trú. `capDropped` đếm số mã bị loại ở tầng 0 và in bằng `--warn`, cùng lý do `belowSma200` tồn tại. CSS `.capchips` cố ý KHÔNG dùng lại `.segmented` (lưới hai cột, chọn MỘT, tô `--ink`): tô bằng `--stamp` — đúng màu ô tích của app — để nhìn là biết chọn được nhiều; chỉ dùng biến màu có sẵn nên không đụng bẫy ba khối theme. 64 khẳng định độc lập + đo thật trong trình duyệt (2 theme × 1280/400: nút có mặt ở CẢ HAI tab, nút sáng ra đúng `--stamp` ở cả hai theme, bấm Mega đổi đúng bảng của trạng thái đó rồi bỏ bấm thì quay về, dòng đếm ra đúng `--warn`, không tràn khung nhìn). Touches types.ts, longterm.ts, lt-store.ts, scan-job.ts, route longterm + last, FilterPanel, LongTermPanel, page.tsx, i18n (chỉ thêm), globals.css (chỉ thêm); mới lib/marketcap.ts, components/CapChips.tsx.
- 2026-09-18 — #145 **Ô tích "chỉ lấy mã còn trên SMA200" cho tab Đầu tư dài hạn.** Chủ app: "tôi muốn quét không được qua sma200". Câu này đọc được HAI nghĩa ngược nhau (phải nằm trên SMA200, hay phải nằm dưới) nên hỏi trước một câu thay vì đoán — đáp: phải nằm TRÊN. Đây chính là mức chặt mà #137 cố ý không làm, và lý do cũ vẫn đúng và vẫn đo được: tab này tìm mã ĐANG RỚT, mà rớt đủ sâu để đáng nhìn thì phần lớn đã thủng SMA200, nên đóng cứng là bảng trống gần như quanh năm. Vì vậy nó là Ô TÍCH (mặc định BẬT ở màn hình, TẮT ở server — request thiếu tham số phải ra bảng rộng hơn, không phải bảng bị lọc thêm mà không ai yêu cầu), đúng khuôn ô `requireAboveSma200` đã có bên tab Sell Put. **Ba chỗ load-bearing**: (1) tắt thì cổng KHÔNG có mặt trong `gates`, chứ không phải "có mặt và luôn đạt" — một dấu ✓ không loại ai là nhiễu, một dấu ✗ không loại ai thì tệ hơn vì nó dạy người đọc bỏ qua dấu ✗; thông tin không mất, cột Xu hướng vẫn ghi "Dưới SMA200". (2) Xét ở TẦNG 1, tức cắt trước khi tốn một lần cào Finviz hay một file SEC — đúng lý do ba tầng tồn tại, và cổng này cắt mạnh lại rẻ. (3) **`belowSma200` đếm số mã rụng CHỈ vì cổng này** (đúng một cổng tầng 1 hỏng) và màn hình in bằng `--warn`: không có con số đó thì "ô tích làm trống bảng" và "thị trường không có mã nào đạt" hiện y hệt nhau, mà hai thứ cần hai hành động ngược nhau; cố ý đếm kiểu chỉ-mình-nó-hỏng để trả lời trung thực được câu "bỏ tích thì mấy mã này xét tiếp chứ", và câu chữ vẫn nói rõ chúng còn phải qua các cổng còn lại. **Khoá kho lưu gồm cả ô tích** (`user:universe:sma200`), cùng lý do đã gồm phạm vi quét; trạng thái TẮT cố ý giữ nguyên khoá cũ không hậu tố — mọi bản ghi lưu trước đó đều quét khi chưa có cổng này, tức đúng bằng trạng thái tắt, nên không cần di trú. Thiếu SMA200 (chưa đủ 200 phiên) ĐI QUA kèm cờ `?`, đúng luật #131. **Điểm số không đụng tới**: `scoreComponents()` không đọc `aboveSma200` — đây là bộ lọc chứ không phải phép chấm lại, test ghim hai bên ra components giống hệt nhau. 40 khẳng định độc lập + đo thật trong trình duyệt (2 theme × 1280/400: gạt ô tích đổi đúng bảng của từng trạng thái, dòng cảnh báo ra đúng màu `--warn` ở cả hai theme, cổng mới chỉ xuất hiện trong ngăn chi tiết khi bật, không tràn khung nhìn). Touches longterm.ts, lt-store.ts, route longterm + last, LongTermPanel, i18n (chỉ thêm), README.
- 2026-09-18 — #144 **Quét Long-term xong, ra khỏi tab là mất sạch — và lý do #137 không lưu là một phép đo nhầm đối tượng.** Chủ app báo: "screener longterm rồi out vô lại bị mất những con stock, phải screen lại". #137 cố ý không lưu, lập luận: lượt quét này bị chặn trên bởi tầng 0 và mọi thứ đắt đều cache theo ngày nên chạy lại gần như tức thì, khác hẳn quét put 4-8 phút vốn đáng một bộ máy job. Lập luận ấy đúng về MẠNG và sai về NGƯỜI: cache không làm người dùng khỏi phải bấm quét rồi ngồi nhìn ba tầng chạy hết 503 mã — và tệ hơn, bảng trống lúc quay lại trông y hệt "lần trước không ra mã nào", tức lại đúng cái lỗi "chưa nạp hiện giống không có gì" mà cả repo này cấm. `lt-store.ts` theo đúng khuôn `scan-store.ts` và cùng ba lý do: lưu phía SERVER (quét ở máy tính, mở lại ở điện thoại vẫn thấy), RIÊNG theo người (mỗi người một watchlist nên kết quả khác nhau), RIÊNG theo phạm vi (một lượt watchlist vài chục giây không được xoá lượt cả rổ vài phút). **KHÔNG có biến môi trường mới**: đường dẫn suy ra từ THƯ MỤC của `SCAN_PATH` (`last-longterm.json` nằm cạnh `last-scan.json`), nên tự rơi vào `/var/data` mà không có bước tay nào — né đúng bẫy `USERS_PATH`, nơi Render không tự thêm biến vào service đã tạo và dữ liệu lặng lẽ rơi vào thư mục build. File RIÊNG chứ không nhét chung một khoá vào `last-scan.json`: hai bảng có hình dạng hàng khác hẳn, và hai tiến trình ghi chung một file là một phép đọc-sửa-ghi đè được lên nhau. **Lưu TRƯỚC khi phát dòng `candidate` đầu tiên**, cạnh `flushPe()` sẵn có và vì đúng lý do đã ghi ở đó: tới điểm ấy mọi thứ đắt đã xong, nên client ngắt giữa lúc đang đọc bảng không được phép làm mất lượt quét. Lượt quét vẫn KHÔNG có job nền — đóng tab GIỮA CHỪNG vẫn mất, đánh đổi có ý thức — nhưng lượt ĐÃ XONG thì sống. **Đổi phạm vi thì NẠP LẠI bản lưu của phạm vi đó, thay bảng**, chứ không giữ lại như tab Screener (`prev.length ? prev : …`): giữ là để bảng cả rổ nằm dưới cái nút watchlist đang sáng, một lời nói dối im lặng. Bảng khôi phục in `lt.saved` bằng `--warn` và cố ý y NGUYÊN VĂN câu `res.saved` của tab Screener — một bảng số nhìn giống hệt nhau dù là số sống hay ảnh chụp bốn tiếng trước, nói giống nhau ở hai tab thì học một lần là hiểu cả hai. Đọc kho HỎNG tách khỏi CHƯA QUÉT LẦN NÀO (500 + lý do thật vs `{scan:null}`) vì hai cách sửa khác nhau; ghi tạm-rồi-đổi-tên nên sập giữa chừng không để lại JSON cụt. 19 khẳng định độc lập + đo thật trong trình duyệt (2 theme × 1280/400: bảng khôi phục đúng, `--warn` ra đúng màu ở cả hai theme, gạt phạm vi xoá bảng đúng, mở chi tiết từ payload đã lưu render nguyên vẹn, ngăn chi tiết 350px không tràn ở 400px). Touches route longterm, LongTermPanel, i18n (chỉ thêm), render.yaml (chỉ chú thích); mới lib/lt-store.ts, api/longterm/last.
- 2026-09-17 — #143 **Hai phỏng đoán cuối được đo: cả hai ĐÚNG, và vẫn lòi ra một chú thích sẽ làm người sau phá hỏng thang CBOE.** Với host đã mở, đo nốt hai chỗ #142 ghi là "chưa ai nhìn". **CBOE (#109) đúng từng chi tiết**: payload `{timestamp,data,symbol}`, mỗi option có `option`/`bid`/`ask`/`iv`/`open_interest`/`gamma` và **toàn là SỐ**; 29.914 hợp đồng vào, giữ 15.586 qua 32 kỳ sau bộ lọc 60 ngày, spot 7637,76, tổng OI 25,9 triệu; `computeGex()` chạy nguyên si trên chuỗi đã chuyển và ra mức hợp lý (put wall 7500, call wall 7800, abs gamma 7600). **Tôi nghi sai một lần và dữ liệu chỉnh lại**: mấy giá trị `iv` khác 0 ĐẦU TIÊN trong file là 7,99 / 7,71 — trông y như đã là phần trăm, làm tôi tưởng phép ×100 là lỗi đơn vị kiểu AMT; nhưng đó là hợp đồng rác ở strike 200 trên chỉ số 7637. Gần tiền `iv = 0,1362` → ×100 = 13,62%, khớp `iv30 = 12,155` CBOE tự công bố. **Bài học lấy mẫu: lấy mẫu QUANH SPOT, đừng lấy từ đầu mảng.** **`zeroGamma: null` của SPX là ĐÚNG, không phải lỗ hổng**: tích luỹ gamma ròng âm ở cả 498 strike và không bao giờ cắt 0 — dealer âm gamma toàn dải; từng strike vẫn có thể ròng dương (nên mới có call wall 7800) trong khi tổng chạy vẫn âm. Phép quét giao cắt cố ý MỘT CHIỀU (âm→dương) vì đó chính là định nghĩa gamma flip. File chứa cả gốc `SPX` (10.040) lẫn `SPXW` (19.874), giữ cả hai là đúng. **Ảnh nghị sĩ (#133) cũng đúng**: `P000197`/`S000148`/`M000355` đều 200 `image/jpeg`, mã Bioguide đúng dạng nhưng không tồn tại (`X999999`) trả 404 — mẫu URL chuẩn và id sai hỏng sạch sẽ; vế CHƯA xác nhận là nửa app không kiểm soát được: `politician_id` của UW có phải Bioguide hay không. **Thứ duy nhất phải sửa là một chú thích**, và nó load-bearing: đo được `_SPX.json` → 200 nhưng `SPX.json` → **403** (không phải 404), `_VIX` → 200, `AAPL` → 200. Code vốn đã `continue` với MỌI mã lỗi nên hành vi đúng; nhưng chú thích cạnh đó viết "404 = tên sai, mã khác đổi tên cũng không cứu được, thử cho hết vì rẻ" — tức người sau "dọn" lại thành chỉ-404 là giết hẳn đường CBOE cho mọi mã đoán hụt tên, đúng hình dạng #100. Chú thích giờ mang chính phép đo. Docs + một chú thích; không đổi hành vi.
- 2026-09-17 — #142 **Mở được `data.sec.gov`, và bốn phỏng đoán thành phép đo — kèm hai lỗi thật nữa.** Chủ app đặt Network access = `Custom` với 4 host keyless; đo ngay: SEC/GitHub/npm 200, `cdn.cboe.com` 403 ở `/` nhưng **200 + 13.3 MB** ở đường dữ liệu thật (CDN không phục vụ trang gốc, proxy từ chối 0 lần). **Và `fetch` trần của Node KHÔNG dùng `HTTPS_PROXY`** — cùng URL, cùng giây: curl 200, fetch 403; 33 mã "SEC từ chối" trong phép đo đầu của tôi là lỗi của chính bộ đo, đúng hình dạng #130 lần thứ ba. **Bốn thứ nay đã ĐO chứ không đoán**: (1) SEC viết mã nhiều lớp bằng GẠCH NGANG — `BRK-B`=1067983, `BF-B`=14693; trong 10.422 mã có 543 dùng `-` và đúng 1 dùng `.`, nên nấc đầu thang #141 là nấc đúng. (2) **Độ phủ trên 33 mã lấy mẫu phân tầng 11 ngành**: doanh thu cả năm **100%**, EPS 97%, FCF 91%, số cổ phiếu 97%, CAGR 3 năm 100%. (3) **Cả bốn nấc thang doanh thu đều được dùng thật**: `Revenues` 17, ASC606-Excluding 12, ASC606-Including 3, và `RevenuesNetOfInterestExpense` đúng 1 lần — ở MS, tức nấc tôi thêm theo phỏng đoán "ngân hàng" hoá ra có thật. (4) **Ngân hàng không có CapEx**: BAC, MS, JPM đều không có MỘT thẻ `Payments*` vốn nào, nên FCF rỗng — không phải lỗi, và cổng hiện `?` là đúng; EOG (dầu khí) cũng vậy. **Hai lỗi thật**: (a) **AMT sai ĐƠN VỊ giữa hai lần nộp** — cùng `end` 2015-12-31 có hai fact, 10-K FY2015 khai 423.015.000 còn 10-K FY2016 khai 423.000 (đơn vị nghìn); luật "bản nộp mới nhất thắng" trung thành nhặt con số sai, chuỗi thành 400M→0,4M→429M, sinh hai vết gãy split giả rồi làm câm cổng pha loãng. Phân biệt được vì **một bản điều chỉnh thật gần như không bao giờ đổi con số tới 100 lần** — lệch ≥100× là sai đơn vị, giữ bản CŨ; test ghim cả chiều ngược (điều chỉnh 3,5% và 90% vẫn nhận bản mới). Sau vá, AMT đọc 399M→400M→423M→429M, vết gãy 2→0, còn 9 vết gãy THẬT của 9 mã khác không đụng tới. (b) Lớp phòng thứ hai: số cổ phiếu ≤ 0 bị loại (công ty niêm yết không thể có 0 cổ phiếu bình quân) — `splitBreaks` vốn đã có chốt `a>0&&b>0` nên số 0 không sinh vết gãy, nhưng `cagr()` trả null khi điểm đầu ≤0 nên một số 0 rác trong cửa sổ 3 năm làm CÂM phép đo; lọc chỉ áp cho số cổ phiếu, KHÔNG áp cho EPS (0 = hoà vốn thật) hay FCF (âm = đốt tiền thật), test ghim. **Berkshire xác nhận bộ lọc độ dài kỳ đáng giá**: `EarningsPerShareBasic` có 32 fact 10-K/`fp=FY` nhưng TOÀN LÀ quý (89-91 ngày), không một fact cả năm — tin `fp=FY` mà bỏ kiểm độ dài là cộng EPS quý thành EPS năm. 242 khẳng định trong 5 script. Touches secfacts.ts, CLAUDE.md.
- 2026-09-17 — #141 **`BRK/B` không tra được CIK — và lỗi này CÓ TỪ TRƯỚC, nằm ở Form 4 chứ không ở tab mới.** Chủ app chạy `/api/secprobe?symbol=BRK%2FB` ở production: `{"ok":false,"reason":"no-cik"}`. Nguyên nhân: Schwab viết cổ phiếu nhiều lớp bằng GẠCH CHÉO (`BRK/B`, `BF/B`), và **sáu module khác trong repo đã xử chuyện này từ lâu** — `finviz.ts` và `news.ts` đổi sang `-`, `links.ts` sang `.`, ba lớp cache sang `_` — chỉ `sec.ts` là chưa bao giờ đổi. **Hậu quả không nằm ở tab mới**: `insiders.ts` ghi mọi mã trong `missing` thành `noFiler: true`, tức câu trả lời DỨT KHOÁT "SEC không có ai nộp Form 4 cho mã này" vốn chỉ dành cho ETF — nên từ khi Form 4 ra mắt, app đã khẳng định chắc nịch một điều SAI về hai công ty thật đang niêm yết, và im lặng suốt. Đúng hình dạng degradation idiom, chỉ khác là nguyên nhân nằm ở phép chuẩn hoá của CHÍNH CHÚNG TA chứ không ở dữ liệu của SEC — và đó là lý do nó sống lâu: mọi phép tự chẩn đoán đều soi dữ liệu bên ngoài, không soi đầu vào của mình. **Danh bạ SEC dùng cách viết nào thì CHƯA ĐO được** (`www.sec.gov` bị chặn), nên không đoán: `secTickerCandidates()` thử cả thang `BRK-B` → `BRK.B` → `BRKB` → `BRK/B`, đúng lối Schwab ($SPX/$SPX.X/SPX) và CBOE (_SPX/SPX) đã dùng; test ghim CẢ BA quy ước nên kết quả đúng bất kể SEC chọn cái nào, tức câu chưa đo được không còn chặn tính đúng đắn. `found` vẫn khoá theo mã gốc (mọi nơi gọi đang dùng khoá đó), `spelling` ghi riêng mã phải đổi để probe nói ra được thay vì biến đổi thầm lặng. Đường `no-cik` giờ in `triedSpellings` — không có nó thì `no-cik` của một ETF (đúng) và của một mã chuẩn hoá sai (lỗi) trông y hệt nhau, bài học #102. **Không cần di trú dữ liệu**: `syncInsiders` có `maxAge` 24 giờ nên bản ghi `noFiler` sai tự được kiểm lại trong một ngày sau deploy — khác hẳn #134, nơi bản ghi cũ phải chờ 90 ngày mới hết hạn. 17 khẳng định mới.
- 2026-09-17 — #139 **Probe SEC trả lời, và hai lỗi thật lộ ra — cả hai fixture tự dựng không thể bắt.** Chủ app chạy `/api/secprobe?symbol=AAPL` ở production. Hình dạng KHỚP (top `cik,entityName,facts`; taxonomy `dei,us-gaap`; fact mang `start|end|val|accn|fy|fp|form|filed|frame`, `fy` là SỐ, `frame` "CY2018"/"CY2018Q3"), bẫy quý-4-mang-`fp=FY` **được xác nhận thật** (`start 2018-07-01 end 2018-09-29 fp FY frame CY2018Q3` nằm cạnh fact cả năm) và bộ lọc độ dài kỳ đã chặn đúng. **Lỗi 1 — thang thẻ chọn thẻ ĐẦU TIÊN có dữ liệu chứ không phải thẻ MỚI NHẤT**: `Revenues` của Apple chỉ tới FY2018 (ASC 606 chuyển sang `RevenueFromContractWithCustomerExcludingAssessedTax`), nên `latestFy` = 2018, CAGR 3 năm null, biên FCF null, trong khi thẻ mới đủ 2018-2025 nằm ngay cạnh. `pickSeries()` giờ chọn theo ngày kết thúc mới nhất (hoà → dài hơn); cố ý KHÔNG ghép hai thẻ thành một chuỗi vì ở ngân hàng `Revenues` và `RevenuesNetOfInterestExpense` là hai định nghĩa. **Lỗi 2 — chia tách cổ phiếu làm chuỗi per-share gãy khúc**: số cổ phiếu 2017 = 5.25B, 2018 = 20.0B — không phải phát hành gấp bốn, mà năm 2018 được 10-K FY2020 (sau split 4:1) báo cáo lại đã điều chỉnh, còn bản cuối nhắc tới 2017 là 10-K FY2019, TRƯỚC split. Mỗi 10-K chỉ mang 3 năm so sánh nên điều chỉnh split chỉ với ngược 3 năm; cùng vết ở 2011→2012 (split 7:1 2014) và ở EPS (9.21→2.98). Hệ quả nếu không chặn: công ty split 2 năm trước ra CAGR 3 năm "pha loãng +300%" và bị cổng LOẠI OAN — test ghim đúng cảnh đó (`cagr()` trần in +40%+, `cagrAcrossBreaks()` ra null). `splitBreaks()` bắt bước nhảy ≥1.8× của số cổ phiếu (ngưỡng đủ cao để KHÔNG bắt nhầm một đợt phát hành 70% thật — đó chính là pha loãng cần bắt), CAGR của EPS và số cổ phiếu vắt qua vết gãy ra null, màn hình và prompt nói vì sao; doanh thu/FCF là tổng nên không đụng. **ĐÃ XÁC NHẬN sau deploy** (probe lần 2, AAPL): `tagsUsed.revenue` = thẻ ASC 606, `latestFy` 2025-09-27 (nộp 2025-10-31), doanh thu CAGR 3 năm **1.81%** / 5 năm 8.67%, biên FCF 23.7% (= 98.8/416.2 tỷ), số cổ phiếu −2.77%/năm, EPS +6.86%/năm, `splitBreaks` đúng `[2012-09-29, 2018-09-29]`; fact mẫu giờ là 10-Q 2026 kể cả một số luỹ kế 9 tháng, đều bị lọc đúng. Khoảng trống nhỏ chưa sửa: chuỗi FCF thiếu FY2014 (CapEx không khớp kỳ năm đó), không ảnh hưởng CAGR 3 năm. 212 khẳng định. Touches secfacts.ts, LongTermPanel.tsx, ltwhy.ts, secprobe, i18n (chỉ thêm).
- 2026-09-17 — #138 **SEC 10-K vào tab Đầu tư dài hạn — chưa đo được, và nói rõ thế.** Chủ app đưa một tài liệu "Professional Long-Term Screener" (SEC → Alpha Vantage → Nasdaq Data Link → AI chấm moat/TAM/risk → DCF ba kịch bản). Ý kiến đã nói: phần triết lý (cấm NULL→0, hiện nguồn cạnh số, hard filter trước điểm) là NGUYÊN VĂN degradation idiom của repo; phần kiến trúc quá tay; **hai chỗ đi ngược kỷ luật repo**: AI sinh `MOAT_SCORE` là LLM *tạo ra* con số (repo chỉ cho Claude diễn giải số code tính), và DCF ba kịch bản với input giả định cho ra ba fair value giả định trông rất chắc chắn. Không mua Alpha Vantage (hạn mức free ~25 req/ngày, và nó chắt từ chính SEC) hay Sharadar. **Cái đáng làm và đã làm**: Finviz là ảnh chụp ttm, không trả lời được "doanh thu/EPS/FCF có tăng 3-5 năm không" và "số cổ phiếu có phình không" — SEC XBRL `companyfacts` trả lời cả hai, miễn phí, và `sec.ts` đã có sẵn client tới `data.sec.gov`. `secfacts.ts` thuần logic, xử ba bẫy đã biết của companyfacts: (1) cùng một kỳ xuất hiện trong nhiều 10-K (số so sánh) nên gom theo `end` và giữ `filed` mới nhất — cũng chính là cách hấp thụ restatement; (2) `fp=FY` KHÔNG đủ nói "cả năm" vì số quý 4 trong 10-K cũng mang FY, phải đòi start→end ≈ 1 năm; (3) một khái niệm nhiều thẻ (`Revenues` / `RevenueFromContractWithCustomerExcludingAssessedTax` / `SalesRevenueNet`) nên có THANG thẻ và `tagsUsed` ghi thẻ thắng. CAGR tính từ hai điểm THẬT cách nhau ~k năm theo khoảng ngày thật (test bắt đúng: 366 ngày nhuận ra 9.98% chứ không 10.00% — code đúng, test phải nới), điểm đầu ≤ 0 ra null. Ba cổng mới (doanh thu không co lại / FCF dương / pha loãng ≤ 5%/năm) đi qua với `unknown` khi thiếu, đúng luật #131; điểm có thêm `growth` 15 và bốn phần kia nhường lại (25/25/20/15/15). **`data.sec.gov` vẫn bị chặn 403 CONNECT** nên hình dạng chưa đo — xử theo khuôn CBOE #109: đọc dung thứ, `secDiagnosis()` in khoá thật khi bóc hụt, và `/api/secprobe?symbol=X` in taxonomy/thẻ có mặt/3 fact nguyên văn/chuỗi đã bóc. Ba lý do thiếu SEC tách riêng trên màn hình (`no-cik` / `no-data`+diagnosis / lỗi mạng) vì ba cách sửa khác nhau. 194 khẳng định trong 4 script. Touches longterm.ts, route longterm, ltwhy.ts, sec.ts (chỉ thêm `companyFacts`), i18n.tsx (chỉ thêm), globals.css (chỉ thêm), LongTermPanel.tsx, README; mới lib/secfacts.ts, api/secprobe.
- 2026-09-17 — #137 **Tab chính thứ SÁU: Đầu tư dài hạn.** Chủ app đặt hàng: tìm mã đang rớt về hỗ trợ mà công ty vẫn có lãi, định giá còn hợp lý, kiểm tin tức xem rớt vì sao, và vẫn uptrend. Chốt ba điều trước khi viết dòng code nào, vì ba câu đó ra ba sản phẩm khác hẳn: uptrend mức VỪA (cho thủng SMA200 miễn ĐỘ DỐC SMA200 còn dương — mã rớt đủ sâu để đáng nhìn thì thường đã thủng SMA200 rồi, đòi chặt là bảng trống quanh năm), "tại sao rớt" là nút BẤM MỚI CHẠY, định giá gồm CẢ bội số Finviz LẪN so với chính lịch sử P/E của mã. **Ràng buộc quyết định toàn bộ kiến trúc là chi phí**: Finviz là MỘT lần cào HTML mỗi mã, nên 503 mã kiểu thẳng là không dùng được — ba tầng, và tầng rẻ nhất cắt mạnh nhất: `quotes()` vốn đã gộp lô 100 mã và ĐÃ TRẢ SẴN `52WeekHigh`/`52WeekLow`, nên cả rổ tốn SÁU request và hai cổng "đã rớt khỏi đỉnh"/"chưa sát đáy" tính được miễn phí trước khi tốn bất cứ request nào theo mã. **Bộ test bắt một lỗi thật trong phần lõi**: chuỗi giá phẳng làm MỌI nến thành đáy xoay (21 nến phẳng ra 8 "đáy") rồi gom thành một vùng ghi "đã chạm 8 lần" — mà `touches` chính là con số cả tab dựa vào để nói vùng có đáng tin không, nên thổi phồng nó là hỏng đúng chỗ quan trọng nhất; sửa bằng phép so sánh BẤT ĐỐI XỨNG (trái đòi cao hơn hẳn, phải chỉ đòi không thấp hơn) nên mỗi đoạn bằng nhau chỉ còn một đáy, mà đáy đôi thật vẫn đếm đủ hai. **Hai lỗi hiển thị chỉ render thật mới thấy, đọc CSS không thấy được**: (1) `.pftable td` đặt `white-space: nowrap` cho các CỘT SỐ, ngăn kéo chi tiết nằm trong một `td` của chính bảng đó nên THỪA KẾ nowrap — mọi đoạn văn xuôi chạy thành một dòng 1462px trong khung 777px rồi bị cắt cụt, và cái bị cắt đúng là mấy câu nói thật (giá mục tiêu không phải cổng lọc, Finviz thiếu ô nào, kho P/E chưa đủ); (2) sửa xong nowrap thì trên điện thoại 400px vẫn mất nửa phải, vì ngăn chi tiết nằm trong `<td>` nên rộng theo BẢNG (784px) chứ không theo màn hình — với bảng số thì cuộn ngang là đúng (tab Quốc hội làm thế) nhưng với văn xuôi là hỏng, nên ngăn chi tiết ĐƯỢC ĐƯA RA NGOÀI khung cuộn; đo lại: `detailW` 784→350, không phần tử nào tràn khung nhìn ở cả bốn tổ hợp theme × bề ngang. Ba chỗ nói thật cố ý: **giá mục tiêu được HIỆN nhưng không làm cổng** (nó gần như luôn trên giá hiện tại, lấy làm cổng là giao quyền lọc cho sự lạc quan nghề nghiệp của người khác); **vế "rẻ so với chính nó" trả null kèm CÒN THIẾU BAO NHIÊU LẦN ĐỌC** thay vì một phân vị tính trên 4 mẫu, và nó không kéo điểm lên hay xuống trong lúc đó; **điểm thiếu dữ liệu là 0.5 chứ không phải 0** — cho 0 là dựng một bộ lọc NGẦM đẩy mọi mã Finviz cào hụt xuống đáy bảng mà không ai biết. Lỗi hết phiên Schwab được tách riêng chứ không in nguyên `REAUTH_REQUIRED` (cách sửa là bấm kết nối lại, không phải quét lại). Prompt dặn Claude coi tiêu đề tin là DỮ LIỆU, không phải lệnh. 121 khẳng định trong 3 script độc lập. Không biến môi trường mới, không bước deploy (kho P/E ở `.cache/`). Touches page.tsx, i18n.tsx (chỉ thêm khoá), globals.css (chỉ thêm), history.ts (chỉ thêm), README.md; mới lib/support.ts, lib/pehistory.ts, lib/longterm.ts, lib/ltwhy.ts, LongTermPanel.tsx, api/longterm/*.
- 2026-09-17 — #136 **Chú thích earnings ở tab Analyze hứa một thứ màn hình không hề có.** Chủ app hỏi "coi earning chỗ nào"; đi rà bốn nơi hiện earnings thì lòi ra câu `an.earningsNote` nói sai hai chuyện. Chuyện nhỏ: sau #135 nguồn không còn là MỘT file — `loadEarnings()` HỢP `data/earnings.json` với lịch tastytrade, nên câu cũ nói thiếu đúng một nửa nguồn. **Chuyện nặng hơn là vế thứ hai: "File phân biệt rõ ngày công ty đã công bố với ngày ước tính."** Sự phân biệt ấy có thật nhưng nằm ở chỗ KHÁC — trong `_comment` của file (văn xuôi cho người đọc, không phải dữ liệu theo mã) và trong cờ `estimated` của tastytrade — còn dòng "Earnings kế tiếp" trên màn hình in một NGÀY TRƠ, không mang nhãn nào. Tức chú thích cấp cho người đọc một sự chắc chắn mà thứ họ đang nhìn không hề thể hiện, đúng hình dạng degradation idiom mà repo này cấm, chỉ khác là lần này lời hứa nằm ở chú thích chứ không ở dữ liệu. Câu mới nói thẳng nhãn "ngày ước tính" **chỉ có ở Hard gates bên tab Screener** (nơi #135 thực sự dựng nó), và nói luôn dấu `—` GỘP hai trạng thái: `nextEarnings` là `find(d => d >= today) ?? null` nên mã vắng mặt (chưa biết gì), mã mang mảng rỗng (ETF, đã kiểm và không có) và mã chỉ còn ngày quá khứ đều ra cùng một gạch ngang. **Cố ý KHÔNG sửa bằng cách đẩy cờ `estimated` ra tab Analyze**: làm thế phải sửa route, và việc đó là một thay đổi thật đáng làm riêng chứ không phải đính kèm vào một bản vá chữ. Chỉ i18n.tsx, một khoá.

- 2026-09-16 — #135 **Cổng earnings hết mù — lý do mở tài khoản tastytrade, nay xong.** #127 mở tài khoản đúng vì việc này, #131 làm cho lỗ hổng NHÌN THẤY được, probe production đo xong hình dạng, giờ mới vá. Cổng đọc `data/earnings.json` chỉ dựng cho watchlist, nên quét cả rổ thì ~450/503 mã qua cổng vì KHÔNG AI BIẾT GÌ chứ không phải vì không có earnings. **`visible` là trường làm nên phép tách ba, và nó được ĐO chứ không đoán**: AAPL trả `visible: true` + `expected-report-date: "2026-10-29"`; SPY (ETF) trả `visible: false` và KHÔNG có ngày — tức tastytrade NÓI RA "mã này không có earnings" chứ không im lặng, đúng cái ranh giới #131 xoay quanh. `parseEarnings()` có ba lối ra: `visible false` → đã kiểm, không có; `visible true` + ngày → đã kiểm, có ngày; `visible true` mà THIẾU ngày → **vẫn là chưa biết**, không ghi vào kho, cổng vẫn gắn cờ — gộp lối ra thứ ba vào "không có earnings" là vẽ dấu ✓ chắc nịch lên thứ chưa ai biết, tức lặp lại #131 ở tầng sâu hơn. **Tích hợp nhỏ vì khuôn #131 đã đúng sẵn**: cổng đọc `!(symbol in earnings)` nên mã mang MẢNG RỖNG đọc thành "đã kiểm, không có gì" mà cổng không sửa một dòng. Nối ở `loadEarnings()` — điểm nghẽn DUY NHẤT của cả năm nơi dùng (cổng Screener, ô cần-để-ý của My Portfolio, Analyze, API điện thoại, scan đã lưu) — nên một chỗ sửa là cả năm cùng hết mù và không chỗ nào trôi lệch. **HỢP chứ không ĐÈ**: file tay có nhiều ngày còn tastytrade chỉ trả ngày kế tiếp, đè lên là mất ngày quý sau mà không ai thấy (test ghim). **Cờ `estimated` được HIỆN chứ không chỉ lưu** — hợp đồng bị loại vì ngày ĐOÁN bị loại trên bằng chứng yếu hơn hẳn, và lưu cờ mà không hiện đúng bằng lỗi `hasMultileg` #125 phê bình; cố ý cảnh báo THỪA (ngày có ở cả hai nguồn vẫn hiện là ước tính) vì nói "kiểm lại" nhầm thì vô hại, nói "chắc chắn" nhầm thì không. **Không biến môi trường mới, không bước deploy nào**: kho là `.cache/ttearnings.json`, repo đã ghi rõ `.cache` là thứ mất được và dựng lại được, deploy xong lấp lại ~500 mã hết ~6 request — né sạch cái bẫy `USERS_PATH`. Trần lô CHƯA đo được, xử bằng THIẾT KẾ chứ không bằng đoán: `BATCH = 100`, và mỗi lô đối chiếu hỏi/về rồi đẩy phần chênh vào `missing`, nên trần thật thấp hơn sẽ lộ ra thành một CON SỐ chứ không thành lỗ hổng im lặng; một lô ném lỗi thì bỏ qua chứ không làm hỏng cả lượt. Đồng bộ đi nhờ vòng lặp cảnh báo nhưng ĐỨNG NGOÀI `runOnce()`, cùng lý do Form 4: công ty công bố ngày earnings phần lớn SAU khi sàn đóng, đúng lúc `runOnce()` đang nghỉ. 27 khẳng định, gồm cả `evaluate()` đầu-cuối: cổng cứng giờ LOẠI hẳn hợp đồng có earnings trong kỳ. Touches types.ts, screener.ts, scan-job.ts, alert-runner.ts, i18n.tsx (chỉ thêm khoá), DetailDrawer.tsx, mới lib/ttearnings.ts.
- 2026-09-16 — #134 **Ba lỗi hiển thị chủ app thấy mà ĐỌC CSS không thấy được.** Báo: "theo mã kéo qua trái dài quá, chữ mã và chữ nghị sĩ bị lỗi, theo nghị sĩ chưa có hình ảnh và đảng". Cả ba tái hiện bằng cuộn thật rồi chụp màn hình. (1) **Cột ghim `z-index: auto` KHÔNG nằm trên.** Chú thích cũ nói nền đục là đủ - chỉ đúng một nửa: sticky mà `z-index: auto` thì không tạo tầng riêng, nên mọi ô ĐỨNG SAU trong DOM mà có `position` (thanh mua/bán, thanh call/put, vòng tròn ảnh đều thế) vẽ ĐÈ lên. Kéo sang trái là mã cổ phiếu bị thanh đỏ và nửa chữ "không rõ" trườn qua. Nằm ở `.pftable` nên **Options Flow dính y hệt**, sửa chung hai dòng. Viết luôn `padding-left: 10px` - không có thì ô lấy mặc định 1px của trình duyệt, mã dính sát mép; vế `padding-right: 10px` ngay cạnh cho thấy ý định vốn là đệm đều, chỉ mới viết một nửa. (2) **Xếp chồng ảnh đúng cho ẢNH, sai cho CHỮ.** `margin-left: -8px` an toàn với ảnh chân dung (mép ngoài là tóc và nền) nhưng ô sau che mất chữ cái thứ hai của ô trước: "NP" thành "NF", "BS" thành "B5" - cái vòng tròn sinh ra để nói AI lại in sai tên người. Đổi sang khoảng hở 3px. (3) **Bảng con `nowrap` quyết định bề ngang bảng cha.** Bảng chi tiết 8 cột nằm trong `<td colSpan={7}>`, mở một dòng là bảng ngoài phình 640→832px trên điện thoại; `overflow-x: auto` trần KHÔNG cứu được vì ô cha vẫn co theo nội dung. Đo sáu cách: cho ô xuống dòng giữ được bề ngang nhưng bóp bảng chi tiết còn 625px cột dính nhau; **`width: 0` + `min-width: 100%` trên khung bọc** thắng - giữ nguyên 817px và cuộn trong khung của chính nó, bảng ngoài đứng yên 640px. Và **hai câu hỏi kia được trả lời bằng cách NÓI RA**: bốn trạng thái ("chưa đồng bộ từ khi app biết đọc trường này" / "mã định danh không đúng dạng Bioguide" / "UW không trả trường đảng" / "chạy tốt") trước đây trông y hệt nhau là một vòng tròn chữ cái, mà cách sửa khác hẳn - giờ màn hình in NGUYÊN VĂN `politician_id` thật, đọc từ bản ghi đang hiện chứ không phải từ `lastRun` (nằm trong RAM, deploy xong là rỗng - bắt bấm đồng bộ để đọc thứ đã nằm trên màn hình là bắt chờ vô ích). **Kèm một lỗi suýt giấu bản vá đảng suốt 90 ngày**: `syncCongress` chỉ ghi khi khoá CHƯA có, mà bản ghi cũ trên đĩa do code CŨ phân tích nên thiếu đúng những trường mới thêm - thêm code đọc `party` xong màn hình vẫn trống cho tới khi bản ghi cũ hết hạn, và trông y hệt "UW không trả trường đó". Giờ ghi đè mỗi lần đồng bộ; `saved` vẫn chỉ đếm khoá mới, `allSeenAlready` vẫn tính trước khi ghi nên cách dừng trang không đổi. `CongressRun` mang thêm `sampleKeys` - tên trường THẬT của UW đo tại lúc đồng bộ, đúng khuôn `/api/uwprobe`. Touches globals.css (một quy tắc dùng chung `.pftable`), i18n.tsx (chỉ thêm khoá).
- 2026-09-16 — #133 **Tab Quốc hội đọc được, và con số quan trọng nhất trước giờ không hề hiện.** Chủ app hỏi "làm nhìn dễ và có hình ảnh nghị sĩ, thông tin chi tiết, rõ giống tab quyền chọn hay dark pool", giữa chừng gửi thêm ảnh `capitoltrades.com/politicians` làm mẫu. Bảng cũ 3 cột + danh sách gạch đầu dòng `.pfskipped` (style của vị thế BỊ BỎ QUA) - đúng hình dạng Options Flow trước #125. Sửa: mặt người ngay trên hàng (4 ảnh chồng + chip +N); thanh mua/bán trên thang CHUNG; chi tiết thành BẢNG 8 cột; và nút gạt **Theo mã / Theo nghị sĩ** - bảng xếp theo mã trả lời "mã này ai đụng vào", không bao giờ trả lời được "người này đang làm gì" dù thêm bao nhiêu cột. `byMember()` gom từ CHÍNH payload đang hiện, không thêm endpoint: một đường tính thứ hai là một con số có thể cãi nhau với cái bảng ngay bên cạnh. **Thứ đáng giá nhất là ĐỘ TRỄ CÔNG BỐ** (khoảng trống ghi trong file này bấy lâu, nay đóng): màn hình nói "30-45 ngày" theo luật, nhưng đó là TRẦN - đo thật thì trung vị Thượng viện ~116 ngày, và trong 250 bản ghi KHÔNG bản nào là giao dịch trong 7 ngày gần nhất. Một bảng tiêu đề "ai đang mua" mà thật ra là "ai đã mua bốn tháng trước" không phải thiếu thông tin, nó dẫn tới quyết định sai. Hai luật số học màn hình dựa vào: thiếu ngày công bố ra `null` chứ KHÔNG ra `0` (số 0 đọc thành "công bố ngay trong ngày"), và lag ÂM cũng ra `null` chứ không in một con số vô lý trông như thật. `tradeSide()` đúng cái bẫy `flowSide()` từng là - `'Sale' ? sell : buy` là phép ĐẾM SAI từ lúc bắt đầu cộng theo phía; "Exchange" có phía `other` thật, test ghim. Ảnh: phép kiểm dạng Bioguide `^[A-Z]\d{6}$` CHÍNH LÀ phép đo, không khớp thì null, không bao giờ bịa đường dẫn; nằm ở route chứ không ở component vì `congress.ts` đọc `node:fs`. **Lỗi thật tự lòi ra khi chụp ảnh cả trang: `loading="lazy"` biến chính cái fallback thành lỗi nó sinh ra để chặn** - ảnh dưới màn hình chưa hề được tải nên `onError` chưa chạy nên nhánh "hỏng thì vẽ chữ" chưa tới lượt, thẻ hiện VÒNG TRÒN RỖNG. Sửa bằng cấu trúc chứ không thêm trạng thái: chữ cái đầu LUÔN vẽ, ảnh đè lên. `party`/`state` đọc dung thứ và CHƯA XÁC NHẬN UW có trả - không có thì không vẽ vòng màu đảng, tuyệt đối không suy đảng từ tên hay bang (bịa một sự thật chính trị, mà vòng màu bịa trông y hệt vòng màu đúng). Cố ý KHÔNG có cột "tổng tiền" như trang mẫu: luật chỉ cho khai KHOẢNG nên mọi số tổng là trang đó tự đoán một điểm giữa khoảng - và màn hình nói ra lý do, nếu không thì trông như thiếu dữ liệu. Vòng màu đảng dùng lại `--gexput`/`--gexcall` (đảng là PHÂN LOẠI như call/put) nên không đụng bẫy ba khối theme. Touches i18n.tsx, globals.css (chỉ thêm). Không có biến môi trường mới, không di trú dữ liệu.
- 2026-09-16 — #131 **Cổng earnings từng vẽ dấu ✓ cho mã chưa bao giờ được kiểm.** `earnings.json` chỉ dựng cho mã trong WATCHLIST, mà cổng đọc `passed: !earn` - `earn` undefined ở HAI tình huống khác hẳn nhau: "đã kiểm, không có earnings trong kỳ" và "không biết gì về mã này". Cả hai ra dấu ✓ xanh, tức màn hình nói "đã kiểm, sạch" về ~450/503 mã không ai từng tra. Đúng thứ degradation idiom gọi tên, và đúng hình dạng vụ CRWD. **KHÔNG sửa bằng cách cho trượt** - làm thế là loại ~450 mã, quét cả rổ ra bảng trống, và trái quy tắc sẵn có (thiếu dữ liệu không phải bằng chứng có vấn đề; ivHv/chg20Pct đều pass khi null). `passed` giữ nguyên, SỐ MÃ QUA CỔNG KHÔNG ĐỔI (test ghim đúng điều đó). Thêm `unknown: true`, DetailDrawer vẽ `?` màu --warn kèm nhãn "chưa có dữ liệu", tooltip nói rõ lịch earnings chỉ phủ watchlist. **Khuôn mẫu ĐÃ CÓ SẴN ở tab kia**: `portfolio.ts` phân biệt chuyện này từ lâu bằng `earningsUnknown`/`earningsDataGap`; Screener chỉ là chưa được áp. Bài học tìm kiếm: gặp lỗ hổng thì grep xem mặt khác của chính app đã giải chưa, trước khi tự nghĩ cách. Touches i18n.tsx, globals.css (chỉ thêm).
- 2026-09-16 — #130 **Cái 401 của tastytrade KHÔNG phải của tastytrade.** Lần chạy probe đầu tiên ở production: 401 nhưng thân là `<title>401 Authorization Required</title> … <hr><center>nginx</center>` + `<script src="/Bwlu3He5C3/…">` - HTML của proxy ở RÌA, không phải JSON của API, và đường dẫn script ngẫu nhiên là chữ ký lớp chống bot. Tức request chưa từng tới API, giấy tờ chưa từng bị soi; không phân biệt được chỗ này là mất cả buổi đi cấp lại secret/refresh token vốn không sai. Tìm nguyên nhân bằng cách SO với client đang chạy thật trong repo: `schwab.ts` gửi token request bằng `x-www-form-urlencoded` (đúng RFC 6749; JSON là ngoài chuẩn) còn tastytrade.ts gửi JSON; `sec.ts` gửi User-Agent (comment ghi thiếu là 403) còn tastytrade.ts không gửi. Không đoán cái nào - `TOKEN_VARIANTS` thử cả 4 tổ hợp (form/json × có/không UA) theo thứ tự khả năng rồi NHỚ cái chạy được. `classifyBody()` tách hai loại 401: `json-api-error` = API đã đọc giấy tờ và từ chối (sửa phía tastytrade) vs `bot-wall`/`html-other` = chặn ở rìa (sửa phía mình) - và vòng lặp DỪNG NGAY ở `json-api-error`, vì đổi cách gửi thêm chỉ đốt thêm lượt gọi với đúng bộ khoá đã bị từ chối. `ttGet()` cũng gửi UA. Kiểm bằng mock dựng đúng cái tường production.
- 2026-09-15 — #127 **Probe tastytrade, chưa có tính năng.** Chủ app mở tài khoản tastytrade vì Schwab không có ngày earnings lẫn IV rank - và ĐO được rằng đó là lỗ hổng thật: hard gate "không có earnings trong kỳ hợp đồng" đọc `earnings[u.symbol] || []`, mà `earnings.json` chỉ dựng cho watchlist, nên quét cả S&P 500 thì ~450 mã ĐI QUA CỔNG vì không có dữ liệu chứ không phải vì không có earnings ("chưa biết" hiện y hệt "an toàn" - đúng kiểu CRWD bị bỏ lỡ). Chỉ xây `/api/ttprobe` theo khuôn `/api/uwprobe`: gọi một lần trong production, in KHOÁ + KIỂU thật của `/market-metrics`, rồi mới code theo cái đo được. Nó trả lời: xác thực cách nào chạy (OAuth ưu tiên; username/password là mật khẩu môi giới nằm trong env, chỉ dự phòng); token phiên gắn header có "Bearer" hay không (tài liệu nói KHÔNG - `ttGet()` bị 401 thì thử cách kia đúng một lần rồi nhớ, probe báo `schemeAccepted`); `found.earnings` có không và tên thật là gì; và **hỏi N mã về đủ N không** - mã rơi im lặng là thứ một cái gate phải biết trước. `/api/ttprobe` nằm trong OWNER_ONLY: chỉ trả hình dạng nhưng là lượt gọi trên TÀI KHOẢN MÔI GIỚI của chủ app. Kiểm bằng server giả: 13 khẳng định máy khách (kể cả mock ĐÒI Bearer → thử lại một lần rồi nhớ, không lộ token/mật khẩu/email), route qua cổng 400/403/401/200, mock cố tình rơi SPY và probe gọi đúng tên. Tính năng chưa viết dòng nào - chờ một lần đo thật.
- 2026-09-15 — #125 **Options Flow đọc được.** Chủ app hỏi "quyền chọn trong mục insider có cách nào nhìn dễ hơn không" - bảng cũ có 3 cột (mã, số sweep, ngày) và một danh sách gạch đầu dòng, tức câu hỏi DUY NHẤT của luồng quyền chọn (tiền lớn ở đâu, phía nào) không nhìn thấy được nếu không bấm từng dòng. Sửa: xếp theo TIỀN chứ không theo số sweep (3 sweep nhỏ từng đứng trên một lệnh 5 triệu đô); mỗi mã một thanh call/put - BỀ RỘNG là tổng tiền trên thang CHUNG (thang riêng từng dòng thì mã 50 nghìn vẽ dài bằng mã 5 triệu), tỷ lệ bên trong là call/put; chi tiết thành BẢNG thật 6 cột thay cho `.pfskipped` (style của vị thế bị bỏ qua, chạy chữ liền nên so hai lệnh phải đọc lại từ đầu); và hiện KL/OI - trên 1 là vị thế MỚI, tín hiệu mạnh nhất trong một dòng flow, vốn đã có sẵn trong payload mà chưa bao giờ hiện. **Bẫy đã suýt tự tạo ra: `type === 'put' ? put : call` là một phép CỘNG SAI.** Lúc chỉ in một chữ thì giá trị lạ hiện thành "call" là lỗi trang trí; từ khi tiền được cộng THEO PHÍA thì mọi giá trị UW đổi tên sẽ chảy hết vào cột call và thanh vẫn vẽ đẹp - một con số sai trông y như số đúng. `flowSide()` có phía `other` thật, màn hình gọi tên nó khi khác 0, test ghim bằng bản ghi "mystery-side". Hai chỗ nói thật: `hasMultileg` giờ được hiện (spread chứ không phải cược một chiều), và chú giải nói rõ **dữ liệu này KHÔNG cho biết ai mua ai bán** - lệnh call lớn có thể là người ta BÁN call; thiếu câu đó không phải thiếu thông tin mà là một kết luận sai. Màu dùng lại `--gexcall`/`--gexput` của GEX (call/put là PHÂN LOẠI; lấy --credit/--risk sẽ đọc thành "call tốt, put xấu" - đúng thứ ColorLegend sinh ra để tránh) nên không đụng tới bẫy ba khối theme. `alert_rule` lạ in TÊN THẬT của UW chứ không in `of.rule.xxx` - `t()` trả về khoá khi thiếu, mà UW thêm quy tắc không báo. Touches i18n.tsx, globals.css (chỉ thêm). Không có biến môi trường mới, không di trú dữ liệu.
- 2026-09-13 — #123 **Quên mật khẩu: mã đặt lại một lần.** Chủ app bấm "Tạo mã đặt lại" trong Quản lý tài khoản → mã 8 ký tự hiện ĐÚNG MỘT LẦN (trên đĩa chỉ có bản băm scrypt + salt riêng), sống 30 phút, dùng một lần → người nhà vào trang đăng nhập bấm "Quên mật khẩu?" và TỰ đặt mật khẩu mới. Chủ app không bao giờ biết mật khẩu của họ, và không phải nhắn mật khẩu qua tin nhắn nữa. **Lập luận an toàn nằm ở đúng một chỗ: CHỦ APP KHÔNG BAO GIỜ CÓ MÃ.** Cửa nhập mã bắt buộc phải mở ra Internet (người quên mật khẩu thì chưa đăng nhập được), nên nếu mã đặt lại được `APP_PASSWORD` thì một mã lọt ra ngoài không mất một tài khoản phụ mà mất cả tab danh mục - vị thế Schwab thật. `createResetCode()` từ chối thẳng OWNER, `redeemResetCode()` không thèm tra OWNER. Chủ app quên thì đổi `APP_PASSWORD` trên Render - đã ghi ở DEPLOY.md VÀ nói ngay trên màn hình đăng nhập, nếu không chủ app ngồi chờ một cái mã không thể tồn tại. Bốn quyết định nhỏ đều có lý do: bảng chữ bỏ I L O 0 1 (mã đọc qua điện thoại, nghe nhầm O/0 thì trên màn hình không phân biệt được với mã bịa); lấy mẫu có LOẠI BỎ chứ không `% 31` (256 không chia hết cho 31 → chữ đầu bảng ra nhiều hơn, mất entropy lặng lẽ; đo 300 mã, đủ 31 chữ, lệch 1.48 lần); `expired` được nói thẳng còn tên sai/chưa phát mã/mã sai gộp một câu (nói "hết hạn" chỉ nói được với người ĐÃ gõ đúng mã); và mật khẩu mới quá ngắn KHÔNG đốt mã lẫn lượt thử. `lib/ratelimit.ts` tách ra dùng chung với `/api/session` - **một cơ chế, hai cái xô riêng**: người nhà gõ nhầm mã 5 lần không được làm chủ app hết lượt đăng nhập (đo được: cửa mã khoá, đăng nhập vẫn 200). Touches i18n.tsx, globals.css (chỉ thêm). Không có biến môi trường mới, không có bước deploy nào.
- 2026-09-13 — #121 **Chủ app bị khoá ngoài sau #120, và màn hình đổ lỗi sai.** Báo "Sai mật khẩu." - mà đó là chữ của #119; #120 viết "Sai tên đăng nhập hoặc mật khẩu." Tức trình duyệt chạy trang CŨ với server MỚI, mật khẩu chưa bao giờ sai. ĐO được: `next start` trả `/login` kèm `Cache-Control: s-maxage=31536000` vì đó là trang tĩnh dựng sẵn - `s-maxage` nói với bộ đệm CHUNG, và app nằm sau proxy của Render. Chuỗi lỗi: trang cũ một ô → gửi `{password}` thiếu tên → server mới từ chối đúng bằng `WRONG_LOGIN` → client cũ không biết mã đó nên rơi vào nhánh mặc định "Sai mật khẩu". Sửa hai tầng: middleware đặt `no-store, must-revalidate` cho các đường trong `OPEN` (trang, không phải API), và trang đăng nhập KHÔNG gộp mã lạ vào "sai mật khẩu" nữa mà in mã thật + nhắc tải lại trang. **Bài học chung, không riêng gì đăng nhập: một trang tĩnh mà đổi giao thức với server là một trang không được phép cũ - và gộp "không biết" vào một câu trả lời chắc nịch là cách biến lệch phiên bản thành lời buộc tội người dùng.** Touches i18n.tsx (thêm một khoá).
- 2026-09-12 — #120 **Ô tên đăng nhập + màn hình quản lý tài khoản.** #119 suy danh tính từ mật khẩu nào khớp; hai người trùng mật khẩu là người sau lặng lẽ đăng nhập THÀNH người trước - có ô tên thì lỗi đó không tồn tại được. Tài khoản rời `APP_USERS` sang file trên đĩa (`USERS_PATH`), **băm scrypt, salt riêng từng người và từng lần đổi**, quản lý ngay trong app (⚙ → Quản lý tài khoản, chỉ chủ app). `APP_USERS` giờ là HẠT GIỐNG MỘT LẦN - nếu để nó làm chủ thì xoá người trong app rồi deploy lại là họ sống dậy. Mật khẩu chủ app cố tình nằm NGOÀI kho đó (`APP_PASSWORD`), để file hỏng cũng không tự khoá mình ra ngoài. Ràng buộc định hình cả thiết kế: **middleware chạy Edge, không có `fs`**, nên `knownUser()` của #119 không hỏi được nữa - bù bằng ba thứ (cổng vai trò đọc từ cookie ĐÃ KÝ vẫn nguyên; `requireUser()` kiểm tra tồn tại phía Node, 401 `ACCOUNT_GONE` + đẩy ra `/login`; phiên người nhà rút còn 7 ngày vì route dữ liệu thị trường thuần tuý vẫn trả lời cookie của người đã xoá - ĐO được, không phải đoán). Hai lỗi tự soi ra và sửa luôn: `GET /api/session` trả tên chủ app trên một route ai cũng gọi được (đã xoá hẳn endpoint), và nhánh chưa xác thực của middleware chuyển tiếp `x-ps-user` của client (`strip()`). **Deploy: phải tự thêm `USERS_PATH` trên Render, và mọi người đăng nhập lại một lần.** Touches i18n.tsx, globals.css (chỉ thêm).
- 2026-09-12 — #119 **Tài khoản cho người nhà.** `APP_USERS="ten:matkhau,..."` mở tài khoản phụ: dùng được Screener/Analyze/Heatmap/Insider Trade + watchlist RIÊNG, nhưng 403 với danh mục, P/L, cảnh báo và OAuth Schwab. Đăng nhập vẫn chỉ một ô mật khẩu - mật khẩu nào khớp thì đó là danh tính. Cookie giờ mang tên người dùng trong phần được ký; **định dạng cookie cũ bị từ chối, nên deploy lần đầu là mọi người phải đăng nhập lại một lần**. Watchlist trên đĩa đổi sang `{ten: [...]}`, mảng phẳng cũ vẫn đọc là của chủ app (đừng sửa chỗ đó - nó giữ watchlist thật trên Render). Đây là phân tách VAI TRÒ trên một phiên Schwab, không phải đa người dùng.
- 2026-09-09 — #118 **Real root cause of the company profile staying English** (third report of the same symptom; #112 built it, #117 only made it visible). `claude-opus-5` runs adaptive thinking BY DEFAULT when `thinking` isn't passed — a change from Opus 4.8/4.7 — and thinking eats the same `max_tokens` as the answer. `profiletranslate.ts` capped it at 3072 believing "effort thấp" meant shallow/no reasoning; effort only tunes depth, it never turns thinking off. Long FMP description + Vietnamese diacritics + thinking overruns 3072 → JSON cut mid-string → `JSON.parse` throws → old code filed it as `failed`, identical on screen to a network blip. Cap now 16_000, matching `/api/ai`, which documents this exact hazard and had never been followed here. New reasons `truncated` (checked before the parse) and `bad-request` (`output_config.effort` is the repo's only use of that param and has never run live). Test fails against pre-fix code on all three points.
- 2026-09-08 — #112 Analyze tab's company-profile card (sector/industry/country from Finviz, description from FMP - all English-only sources) now auto-translates to Vietnamese via Claude, cached on disk per symbol (`lib/profiletranslate.ts`) so it costs one API call ever per symbol, not per page view. Cache checked before the API-key check so an existing translation survives a key rotation. Falls back to English on any failure. Owner report: "phần thông tin công ty lúc tiếng việt phần thông tin vẫn là tiếng anh".
- 2026-09-08 — #111 Analyze tab's "Ask Claude" now reads EVERY indicator in one pass: technical + implied vol + fundamentals + the GEX profile from the page's own chart (`GexChart.onData` → `AnalysisPanel` → `AiRead`; falls back to one `/api/gex` fetch, and the prompt says NOT AVAILABLE and why when there is none). Prompt lives in new `lib/airead.ts` (standalone-testable). Fixed on the way: `macd.histogram` vs `macd.hist` (histogram was always n/a), and %B/bid/ask/volume/sector never sent. Owner's ask: "gom technical và gex tất cả chỉ số".
- 2026-09-08 — #110 UI now remembers the open tab, both sub-tabs, the GEX ticker and zoom in localStorage (new `lib/remember.ts`, validated allow-lists, read after hydration), and `GexChart` keeps the last good reading per symbol in memory so coming back to the tab shows the chart at once (a failed refresh keeps it and warns). SPY added to the Heatmap GEX presets. Owner's ask: "SPX bị mất mỗi lần thoát ra".
- 2026-09-09 — #117 Owner reported the EXACT #112 symptom again ("chọn tiếng Việt mà thông tin công ty vẫn tiếng Anh"), because #112 swallowed every translation failure into the same silent null - no way to tell "not translated yet" from "translated and failed because X". translateProfile() now returns a reason (no-key/bad-key/rate-limited/failed), classified the same way /api/ai/route.ts already classifies Anthropic SDK errors, and AnalysisPanel shows it via a real caption. Also found and fixed while wiring the caption: `.hint-warn` alone has the SAME specificity as `.hint`, and a later `.hint { color: var(--muted) }` block wins - so all 10 existing `.hint.hint-warn` usages app-wide (AiRead, FearGreed, FilterPanel×3, GexChart, TradeBriefingPanel×3) were silently rendering grey instead of the warning colour. Third instance of this exact specificity trap in this repo (#58, #101, now this) - caught by measuring computed color in a real browser, not by reading the CSS. Also: the actual wiring bug in the new caption itself was forgetting to pass the reason prop at the call site - caught by the same measurement, not by the type checker (both types were optional).
- 2026-09-09 — #116 Checkbox row label text (from #115) now font-weight 700 - owner's follow-up ask, same rows. Neither .field-toggle nor .check had a weight set before.
- 2026-09-08 — #115 Checkbox row label text now matches the checkbox's own accent-color (var(--stamp)) in the Sell Put filter panel - both .field-toggle (was --muted grey) and .check (was no colour set, and its checkbox had no accent-color at all, so box and label weren't guaranteed to be the same blue). Owner's ask: "chữ trong hàng ô tích sẽ là màu nền của ô tích xanh luôn". Contrast checked on --card: 5.70:1 dark, 4.87:1 light.
- 2026-09-08 — #114 Light theme brought onto the same Schwab palette. The screenshots are dark-mode only, so light is DERIVED: hue and saturation held, lightness lowered to the lightest value still clearing contrast, measured against the PAGE background (harder than the white card). accent #009dda→#0079a9, green #4cb84c→#3a933a, orange #ed7e12→#c6690f; red and the brand pill were already dark enough and are byte-identical in both themes. Two wrong derivations caught by their own contrast table (one returned #000000 for red, one missed accent-on-page at 4.19:1).
- 2026-09-08 — #113 Dark theme reskinned to match the owner's Schwab app, from colours SAMPLED out of their screenshots (per-pixel classification, not eyeballing): paper #111518, card #161a1d, gain #4cb84c, loss #e5484d, accent #009dda, brand pill #016e99, and the distinctive blue-tinted muted #8f99a3. All pairs contrast-checked. Type scale lifted (body 14→15, .stats dd 15→18) after measuring the reference's 0.72 label:number ratio. Light theme untouched; font family deliberately kept (Be Vietnam Pro, for Vietnamese diacritics). Touches globals.css only.
- 2026-09-07 — #109 SPX has its bar chart and AI briefing back, via **CBOE's public 15-min-delayed chain** (`cdn.cboe.com/.../_SPX.json`, the feed tapchiphowall reads - no key, no quota). New `lib/cboe.ts` converts it to the Schwab chain shape; new `lib/gexchain.ts` owns the Schwab→CBOE rungs and is shared by /api/gex AND /api/tradebrief. Ladder is now Schwab → CBOE → UW → disk → error. CBOE's JSON shape is UNVERIFIED from the sandbox: a mismatch prints the real keys on screen - if the owner reports that line, fix the field names, don't guess. Touches i18n.tsx.
- 2026-09-06 — #108 **Overturns #103.** SPX is a Schwab **API defect**, not a missing entitlement. The owner's thinkorswim, same account, 26 min after the API reading, shows real open interest on the same contracts (8 SEP 26: 7800C = 5,671, 7650P = 3,653) where the API returns 0 on all 3600. OI is exchange data, not computed locally, so the account HAS the data. Reported to traderapi@schwab.com. The measurements in #103 were right; the interpretation was not - it was inferred from one surface and never cross-checked against a second. Docs only.
- 2026-09-06 — #107 Second uwprobe reading closes it: spot-exposures is a TIME SERIES (564 buckets, exactly 1 price each, looksLikePriceCurve=false), not a gamma-vs-price curve. So no UW endpoint can draw an SPX chart either - SPX stays 4 numbers unless Schwab opens index-option data. Logged what UW's unused endpoints CAN do (251-day + intraday time series of chain-wide greeks - a "is dealer gamma rising or falling" chart the app lacks) and that only the _oi basis is populated for SPX. Kept /api/uwprobe rather than deleting it - it paid for itself three times in one day.
- 2026-09-06 — #106 First uwprobe reading from production: NO UW endpoint has gamma per strike (greek-exposure is 251 rows by date, spot-exposures 564 by time, gex-levels is 4 levels) - so the SPX bar chart can't come from UW either. Probe's own heuristic misfired though: 'price' was in STRIKE_HINTS, and at spot-exposures that's the spot price. Fixed, plus curveShape groups by the bucket key (start_time, not per-row time) to tell a gamma-vs-price curve from a time series. Also learned: UW's _oi basis is comparable to ours, gex-levels runs on 'vol', and UW's unit is per-1%-move - same as ours.
- 2026-09-06 — #105 Added /api/uwprobe: measures the SHAPE of UW's greek-exposure / spot-exposures / gex-levels (keys, array-or-not, field TYPES, one capped sample, and looksPerStrike) without dumping payloads or the API key. Scaffolding, not a feature - UW is unreachable from the dev sandbox, and this repo has been burned by coding from UW docs before. Run once in production, code against what it measured, then delete.
- 2026-09-06 — #103 SPX CLOSED (docs only). Production, all three spellings tried: gamma=0 AND openInterest=0 on all 3600 contracts, status=SUCCESS, assetMainType=INDEX. The account has no index-option market data - GEX = gamma x OI, so no code change can compute it. #86-#91 (spellings), #92/#96 (size), #97/#98 (field types) were all the wrong tree. UW stays the source for SPX. Logged one untried idea: SPY chain x10 as an SPX proxy.
- 2026-09-06 — #102 The "đã thử" list added in #100 never actually appeared: the detail string is 353 chars, the cut was at 300, and the raw ~120-char sample sat in front of the list. Same trap as #90. Fields now ordered by information value (spellings tried first, raw sample last), one shared cap (600), and a clipped string ends in "…" so a cut can't read as "Schwab only sent this much".
- 2026-09-06 — #101 App-wide session bug: a Schwab 401 that survived the forced-refresh retry threw "Schwab <path> 401: ...", which does NOT contain REAUTH_REQUIRED - the string every route uses to detect a dead session. So it slipped past all of them; /api/gex read it as "Schwab unusable" and showed UW levels while the whole app had lost its Schwab connection. Now throws REAUTH_REQUIRED (original status/body kept after the marker). Test fails against the pre-fix code with 200 + UW levels, reproducing the owner's screenshot.
- 2026-09-06 — #100 SPX cause MEASURED from production: Schwab sends 3600 contracts over 28 expirations with openInterest=0 on every one (gamma 0 too, 38 at -999). Not a parse bug - GEX = gamma x OI, so a chain with no OI can't produce one. Also fixed: the index-symbol fallback only advanced on a 400, so a 200-with-hollow-data stopped at "$SPX" and never tried "$SPX.X"/"SPX". Wording fixed too - it claimed Schwab "refused" while status was SUCCESS.
- 2026-09-06 — #99 REGRESSION FIX (mine): #96 stopped Schwab throwing for SPX, which moved it onto the "Schwab succeeded" branch - and that branch returned a bare 404 while discarding the UW levels already fetched in parallel. So fixing the error made SPX go from showing UW numbers to showing an error. Both branches now share one degradation ladder (schwabUnusable): UW → disk → error. Test pins it by failing against the pre-fix route.
- 2026-09-06 — #98 SPY/QQQ work, SPX still doesn't - so it's index vs ETF, not response size. Diagnosis now also reports Schwab's own status/numberOfContracts/isIndex/isDelayed/isChainTruncated/assetMainType (an EMPTY chain leaves every drop counter at 0, so those fields are the only thing that speaks), and a 200-with-status-FAILED is now a separate error from "chain arrived but unusable". Does NOT claim to fix SPX - waiting on the owner's next error line.
- 2026-09-06 — #97 SPX got past the 502 but still computed nothing: Number.isFinite() does not coerce strings, so string-typed greeks drop the whole chain silently; Schwab's -999 "greek unavailable" sentinel was also being summed as real gamma. All numeric reads now tolerant, and the error reports contracts dropped per reason plus a real contract with its field TYPES (the only thing that tells "missing" from "string"). String-gamma as the real SPX cause is NOT confirmed - no network here.
- 2026-09-06 — #96 SPX on the Schwab side: when all three narrowed windows still get 502 TooBigBody, the chain is now stitched one expiration at a time (probe with strikeCount=1, then 12 nearest expirations merged). Keeps the bar chart and AI briefing, which the UW fallback can never provide. Screen says how many expirations the walls actually cover. Touches i18n.tsx.
- 2026-09-05 — #95 GEX calls Schwab and UW in parallel every request: comparison table of the four mappable levels on screen, UW covers immediately when Schwab fails (not just on 400/502), and both readings are saved to /var/data (gexhistory.ts, 15-min throttle, 30-day prune) so the last one shows when both sources die. Session expiry still returns 401 and is never papered over. Touches i18n.tsx and globals.css.
- 2026-09-05 — #94 GEX put/call wall now computed from NET gamma per strike, not a one-sided max. Found by comparing TSLA against tapchiphowall: put wall/abs gamma/spot matched exactly, call wall didn't (355 vs 400) - their own tallest call bar is at 355 too, so it was a definition gap, not data. Also fixes the old rule collapsing all three levels onto the ATM strike. Touches i18n.tsx.
- 2026-09-04 — #93 GEX chart redrawn to the layout the owner asked for (their screenshot of tapchiphowall's chart): labelled $M axis, red calls up / blue puts down on one shared scale, key-levels box, current-price line, ticker watermark, per-strike hover tooltip. New GexProfile.absGamma (biggest strike counting both signs). Touches i18n.tsx and globals.css - both shared files.
- 2026-09-04 — #92 Real cause of the SPX GEX failure found: Schwab's gateway refuses the response as too large (502 TooBigBody), not the symbol. Chain requests now narrow themselves (60d → 21d/120 strikes → 7d/60) until one fits, and the screen says when a narrowed window was used since the walls then only cover that window.
- 2026-09-04 — #91 SPX in GEX now falls back to Unusual Whales' gex-levels when Schwab 400s. Schwab index chains look genuinely unavailable to this account (every spelling 400s), so this stops chasing symbol formats. Levels only - no bar chart, no AI briefing - and the screen says which source it is showing.
- 2026-09-04 — #90 Made a bare index root ("SPX" typed by hand) take the same fallback path as "$SPX", and compacted the error detail so all attempted spellings fit on screen instead of being truncated.
- 2026-09-04 — #88 SPX-in-GEX fix attempt: fall back through "$SPX" → "$SPX.X" → "SPX" on a 400, stop at the first that works. Logic verified by standalone test, but the actual correct Schwab symbol is still unconfirmed against a live session (see the known gap above) - don't assume this is done without checking.
- 2026-09-04 — #86 /api/gex now surfaces the real Schwab error text instead of a generic message, after the owner reported SPX (but not QQQ/VIX) failing in GEX - doesn't fix the underlying symbol issue, makes it diagnosable from production instead of guessed at (logged as a known gap above, waiting on the owner to report back the real error text).
- 2026-09-03 — #85 Documented UW_API_KEY in .env.example, fixed a stale reference in this file, logged the README Insider Trade gap and the Congress disclosure-lag gap (both above, still unclaimed).
- 2026-09-04 — #83 Added the "In progress right now" log (this section's neighbor above) per owner's explicit request - status visible mid-task, not just after merge.
- 2026-09-04 — #58 Fixed /api/md/session reading its own stored clock instead of actually testing the token (read healthy long after Schwab had revoked it), and a CSS specificity bug hiding the sign colour on the results table's annualised-return cell. Sat open since 2026-08-26; verified both bugs were still real on current main and the merge was clean before merging.
- 2026-09-04 — #81 Split Heatmap into sub-tabs (price treemap / Fear & Greed / RRG / GEX), same pattern as Insider Trade's four-source split.
- 2026-09-04 — #80 Wrote down the "check git log, not memory" rule for status questions (this section) + the Recent work log itself, after one account answered from stale memory.
- 2026-09-04 — #79 AI Trade Briefing in the GEX frame (Analyze/DetailDrawer/Heatmap): real strikes/greeks/max-gain-loss from the live chain, Claude narrates only. Heston vol model and Calendar spreads explicitly NOT built (flagged in the code/PR, not silently skipped) - real follow-up work if wanted.
- 2026-09-04 — #78 Fixed Dark Pool sync burning through UW's 30k/day quota (was hitting the daily cap every day). Market-hours gating + slower auto cadence.
- 2026-09-04 — #77 SPX Market Maker Exposure panel (Heatmap tab), self-computed from Schwab, no paid feed.
- 2026-09-04 — #76 Dark Pool buy/sell colour-coding + volume summary.
- 2026-09-03/04 — #68-75 Unusual Whales integration: Congress trading, Options Flow, Dark Pool, sub-tabs, abbreviation fixes.

No PR is currently open and unmerged as of #199. If you're reading this and a
PR number below the highest merged one here is still open, something stalled
- check it before starting new work.

## Architecture

This is a single-user Next.js 14 App Router tool with five tabs (`src/app/page.tsx`): **Sell Put Screener**, **Analyze**, **Heatmap**, **My Portfolio**, **Insider Trade**, plus a login gate. Everything reads from Charles Schwab's API using the app owner's own OAuth session — there is no multi-tenant concept anywhere in the code.

### Schwab client (`src/lib/schwab.ts`)

One shared module wraps both of Schwab's APIs:
- **Market Data** (`get()`) — quotes, price history, option chains. No API key needed beyond OAuth.
- **Trader API** (`traderGet()`) — accounts, positions, transactions. Requires the app to have the "Accounts and Trading Production" product approved on developer.schwab.com (a manual, multi-day Schwab review), separate from Market Data approval.

**A Schwab HTTP 401 that survives the forced-refresh retry now throws `REAUTH_REQUIRED`, not `Schwab <path> 401: …`.** That string is how *every* route in the app recognises a dead session (`portfolio.ts`, analyze, heatmap, gex, tape, rrg, scan-job, all of `/api/md/*`), so a raw 401 slipped past all of them and each route then mishandled it in its own way. The worst case was `/api/gex`: a 401 read as "Schwab unusable", so it fell through to the Unusual Whales levels and the screen showed a normal-looking GEX table while the whole app had lost its Schwab connection — precisely what that route's own comment says must never happen. One 401 can be a stale access token, which is why the retry exists; a second one means the session is gone. The original status and body are kept after the marker so the failure is still diagnosable.

Both share one `RateLimiter` (100 req/min, under Schwab's 120 documented ceiling) and one token cache file. OAuth refresh tokens are **hard-capped at 7 days by Schwab, non-renewable** — there is no way to keep a session alive longer than that; the UI surfaces days-remaining and a reconnect button, and that's the ceiling, not a bug to fix. `appOrigin()` derives the app's public URL from `SCHWAB_CALLBACK_URL` rather than `req.nextUrl.origin`, because the latter resolves to Render's internal bind address specifically for the Schwab-initiated OAuth callback (proven unreliable behind Render's proxy; same-origin redirects like `/login` don't have this problem).

### Two gates in `src/middleware.ts`, not one

`/api/md/*` is a separate surface for a companion phone app, gated by a bearer/header token (`MD_API_TOKEN`) that must match the phone app's own config — no cookies involved. Everything else (pages + all other `/api/*`, including the Schwab OAuth callback itself) is gated by a username-and-password login — `APP_PASSWORD` for the owner, the hashed account store for everyone else — via an HMAC-signed session cookie (`src/lib/session.ts`, Web Crypto so it works in Edge middleware — not `node:crypto`). The signing key defaults to the password itself, so changing the password invalidates every existing session at once. Both gates are opt-in: an unset env var means that gate is open, which is correct for local dev but means a deploy that forgets to set `APP_PASSWORD` is silently public — `/api/auth/status` reports lock state and the UI shows a red warning.

### Family accounts: roles, not tenants (`src/lib/users.ts`, `userstore.ts`)

The app was built single-user, and `APP_PASSWORD` gated *everything* — so handing a family member the password also handed them the My Portfolio tab, i.e. real positions in the owner's Schwab account. Member accounts get the market tools (Screener, Analyze, Heatmap, Insider Trade) and **their own watchlist**, but not the portfolio, the realized P/L, the alerts, the Schwab OAuth endpoints, or account management.

**This is role separation on one Schwab session, not multi-tenancy.** Everyone shares the owner's token, the 100 req/min Schwab limit, the UW quota and the Anthropic key. Real isolation means a second deploy, not more code here.

**Login takes a username and a password.** #119 shipped a single password field and inferred identity from whichever password matched (`resolveUser`). That has a silent failure mode: two people who happen to pick the same password mean the second one quietly logs in *as the first* — same watchlist, same saved scans, no error anywhere. A username field makes that mistake unrepresentable. The owner's username is `APP_OWNER_USER` (default `owner`), reserved so no member can claim it.

**`APP_OWNER_USER` changes only what the owner types.** Internally the owner is always the `OWNER` constant, and that is what goes in the cookie and in watchlist/scan keys — otherwise renaming the env var later would orphan every piece of data keyed to the old name. `authenticate()` returns `{ name: OWNER }` no matter which spelling was typed.

**The owner's password is deliberately NOT in the account store.** It stays `APP_PASSWORD`. A corrupt or deleted `users.json` must never be able to lock the owner out of their own app, so the two credentials live in different places on purpose, and `userExists()` short-circuits `true` for `OWNER` rather than looking him up.

#### The Edge constraint is the thing that shapes this design

`middleware.ts` runs on the **Edge runtime**, which has neither `fs` nor `node:crypto`. So the code splits in two, and the split is not cosmetic:

- `users.ts` must stay **Edge-safe**: pure logic only — name validation, `roleOf`, the owner-only path lists. `middleware.ts` imports it.
- `userstore.ts` is **Node-only**: scrypt hashing, the on-disk store, `authenticate()`, `requireUser()`. Middleware can never import it.

That is why #119's `knownUser()` could not survive. It read `APP_USERS` from the environment — something Edge *can* do — to make a removed member lose access instantly even with a live cookie. Once accounts moved to a file, middleware lost the ability to ask the question at all. Three compensations, written down so a later reader does not mistake this for an oversight:

1. **The role gate in middleware is untouched.** Role is derived from the name inside the *signed* cookie, so a deleted member still never reaches the portfolio, the alerts, or `/api/users` — they get 403 as before.
2. **`requireUser()` does the existence check on the Node side**, and every route that needs to know *who* is calling goes through it (`/api/me`, `/api/watchlist`, `/api/screen`, `/api/screen/last`), returning 401 `ACCOUNT_GONE`. `page.tsx` turns that 401 into a redirect to `/login` rather than rendering a half-broken app.
3. **Member sessions are 7 days, the owner's 30** (`sessionMsFor()` in `session.ts`). What actually leaks is the residue: pure market-data routes that never ask for identity keep answering a deleted member's cookie until it expires. Measured, not assumed — `/api/feargreed` still executed for a deleted member. The short session is the bound on that window.

#### Password storage

scrypt (`node:crypto`), **a fresh 16-byte salt per user and per password change**, compared with `timingSafeEqual` — `===` returns at the first differing byte and that timing is measurable from outside. An unknown username still runs a **dummy hash** so a wrong name and a wrong password take the same time; otherwise the login form becomes a username oracle. The store is written tmp-then-rename so a crash mid-write cannot leave a truncated file where everyone's account used to be.

`listUsers()` returns only `{name, createdAt, updatedAt}` — never the salt or the hash, not even to the owner. `updatedAt` is shown on the management screen as "password last changed", which is the only reason it exists.

**Login never says which field was wrong** (`WRONG_LOGIN`), and `GET /api/session` was **removed**: it had returned the owner's username to prefill the form, on a route that is necessarily reachable without a session — handing a brute-forcer half the credential. The form prefills the literal string `owner` client-side instead, which tells an attacker only what the default already is.

#### `APP_USERS` is now a one-time seed, not a source of truth

The env var is read **only when the store file does not yet exist**, to migrate #119's accounts into hashed form. After that, editing it does nothing. That is deliberate and it is the interesting half: if the env var stayed authoritative, deleting someone in the app and then redeploying would silently **resurrect** them. A test pins exactly that.

#### Forgot password: a one-time code the owner hands over

The owner could already reset a member's password from `/accounts`, but that
means inventing a password and then *transmitting* it — and a password sent
over a messaging app stays in that thread forever. The code flow inverts it:
the owner hands over a short-lived token, the member chooses their own
password, and the owner never learns it.

`createResetCode()` issues an 8-character code, returns it **once**, and
stores only a scrypt hash with its own salt and a 30-minute expiry.
`redeemResetCode()` verifies it, rotates the password salt, and deletes the
code. `/api/users/reset-code` (owner-only, inherited from `/api/users`'s
prefix in `OWNER_ONLY`) issues; `/api/password-reset` (in `OPEN`) redeems.

**The owner can never have a reset code, and that is the whole security
argument.** The redeem endpoint has to be reachable without a session —
someone who forgot their password cannot log in first — so it is open to the
internet. If a code could reset `APP_PASSWORD`, a leaked code would not cost
one member account; it would hand over My Portfolio, i.e. real Schwab
positions. `createResetCode()` refuses `OWNER` outright and `redeemResetCode()`
never even looks the owner up. Owner recovery is changing `APP_PASSWORD` on
Render, which is documented in `DEPLOY.md` and stated on the login screen
itself — otherwise the owner waits for a code that cannot exist.

Four smaller decisions, each of which was a real choice:

- **The alphabet excludes I, L, O, 0 and 1.** The code is read aloud down a
  phone. A mis-heard `O`/`0` is indistinguishable from a made-up code on the
  screen — the member just sees "wrong code" and has no idea why.
- **Rejection sampling, not modulo.** `randomBytes % 31` looks tidy but 256 is
  not a multiple of 31, so the early letters would come up more often and the
  code would quietly lose entropy. Bytes ≥ 248 are discarded instead.
- **`expired` is reported; everything else collapses into `bad-code`.** The
  app's rule is never to reveal which usernames exist, so unknown name / no
  code issued / wrong code all return one message. But "expired" is only ever
  said to someone who *typed the right code*, i.e. someone already holding it —
  they learn nothing new, and without it they would retype a dead code forever.
  An unknown user still runs a dummy hash, same as `verifyPassword`.
- **A too-short new password does not consume the code or a rate-limit try.**
  The check runs *after* the code verifies, so fumbling your own new password
  does not cost you the code you were just given.

`lib/ratelimit.ts` exists because this endpoint needed the counter
`/api/session` already had. Copying it would have accepted two copies that
drift, and the one that drifts is the one nobody looks at — which is the one
holding a door open. One mechanism, **separate buckets per door**: a member
fumbling a reset code must not use up the owner's login attempts. Verified by
measurement, not assumption — five wrong codes lock the reset door while login
still returns 200.

#### Activity: who is in the app, and what they have used (`src/lib/activity.ts`)

The owner asked for this the moment a family account existed: *"tôi muốn có
thêm phần thông báo để coi member đang sử dụng và đã sử dụng gì trong app"*.
It renders as an **Hoạt động** section at the top of `/accounts` (owner-only,
inherited from `isOwnerOnlyPage`), plus one Telegram line per member login.

**Two stores, deliberately not one.** `activity-presence.json` is a *slot*
per user (last seen, current tab, overwritten); `activity.log` is an
append-only JSONL *list* of things done. Merging them is what would kill the
feature: a "still on the Heatmap tab" heartbeat fires dozens of times an hour
and would bury the handful of entries worth reading — the Form 4 drowning 8-K
shape from #148, different source.

#### Module-level state is NOT shared across routes — measured, and it caused a real bug

The first version kept the whole log in RAM and flushed to disk on a 5-second
debounce. That is wrong here, and the measurement is worth keeping because it
applies to **every** module in this repo: `next start` bundles each route
separately and webpack **inlines a copy of the imported module into each
route bundle** — `grep -c "activity.log" .next/server/app/api/{activity,users/activity,watchlist}/route.js`
returns 1 for each, i.e. three separate copies. So module-level state is
per-route: each route has its own RAM store, and one route writing the whole
file **erases** what another route just wrote.

It showed up immediately: deleting an account (`/api/users`) and then reading
the log (`/api/users/activity`) still showed that person as "in the app now".

The fix is to have no RAM store at all. Each event is one `fs.appendFile`
(`O_APPEND`, so concurrent writers from different route bundles queue behind
each other instead of clobbering), and merging/pruning moved to **read** time.
That is also what every other store here already does — `scan-store.ts`,
`lt-store.ts`, `userstore.ts`, `watchlist.ts` all read-modify-write per
request and keep nothing across calls.

Module state survives in exactly one place, `loginPingDue`, and only because
**every** login goes through the single `/api/session` route. That is where it
is correct; do not widen it. The same caveat applies to the other in-RAM
caches in this repo (`listVoices`'s hour cache, the news-brief `Map`): they
work because one route uses them, not because the process shares them.

**Written on the server, inside the code that does the work.** Every
quota- or money-spending route logs its own event, with identity taken from
the middleware-set header (`currentUser` / `requireUser`), never from the
body. The browser is allowed to say exactly one thing — which tab it has
open — and that name must be in an allow-list. `TABS` therefore moved out of
`page.tsx` into **`src/lib/tabs.ts`** (pure, no `node:fs`, so a client
component can import it): two copies of that list is two copies that drift,
and the drift here is silent — add an eighth tab, forget the server's copy,
and a normally-working member is rejected and shows as "tab unknown".

**The two gates point in opposite directions, which is why there are two
routes.** `POST /api/activity` (the heartbeat) must be **open to members** —
they are the thing this screen exists to watch — and that is safe because it
only *writes* the caller's own slot and always answers `{ok:true}`, carrying
not one word about anyone else. The *read* is `GET /api/users/activity`,
sitting under the `/api/users` prefix that `OWNER_ONLY` already gates, so
there is no second list to drift — the same trick `/api/users/reset-code`
uses.

**No new env var**: both files are derived from `SCAN_PATH`'s directory
(`activity.log` and `activity-presence.json` beside `last-scan.json`), the
`lt-store.ts` route around the `USERS_PATH` trap. The log is compacted in the
**write** path when it passes 512 KB (one `stat`, cheap) rather than only when
read: the owner may not open the screen for weeks, and a file growing without
bound on `/var/data` is a silent time bomb. A truncated last line (the server
killed mid-append) is skipped by `parseLog` rather than failing the parse —
one bad line must not erase everyone's history.

Three rules keep the log readable, each pinned by a test:

- **Identical consecutive events merge at read time** into one row with a
  count. Pressing the same symbol five times in three minutes is one thing
  done, and five identical rows push four other things off the screen. Only
  *adjacent* runs merge: if something else happened in between, the two runs
  stay separate, otherwise the chronology on screen is a lie. Merging happens
  **before** pruning, so a run of fifty takes one slot in the cap rather than
  fifty.
- **The per-user cap (200) is applied before the total cap (800).** The owner
  uses the app all day, so a lone total cap would let the owner's own
  activity evict every member row — exactly what this screen exists to show.
- **A broken timestamp is dropped**, not kept: every comparison against `NaN`
  is false, so it would live forever while occupying a real row's place.

**What is deliberately not logged**: reading a table, scrolling, switching a
sub-tab (they cost nothing and would drown the rest), and
`/api/ai/profile-translate` (automatic, cached per symbol forever, and the
same user action already logs an `analyze` row — two rows for one action is
noise). What *is* logged is the spend: scans, Analyze, Ask Claude, "why did
it fall", the news brief, headline translation, the AI voice (in
**characters**, because that is ElevenLabs' billing unit — "pressed Listen"
does not answer how much it cost — and logged *before* synthesis, since a
failed call is still a press of a money-spending button) and watchlist edits.

**The heartbeat only fires while the browser tab is visible**, every two
minutes, under the 5-minute `ONLINE_MS` window. A window forgotten in the
background is not "using the app"; reporting anyway would show someone online
all night. `visibilitychange` re-pings at once so coming back shows up
immediately rather than after two minutes.

**Telegram is for member logins only** — telling the owner they themselves
just logged in is noise, by `alerts.ts`'s own standing rule — at most one
message per person per 30 minutes, and it never blocks the login response. It
deliberately does **not** go through `sendAlerts()`: that machinery has
trading-day dedup, severities and web push because it exists for things you
must act on, and mixing a login into it makes the important look like the
unimportant. `postTelegram()` was extracted so both paths share one way of
talking to Telegram, same reasoning as `ratelimit.ts` and `cleanForSpeech()`.

**One text trap, fixed before it bit.** Telegram's Markdown reads `_` as
italics and `NAME_RE` *allows* underscores, so a legitimate name like `vo_1`
would leave an unclosed entity and Telegram would **reject the whole
message** — a notification lost silently. The name goes in backticks, and a
test pins that nothing outside the backticks contains an underscore. The send
itself is **unmeasured**: `api.telegram.org` is egress-blocked from the
sandbox, so one real member login in production is the measurement.

**Deleting an account also clears its presence** — otherwise the person just
removed still shows as online for five minutes while their next heartbeat is
already getting a 401, i.e. the screen states something that has stopped
being true. Their **history stays**: what they did still happened.

The panel resolves every "how long ago" against the **server's** clock
(`now` comes back with the payload), because a phone a few minutes off would
otherwise show someone sitting right there as having left. An unknown event
kind prints the server's own code rather than the i18n key, the `ruleLabel()`
idiom. And three honest lines sit under the table: what is recorded, what is
not, that it is kept 14 days, and that the log starts at the deploy that
shipped it.

#### Load-bearing, easy to undo by accident

- **The session cookie carries the username** (`user.expiresAt.signature`), inside the signed payload. Renaming it breaks the signature — verified by a test that rewrites `vo.` to `owner.` and expects rejection. The old two-part cookie format is refused outright rather than assumed to be the owner, so the first deploy after this logs everyone out once.
- **`middleware.ts` always overwrites `USER_HEADER` on every path that passes** (`pass()`), including the no-password and phone-app branches, and `strip()` deletes it on the unauthenticated ones (`/login`, `/api/session`, `/api/auth/status`, CORS preflight). A single branch that forwarded the client's own header would let a member send `x-ps-user: owner` and become the owner. Tested with curl — the spoofed header still resolves to `{"user":"vo","role":"member"}`.
- **The owner-only list lives in middleware, not in each route.** A new portfolio route that forgets its own check is still gated; `/api/users` and the `/accounts` page are on it, so the management screen and its API have exactly one gate rather than two that can drift. `/api/auth/status` is deliberately *not* — Render health-checks it and it leaks no numbers. `/api/alerts` *is*, because subscribing to web push there would deliver the owner's ITM/sizing alerts to a member: the same data leaking through a different door.
- **Members hitting an owner-only *page* get a redirect, not a 403.** A 403 on a navigation renders as a broken app; the API keeps the 403, which is what a curl deserves.
- **`OWNER_ONLY_WRITES` gates a path's *writes* only (#192).** `isOwnerOnly(pathname, method)` is method-aware: `/api/darkpool`, `/api/optionflow` and `/api/congress` stay readable by members (the tab is the household's) but their `POST` — the "Sync now" button, which calls UW with `force: true` past the market-hours gate and the 1-in-4 throttle — is the owner's, because it spends the owner's UW quota and #78 measured that this exact button can exhaust it in a day, taking every UW feature down with it. The panels hide the button for members (`role` prop from `page.tsx`); the middleware is the real gate, measured with a spoofed `x-ps-user: owner` still getting 403. `/api/insiders?force=1` is deliberately not on the list: SEC is free. `/api/uwprobe` joined `OWNER_ONLY` in the same PR — it predates family accounts and was the one paid-key probe missing from the list.
- **Every symbol-named cache file goes through `symbolFileKey()` (`lib/fskey.ts`).** `history.ts` and `md-fmp.ts` used `symbol.replace('/', '_')`, which replaces the *first* slash only, so a symbol such as `A/B/../../x` became `A_B/../../x` and `path.join` walked out of the cache directory — and `/api/longterm/why` hands `row.symbol` from the client body straight to `technicalSnapshot()` with no `normalizeSymbol()`. Whether Schwab returns 200-empty for a garbage symbol (which is what would turn the read into a *write* at a caller-chosen path, e.g. over `/var/data/token.json`) is unmeasured; the path bug is certain, and it is fixed at the disk boundary rather than per route for the same reason the role gate lives in middleware. Legit names are byte-identical to before (`BRK/B` → `BRK_B`, `$SPX` → `$SPX`) so no cache is orphaned.
- **`POST /api/activity` is open to members on purpose, and `GET /api/users/activity` is not.** The heartbeat has to be callable by the very people the activity screen watches, and it is safe only because it writes the caller's own presence slot and returns nothing about anyone else. Moving the read out from under the `/api/users` prefix, or "tidying" the two into one route, hands a member the whole household's log.
- **The activity log is append-only, and keeping it in RAM would break it silently.** Routes are separate webpack bundles with separate copies of `src/lib/activity.ts`, so a module-level store is per route and a whole-file write from one route erases another's events (measured — see the activity section). Appends and read-time merging are what make it correct; "optimising" it back into an in-memory store with a debounced flush reintroduces the bug.
- **`TABS` lives in `src/lib/tabs.ts`, not in `page.tsx`.** The server validates the heartbeat's tab name against it. Re-inlining the list in the page recreates a second copy whose drift is silent: a tab the server does not know is rejected with a 400 and the owner's screen reports "tab unknown" for someone using the app normally.
- **`clientIp()` takes the *first* X-Forwarded-For entry, and that is client-controlled if Render appends rather than overwrites.** Measured locally: a request carrying `X-Forwarded-For: 203.0.113.9, 10.0.0.1` is keyed as `203.0.113.9`, so if the proxy preserves the incoming header the login rate limiter can be bypassed by rotating a fake first entry. Not changed blind: taking the *last* entry is right for a single trusted proxy hop and wrong if a CDN sits in front (everyone shares one bucket and a stranger's failures lock the owner out). `/api/me` now returns `ip` and `xff` for the caller so the owner can read the real chain in production; decide from that reading.

Per-user state is deliberately narrow: watchlists (`{ [user]: string[] }`, and a flat array on disk still reads as the owner's — the Render disk holds the owner's real list in that old shape) and saved scans (`user:universe`, with the bare old keys still readable by the owner only). `allWatchlistSymbols()` is the union, used by the Form 4 background sync so a member's tickers are not permanently blank. `startScan` refuses to hand a running job to a *different* user — joining is there to protect the rate limit, but the job carries the starter's watchlist and filters, so serving it to someone else is serving wrong results silently.

`USERS_PATH` must point at `/var/data` on Render. Render does **not** add a new env var to an already-created service, so this is a manual step — the same trap `WATCHLIST_PATH` documents in `DEPLOY.md`, and with a worse failure: accounts land in the build directory and vanish on the next deploy while the app keeps running as if nothing happened.

### My Portfolio: read-only, live-synced, no manual entry

`src/lib/positions.ts` + `src/app/api/positions/route.ts` map Schwab's raw `/accounts?fields=positions` response into two shapes this app tracks: short cash-secured puts and long equity/ETF. Everything else (calls, long puts, short stock, other asset types) is pushed to a `skipped` list with a reason, not silently dropped. Both of the account owner's Schwab accounts are combined into one flat list (a deliberate choice, not a limitation).

**Cost basis is the one field that took three iterations to get right** — `p.cost` reads `averageLongPrice`, not `averagePrice`. Verified by direct comparison against the real Schwab app: `averagePrice`/`taxLotAverageLongPrice` is Schwab's "Cost" column (tax-lot adjusted, not what P/L is computed from in their own UI); `averageLongPrice` is their "Trade Price" column, confirmed to match exactly across every symbol in a live account. `longOpenProfitLoss` looked like a second, independent source of truth but turned out to itself be derived from `averagePrice` — using it just reproduced the same wrong number under a different field name. P/L is now always self-computed from `(value − cost × shares)`, never trusted from a Schwab-computed P/L field directly.

Realized (closed-lot) P/L (`src/lib/realized.ts`, `src/app/api/realized/route.ts`) is **not** live data — Schwab's positions endpoint only knows what's currently open, and reconstructing realized gains from raw transaction history (FIFO-matching every buy/sell) turned out to require tax-lot and wash-sale adjustments that aren't recoverable from the transaction log. It reads instead from `data/realized/*.csv`, Schwab's own "Realized Gain/Loss - Lot Details" export — static snapshots the account owner re-exports and drops in by hand when they want the number to update. The `asOf` date from the report header is surfaced on screen for exactly this reason: so a stale snapshot never silently looks current.

Earnings-date awareness (the "Needs attention" tile) depends on `data/earnings.json`, which Schwab's API does not provide at all. It's built by `scripts/earnings-sync.js` (Yahoo → Nasdaq → Schwab-estimate fallback, run manually, needs network) **for symbols in `data/watchlist.json` only**. A held position whose symbol was never added to the watchlist has no earnings data and cannot be warned about — this is surfaced explicitly (`earningsUnknown` per row, `summary.earningsDataGap` listing affected symbols) rather than silently reading as "nothing upcoming."

### One rulebook for the page and the alerts (`src/lib/portfolio.ts`)

`/api/positions` used to hold all the reading and computing inline. It was extracted wholesale into `loadPortfolio()` so the background alert checker runs the *same* code — duplicating it would let the phone and the screen drift into saying different things about the same position. The route is now a thin wrapper that only maps `PortfolioLoadError` onto its two statuses: session expired (401, press reconnect) versus missing Accounts and Trading approval (502, ask Schwab). Those need opposite fixes, so they must not collapse into one error.

### Four position kinds, and why they need separate maths

`positions.ts` recognises short put, short call, long put and long stock. Long calls stay skipped (a directional bet, not part of the put-selling lifecycle). The three tables in My Portfolio are separate because the arithmetic genuinely differs, not for layout:

- A **short call** mirrors a short put. A put fears price falling through the strike (you must buy); a call fears it rising through (shares called away). So `itm` and `cushion` invert. Whether it is *covered* decides the whole risk profile, so shares held per symbol are counted and printed beside the ticker.
- A **long put** is insurance: you paid a debit, so P/L is `value now − what you paid`, the reverse of `credit − buyback`. In the money there is **good** news, so it renders green and is excluded from the ITM warning count.

Two summary rules that are easy to get wrong: call credit **does** count toward "credit received" (money in the account), but call collateral **does not** count toward "cash secured" — a covered call ties up shares, not cash, and those shares are already in their own tile. Counting them double-counts. Position sizing reads short puts only, same reason.

**`osiSymbol()` takes a required `right: 'P' | 'C'`, deliberately with no default.** It once defaulted to `'P'`, from when only puts existed. Adding short calls missed the one call site, so a sold call was priced off the *put* at the same strike — a contract the account does not even hold. Nothing failed: the symbol was well-formed, the quote came back, the arithmetic ran, and the row looked plausible. It was caught only by comparing against the Schwab app. A default that silently picks one of two contracts cannot be right; making it required turns the same mistake into a compile error.

### Vol surface on held positions (`src/lib/volwatch.ts`)

The same term-structure and skew checks the screener uses as gates, pointed at what is already open — the day-to-day question is whether the market is starting to price trouble into something you are already short. `BACKWARDATION_BELOW` and `SKEW_Z_ABOVE` are shared constants so gates and warnings cannot drift.

Cached on a **15-minute** clock rather than the panel's 60-second price refresh, because the two differ in cost by an order of magnitude: prices are one shared `/quotes` call for the whole account, the vol surface is one chain request *per symbol*. Reads are served from cache immediately even when stale and refresh in the background, so `/api/positions` keeps its response time. A failed refresh keeps the last good reading rather than blanking it.

### Position sizing (`src/lib/exposure.ts`)

Four limits against account value: 5%/symbol, 20%/sector, 50% total cash-secured, 30% cluster. The first three read off already-synced data. Cluster exposure is the real work — 60 sessions of daily bars per held symbol for pairwise correlation, reusing `lib/history.ts` (extracted from the scan route) so overlapping symbols cost nothing extra.

The spec's own cluster formula is underspecified — read literally it double-counts with no ceiling. The interpretation implemented here, and documented in the code: for every pair, `sqrt(collateral_a × collateral_b) × corr_ab`, summed over all pairs ÷ account value, so two fully-correlated equal positions contribute their combined size once. Correlation stays **signed**, so a hedge lowers the number instead of being ignored.

### Insider buying from SEC (`src/lib/sec.ts`, `form4.ts`, `insiders.ts`)

Form 4 is the filing an officer or director must submit within two business
days of trading their own company's stock. Only transaction code **P** counts
here — bought on the open market with their own money. Granted stock, exercised
options (code M) and shares handed back for tax are compensation, not
conviction. Purchases under a **10b5-1 plan** are excluded too: the flag is
`<aff10b5One>` at document level, and a filing can be all-code-P and still be a
plan adopted months earlier that says nothing about today.

Four traps, each confirmed against real filings pulled from SEC rather than read
off the docs — all four fail silently rather than loudly:

- `filings.recent` is a bundle of **parallel arrays**, not a list of filings.
  `form[3]` describes the filing whose number is `accessionNumber[3]`. Reading
  it as a list of objects yields empty, not an error.
- `primaryDocument` does **not** point at the XML. SEC gives
  `xslF345X06/form4.xml`, where the prefix is its own HTML-rendered copy. The
  raw file is the same name with the prefix stripped — and the name is not
  fixed (`form4.xml` for one filer, `tm2618008-1_4seq1.xml` for another), so
  strip the prefix, never hardcode the name.
- The `Archives` path wants the CIK with leading zeros **removed** and the
  accession number with dashes **removed** — both the opposite of what
  `data.sec.gov` wants, which needs the CIK zero-padded to ten digits. Hence
  `padCik()` as one named function, and a test that reproduces a known-good URL.
- SEC writes booleans **two ways**. The same `<aff10b5One>` is `0` in one filing
  and `true` in another; `<isDirector>` likewise. `=== 'true'` misreads half the
  filings in the dangerous direction — a pre-scheduled plan counted as
  conviction buying. Everything boolean goes through `secBool()`.

Three cache layers matched to how often each thing changes: the ticker directory
(a day), a company's filing list (a day), and an individual Form 4 — which
**never changes once filed**, so it is fetched once and kept forever. That last
one is why the cost falls over time. `INSIDER_PATH` is on `/var/data` for the
same reason.

**Schwab writes multi-class tickers with a slash (`BRK/B`, `BF/B`) and SEC does
not.** Six other modules already normalise it — Finviz and Yahoo to `-`, share
links to `.`, three cache layers to `_` — and `sec.ts` was the one that never
did, so `ciksFor` missed both symbols. The damage was not a blank: `syncInsiders`
files every `missing` symbol as `noFiler: true`, the *definitive* "no Form 4
filer exists" answer meant for ETFs. So the app stated something confidently
false about two real listed companies, silently, from the day Form 4 shipped.
It survived because every self-diagnosing check in this repo inspects the
*external* data; none inspects our own normalisation of the input.
`secTickerCandidates()` now tries `BRK-B` → `BRK.B` → `BRKB` → `BRK/B`, the same
"try the plausible spellings" posture as Schwab's index symbols and CBOE's file
names, and tests pin all three conventions so which one SEC actually uses (still
unmeasured — `www.sec.gov` is egress-blocked) no longer decides correctness.
`syncInsiders`'s 24-hour `maxAge` re-checks the bad records within a day of
deploy, so unlike #134 there is nothing to migrate.

Counts distinct **buyers**, not purchases (keyed on filer CIK, since names are
not written consistently): one person buying five times is one person, five
people buying once each is a much stronger signal.

The empty-table problem is the sharpest instance of the degradation idiom in
this repo. Four states must not look alike, because each needs a different fix:
never asked / no Form 4 filer exists at all (ETFs) / SEC was asked and refused /
SEC answered and nobody is buying. Only the last is good news. `unavailable`
returns a **code**, not a sentence — it was hardcoded Vietnamese at first and
went straight into the English UI, caught by rendering the page, not by a type.

Worth knowing when reading results: Apple's last 15 filings contained no code-P
purchase at all. For a mega-cap that is the normal state, not a gap.

The daily sync rides the alert loop's timer but deliberately sits **outside**
`runOnce()`: alerts stand down outside market hours and switch off with no
channel configured, while Form 4s are filed at any hour. Gating filings on
either condition would silently stop collecting them.

### Congress trading (`src/lib/unusualwhales.ts`, `congress.ts`)

Members of Congress and their families must disclose stock trades within 30-45
days under the STOCK Act. Amounts are only ever a **range** (`"$1,000,001 -
$5,000,000"`), never an exact figure — that's the law, kept as a string
verbatim rather than parsed into a number.

Sourced from Unusual Whales (`UW_API_KEY`, a paid feature that self-disables
without it, matching the Telegram/web-push pattern), not scraped from the
government's own disclosure sites — those exist but aren't structured data.
Two free alternatives (QuiverQuant, CapitolTrades) were checked first and
rejected: both show the data on their own website for free but gate the
*API* behind an Enterprise/contact-for-pricing tier with no self-serve key.

**The one trap, confirmed against a real API call:** `/api/congress/congress-trader`
defaults its `name` parameter to `"Nancy Pelosi"` when omitted — calling it
without a name to get "all of Congress" silently returns just one politician's
trades. The same shape of mistake as `osiSymbol()`'s old `right: 'P'` default.
The endpoint actually used, `/api/congress/recent-trades`, has no such
parameter at all.

Pulled as one **global** feed (not per-symbol): Congress trades are rare
enough that calling once per tracked symbol across ~500 names would cost
far more than paging back through the shared recent-trades stream and
filtering to tracked tickers in-app. Sync walks pages until it hits one
that's entirely trades already on disk (caught up) or a fixed page cap
(cost ceiling on a first cold run), assuming the feed sorts newest-first —
undocumented but the only sane reading of an endpoint named "recent".

Same tab as Insider Trade (Form 4), not a new one: both answer "who's
buying," just from different populations (Congress vs. corporate officers).
Same self-disabling posture as the rest of the paid/optional integrations —
and more so than usual, since the key on hand is a 7-day trial, not a
purchase, and can stop working at any moment regardless of what the code does.

#### The disclosure lag is the number the tab was missing

The panel's own text said trades are disclosed "within 30-45 days", which is
the **statutory ceiling**, not what actually happens. Measured on real
recently-disclosed records, the Senate median is around **116 days**, and in a
250-record sample **none** were trades from the last 7 days. A table headed
"who is buying" that is really "who bought four months ago" does not just omit
a fact — it invites a wrong decision.

So `disclosureLagDays()` (transaction date → filing date) and `medianLag()`
are computed, and the panel prints the median **above** the table, measured
from the records actually on screen, with 30-45 named as the ceiling it is.
Each symbol row carries its own median in a column. Two rules the arithmetic
follows and the screen depends on: a missing `filed_at_date` yields `null`,
never `0` (a `0` on screen reads as "disclosed the same day", i.e. turns *not
known* into a confident falsehood — the degradation idiom again); and a
**negative** lag, meaning the feed says the filing predates the trade, also
yields `null` rather than printing an impossible number that looks real. The
median, not the mean, because one record three years late drags a mean but not
a median.

#### `tradeSide()` is the same trap `flowSide()` was

`txnType === 'Sale' ? sell : buy` is a silent mis-count. While the panel only
printed the word, an unrecognised type rendering as "Purchase" was cosmetic.
Once buys and sells are **counted by side** to draw a bar, the same line turns
every unknown value into a wrong number that looks right. UW writes
"Purchase", "Sale", "Sale (Partial)", "Sale (Full)", "Exchange" — and adds
values without notice. `other` is a real side, the screen names its count when
non-zero, and a test pins `"Exchange"` and `"mystery-type"` landing there
rather than in buys.

#### Photos: the format check *is* the measurement

Portraits come from the public-domain `unitedstates/images` repository, which
is keyed by **Bioguide ID**. **Measured 2026-09-17** (`unitedstates.github.io`
is now on the allowlist): `P000197`, `S000148` and `M000355` all return **200
`image/jpeg`** at `/images/congress/225x275/<id>.jpg`, and a Bioguide-shaped
but non-existent id (`X999999`) returns **404** — so the URL template is right
and a wrong id fails cleanly rather than serving something else. What is still
unconfirmed is the half this app does not control: whether UW's
`politician_id` *is* a Bioguide ID. So `politicianPhoto()` does not guess: it
returns a URL only when the id matches `^[A-Z]\d{6}$`, and `null` otherwise,
and the panel draws an initials circle for every `null` **and** for every
image that fails to load. There is no path that renders a broken image, which
would read as "the app is broken" rather than "no portrait". Verified in a
real browser with egress blocked: every `<img>` failed and every one fell back
to initials, zero broken images.

The check lives in `/api/congress` rather than in the panel, because the panel
is a client component and `congress.ts` imports `node:fs`. Computing it in the
route keeps the regex in exactly one place; copying it into the component
would have created a second copy, and the copy is the one that drifts.

Buy/sell here **does** use `--credit`/`--risk`, unlike Options Flow's call/put.
Call vs put is classification; buy vs sell is direction of money, the same
thing the green/red rule in `ColorLegend.tsx` governs everywhere else. What
that colouring invites is wrong, though, so the legend says it outright: a
sale does **not** mean the member knows something bad — most are blind trusts,
rebalancing or selling to pay tax, and many accounts are run by a family
member. Same posture as `of.keyCaveat`.

Unknown `issuer` values print **UW's own word**, not `cg.issuer.xxx`, for the
same reason `ruleLabel()` exists in Options Flow: `t()` returns the key on a
miss, and UW adds values without notice.

#### Two views, because there are two questions

The owner's reference was `capitoltrades.com/politicians`: a grid of member
cards, each a large round portrait with a party-coloured ring, name,
chamber/party/state and a small stats block. A table sorted by *symbol*
answers "who touched this ticker" and cannot answer "what is this person
doing", however many columns it grows. So the panel has a `By symbol` /
`By member` toggle, and `byMember()` regroups **the payload already on
screen** rather than adding a second endpoint — a second computation path is
a second number that can disagree with the table beside it.

One column the reference has and this deliberately does not: **total volume**.
The STOCK Act only permits a range, so any dollar total is that site picking a
point inside each range. Trades are counted instead, because that can be
counted exactly, and the screen says why — otherwise the absence reads as
missing data rather than as a refusal to invent a number.

`party` and `state` are parsed **tolerantly and are unverified**: it is not
confirmed that `/api/congress/recent-trades` carries them (no network here).
Absent, `partyClass()` returns null and the portrait gets no coloured ring.

**`syncCongress()` overwrites stored records, and skipping them was a
90-day-invisible bug.** The loop used to write a trade only when its key was
absent. A record already on disk was parsed by an *older* build, so it is
missing exactly the fields most recently added — `party` and `state`. Adding
the code to read them therefore changed nothing on screen until every old
record aged out of the 90-day window, and the empty result was
indistinguishable from "Unusual Whales does not send a party". Records are now
rewritten on every sync; `saved` still counts only genuinely new keys and
`allSeenAlready` is still computed before the write, so paging and the
catch-up stop are unchanged. A test pins the backfill.

**"No photo" and "no party" now say which of four things happened**, because
on screen they were one initials circle and the fixes are completely
different: never synced since the app learned to read the field / synced and
the id is not Bioguide-shaped / synced and there is no party field / it works.
The panel names the real `politician_id` verbatim, taken from the records
already displayed rather than from `lastRun` (which lives in RAM and is empty
after a deploy — making the owner press Sync to read something already on
screen is pure waiting). `CongressRun` also carries `sampleKeys`, UW's real
field names measured at sync time: the `/api/uwprobe` idiom applied in place,
so the next change is written against a measurement instead of remembered
docs.
Party is never inferred from a name or a state — that would fabricate a
political fact about a real person, and a guessed ring looks exactly like a
correct one. The ring reuses `--gexput`/`--gexcall`, already defined in all
three theme blocks: party is classification, like call/put, so `--credit`/
`--risk` would read as "this party good, that party bad", and reusing existing
tokens keeps the change out of the three-block editing trap.

#### Three rendering bugs the owner saw that reading the CSS could not

All three were found by scrolling and screenshotting the real page, not by
reading the file — the same lesson as the `.hint.hint-warn` specificity trap,
and the reason this repo keeps a browser in the loop.

**A sticky column with `z-index: auto` does not stay on top.**
`.pftable th:first-child, td:first-child` is `position: sticky` with an opaque
background, and the comment above it says the background is what stops text
bleeding through. That is only half true: a sticky box at `z-index: auto`
creates no stacking context, so any *later* sibling cell that is itself
positioned paints **over** it. The buy/sell bar, the call/put bar and the
portrait circles are all positioned elements. Scroll the table left and the
ticker gets covered by a red bar and half the words "không rõ" — the pinned
column, whose entire job is to say which row you are reading, was being
overwritten by the row. `z-index: 1` on the column and `2` on the header
corner fixes it. **This is app-wide, so Options Flow had the identical bug**
and is fixed by the same two lines.

Also written out on that rule: `padding-left: 10px`. Without it the cell used
the browser's 1px default and the ticker sat flush against the card edge; the
`padding-right: 10px` sitting right beside it shows the original intent was
even padding, only half-written.

**Overlapping avatars is right for photos and wrong for initials.** The face
stack used `margin-left: -8px`, the usual "group of people" treatment. It is
safe for photographs — the outer edge of a portrait is hair and background —
but the fallback circle is *centred text*, so the next circle covered the
second letter: "NP" (Nancy Pelosi) rendered as "NF", "BS" as "B5". A control
whose whole purpose is to say *who* was printing the wrong name. Since most
circles are initials until portraits resolve, the stack now uses a 3px gap:
~33px wider for four faces, and never wrong.

**A nested `nowrap` table sets its parent table's width.** The 8-column detail
table lives in a `<td colSpan={7}>`, so expanding one row grew the outer table
from 640px to 832px on a phone — "kéo qua trái dài quá". A bare
`overflow-x: auto` on a wrapper does **not** help, because the parent cell
still sizes to its content. Six variants were measured; the two that work are
`max-width: 0` on the cell and `width: 0; min-width: 100%` on the wrapper.
Letting the cells wrap also holds the width but squeezes the detail table to
625px with columns touching, so the wrapper trick wins: the detail keeps its
full 817px and scrolls in its own box while the outer table stays at 640px.

**`loading="lazy"` turned the portrait fallback into the bug it was meant to
prevent.** The first version picked *either* an `<img>` *or* an initials
circle, switching on `onError`. A portrait below the fold is never fetched, so
`onError` never fires, so the fallback never runs — and the card renders an
**empty circle**, which is precisely the "the app is broken" reading the
fallback exists to avoid. Caught in a full-page screenshot, not by reasoning
about the code. The fix is structural rather than another state: the initials
are always drawn and the image is layered **over** them, so not-yet-loaded,
failed and no-URL all render identically. Measured with the page unscrolled
and two images still pending: zero empty circles.

### Options flow and dark pool (`src/lib/optionflow.ts`, `darkpool.ts`)

Two more Unusual Whales signals in the same Insider Trade tab, both answering
"what is smart money doing right now" rather than "who is behind this trade" —
Form 4 / Congress trading. Both are short-lived on purpose: 14 days, not the
90 used elsewhere, because a notable option sweep or a large dark-pool print
from last week says nothing about today.

**Different sync shape from each other, confirmed against real API calls
before either was built:**

- Options flow uses `ticker_symbol`, a real comma-separated filter parameter
  (`?ticker_symbol=AAPL,MSFT` returns only those two tickers — verified, not
  assumed) — so tracked symbols are sent in batches of ~50 per request rather
  than pulled as one global feed and filtered in-app the way Congress trading
  is. `flow-alerts` also carries a real `id` (a UUID) per record, unlike
  Congress trading where UW returns no transaction id at all and a composite
  key has to be built from several fields.
- Dark pool's `/recent` endpoint has **no** ticker filter at all (confirmed);
  only `/api/darkpool/{ticker}` does, so this one calls once per tracked
  symbol rather than batching. More requests, but the alternative — pulling
  the market-wide `/recent` feed and filtering client-side — risks a print
  scrolling out of the "recent" window between one 15-minute sync and the
  next, for a feed that has no shortage of volume. Records carry a real
  `tracking_id` for dedup, same as flow-alerts' `id`.

**Real incident, not a hypothetical:** per-symbol calling plus the alert
loop's 15-minute heartbeat, running 24/7 with no market-hours gate, meant
dark pool alone made ~503 tracked symbols × 96 cycles/day ≈ 48,000 requests
— blowing straight through UW's 30,000/day cap from this one endpoint,
confirmed on the account's own UW API dashboard (`/api/darkpool/:ticker` at
91.9% of 30-day usage, one day fully exhausted by 5pm ET). The original
code comment claiming dark pool/options flow signals "appear regardless of
hour" was simply wrong — both only occur while the exchange is open. Fixed
two ways, stacked: `syncDarkpool()`/`syncOptionFlow()` both take a `force`
parameter and skip entirely (recording `skipped: 'market-closed'` rather
than silently doing nothing — same idiom as `alerts.ts`'s `inMarketHours()`
skip) unless `force: true`, which only the "Sync now" button passes; and
`alert-runner.ts` additionally throttles the *automatic* dark pool call to
1 in every 4 ticks (~60 minutes) since it alone costs a full request per
symbol with no batching, unlike options flow which stays on the full
15-minute cadence because its 50-symbol batching keeps it cheap regardless.

Dark pool is additionally filtered to prints above `MIN_PREMIUM` ($1M) on
both sides — passed as a query param to UW *and* re-checked against the
response, since it was never confirmed the `/{ticker}` endpoint actually
honors that filter server-side the way `/recent` does. Without a floor, one
liquid stock alone would produce more prints per day than the feature is
worth.

Congress trading's `amounts` field stays a string because STOCK Act law only
allows disclosing a range. These two are the opposite case: `total_premium`
and `premium` are UW's own precise dollar figures, not a legally-mandated
range, so they're parsed to numbers rather than kept as strings — treating
them the same way as Congress data would be applying the wrong caution to
the wrong field.

### Options Flow, and why the old panel could not be read

The owner's ask was plain: *"quyền chọn trong mục insider có cách nào nhìn hay
hơn hay dễ biết hơn không?"* The panel had three columns — symbol, sweep count,
last date — and a bullet list behind each row. So the one question options flow
exists to answer, **where is the big money and on which side**, was invisible
without clicking every row, and barely legible after.

Four changes, each fixing a different failure:

- **Rows sort by total premium, not sweep count.** Sorting by sweeps put three
  small sweeps above one $5M trade. Money is the ranking key; sweeps stayed as
  a column.
- **A call/put bar per symbol.** Bar *width* is that symbol's premium against
  the largest row (one shared scale — per-row scaling would draw a $50K symbol
  the same length as a $5M one), and the split *inside* it is call vs put.
- **The detail is a real table** (time / contract / DTE / premium / vol-OI /
  flags), not `.pfskipped` bullets. The old list reused the "skipped positions"
  style and ran every field together as prose, so comparing two trades meant
  re-reading both from the start.
- **Vol/OI is computed and shown.** Above 1 means more traded today than every
  contract that existed at that strike — almost certainly a *new* position, and
  the single strongest read in a flow row. It was in the payload and never
  displayed.

**`flowSide()` exists because `type === 'put' ? 'put' : 'call'` is a silent
mis-total.** While the panel only printed a word, an unrecognised `type`
rendering as "call" was cosmetic. Once premium is *summed by side*, the same
line turns an unknown value into a wrong number that looks right — every
surprise value would pour into the call column and the bar would still render
perfectly. `other` is now a real side, and the screen names its premium when it
is non-zero. The test pins this with a `"mystery-side"` record.

**`hasMultileg` is displayed now; omitting it invited a wrong conclusion.** The
field was parsed and never shown, so a large multi-leg premium read as a
one-directional bet when it is a spread.

**The panel says what the data cannot tell you.** UW's `flow-alerts` records
carry no buy/sell side in what this app stores, so "money into calls" is not
"someone is bullish" — a large call trade can be someone *selling* calls. That
caveat sits in the legend, in `--warn`, next to the colour key. Leaving it out
would not have been a missing fact but a wrong one.

Colour reuses `--gexcall` / `--gexput`, the pair GEX already defines in all
three theme blocks. Call-vs-put is **classification**, so `--credit`/`--risk`
would read as "calls good, puts bad" — the exact confusion `ColorLegend.tsx`
exists to prevent. Reusing existing tokens also keeps this change out of the
three-block editing trap entirely.

Unknown `alert_rule` values print **UW's own name**, not the i18n key. `t()`
returns the key on a miss (deliberate, so gaps show while writing code), but UW
adds rules without notice, so the raw fallback in `ruleLabel()` is what stops
`of.rule.SomethingNew` appearing on screen.

### tastytrade (`src/lib/tastytrade.ts`, `/api/ttprobe`)

**Why a second broker's API when Schwab is already wired up:** Schwab's market
data has no earnings dates and no IV rank. That is not cosmetic — the
screener's hard gate *"no earnings in the contract window"* reads
`earnings[u.symbol] || []`, and `data/earnings.json` is built from
`data/watchlist.json` only. So on a full S&P 500 scan, every symbol not on
the watchlist **passes the earnings gate because there is no data**, not
because there is no earnings. "Not known" rendering as "safe" — the exact
failure this file names under the degradation idiom, and the shape of the
CRWD miss. tastytrade's `/market-metrics` carries an earnings date, IV rank,
IV percentile and per-expiry IV, free with an account. It is market data
only: this client never places an order and never reads a position.

**Nothing here has run against the live API yet.** The sandbox has no
network, and this repo has been burned by coding to remembered docs
(`congress-trader`'s silent `name` default, `gex-levels`' all-string
values). So the first and only thing built is `/api/ttprobe` — the
`/api/uwprobe` idiom: call once in production, print the real **keys and
types**, and only then write the feature against what was measured. The
questions it answers, in order: which auth method works and how the session
token goes in the header; whether `market-metrics` really has an earnings
date and what the field is called; whether IV rank / term structure exist;
and whether asking N symbols returns N — a symbol dropped silently is the
one thing a gate must know about before trusting the feed.

**The OAuth app must be created with the `read` scope only, never `trade`.**
That boundary is set once on tastytrade's own "New OAuth Client" screen and
no amount of code can enforce it afterwards. The token lives in Render's
environment table: leaking a `read` token leaks a few market numbers, while
leaking a `trade` token lets a stranger **place orders in the real brokerage
account**. Least privilege here changes the worst case from losing money to
exposing data. `DEPLOY.md` carries the same warning where the owner will
actually be standing when they choose.

Two auth paths, OAuth preferred. `TT_CLIENT_SECRET` + `TT_REFRESH_TOKEN`
(created in the tastytrade account's API section; revocable, not the login
password) exchange for a ~15-minute access token at `POST /oauth/token`.
`TT_CLIENT_ID` is sent **only when set** — standard OAuth2 requires it on a
`refresh_token` grant but some providers accept the secret alone, and the
sandbox cannot tell which tastytrade is. Sending a standard extra parameter
is harmless; omitting a required one fails, so the code errs toward sending.
A failed token exchange names whether `client_id` went with it, because
tastytrade's own body is likely to say `invalid_grant` for all three of
missing client_id / bad refresh token / missing `read` scope.
`TT_USERNAME` + `TT_PASSWORD` via `POST /sessions` is the fallback only —
that is the brokerage password sitting in an env var, which is why it is
documented as the thing to avoid. Tokens live in RAM, never on disk.

**SECOND production reading (2026-09-16), after the brokerage account cleared
KYC: everything works, and the endpoint carries what the gate needs.** This is
measured, not remembered — code against these names and types, not the docs.

Auth: `tokenVariant: "form+UA"` — the **first** of #130's four framings, i.e.
form-encoded with a real User-Agent, exactly the two differences found by
comparing against `schwab.ts` and `sec.ts`. The edge block is gone. Access
token lives 900s.

**`schemeAccepted: "bearer"` — the docs I remembered were WRONG.** They say a
tastytrade session token goes in `Authorization` *without* `Bearer`. The live
API accepted `bearer`. `ttGet()`'s try-then-remember is what found it; a
hardcoded "follow the docs" would have 401'd on every call.

`asked: 8, returned: 8, missing: []` — no silent drops at 8 symbols. **The
batch ceiling is still unmeasured** and matters: the screener universe is 503.

`/market-metrics` record, 40 keys. What matters:

- **`earnings` is an OBJECT, not an array**, keyed
  `{visible, expected-report-date, estimated, late-flag, quarter-end-date,
  actual-eps, consensus-estimate, updated-at}`. `expected-report-date`
  (`"2026-10-29"`) is the field that closes the gate hole from #131. It is the
  **next** expected report, one date — not the list `earnings.json` holds, so
  the gate's "does an earnings date fall inside the contract window" reads it
  as a single-date containment test, not a search.
- **`estimated` is a boolean sitting right next to it.** A guessed date and a
  confirmed one must not render alike — that is the same shape as #131's
  `unknown`, one level down.
- **THREE IV-rank fields that disagree, plus a field naming which one is
  live.** `implied-volatility-index-rank: "0.418645049"`,
  `tos-implied-volatility-index-rank: "0.418645049"`,
  `tw-implied-volatility-index-rank: "0.359264507"`, and
  `implied-volatility-index-rank-source: "tos"`. The generic field currently
  mirrors the `tos` one — *currently*. Reading the generic field is reading
  whichever source tastytrade happens to point at, and tos vs tw differ by
  ~6 points of rank on the same symbol at the same instant. Pick one source
  explicitly and record which, or print the `-source` value beside the number;
  do not silently follow a pointer that can move.
- **Scale trap: tastytrade's rank is a 0-1 fraction; this app's `ivRank()`
  returns 0-100** (`((iv - lo) / (hi - lo)) * 100`). Feeding one into the other
  is a 100× error that still looks like a plausible number — the exact failure
  mode of a wrong unit. Convert at the boundary, once.
- **Almost every value is a STRING**, including every volatility and rank
  number. Only `liquidity-rating`, `market-cap` and `late-flag` are numbers.
  Same trap as UW's `gex-levels`, and `num()` in `gex.ts` already exists for
  it — `Number.isFinite('0.41')` is `false`.
- `option-expiration-implied-volatilities` is a real 25-row term structure
  (`expiration-date`, `option-chain-type`, `settlement-type`,
  `implied-volatility`), so per-expiry IV is available without a chain fetch.
- Also present and currently scraped from elsewhere or missing entirely:
  `sector`, `industry` (Finviz today), `historical-volatility-30/60/90-day`,
  `iv-hv-30-day-difference`, `beta`, `corr-spy-3month`, `lendability`,
  `borrow-rate`, `market-cap`, dividend dates.

Still unmeasured, and both decide the design rather than the details: whether
an **ETF** (SPY/QQQ/IWM) carries an `earnings` object at all — "no earnings"
is *true* for an ETF and *unknown* for a stock, and #131 is precisely about
not collapsing those — and whether asking ~120 symbols returns ~120.

**First production reading (2026-09-16): a 401 that was never tastytrade's.**
The probe earned its keep immediately. The token exchange returned HTTP 401,
but the body was `<title>401 Authorization Required</title> … <hr><center>
nginx</center>` plus a `<script src="/Bwlu3He5C3/odH-YXpm/…">` — **HTML from
an edge proxy, not JSON from the API**, and that random script path is the
signature of a bot-protection layer. So the request never reached the API and
the credentials were never examined: chasing the client id, secret or refresh
token would have been hours spent re-issuing keys that were probably fine.

Two differences from the clients in this repo that **do** work against real
hosts, both found by comparison rather than guesswork:

- `schwab.ts` posts its token request as `application/x-www-form-urlencoded`
  (what RFC 6749 mandates for a token endpoint); tastytrade.ts was posting
  JSON, which is off-spec.
- `sec.ts` sends a real `User-Agent` and its own comment records that a
  missing one earns a 403; tastytrade.ts sent none, so Node's default went
  out — exactly what bot protection drops.

Either could be the cause, so **neither is guessed**. `TOKEN_VARIANTS` tries
all four combinations (form/json × with/without User-Agent) in
likelihood order and remembers the one that works, the same try-then-remember
shape the header scheme already uses. `classifyBody()` splits the two kinds
of 401 that matter: `json-api-error` means the API read the credentials and
refused them (fix on tastytrade's side), while `bot-wall`/`html-other` means
the edge refused the request (fix on ours). The error message names which,
and the probe reports it as `auth.bodyKind`.

The loop **stops on the first `json-api-error`**: once the API has answered,
changing how the request is framed cannot help, and three more attempts would
only burn requests carrying the same rejected credentials. Only an edge block
is worth retrying differently.

**The one place docs and reality most often disagree is the header scheme.**
The docs I remember say a session token goes in `Authorization` *without*
`Bearer`. `ttGet()` tries the documented way, and on a 401 tries the other
once and **remembers** which was accepted; the probe reports it as
`schemeAccepted`. Tested against a mock that demands the opposite of the
docs: one retry, then no further retries.

`/api/ttprobe` is in `OWNER_ONLY`. It returns shape only, but it triggers
calls on the owner's **brokerage** account, and a family member must not be
the one pressing that button. The response is built from booleans, key
names and status codes — a test asserts the token, password, remember-token
and email never appear in it.

#### The earnings gate is closed (`src/lib/ttearnings.ts`)

`visible` is the field that makes the three-way split possible, and it was
measured, not guessed:

| | AAPL (a stock) | SPY (an ETF) |
|---|---|---|
| `earnings.visible` | `true` | `false` |
| `expected-report-date` | `"2026-10-29"` | absent |

So tastytrade says "this instrument has no earnings" **out loud** rather than
by staying silent — which is exactly the boundary #131 turns on.
`parseEarnings()` therefore has three exits, and keeping them apart is the
whole point:

- `visible: false` → **checked, no earnings exists** (ETF) → `date: null`.
- `visible: true` + a date → **checked, here is the date**.
- `visible: true` + *no* date → tastytrade knows this instrument reports but
  has no date right now → **still unknown**, so the symbol is left out of the
  store entirely and the gate keeps flagging it. Folding this third case into
  "no earnings" would paint a confident ✓ on something nobody knows — #131's
  bug again, one level down.

**The integration is three lines because #131 already built the shape.** The
gate reads `!(symbol in earnings)` for "unknown", so a symbol with **an empty
array** reads as *known, and nothing due* — no gate change at all.
`loadTtEarnings()` emits `[]` for ETFs and `[date]` for stocks, and
`loadEarnings()` merges it in. That merge is the **one chokepoint all five
consumers share** (Screener gate, My Portfolio's "needs attention", Analyze,
the phone API), so one edit un-blinds all of them and none can drift.

It **unions**, never overwrites: `data/earnings.json` is hand-built and can
hold several dates while tastytrade returns only the next one, so overwriting
would silently drop next quarter's date. A test pins that.

**`estimated` is displayed, not just stored.** tastytrade flags a report date
as an estimate, and a contract rejected on a *guessed* date is rejected on
much weaker evidence than one rejected on a confirmed date. Storing the flag
and never showing it is precisely what `hasMultileg` was criticised for in
#125, so `Candidate.earningsEstimated` and a gate-row tag both carry it. The
flag deliberately **over-warns**: if a date appears in both the hand file and
tastytrade-as-estimate, it still shows as an estimate. Saying "check this"
wrongly is harmless; saying "certain" wrongly is not.

**The store moved to `/var/data` (#228), and the reasoning below it was wrong about time.** `.cache/` is wiped on every deploy, the sync ran only inside the 15-minute `setInterval`, and that loop only started when someone opened Insider Trade or My Portfolio — so most of the time every tab had no tastytrade date at all. The store is now derived from `SCAN_PATH`'s directory (no new env var, the `lt-store.ts` route), written merge-by-`fetchedAt` + tmp-then-rename because two writers share it, `startAlertLoop()` runs one earnings sync immediately, `/api/analyze` starts the loop, and `ttEarningsFor()` asks tastytrade for the one symbol on screen. `lastRun` is persisted in the store because module state is per route bundle (#193). `lib/earningsdate.ts` resolves source and status for Analyze, with Finviz's year-less "Oct 29 AMC" as the last fallback (a past Finviz date is "last report", never "next"). The paragraph below is kept as history:

**No new env var and no Render step.** The store is `.cache/ttearnings.json`,
which this repo already documents as lossy and regenerable — a deploy wipes
it and the next sync refills ~500 symbols in about 6 requests. That avoids
the `USERS_PATH` trap entirely: nothing to add by hand, nothing to forget.

**The batch ceiling is still unmeasured, and is handled by design rather than
by guess.** `BATCH = 100` is a conservative pick (8/8 and 1/1 are the only
confirmed readings). Every lot compares what was asked against what came
back and pushes the difference into `missing`, so a lower real ceiling shows
up as a number rather than as a silent hole in the gate's coverage. A lot
that throws is skipped rather than fatal — losing one lot costs ~100 symbols
their update for that cycle (they correctly stay "unknown"), while throwing
would discard the lots already fetched.

The sync rides the alert loop **outside `runOnce()`**, same reasoning as the
Form 4 sync: alerts stand down outside market hours, but companies announce
earnings dates at any hour — mostly after the close, i.e. exactly when
`runOnce()` is resting. Each symbol is re-asked at most once per 24h.

Not built yet, deliberately: IV-rank-from-tastytrade (see the three
disagreeing rank fields and the 0-1 vs 0-100 scale trap above — both are
real traps, not details), and using tastytrade's `sector`/`industry` in
place of the Finviz scrape.

### Daytrade (`src/lib/daytrade.ts`, `zerodte.ts`, `daytradefetch.ts`)

The tenth tab, and the answer to the half of the owner's day-trade request
that Tradovate could never serve: **intraday stocks and 0DTE SPX**. Two
sub-tabs.

**All four stock indicators come from ONE request per symbol.**
`periodType=day&period=10&frequencyType=minute&frequency=5` returns today's
session *and* the previous ten, so prior-day levels and the relative-volume
baseline cost nothing extra. Ten symbols is ten requests a minute, well
under the 100/min the Screener scan shares — which is also why
`MAX_SYMBOLS` is 10. `sessionHistory()` differs from `intradayHistory()`
(running in production for the Internals tab) by exactly **one parameter**,
`period`, deliberately: it shrinks the unmeasured surface to one place. That
is also why bars are 5-minute rather than 1-minute — a 1-minute request
opens a parameter combination nobody here has tried.

`daytrade.ts` and `zerodte.ts` import **nothing**, so they compile and
`require()` standalone for tests — the rule `internals-pure.ts` wrote down
(importing `./alerts` drags in `./portfolio` and the `@/lib/...` aliases).
That is also why `nyDate()` restates `tradingDay()`'s four lines of `Intl`
rather than importing it: no state, no threshold, nothing to drift.

Four arithmetic rules, each a place where saying nothing beats saying
something wrong:

- **An incomplete opening range is `null`, never partial.** At 9:40, a "30
  minute range" built from two bars is a number that will change in twenty
  minutes while looking exactly like the final one.
- **A breakout is a *close* beyond the range, not a wick through it** — the
  `confirmed` convention `patterns.ts` set for the whole app, so two tabs
  cannot mean two things by "breakout".
- **Relative volume uses the MEDIAN and needs ≥3 baseline sessions.** One
  earnings day in ten drags a mean but not a median (the `medianLag()`
  reasoning from the Congress tab); below three it prints `—` plus the real
  session count. A baseline session shorter than today's bar index, or one
  missing volume, is dropped from the baseline rather than counted as zero.
- **A bar missing volume stops VWAP there.** Treating it as zero draws a
  perfectly normal-looking VWAP line that is wrong.

`groupSessions()` re-clips to 09:30–16:00 even though the request already
sets `needExtendedHoursData=false`: that parameter is Schwab's promise, not
our measurement, and one pre-market bar breaks all three of VWAP (which by
convention restarts at the open), the opening range, and the bar-index
alignment relative volume depends on.

VWAP here is an **approximation and the screen says so**: real VWAP is
per-trade, and `/pricehistory` gives only OHLCV — the same limit
`learn/flow.ts` already states when explaining why the app has no footprint.

#### The 0DTE half is also a measurement

#103/#108 measured Schwab returning a full 3600-contract SPX chain with
`openInterest: 0` and `gamma: 0` on every one. But those measurements only
inspected gamma and OI, because GEX is gamma × OI — **nobody has looked at
`bid`/`ask`, and a 0DTE table needs only bid/ask.** So `usableQuoteCount()`
counts **quotes**, not open interest: reusing `gex.ts`'s
`usableContractCount()` here would discard SPX for a reason this table does
not care about, and discard it silently. `zeroDteDiagnosis()` counts quotes,
OI and gamma **separately**, because those are three causes needing three
different responses, and an empty chain is still **returned** with its
diagnosis rather than thrown — the diagnosis is the thing worth reading.
When OI is absent the screen names the #108 defect and points at SPY/QQQ,
which are measured to work normally.

Two more deliberate choices: the window is one day, so it calls `fullChain()`
directly rather than `fullChainAdaptive()` (that narrowing ladder exists for
the 60-day window's `TooBigBody`, a problem this table does not have); and
the expiry is asked by **New York date**, because after 20:00 ET the UTC date
is already tomorrow and would return an empty chain that reads exactly like
"no expiry today". The expected move is the **ATM straddle price** with no
multiplier — 0.85× is a model, and this repo computes from real numbers only
— and it requires both legs to have a mid rather than doubling one.

`indexSymbolCandidates()` is exported from `gexchain.ts` so both tabs share
one `$SPX`/`$SPX.X`/`SPX` ladder; a second copy is the copy that stops at the
first spelling, which is bug #100.

**Unmeasured:** the Schwab calls themselves. The sandbox cannot reach Schwab,
so everything was verified against synthetic payloads. Opening the tab once
in production is the measurement, and the `with a quote:` line in the
diagnosis block is the answer for the 0DTE half.

#### Reading the 0DTE ladder, and the freshness it has to admit to

Nine numeric columns with no anchor is not a table anyone reads. The
ladder is five columns — the price cell carries the mid on one line and
the two quotes on a smaller one, the size cell carries volume, a bar and
open interest — and **the price columns are the ones touching the strike**
on both sides, because the two numbers most often compared are the call
and the put at the same strike. The small quote line is not decoration:
`mid` exists only when both sides do, so a one-sided book renders the big
number as a dash, and without the two quotes beneath it *"nobody is
bidding"* reads as *"no data"*.

Three anchors were added and all three are **conditional on spot being
known**: the `Giá hiện tại` divider row (inserted between the two strikes
that bracket spot), the in-the-money tint, and the signed % distance under
each strike. With no spot they all disappear and the screen says so once —
"nearest spot" is meaningless without a price, and a `0%` would turn *not
known* into a claim. The volume bar runs on **one shared scale**
(`maxVolume`), the Options Flow rule, and has **no minimum width**: a thin
strike must look thin, and CSS keeps only a 1px hair so "tiny" does not
become "absent".

**Two independent freshness measurements, deliberately not merged.** The
owner's production screenshot is why they exist: after the close on the
expiry's own day, every put was ask-only and the expected move read
**±0.02%** under the heading *"the range the market is pricing"*. The
arithmetic was right and the framing was a lie — those contracts were
finished, so that number is a **last price**, not a forecast. The clock
answers *is the exchange open* (`sessionOpenAt()`, reused from the
Internals tab rather than copied, so two screens cannot mean two things by
"open"); the book answers *are these numbers tradeable*
(`quoteHealth()`, counted **per leg**, because a row with a two-sided call
and a one-sided put is half-broken and calling it either is wrong).
**`TWO_SIDED_MIN = 0.6` sits above 0.5 on purpose**: the case it exists to
catch — one whole side of the ladder bidless — is exactly 0.50, so a
threshold of 0.5 would miss it; and it stays far enough from 1.0 that a
few far strikes without a bid, normal in any session, do not fire it. When
either measurement trips, the lead sentence **changes meaning** to "this is
the LAST price, not a forecast" and turns warning-coloured. Nothing is
hidden; the number is reframed.

**Narrow screens get a three-column ladder.** `.pftable` forces
`min-width: 640px` on every portfolio-style table — right for eight numeric
columns, wrong here, because at 400px it pushes the strike column, the
anchor of the whole table, off screen. Horizontal scrolling is correct for
a grid of numbers (the Congress tab does it) but not when the thing
scrolled away *is* the anchor. Below 560px the table becomes call price ·
strike · put price, the ladder every broker app shows on a phone, and the
two size columns are **hidden rather than dropped**, with a line that
appears only at that width saying so.

#### Market-maker exposure (`src/lib/mmexposure.ts`, `/api/daytrade/exposure`)

Since #244 a sub-tab of **Market Data** (the main tab still coded `heatmap`, formerly labelled Heatmap); it was a main tab of its own from #214, and shipped in #207 as Daytrade's third sub-tab. It is documented here because it shares Daytrade's data plumbing. It has three panels laid out like the Unusual Whales dashboard
the owner sent — but every number is computed **here**, from the account's
own chain. That is possible for the reason `gex.ts` already states: gamma
and delta are not proprietary data, they are arithmetic on the greeks and
open interest `/chains` returns.

**`loadGexChain()` is reused unchanged rather than given a second ladder.**
It already carries Schwab → CBOE, and CBOE is the only measured source with
real open interest for SPX (#143) while Schwab returns 0 on every contract
(#108). A second ladder is a second set of numbers that can disagree with
`/api/gex` on the next screen.

**`mmexposure.ts` is a WIDER collector over the same chain, not a second
computation.** `gex.ts`'s `collect()` deliberately discards delta and
volume and drops any contract with no open interest — right for GEX, wrong
for these panels. So a test pins that the OI-basis gamma here matches
`computeGex()` **strike by strike**; that is what stops the two drifting
(#96/#99/#147), and the same test also records that `computeGex()` returns
`null` on the #108 hollow-chain shape where this module still returns a
table plus a diagnosis.

Five rules, each a place where saying nothing beats saying something wrong:

- **The volume basis changes the multiplier, never which contracts are in
  the table.** A contract with open interest and no trades today
  contributes 0; dropping it would make the volume chart silently narrower
  than the truth.
- **Delta is open-interest delta, NOT dealer-signed.** Puts already carry a
  negative delta, so they fall left on their own. Applying the dealer sign
  convention (as gamma does) would invert the chart while it still looked
  perfectly normal.
- **`cboeToChain()` coerces a missing delta to 0**, so on the CBOE path
  "absent" and "zero" cannot be told apart. `diagnosis.deltaZero` counts
  them separately and the screen says so rather than pretending.
- **Schwab's `-999` sentinel is dropped for delta as well as gamma.** It is
  finite, so every naive check lets it through and it is then summed as a
  real greek.
- **Candles fail independently of the chain** (`Promise.allSettled`).
  `/pricehistory` for an index symbol is unmeasured — `$VIX` works in
  production, `$SPX` nobody has tried — so panel 1 draws the gamma half and
  prints the real refusal instead of an empty frame that reads as broken.

**The window around spot lives on the client**, as a ±0.5/±1/±2% chip row:
the route sends every strike (SPX is ~498, tens of KB), so changing the
width re-slices data already fetched at no request cost — and there is one
owner of that number instead of a server copy and a screen copy that drift.
`window()` has a `minRows` floor, because an empty chart reads as "no data"
rather than "no strikes near spot"; a test pins that ±0.5% on SPX hits the
floor rather than returning the 8 strikes actually inside the band.

**Two colour rules, and one of them was a real bug a screenshot caught.**
Panels 1 and 2 draw a *signed* number, so they use `--credit`/`--risk`;
panel 3 splits call from put, which is *classification*, so it uses
`--gexcall`/`--gexput` — the distinction `ColorLegend.tsx` sets for the
whole app. Net delta first took `--stamp`, and `--gexput` is `#5aa9ff`
against `--stamp`'s `#009dda`: twelve degrees of hue apart, so the "put
delta" and "net delta" legend swatches rendered as one colour. Net delta is
a derived total, so it takes `--ink`. The browser assertion is now a rule —
hue, lightness *or* saturation must separate each pair — with a
counter-test pinning that the rule still **rejects** the original pair, so
it is a fix rather than a loosened threshold.

**Unmeasured:** the Schwab and CBOE calls themselves. Everything ran
against synthetic payloads; opening the sub-tab once in production is the
measurement, and the diagnosis block is written to say what came back.

#### Unusual Whales' own numbers, side by side (`uwexposure.ts`, `uwexposureload.ts`, `/api/daytrade/exposure/uw`)

Since #216 every panel carries a second block, **Unusual Whales**, next to the
app's own. This is not a second computation of the same number: the app still
computes alone from the chain, and the UW block only *reads* what UW computed
and puts it beside it, each on its own scale. The side-by-side is the feature —
one manual comparison caught the wall-definition bug in #94, and a permanent one
lets the next divergence surface by itself.

Field names are **measured** (the 2026-09-22 production probe the owner pasted):
`spot-exposures/strike` returns ~50 strikes around spot with every value a
string — `call_gamma_oi`/`put_gamma_oi`/`call_gamma_vol`/`put_gamma_vol`, plus
`price` and `time` — so one request feeds panels 1 and 2;
`greek-exposure/strike-expiry` (`expiry`, `strike`, `call_delta`, `put_delta`)
feeds panel 3. Three rules:

- **No sign flip.** UW already applies the dealer convention (puts arrive
  negative, measured). Applying `mmexposure.ts`'s own negation on top inverts the
  chart while it still looks normal. Rows breaking the measured convention are
  counted (`putGammaPositive`, `putDeltaPositive`) and the screen warns.
- **A missing side drops the row from that basis**, counted, never zero-filled.
- **The `expiry` parameter is remembered, not measured**, so returned rows are
  checked against their own `expiry` field; a mismatch is not drawn, and the
  screen names the expiry UW actually returned.

Cost: a separate route the client calls *after* the main one (the UW chain in
the GEX ladder may be holding two of the account-wide three concurrent slots),
two requests in sequence, cached 120s — failures included, since re-asking an
endpoint that is 429ing only feeds the cap that is blocking it. Each half fails
independently with UW's own words, status first. No key, no request.

The comparison table uses `keyLevels()` — the #94 net-gamma definition, no
positive-net strike means no call wall — and recomputes the app's walls over
**the strike range UW returned** (`withinRange()`), because comparing a
whole-chain wall with a 50-strike wall compares two different questions.
`ExposureBar` is the narrow type the charts actually read, so UW rows (no
per-contract OI or volume) pass through the same components without inventing
zeros.

### Live Flow (`src/lib/liveflow.ts`, `liveflowload.ts`, `liveflowws.ts`, `/api/liveflow`, `LiveFlowPanel.tsx`)

**MEASURED 2026-09-23 (#223): the owner's UW API plan does not include the
WebSocket.** The handshake answers `401 Unauthorized` with *"Your token does
not have the websocket scope ... upgrade your api subscription"*. So a
401/403 at handshake puts the module in a `refused` state: no short retry
loop, one re-ask after 6 hours (in case the plan was upgraded) or on the
"Retry now" button, and `wsRefusal()` lets the alerts mode say why without a
handshake. The **default source is now the REST alerts**. Everything below
about the socket describes what runs once a plan has it.

Since #219 there is a per-fill source over UW's WebSocket (`liveflowws.ts`).
Beyond the refusal above, nothing about the socket is measured: URL `wss://api.unusualwhales.com/socket?token=…`, the
join message `{"channel":"option_trades","msg_type":"join"}`, the
`[channel, payload]` frame shape and the per-fill field names are all
remembered, and the feed may be a separate UW plan. So the module reports what
it actually receives: the first five control frames verbatim (key redacted in
two layers), the first real fill's keys, close code/reason, a pre-open error
named as "never connected", and frame/fill/below-floor counters. One socket
lives in the RAM of one route bundle, opens on demand and closes after 90 s
with no viewer; it backs off 5 s/15 s/60 s/5 min on failure and never
reconnects after an idle close. The client is `RawWebSocket` (`wsraw.ts`), not
Node's global `WebSocket`: measured in production (#222), the built-in client
reports only "non-101" and discards UW's status and body, while a plain GET to
the socket URL answers `400` before any key or plan is checked. The raw client
keeps the handshake reply (`diag.handshake`: status, a few headers, the body
redacted) and the panel prints it verbatim. Only fills with premium ≥ $25K are kept
(counted, not silent). A single fill's side is a **measurement** — UW's
`tags` first, then an explicit field, then fill vs NBBO — unlike the alert
path, where it is inferred from aggregated premium. `LiveRow.kind` keeps
alerts and fills out of the same table, and the route only runs the source
being viewed (`?src=trades|alerts`).

A main tab from #218, and since #244 a sub-tab of **Market Data** (tab code
`heatmap`), modelled on Unusual Whales' own Live Flow screen the
owner sent. **Source: `/api/option-trades/flow-alerts` with no ticker filter**
— the endpoint Options Flow has used in production for a long time. Two limits
are stated on screen rather than hidden: these are UW-filtered **alerts** (one
row can bundle several fills), not the per-fill tape UW's page shows, which
needs the WebSocket feed (unmeasured on this account); and the **side** is read
from an explicit side field if one exists, otherwise **derived** from
`total_ask_side_prem` / `total_bid_side_prem` (≥ 60% on one side names it,
else `mixed` — deliberately not `mid`, which on UW's screen means a fill at the
midpoint). Those field names are remembered, not measured, so when nothing
parses the Side column shows `?` and the panel prints the record's real keys;
`/api/uwprobe` gained `flow-alerts` and `flow-recent` steps for the same reason.

**Measured in production 2026-09-23 (#220)**: the side and price field names
are real (100 alerts → ASK 65 · BID 35, zero `?`), but every fetch hit the
100-row cap, so the whole-market feed was being sampled, not followed. Each
refresh now pages with `newer_than`/`older_than` × 200 (the parameters
`optionflow.ts` has used in production) until a page is not full, capped at
5 pages; a full page that brings nothing new stops paging, because
`newer_than` has never been measured as honoured. A ticker filter is sent to
UW as `ticker_symbol` with its own buffer (≤ 8 buffers, ≤ 10 tickers,
debounced 1 s so half-typed symbols are not requested).

Cost is the design: one server-side buffer shared by every viewer, refreshed at
most every 10 s in session (~2,340 requests/day regardless of how many tabs are
open) and every 10 min when closed, one request per refresh, single-flight. A
UW refusal keeps the previous table, prints UW's words status-first and backs
off 30 s. `pageFull` says when a fetch hit the 100-row cap. The route is open to
members because extra viewers add no UW requests. Side colours are `--stamp` /
`--warn`, never `--credit`/`--risk`: side says which edge of the spread the fill
sat near, not bullish or bearish, and the legend says so.

### Install app / PWA (`src/lib/pwa.ts`, `InstallApp.tsx`, `public/manifest.webmanifest`)

The owner asked why the site never shows "install app". The answer was not
cosmetic: **there was no web app manifest at all**, so no browser had ever
considered this site installable and none of them would ever offer to
install it. Two more pieces were missing in the same shape: the **service
worker was registered only inside `AlertSettings`** (a panel in the owner's
own My Portfolio tab), so most page loads registered nothing; and **iOS
never offers** — Safari has no `beforeinstallprompt`, so even a perfect
setup requires the user to tap Share themselves.

**The button must never be a button that does nothing.** That is exactly
what this repo forbids, because it renders identically to a broken button.
`verdictOf()` returns six conclusions, each answering a different question:
`ready` (the browser already offered — press and it installs), `insecure`
(not on HTTPS), `no-manifest` (an app-side fault, with the real reason),
`ios` (installable, but by hand — name the Share → Add to Home Screen path),
`no-sw`, and `browser` (all three app-side requirements pass, so the rest is
the browser's business: Firefox desktop does not support it, Safari on macOS
uses File → Add to Dock, Chrome sometimes waits for engagement).

**The order those are tested in is load-bearing.** `ready` comes first
because the browser has already decided — reporting "missing service worker"
while the install button works is a lie. `ios` comes **before** `no-sw`
because Add to Home Screen needs no service worker, so reporting one there
sends the reader to fix something unrelated.

The panel also **measures the three preconditions in the browser that is
open** (HTTPS / manifest / service worker) and prints ✓✗ with the real
reason — the probe idiom applied to UI, so a "still nothing" report already
carries its own diagnosis. `manifestUsable()` does not trust a 200 alone: a
login page answering 200 with HTML is also a 200 (#130's trap), so it
requires parseable JSON with `name`, `icons`, `start_url` and a `display` of
standalone/fullscreen/minimal-ui.

**Icons: three deliberate differences from the favicon** (`assets/process_pwa_icons.py`,
built from the 823px `icon-transparent.png` rather than upscaled from the
256px favicon). No rounded corners — Android and iOS mask icons themselves,
and a pre-rounded PNG inside their mask gives doubly-rounded corners with
white slivers; a favicon is drawn as-is, which is why *it* rounds. Opaque
white background — the brown bull and navy chart vanish on a dark
background, and **iOS renders alpha as black**. And a separate `maskable`
icon whose art is scaled to 56% — Android only guarantees the safe circle at
80% of the width, and the square inscribed in it is 0.8/√2 ≈ 56.6%; without
one, Android adds its own background and the icon reads as a square sticker.

**A pre-existing bug the measurement found: `/sw.js` returned 307 to
`/login` when unauthenticated.** The middleware matcher excluded
png/jpg/…/webmanifest but not `.js`. First registration worked (it carries
cookies), so this stayed silent from the day push shipped; the failure is
the browser's own periodic **update check** after a session expires — a
redirected service-worker script is a failed load per spec and the browser
may drop the registration, so push notifications die quietly. `js` is now in
the matcher; re-measured, `/sw.js` is 200 while `/` is 307, `/api/positions`
401, `/api/users` 401, `/accounts` 307 and `/api/positions.js` 404. The
manifest and the icons were already reachable — the matcher had anticipated
`.webmanifest` — which matters because **a browser fetches the manifest
without cookies**, so gating it would hand back a login page and kill
installability.

**One layout bug only a screenshot showed.** `.rail` is `flex-wrap: wrap`,
and ten tabs push the button onto a second row hard against the **left**
edge, so a `right: 0` popover (copied from the ⚙ menu) hung off-screen at
1280. The first measurement pass checked the popover only at 400px and
missed it. It now flips to left-anchored from a **measurement of the
rendered panel** rather than a second copy of its CSS width, flips at most
once per open so it cannot loop, and a new assertion pins containment at
1280/980/400.

`themeColor` lives in `viewport` with two `prefers-color-scheme` entries
matching `--card`, because a manifest carries only one colour while this app
follows the device theme.

**An installed window has no browser back button, and that changes what
counts as a dead end.** `/accounts` is a standalone page whose only route
back to the app was a clickable logo — invisible as an exit once there is
no browser chrome around it. It now carries a visible `← Về app` label.
Any future standalone page needs the same, and `.brand` is `inline-flex`
rather than `flex` so dropping it into a non-flex parent cannot again
stretch it to the full width (measured: 1202px inside a 1230px head, with
the focus ring drawing an empty rectangle over the title).

**Unmeasured:** the real install offer. Headless chromium never fires
`beforeinstallprompt`, so the owner pressing the button once in production
is the measurement — and if nothing is offered, the self-check panel already
names which precondition failed.

### DXLink tape (`src/lib/dxtape.ts`, `dxtoken.ts`, `/api/dxtapeprobe`)

**Nothing reads this yet, and that is the state to preserve until the probe
has run in production.** After the NinjaTrader path stopped (#201) and the
Schwab Daytrade tab shipped (#202), exactly two things were still missing: a
**real-time stream** (`/pricehistory` is request-response, and #202's own
docs call its VWAP an approximation because OHLCV has no per-trade data) and
a **footprint** — buy/sell volume per price level, which needs each trade
with its aggressor side.

DXLink is the one path **already measured working** (`dxprobe.ts`,
2026-09-18: AAPL and VIX both streamed), on an account the owner already
has, at no extra cost, and with **no broker password added to Render** —
the opposite of Tradovate, which is why that path was dropped. But the
earlier measurement only asked for `Quote` and `Trade`, and `Trade` is the
*last price*: it is not the tape.

**Four questions, ordered by how much each decides**, and the reasoning for
each is at the top of `dxtape.ts`:

1. Does `TimeAndSale` flow at all? No, and there is no footprint from here.
2. Does it carry the **aggressor side**, and is that field *usable*? A field
   that is always `"Undefined"` is **present and useless** — that must not
   render the same as absent.
3. If there is no side field, does the event carry `bidPrice`/`askPrice` **at
   trade time** so a side can be inferred? That fallback only counts with a
   **number** beside it: a trade *between* bid and ask cannot be classified
   and is counted separately rather than assigned to a side.
4. Does the server **conflate**? The most dangerous question: a footprint
   built on an aggregated tape is **wrong and looks right** — the same shape
   of failure that stopped the NinjaTrader path (a 10-minute-delayed feed).
   The answer is not inferred from event counts; it is read from the
   `aggregationPeriod` the server itself **grants** in `FEED_CONFIG`.

**Two channels on one connection is the design, not decoration.** A field
name I misremember in `acceptEventFields` can make the server refuse the
whole channel, and a one-channel probe then comes back empty-handed. So
channel 1 sends **no** `acceptEventFields` (it cannot be refused over a field
name, and the default field set the server picks *is* a measurement) and
carries Quote/Trade/TimeAndSale/Candle; channel 3 asks for the remembered
field list and carries TimeAndSale only. Measured against a fake server that
refuses channel 3: `channelsOpened: [1]` and the data still arrives.

**Sides are classified by VALUE, never by field name.** Every observed value
of a field must fall inside the side vocabulary, which is what keeps
`exchangeSaleConditions` (values like `"@TI"`) out, and the reading is
three-state: usable / always-unknown / one-sided-so-far (**not enough
evidence**, which is not the same as broken). `"Bid"`/`"Ask"` are
deliberately **not** accepted as a side: in some feeds they name which side
of the book was hit, and the direction of that mapping is not something this
probe can prove — getting it backwards draws the footprint **inverted**,
a wrong number that looks exactly like a right one. They still appear in
`stringValues` for the owner to read.

**The 30-minute lookback on the tape subscription is not thrift.** Pressed
outside market hours with `fromTime = now`, the tape is empty, and empty
reads identically to "this feed has no TimeAndSale" — opposite conclusions.
The probe also returns `lookbackWindowAllClosed`, so when the whole window
sits outside the session it says outright that an empty tape proves nothing.

`step()` was generalised into a multi-channel plan **without changing one
byte of the breadth measurement already running**: `BREADTH_PLAN` keeps
aggregation period 1, its `acceptEventFields`, and the exact `add` ordering
(symbols outer, event types inner, as the old `flatMap` produced). Tests
compare the emitted JSON strings verbatim. `dxtoken.ts` was extracted once a
second caller needed `/api-quote-tokens`, because the field names there
(`token` vs `streamer-token`, `dxlink-url` vs `websocket-url`) are still
unconfirmed and two copies are two copies that drift.

`/api/dxtapeprobe` is in `OWNER_ONLY`: it opens a streaming session on the
owner's **brokerage** account, same reason as `/api/breadthprobe`. Verified
through the real middleware — a member gets 403 even while spoofing
`x-ps-user: owner`. No token ever leaves: `quoteToken` carries booleans, key
names and a length, and the logged AUTH frame is redacted inside
`dxHandshake`.

### NinjaTrader web / Tradovate (`src/lib/ninjatrader.ts`, `/api/ntprobe`)

**STOPPED 2026-09-21 — measured from the owner's own screen, without ever
running the probe. Nothing reads this, and nothing should until a CME data
package and the API Access add-on are bought.** Tradovate says it itself:
*"NQZ6 data is delayed by 10 minutes. To get real-time data, please
subscribe to a CME data package."* — and `Subscriptions → Market Data`
reads **"No rows"**, two independent surfaces agreeing (unlike SPX in #108,
where the second surface overturned the conclusion). That answers probe
questions 3 and 4: a footprint drawn on a 10-minute-delayed stream is wrong
in the way that looks right. Four more findings, all from screenshots:
**`NQZ6`** — contract names carry a **single-digit year**, so the `ESZ6`
guess in the probe was correct (question 5, answered for free; the SPX
spelling hunt cost six PRs); the **Order Flow +** add-on is already
**ACTIVE at $59/month** and gives Bid/Ask chart type, Volume Profile and
Cumulative Delta — the footprint this would have rebuilt; there is **no demo
account** (one account, `LIVE`), so `NT_ENV=demo` protects nobody here and a
probe run means the real account's password in Render; and Net Liquidity is
**$200** against NQ's **$1,000** day margin. The deciding reason is
architectural, though: Tradovate is a **futures** venue, so it can never
serve the stocks and 0DTE SPX that were half the original ask — and Schwab,
already wired up, can. The code stays: `ninjatrader.ts` and `/api/ntprobe`
are correct and run the moment four env vars are set. The original framing
follows, unchanged, because it is what to re-read if this is ever revived.

**Nothing reads this yet, and that is the state to preserve until the probe
has run in production.** The owner logged in to `web.ninjatrader.com` and
asked for a day-trading tab (stocks plus 0DTE SPX, a live stream, a
footprint chart). NinjaTrader's web platform *is* Tradovate (acquired 2022),
so this is a keyed host and the repo's rule applies: probe first, read the
real shape, then write the feature against the measurement. **Measured
2026-09-21: `live.tradovateapi.com`, `demo.tradovateapi.com` and
`md.tradovateapi.com` are all refused at CONNECT from the sandbox**, so not
one endpoint or field name in `ninjatrader.ts` is verified.

**Five questions, ordered by how much each decides:**

1. **Is this account allowed to call the API at all?** Tradovate sells API
   access as a paid add-on, so logging in to the web platform does not imply
   `accesstokenrequest` will answer. Its refusal *is* the finding. Tradovate
   also answers **HTTP 200 carrying `errorText`** instead of a 4xx, so the
   body is read before the status code is believed — the `classifyEleven()`
   lesson (#195) applied to a new vendor.
2. **Is there a `p-ticket`?** Repeated logins get
   `{p-ticket, p-time, p-captcha}` instead of a token: wait `p-time` seconds
   and resend with the ticket, and `p-captcha: true` means a captcha on the
   web — i.e. **not automatable from a server at all**. Those are three
   different situations and the probe names which one.
3. **Is the market-data token separate** (`mdAccessToken`), and does the
   `md.tradovateapi.com` WebSocket accept it? No md stream, no day-trade tab.
4. **Does a Tick `md/getChart` carry `withHistogram`** — bid/ask volume per
   price level is the only thing that makes a footprint chart possible. OHLC
   alone means the feature cannot come from this source.
5. **What is the real contract name** (`ESZ6`? `ESZ26`?). Spelling is the
   single most misremembered thing about any feed here; SPX at Schwab cost
   six PRs over exactly that.

**What it takes to un-stop this, priced (read from the vendor's support
article 2026-09-21, not measured on the account):** the API Access add-on is
**$25/month** and requires a **live account funded to at least $1,000**, on
top of the $59/month Order Flow subscription already running and a CME
real-time data package. The owner's `Add-Ons` tab showing no API Access card
is therefore the expected state at $200 Net Liquidity, not a broken screen —
which also answers, for free, the "is this account allowed to call the API"
question the probe was built to ask. Steps to generate the key, when the
conditions are met, are in `DEPLOY.md`.

**Security, and it is worse than tastytrade's.** Tradovate has **no
OAuth**: the token comes from the actual login name and password plus an API
key pair, so the password in Render's environment table is the password to
the money — that is the risk no code here can reduce.

**One claim in this section was wrong and is corrected.** It said the token
can always place orders because there is "no read-only scope". The vendor's
own support article (*Tradovate API Access*, read 2026-09-21) describes a
**permission-selection step** on the key-generation screen, before
`Generate`. So a narrower key may well exist; the actual permission list is
**unmeasured**, because the API Access add-on requires a live account funded
to **$1,000** (measured Net Liquidity: $200, which is why the owner's
`Add-Ons` tab shows no card). The honest form: permissions are chosen when
the key is created, choose the narrowest, and record the real list when
someone can see it. Three consequences: `NT_ENV` defaults to `demo`, `live` being a deliberate choice
documented in `DEPLOY.md`; this module contains no order-placing function
and the probe calls only read endpoints; and nothing secret ever leaves —
`redact()` masks the password, `sec` and both tokens inside every logged
WebSocket frame *and* inside thrown error messages and bodies, and
`scrubJson()` sweeps the finished response one more time so a token
arriving under a field name I misremembered still cannot escape. Tests pin
all of that, including a reply that echoes the password back inside
`errorText`. `/api/ntprobe` is in `OWNER_ONLY` for the same reason as
`/api/ttprobe`: a family member must not be the one pressing a button on
the owner's brokerage account.

**The WebSocket framing is SockJS-shaped and lives in pure functions**
(`parseFrame`, `buildRequest`, `observe`) so it is testable without a
network, exactly as `dxprobe.ts` is: `o` on open, `h` a heartbeat the client
must answer with `[]`, `a[...]` a batch of messages, `c[...]` a close;
requests are the text `endpoint\nid\nquery\nbody`. Every frame in both
directions is logged (clipped, redacted) because **guessing the format wrong
still buys an answer** — Tradovate's own rejection states the right one.

**A pre-open WebSocket error finishes immediately rather than waiting out
the listen window.** Found by running the route against a fake server whose
md endpoint is plain HTTP: the handshake sat for the full 8 seconds and
returned `error: null`, which reads as "connected and heard nothing" when
the truth was "never connected". Those need opposite fixes, so the reason is
surfaced the moment `onerror` fires before `open`.

### X (Twitter) (`src/lib/xnews.ts`, `/api/xprobe`)

**Nothing reads X yet, and that is the state to preserve until the probe has
run.** The owner asked for X news in the alerts for held positions. That is
the one place X earns its price: its only advantage is being faster than the
press by tens of minutes, which is why #155 turned it down for the Long-term
tab (buy-and-hold money does not change its mind over thirty minutes) and why
it is right here (an open position does).

X is a **keyed host**, so the repo's rule applies — measure in production
first, code against the measurement — and the rule has teeth: `congress-trader`
silently defaulting `name`, `gex-levels` returning every value as a string, and
tastytrade's header scheme were all cases of remembered docs being wrong.
**Measured 2026-09-18: `api.x.com`, `api.twitter.com`, `developer.x.com` and
`docs.x.com` are all refused 403 at CONNECT**, so not one claim in `xnews.ts`
is verified.

#### The first probe question is the architecture, not a detail

Whether the owner's plan carries the **`$AAPL` cashtag operator** decides which
feature gets built. Available → search by symbol directly. Not available → follow
a curated **account list** (`from:`) and filter symbols in-app, the same "one
shared feed, filter in-app" shape as Congress trading and the 8-K alert — but a
different feature, because the owner has to choose the accounts. Both
`cashtagQuery()` and `authorQuery()` exist for that reason and the probe runs
both. **A 403 on the cashtag step is not a probe failure, it is the answer.**

The other three: whether **`since_id` is honoured**, which is the mechanism
that keeps the cost down (a re-poll with no new posts must return zero, or the
same posts are paid for again and again); the **query-length ceiling**, probed
by sending a deliberately oversized query and reading X's own refusal rather
than guessing the number; and what the usage endpoint says.

**The pricing model changed, and the owner's own screenshot is what caught
it** (`developer.x.com`, 2026-09-18). X now sells **pay-per-use credits with
no commitment**, plus an Enterprise tier — not the monthly-cap tiers this
file first described. That flips the decision: there is no longer a "is it
worth a monthly fee" question to answer *before* measuring anything; top up a
small amount of credit, run the probe, read the real cost. It also sharpens
the `since_id` question rather than softening it — a monthly cap at least
stops spending when it runs out, while pay-per-use re-reading the same posts
bleeds money with nothing to halt it.

One number on that page is dangerously easy to misread: the **$0.001 per
resource** headline is for **Owned Reads**, i.e. reading *your own* posts,
bookmarks, followers and likes, and the page itself calls that a reduced
price. This feature reads *other people's* posts, which is priced
differently. `/api/xprobe` still asks `/2/usage/tweets`, an endpoint of the
old monthly model; under credit pricing it may refuse, and the probe prints
the real status rather than pretending, so the refusal itself is the finding.

The general lesson is the one this file keeps relearning, now with a receipt:
a remembered price in a runbook looks exactly like a checked one, and X's had
already changed model entirely.

#### App-only token, never a user token

The app-only Bearer is read-only and **cannot post**; an OAuth 2.0 user-context
token also reads but **can post as the owner**, and the token lives in Render's
environment table. Leaking the first costs a few lines of already-public text;
leaking the second means a stranger posting under the owner's name. Same
least-privilege argument as tastytrade's `read` scope, and like that one it is
set outside the code — no amount of code can enforce it afterwards.
`/api/xprobe` is in `OWNER_ONLY` because each press spends the owner's paid
credit, and a test pins that the response never contains the token.

#### Three traps handled before the first live call

- **A 401 with a JSON body and a 401 with an HTML body are different
  failures.** JSON means X read the credentials and refused them; HTML means
  the edge blocked the request and the API never saw it. `classifyXBody()`
  splits them and the error names which — getting this wrong is what cost a
  whole session in #130.
- **A 200 can carry partial `errors`.** Reading `data` and ignoring them turns
  "half of this was refused" into "there is nothing", which is the degradation
  idiom again.
- **`symbolsIn()` never matches a bare ticker**, only `$CASHTAG` or the company
  name. `ALL`, `ON`, `IT`, `NOW` and `KEY` are ordinary English words, and X
  prose is conversational, so "it is all on now" would alert on three symbols.
  X's own `entities.cashtags` is preferred when present, for the same reason
  Yahoo's `relatedTickers` is gate 1 of the press tier: it is the source's own
  measurement rather than our inference.

Rate-limit headers read as `null` when absent, never `0` — "unknown" and
"exhausted" need opposite responses, same rule as `disclosureLagDays()`.

**No price is written into `DEPLOY.md`, deliberately.** X's pricing and its
operator availability change, and a misremembered number in a deploy runbook
looks exactly like a checked one. The runbook names the two lines to find on
X's own pricing page instead: whether `recent search` is in the plan, and
whether the cashtag operator is.

### News tab (`src/lib/newsfeed.ts`, `newsbrief.ts`, `NewsPanel.tsx`, `/api/news`, `/api/news/brief`)

The seventh tab: two columns, **Markets** and **Politics & economy**, of
English headlines from the last 48 hours, newest first, plus one button that
asks Claude for a Vietnamese brief of both columns in a single call. The
owner chose all three shapes before any code was written: all four source
kinds, a brief on a button rather than per-line translation, two columns.

**Not one source here can be reached from the sandbox, so the tab is its own
probe.** Measured 2026-09-19: 22 candidate feed URLs across CNBC, MarketWatch,
WSJ, Reuters, AP, Bloomberg, FT, Yahoo, the Fed, NPR, Politico, The Hill,
WaPo, Investing.com, Seeking Alpha and Google News are all refused 403 at
CONNECT. That is exactly the status of Yahoo and Google News, which run in
production today, so it is not a new risk — but it means the `FEEDS` list is
a deliberate guess. The CBOE/Google News posture applies: parse tolerantly
(RSS 2.0 and Atom, three spellings of `<link>`, tags stripped after entity
decoding as #155 taught), and put the measurement on screen. The **Sources**
block under the columns prints every source as ✓ with a count, ✗ with the
HTTP status and the first 160 characters of what actually came back, or ·
for off-because-unconfigured / paused. The owner reads that block in
production; a ✗ with an HTML 404 means the feed URL moved, a block page means
the outlet refuses servers. Reuters (no public RSS since 2020) and AP (no
official RSS) are deliberately absent; their stories arrive via Google News.

**An empty column says which of three things happened**, because the fixes
differ: every source for the column failed / sources answered but carried
nothing in 48 hours (a weekend) / nothing is configured for the column. A
mute empty column reads as "no news today", the lie this repo keeps
outlawing.

**Four sources, four cost postures**, and the postures are the design:

- RSS: free, keyless. Page cache 5 minutes; "Refresh" still keeps 45 seconds
  between fetches, and two tabs open at once share one in-flight collection
  (the scan-job "join" idea).
- Google News by topic: a **secondary** source, because production has
  measured it at 503 (#153/#157). It goes through the same `gnewsFetch()`
  door as the per-symbol search (extracted from `gnewsSearch()`, plus
  `gnewsTopic()`), so one measured block pauses both for six hours and the
  status line says the pause is the app's decision.
- X: **pay-per-read** (#161), so it has its **own 15-minute cache that
  Refresh does not bypass** — otherwise twenty presses a minute is twenty
  charges for the same posts. The account lists are the owner's
  (`X_NEWS_ACCOUNTS` for markets, `X_NEWS_POLITICS_ACCOUNTS` for politics);
  the app never picks who is trustworthy. Reuses `authorQuery()` and
  `parseSearch()` from `xnews.ts`; self-disables without a token or a list.
- Unusual Whales `news/headlines`: keyed, **shape unmeasured**. `/api/uwprobe`
  gained a `news-headlines` step; `parseUwNews()` reads several candidate
  field names and, when rows exist but none parse, throws with the real keys
  so the status line prints them. Rides the 5-minute page cache, so at most
  ~288 requests/day against the 30,000 cap.

A source that fails in a way that will fail identically next time (401, 403,
404, 410, 429) is paused for 60 minutes rather than re-asked every 5; a 5xx or
a timeout is retried at once. Per-source cap (40) applies before the column
cap (80), so one 200-item feed cannot drown six 20-item feeds — the Form 4
lesson from #148 — and duplicates are merged by normalised title after
sorting so the newer copy survives.

**The brief** posts exactly the headlines on screen (the `/api/ai` "post what
you display" idiom, capped at 60 server-side), with the Vietnamese anchor at
**both ends** of the system prompt (#148), headlines marked as data, outlets
to be named rather than treated as fact, and X posts to be labelled as
unverified. The finished text is cached 20 minutes keyed by the headline set
and language, so two household members pressing within that window is one
Claude call; a truncated or refused answer is deliberately **not** cached. The
`X-Brief-At` header lets the panel print "written at HH:MM", because a
19-minute-old brief looks identical to a fresh one otherwise.

#### Listening to the brief (`src/lib/tts.ts`, `SpeakBrief.tsx`)

The brief can be read aloud with the **browser's own voices** (Web Speech
API), not a keyed TTS service: no cost, no env var, no new host to probe, and
it runs where it can be measured — the owner's device. The price is that a
Vietnamese voice is **device-dependent** (iOS/macOS ship "Linh", Android has
Google TTS, desktop Chrome has Google's online voices, Windows needs the
language pack), so the component has three distinct refusals that must not
look alike: no Web Speech at all / no installed voices at all (with the
install path) / voices exist but none for this language — in which case it
**lists the voices the device does have** (that list is the measurement) and
disables Listen rather than falling back to an English voice, because
Vietnamese read by an English voice is unintelligible while looking like it
works.

Two `speechSynthesis` facts shape the code, both silent if ignored: Chrome
stops mid-utterance past ~15 seconds with no error, so `ttsChunks()` splits
by sentence into ≤200-character pieces (long sentences cut at a comma, then
a space, never inside a word) and queues them with a "part i/N" counter; and
Chrome's `getVoices()` is empty until `voiceschanged` fires, so the component
listens for it **and** settles after 2 seconds so a device with no engine at
all (bare Linux, the sandbox's own headless Chromium) does not sit on
"looking for voices" forever. Listen appears only once the brief has
**finished** streaming; a new brief or leaving the tab cancels speech; a run
counter stops a stale `onend` from queuing the next chunk of a cancelled
run. The chosen voice is remembered via `remember('ttsvoice')` and honoured
only if it still exists on the device (#174's rule).

Reading speed is a single-select chip row (0.75× to 2×), remembered via
`remember('ttsrate')` against the `RATES` allow-list so a stray stored value
becomes 1 rather than `rate: NaN` (Chrome then says nothing at all). It is
read through a ref when each utterance is created, so a change mid-play
applies from the next chunk without restarting. Speed and chunk size are
coupled: `CHUNK_MAX` is 150 so the slowest offered speed stays under the
~15-second Chrome cut, and 0.5× is deliberately not offered because at that
speed a 150-character chunk is 20 seconds — back inside the bug.

#### AI voice (`src/lib/eleventts.ts`, `/api/tts`, `/api/tts/voices`, `/api/ttsprobe`)

The browser voice is an old synthetic voice and no code makes it natural, so
the owner chose **ElevenLabs** (over OpenAI and Google) for a neural voice.
**Nothing here is measured**: `api.elevenlabs.io` is refused at CONNECT from
the sandbox, so every endpoint and field name is remembered documentation,
and this repo has been wrong that way three times. Two guards: `/api/ttsprobe`
(OWNER_ONLY, the owner's paid account) calls the two **free** endpoints —
subscription and voice list — and prints used/limit characters, the real
voice names and labels, and the raw keys when a remembered field is absent;
it deliberately does not synthesise, because that is the step that spends
and the Listen button is that measurement. Every error carries status,
classification and the first 200 chars of the body, status first (#102).

ElevenLabs bills per **character**, and the free tier is ~5 briefs a month,
so three cost decisions are the design: audio is cached on disk under
`.cache/tts` keyed by text + voice + model (the brief is already cached 20
minutes server-side, so the same text recurs; a second household member or a
replay costs nothing; 40 files kept, oldest evicted, tmp-then-rename); a
**8,000-character ceiling per call** that refuses rather than truncates (a
brief read short of its last section looks identical to a complete one); and
synthesis only on a press. **The ceiling started at 4,000 and was a guess,
not a measurement** ("a ~300-450 word brief is ~2,500 characters") — the
owner reported a real production 413 on an ordinary two-column brief that
cleared it easily, and the real cause was two compounding mistakes: the
guess was too low for a rich brief with two columns and dozens of
headlines, and the text counted against it still carried unstripped
Markdown (`##`, `**`, bullets, numbered lists) that `ttsChunks()` already
stripped for the browser-voice path but the ElevenLabs path never did — so
the app was billing itself, and rejecting itself, for characters nobody
would ever hear. `cleanForSpeech()` is now a shared pure function (`lib/tts.ts`)
used by both paths, `synthesize()` cleans and re-counts before checking the
ceiling regardless of what the caller already did (the spend site protects
itself), and the ceiling moved to 8,000 measured **on the cleaned text** —
still under the per-request limit remembered for the ElevenLabs models
(unmeasured), high enough not to reject an ordinary brief the way 4,000 did.
A rejection now also carries the real `chars`/`max` numbers all the way to
the screen — the first version returned them in the JSON body but the UI
never read them and fell back to printing the raw HTTP status, so the owner
saw "HTTP 413" instead of a sentence. No remembered `voice_id` is hard-coded, and the
precedence is the **opposite of what this file said until #195**: in
`pickElevenVoice()` the voice **the user picked on screen wins**, then
`ELEVENLABS_VOICE_ID`, then the first voice. What the env var actually
decides is the *default* — `/api/tts/voices` computes `defaultId` as
`pickElevenVoice(voices, envId, null)`, so it sets what the dropdown opens
on, and a pick overrides it for that request. The distinction is
load-bearing and was the first thing checked when the owner had to move off
a refused voice (#195): if the env var won, picking a working voice on
screen would change nothing. The pick is remembered per browser
(`remember('elevenvoice')`, honoured only if still listed), so a household
on several devices is fixed properly by changing the env var, not by
clicking in one browser. An env id absent from the account is warned about,
not silently ignored. `classifyEleven()` separates HTML (edge block, never
reached the API, #130) from `bad-key`, `quota`, `voice-plan`, `bad-voice`
and `unavailable`, and a 200 whose body is JSON or HTML rather than audio is
a failure, not a finished read — playing an empty file is silence that reads
as a mute device.

**The default model did not speak Vietnamese (#252).** `DEFAULT_MODEL` was
`eleven_multilingual_v2`, commented as "best for Vietnamese" from memory —
wrong: ElevenLabs' model table (read 2026-10-15) has no `vi` for it; only the
v2.5 family (flash/turbo) adds `vi`. The owner heard it as "not Vietnamese".
The default is now `eleven_flash_v2_5`, `modelFor(lang)` swaps any model in
the `NO_VIETNAMESE` deny-list for the default when the text is Vietnamese (a
deny-list so a newer model the app does not know is not blocked),
`language_code` is sent only to v2.5 models and dropped on a 400/422 retry
(remembered, unmeasured), the cache key includes the language, and the line
under Listen prints the model from `X-TTS-Model` — the one actually used.

**One HTTP status, two opposite fixes: 402 was read as "out of characters"
when it meant "this plan cannot use this voice" (#195).** The owner reported
the Listen button failing; the screen said *Hết ký tự ElevenLabs của tháng
này* while #185 had measured the quota at 0/10,000 — the app stating
something false about the owner's own account. The body carried the real
answer all along: `402 {"detail":{"status":"paid_plan_required","message":
"Free users cannot use library voices via the API. Please upgrade your
subscription."}}`. The old rule was `if (status === 402 || status === 429)
return 'quota'` — right for 429 and for a genuine character exhaustion, wrong
here. The two need opposite responses: out of characters means wait or top
up and changing voice is pointless; this one means changing voice works
**immediately** and topping up is pointless. So the classifier reads the JSON
body **before** it falls back on the numeric status, the same posture as
tastytrade's `classifyBody()` and `classifyXBody()`.

The rule order is load-bearing, and the first draft got it wrong in a way
that would have been worse than the bug: matching `upgrade your
subscription` also matches a *real* quota error, which says the same
sentence — so a genuine exhaustion would have been reported as a voice
problem and sent the owner to change voices when the problem was money.
Final order: explicit plan codes (`paid_plan_required`) → explicit quota
codes → the phrase "library voice" in the message → a bare `payment` →
status. `detail.status` and `detail.code` are **joined**, not `??`'d: the
real payload carries both, but a payload with only `code` would make
`a ?? b` take `a` (undefined) and never look at `b`.

**The voice dropdown now prints ElevenLabs' verbatim `category`** for every
voice (`premade`, `professional`, …), deliberately untranslated and
deliberately not turned into an app-side "usable / not usable" label: which
category corresponds to a Voice Library voice is **unmeasured**
(`api.elevenlabs.io` is egress-blocked), so printing the real word lets the
owner match it against what actually works, rather than the app guessing and
hiding a voice that would have played.

`.ttserr` also gained `min-width: 0` and `overflow-wrap: anywhere`: the error
sentence carries ElevenLabs' raw JSON body, which is one unbroken several-
hundred-character "word", so a `flex-basis: 100%` item could not shrink below
its min-content width and half the sentence sat off-screen at 400px — the
half naming the real cause. Found by measuring a rendered page, not by
reading the CSS, as this repo keeps having to relearn.

**`listVoices()` caches for an hour, and that cache leaked into the
diagnostic tool meant to bypass exactly this kind of staleness.** The owner
added a Vietnamese community voice to their ElevenLabs account and re-ran
`/api/ttsprobe` to confirm it — and saw the same 21 English voices as
before, because the Render process had stayed up and the in-memory cache
was still inside its one-hour window. A probe that exists to answer "is
this true right now" serving a stale snapshot instead sends the reader
chasing the wrong cause (suspecting the Add-to-my-voices click rather than
the cache) — the same shape as #134's `lastRun` living in RAM. `listVoices`
now takes an optional `force` flag that skips the cache read **and**
refreshes it for subsequent default calls; only `/api/ttsprobe` passes
`true`. `/api/tts` and `/api/tts/voices` — the actual hot paths the cache
exists for — keep the hour cache, with two exceptions added in #250 after
the owner added a new voice and the dropdown did not show it: a voice asked
for **by name** (the env id, or the one picked on screen) that is missing
from the cached list triggers a re-fetch (`listVoices(false,
MISS_REFRESH_MS)`, at most once a minute so an env id that never exists does
not hit ElevenLabs on every page open), and the panel's **↻ Reload voice
list** button asks with `?fresh=1`. When the env id is still missing after a
fresh list, the screen prints the id and the list's fetch time — so a typo
and a voice never added to "My Voices" are both readable from the screen.
`AiSpeaker` is keyed by the voice ids so a reloaded list re-picks the
default rather than keeping a choice computed from the old list.

On screen the two readers are a single-select chip pair; AI is the default
when a key and voices exist, the browser voice is the **fallback and says
why** (no key / voice list failed with the real reason / no voices in the
account). The AI reader plays a blob through `<audio>`, so a speed change
applies at once mid-play (the browser reader can only apply it from the next
chunk), prints "N characters spent" or "previously generated" plus the model
after each call so the cost is never invisible, and replays the same blob
without a second POST. `/api/tts` is open to members — the tab is the whole
household's and the cache makes the second press free — and returns 413
above the ceiling.

### Learn tab (`src/lib/learn/*`, `learnask.ts`, `learnstore.ts`, `LearnPanel.tsx`, `LearnFigure.tsx`, `AskLesson.tsx`)

The eighth tab: 22 bilingual lessons in four sections (candles & patterns /
GEX & internals / flow, dark pool, insiders / cash-secured puts), each with
drawn figures, a "common traps" list, a "see it live" jump to the tab and
sub-tab holding the real data, a 2–3 question quiz, and an ask-Claude box.

**Content is in `src/lib/learn/*.ts`, not in `i18n.tsx`.** Every lesson is
a few thousand words in two languages, and `i18n.tsx` is the file nearly
every PR touches; putting lessons there would triple the most
collision-prone file in the repo. Only UI labels (`learn.*`) are i18n keys.
The whole `lib/learn/` directory is pure (no `node:fs`), so the client panel
imports it directly, the same rule as `lib/tabs.ts`. Body markup is
deliberately minimal — `**bold**` inline, and a paragraph whose every line
starts with `- ` becomes a list — because a full Markdown renderer is its
own bug surface and the lessons need nothing more.

**Definitions follow how THIS app computes things**, not a textbook: walls
on net gamma, `?` meaning "no data" rather than ✓, a single low never being
support, Form 4 counting buyers rather than purchases, the measured ~116-day
Congress lag. That is the reason the tab is in the app rather than a
separate site: reading a lesson should read the screen next door.

**Figures are SVG drawn in code** (`LearnFigure.tsx`, 24 ids in
`FIGURE_IDS`), using the app's own theme variables (`--credit`/`--risk` for
candles, `--gexcall`/`--gexput` for GEX because call/put is classification,
`--warn` for reference lines). No external host (unmeasurable from the
sandbox, and a broken image reads as "the app is broken" — #133), and the
theme switch recolours them; Playwright reads the computed fills back and
matches them to the variables. An id with no drawing branch falls to a
dashed "?" frame carrying `data-missing-figure`, so a forgotten figure is
visible rather than silent.

**`Lesson.figures` is an array, and `validateLessons()` pins both
directions.** The first draft had `figure?: FigureId`, one per lesson, and
the first browser sweep found three drawn figures (`star`, `double`, `flag`)
used by no lesson and two lessons with no figure at all. Now every lesson
must have at least one figure and every id in `FIGURE_IDS` must be used by
some lesson — drawing work can no longer go quietly to waste, and a lesson
cannot ship blank.

**Quiz: graded on the client, stored on the server per user.** The answers
are in the bundle (lessons are not secrets), so grading locally is honest.
The store (`learnstore.ts`) is `learn-progress.json` beside `SCAN_PATH` — no
new env var, the `lt-store.ts` route around the `USERS_PATH` trap — written
tmp-then-rename and read-modify-write per request, because module state is
per route bundle (#193). The route takes `total` from the lesson itself and
clamps `score` into range: a client is where grading happens, but it is not
trusted about the range, and `score: 99` on a 3-question lesson is garbage,
not an achievement. Only best score and attempt count are kept, never the
answers. A failed save prints the real HTTP status under the score rather
than hiding it.

**`POST /api/ai/learn`** mirrors `/api/ai`'s streaming shape (markers in the
stream once bytes have been sent, beta fallback retried without on a
`BadRequestError` before any output). The lesson is looked up **server-side
by id** — the prompt must be the lesson the screen is showing, not whatever
text a client pasted into the body. `learnask.ts` anchors the language at
both ends of the system prompt in the target language (#148), wraps the
question in `<question>` as data, tells Claude to explain only (no
buy/sell, no live numbers — it has none here), and shares `MAX_QUESTION`
with the client so the two ceilings cannot drift. Each press is logged as
the `learn` activity kind because it is real money on the owner's key.

**Two modes: Lessons and Quick reference (#199).** The owner asked for a
place to *review* after reading: "những kiểu nến và pattern để coi lại khi
học hết rồi". `src/lib/learn/reference.ts` holds 22 entries — one per
candle type or pattern — each with its own figure, a one-sentence gist, a
**confirmed-when** line written to the same rule the Patterns detector
uses (so the sheet and the scan never disagree), the common trap, the
lesson that covers it, and a `patternId` when the app auto-detects it.
`validateLessons()` checks the sheet too, and a figure used only by the
sheet counts as used for the orphan-drawing check. Twelve figures exist
only for the sheet, because a "hanging man" card must not carry the hammer
drawing. One measured layout bug: `.rrgfullbtn` is `flex: none` (a
one-word fullscreen button), so a "Lesson: <long title> →" button
overflowed its card at every width until `.reffoot` let it shrink and wrap.

Both routes are **open to members**: the tab is the household's, each user
reads and writes only their own progress row (identity from the
middleware-set header via `requireUser`), and `AskLesson` is capped and
cached like the other household AI buttons. `'learn'` is in `TABS` (the
heartbeat allow-list — forgetting it would make the owner's activity screen
say "tab unknown" for someone reading a lesson) and in `ActKind`. The tab
label stays "Learn" in both languages, per #189.

### Patterns tab (`src/lib/patterns.ts`, `patternscan.ts`, `pat-store.ts`, `patternread.ts`, `PatternsPanel.tsx`, `PatternChart.tsx`)

**Since #217 this is not a main tab: it is the third mode of Learn**
(Lessons / Quick reference / Patterns), rendered by `LearnPanel`. Every
"go to Patterns" link inside Learn switches the mode locally rather than
calling up to `page.tsx`, because `'patterns'` left `TABS` and a call up
would be silently ignored. `SeeIn.tab: 'patterns'` stays valid and now
means that mode. A stored `tab=patterns` is read raw in `page.tsx` and
migrated to Learn → Patterns.

Originally the ninth tab: scan the watchlist or the S&P 500 for candlestick and chart
patterns on daily bars, list what is showing, open an SVG candle chart with
the pattern drawn on it, and ask Claude to interpret exactly that list.

**`patterns.ts` is pure and every threshold is a named constant.** It
reuses `pivotLows()` and `supportZones()` from `support.ts` — `pivotHighs()`
is the mirror image, including the asymmetric comparison that stopped flat
stretches from producing eight pivots (#137), and resistance zones are
`supportZones()` run over pivot highs (it clusters by price and does not
care which side the pivots came from). One computation for both tabs, so
Long-term's support zone and Patterns' support zone are the same number.

**`confirmed` is a required field, and forming never renders like
confirmed.** A hammer without a following up-close is a candle with a long
wick; two lows that have not closed above the neckline are two lows. The
chip prints `…` versus `✓`, and the chart draws the neckline so the reader
sees which level would confirm. Only recent patterns are reported (candles:
last 3 bars; chart patterns: confirmed within 15 bars or last pivot within
25) — a head and shoulders that completed six months ago is history.

Three noise sources the synthetic tests caught before any real chart did:
a dragonfly doji also matched the hammer shape (one bar, one name — hammer
and star shapes now require a non-doji body); the flat edge of an ascending
triangle produced three overlapping "double top" detections (doubles now
consider only the most recent pair, and any pair inside a detected triangle
is dropped); and an extrapolated trendline near a triangle's apex made every
bar a "break" (a 0.5% margin, and a triangle whose edges have crossed is no
longer a triangle).

**Volume: `null` means measured-and-missing, and a forming pattern has no
`volumeRatio` key at all.** The first browser sweep printed "volume: no
data" under a forming triangle whose volume was perfectly available — the
detector had written `volumeRatio: null` because there was no breakout bar
to measure yet. That is a different fact from "Schwab sent no volume", so
the key is now absent until confirmation, and a test pins `stats ===
undefined` on a forming pattern. `historyCandles()` grew `open` and
`volume` for this tab (Long-term reads only t/h/l/c, so nothing changed
there); **a cache file written before that change is treated as a miss**,
otherwise every candlestick pattern would be silent on deploy day while
looking like "no patterns today".

There is no cheap tier 0 as in Long-term — patterns need candles, and a
candle series is one request per symbol — so a whole-basket scan is ~503
requests through the 100/min limiter the first time each day, and the
panel says so. The cache is shared with Long-term, so a basket scan there
makes this one instant. Results are saved per user and universe beside
`SCAN_PATH` (`pat-store.ts`, #144's reasoning), and the scan route and
`/api/patterns/chart` both go through `symbolPatterns()` so the table and
the chart cannot disagree about one symbol. `/api/ai/pattern` follows
`/api/ai`: the client posts what it displays, the prompt anchors the
language at both ends (#148) and forbids inventing levels or advice.

`PatternChart.tsx` draws candles, SMA50/200, zones, necklines, measured
targets, pivot markers and triangle edges in code. Two details are
load-bearing: the visible window widens so the focused (or longest chart)
pattern is not cut off at the left — a head and shoulders showing only its
right shoulder looks like nothing — and the y-range includes the focused
pattern's levels, because a target drawn off-screen reads as no target.

### Long-term Investment (`src/lib/support.ts`, `longterm.ts`, `pehistory.ts`, `ltwhy.ts`)

The sixth main tab, and the only one pointed at **buy-and-hold money** rather
than at selling puts. It answers: *which stocks are falling toward a support
zone while the company is still profitable and not expensively priced.*

**Support zones are self-computed, from nothing but daily bars** (3 years,
`historyCandles()`). Pivot lows confirmed by 5 bars each side, clustered by
price within 2.5%. Three rules carry the whole thing and all three are easy to
"tidy" away later:

- **A single low is never a support.** `MIN_TOUCHES = 2`. Support is where price
  has turned *repeatedly*; one low is one low.
- **The last 5 bars can never be pivots**, because nothing has confirmed them
  yet. This week's low is not yet a level. That is a real limit of the
  measurement, not an omission.
- **"Approaching support" and "already broken below" are separate fields**
  (`nearest` vs `broken`) and never collapse. On a chart both look like price
  sitting next to a line; the actions are opposite.

**`pivotLows()` compares asymmetrically on purpose, and that was a real bug the
tests caught.** With a symmetric loose comparison, a *flat* stretch makes every
bar in it a pivot — 21 flat bars produced 8 "lows", which then clustered into
one zone reading "touched 8 times" when price had gone sideways once and
defended nothing. `touches` is the number the entire tab leans on to say whether
a zone is trustworthy, so inflating it breaks precisely the load-bearing part.
Left side now demands strictly higher, right side merely not-lower, so each flat
run yields exactly one pivot while a genuine double bottom still counts twice.

**Three tiers, ordered by cost, and the order is the feature.** Finviz is one
HTML scrape *per symbol*, so 503 scrapes is not a slow version of this tab —
it is a tab that does not work. Tier 0 is six batched `/quotes` calls for the
whole basket, which already carry `52WeekHigh`/`52WeekLow`, so two of the six
gates cost nothing and kill most of the universe. Tier 1 is one (day-cached)
price-history call per survivor. Tier 2 is Finviz on what is left.

`historyCandles()` is deliberately **not** merged into `historyBars()`: `Bar`
keeps only closes (enough for correlation and SMA200/HV20) while support must
read `low` — a level is drawn where price *touched*, not where it closed — and
one year is enough for the screener while zones need several. Merging would make
every existing caller pay more for fields it never reads.

**Six hard gates, and the repo's standing rule survives: missing data PASSES but
carries `unknown: true`** and renders `?` rather than ✓, exactly as #131 settled
for the Screener's earnings gate. The trend gate asks only for a **rising SMA200
slope**, not for price above SMA200 — the owner chose this, and it is the right
call mechanically too: anything down far enough to be interesting has usually
lost SMA200 already, so the strict reading returns an empty table nearly always.
The falling-knife guard is the "still ≥5% above the 52-week low" gate instead.

**The analyst target is displayed but is deliberately not a gate.** It sits above
the current price almost by construction, so gating on it hands the filtering to
somebody else's professional optimism. It contributes to the score only.

**Valuation has two halves and the second one must bootstrap.** Finviz multiples
are available immediately; P/E *versus the stock's own history* cannot be, since
no source hands over a past P/E series. `pehistory.ts` records one reading per
symbol per scan, mirroring `iv-history.json`/`skew-history.json`, and returns
`null` until ~30 readings. It also returns `readings`/`needed` so the screen can
print **how many are still missing** rather than a mute dash — this half is one
of the two legs of the "it's cheap" claim, so a percentile computed on 4 samples
would be worse here than in IV rank. While warming up it scores **neutral**, not
low, so it moves nothing either way.

**Missing data scores 0.5, never 0** (`band()`). Scoring 0 builds a *hidden
filter*: every symbol Finviz failed to scrape sinks to the bottom of the table
and nobody ever learns why. The `unknown` flag on the gate is what does the
warning; the score stays neutral.

**Two rendering bugs found only by rendering**, both of the kind this repo keeps
relearning:

- `.pftable td` sets `white-space: nowrap` so numeric *columns* do not wrap. The
  detail drawer lived inside a `td` of that same table and therefore inherited
  it — every paragraph ran to a single 1462px line inside a 777px box and was
  cut off. What got cut was the honest half: that the analyst target is not a
  gate, which Finviz fields are missing, that the P/E store is not ready. Same
  lesson as #102 — where a string is truncated decides what can be read.
- Fixing that was not enough: at 400px the drawer was still half off-screen,
  because a `<td>`'s content sizes to the **table** (784px), not the viewport.
  Horizontal scrolling is right for a grid of numbers (that is why the Congress
  detail table does it) and wrong for prose. So the drawer was moved **out of
  the table's scroll container** entirely and renders below it. Measured:
  `detailW` 784 → 350 at a 400px viewport, and zero elements overflow the
  viewport across both themes at 1280 and 400.

**"Why did it fall?" is a button, not an automatic column.** A 20-row scan would
otherwise be 20 Claude calls and 20 news fetches. The client posts the row it is
already displaying (same shape as `/api/ai` and `/api/tradebrief`) so the route
cannot disagree with the table beside it; the route adds only the news. News
failing and news being empty are **different branches in the prompt** — an
absent section reads to a model as "no notable news", which converts a network
error into a claim about the business. And the prompt tells Claude to say
outright when the headlines do not explain the fall, because inventing a
plausible cause is far easier than admitting none is visible. Headlines are
third-party text, so the system prompt marks them as data and tells Claude to
report, not follow, any instruction-shaped text inside them.

No new env var and no Render step: the P/E store lives in `.cache/`, which this
repo already documents as lossy and regenerable. The cost of that is real and
stated — a deploy resets the P/E history to zero — and it is accepted to avoid
the `USERS_PATH` trap, since the Finviz half of valuation keeps working.

**Finished scans are saved (`src/lib/lt-store.ts`), and #137's reasoning for
not saving them was wrong about what it was measuring.** That reasoning: this
scan is bounded by tier 0 and everything expensive is day-cached, so a re-run
is nearly free — unlike the 4–8 minute put scan, which earns its job
machinery. Day caching makes the *network* cheap; it does nothing about the
person, who still has to press Scan and watch three tiers walk 503 symbols.
And the empty table on return looks exactly like "last run found nothing" —
the same "not loaded" rendering as "nothing is wrong" this repo keeps
outlawing. Reported by the owner: *"screener longterm rồi out vô lại bị mất
những con stock, phải screen lại"*.

Same shape as `scan-store.ts`, for the same three reasons: **server-side**
(the same account opens on a phone and then a desktop), **per user** (each
member has their own watchlist, so their results differ), **per universe** (a
30-second watchlist pass must not overwrite a several-minute basket run).

Three details that are load-bearing:

- **A separate file, but still no new env var.** The path is derived from
  `SCAN_PATH`'s *directory* (`last-longterm.json` beside `last-scan.json`), so
  it lands on `/var/data` with nothing to add by hand — the `USERS_PATH` trap
  again, where Render does not add a variable to an existing service and the
  data silently goes to the build directory. Separate file rather than a new
  key inside `last-scan.json` because the two row shapes are unrelated and two
  processes writing one file is a read-modify-write that can clobber.
- **The save happens *before* the first `candidate` event is sent**, next to
  the existing `flushPe()`, for the reason already written there: by that
  point every expensive thing is done, so a client that disconnects while
  reading the table must not cost the run. The scan still has no background
  job — closing the tab *mid-run* still loses it, which is the deliberate
  trade-off — but a *finished* run now survives.
- **Switching universe reloads that universe's saved scan, replacing the
  table** rather than leaving the previous universe's rows under the newly
  lit button. The Sell Put screener's restore keeps whatever is already on
  screen (`prev.length ? prev : …`); here that would silently show basket
  results while the toggle reads watchlist.

The restored table prints `lt.saved`, deliberately in `--warn` and deliberately
word-for-word the same sentence as the Screener's `res.saved`: a grid of
numbers looks identical whether it is live or four hours old, and saying it the
same way in both tabs means it only has to be learned once.

**The SMA200 gate is a tickbox, not a fixed gate, and that is the whole
design.** The owner asked for it directly (*"tôi muốn quét không được qua
sma200"*), meaning price must still be **above** its SMA200 — the strict
reading #137 deliberately did not build. The reason it did not is still true
and measured: this tab hunts stocks that are *falling*, and anything down far
enough to be interesting has usually lost its SMA200 already, so hard-wiring
it returns an empty table nearly all year. So it ships as
`requireAboveSma200` on `gatesFor(input, opts)`, default off server-side and
default **on** in the panel, mirroring the Sell Put screener's own
`requireAboveSma200` checkbox.

Three things about it are load-bearing:

- **The gate is absent from `gates` when the tickbox is off**, rather than
  present-and-always-passing. A ✓ that never filters anything is noise; a ✗
  that never filters anything is worse, because it teaches the reader to
  ignore ✗. Nothing is lost by omitting it: a stock below its SMA200 already
  says so in the Trend column.
- **It is evaluated in tier 1**, so it cuts before a single Finviz scrape or
  SEC file is spent. That is the same cost argument the three tiers exist
  for, and this gate is unusually good at it — it is cheap and it cuts hard.
- **`belowSma200` counts the symbols dropped by this gate and this gate
  alone** (exactly one failing tier-1 gate), and the panel prints it in
  `--warn`. Without it, "the tickbox emptied the table" and "no stock in the
  market qualifies" render identically, and they need opposite responses. The
  count is deliberately the *only-failure* count so it can honestly answer
  "would unticking bring these back into consideration"; the wording still
  says they must clear the remaining gates.

**The saved-scan key includes the tickbox** (`user:universe:sma200`), same
reasoning as including the universe: on and off are two different tables, so
sharing one slot would leave the other setting's rows sitting under the
control you just changed. The **off** state deliberately keeps the old
suffix-less key — every scan saved before this shipped ran with no such gate,
which *is* the off state — so there is nothing to migrate.

Scoring is untouched: `scoreComponents()` never reads `aboveSma200`. This is a
filter, not a re-scoring, and a test pins that the two produce identical
components.

#### Market-cap buttons (`src/lib/marketcap.ts`, `CapChips.tsx`)

Three toggle buttons — **Mega ≥$200B / Big $10–200B / Mid $2–10B** — on the
Sell Put Screener **and** the Long-term tab. Multi-select; **nothing selected
means no filter at all**, not "reject everything", because a filter nobody has
touched must be the widest state rather than a silent one.

**The market cap is Schwab's, and it is free at tier 0.** `quotes()` already
returns `fundamental.sharesOutstanding` in the very batched call both tabs
make first, so cap = price × shares costs **zero extra requests** — and that
is the whole reason this lands where it does. On the Screener it cuts before
the option chain is fetched; on the Long-term tab it cuts before the daily
bars, the Finviz scrape and the SEC file. The Heatmap has computed market cap
this way since it was written, so this is reuse, not a new source.

**One module and one component, deliberately.** `marketcap.ts` owns the
thresholds and the pass rule; `CapChips.tsx` owns the three buttons. Two tabs
asking the same question with two copies of the answer is how the copy nobody
looks at drifts — the same argument that put `ratelimit.ts` in one place.

Rules the maths follows, each pinned by a test:

- **Zero or missing shares yields `null`, never a cap of 0.** A 0 would be
  read by `capTier()` as "small cap" — turning *not known* into a confident
  claim about the size of a company. Same shape as the non-positive share
  counts in `secfacts.ts` (#142), different source.
- **Unknown cap PASSES, carrying `unknown: true`**, per the standing #131
  rule. Dropping it would let one missing Schwab field decide for the user.
- **Numeric strings are read.** `Number.isFinite('100')` is `false`, so a
  naive check would silently blank the whole basket if Schwab ever typed the
  field as a string — the `gex.ts` trap, pre-empted.
- **`parseCaps()` normalises order and drops unknown values**, and selecting
  *all four* tiers collapses to "no filter": that is what it means, and it
  keeps the saved-scan key from growing a suffix for a filter that rejects
  nobody.

**Each tab keeps its own convention, which is why it renders differently in
each.** On the Long-term tab every criterion is a gate row, so this is a gate
(present only while a selection is active, exactly like the SMA200 tickbox).
On the Screener, user-editable criteria are plain filters and the hard gates
are the fixed seven, so this is a filter beside `sectors` — which it most
resembles: both cut on a property of the *company* rather than the contract,
and both cut at tier 0. `Filters.caps` is optional (`?? []` everywhere) so a
saved filter set from before this shipped can never read as "something was
selected".

The Long-term saved-scan key gains `:cap=mega+big`, same reasoning as the
universe and the SMA200 tickbox; no selection adds no suffix, so old records
are still the no-filter records and nothing needs migrating. `capDropped`
counts what the filter removed at tier 0 and the panel prints it in `--warn`,
for the same reason `belowSma200` exists: "the buttons emptied the table" and
"nothing qualifies" need opposite responses.

Not changed, and worth knowing: **the Screener's saved scan is keyed by user
and universe only**, so it does not vary by filter — true of every Screener
filter since it was written, and covered by the `res.saved` snapshot warning
already on screen.

#### Sector money-flow filter (`src/lib/rrgsectors.ts`, `RrgChips.tsx`)

Four quadrant buttons — Lagging / Improving / Leading / Weakening — filtering
Long-term candidates by where **their sector** sits on the same RRG the Heatmap
tab draws. The owner's words for what they wanted: *"lọc ngành nào đang uptrend
mạnh"*, which is the **Leading** quadrant (stronger than the market and still
strengthening); the note under the buttons names that in those terms rather
than leaving the reader to decode "Dẫn đầu".

**It is the SECTOR's quadrant and can never be the stock's.** RRG coordinates
are a cross-sectional position — `crossZ()` in `rrg.ts` scores each sector
against the other ten *in the same week*, and `MIN_SECTORS = 5` enforces it.
Strip the peer group away and both axes lose their definition, so there is no
such thing as an RRG coordinate for one ticker. The gate label says "ngành",
the chip note says it twice, and the detail drawer prints the sector name
beside the quadrant — otherwise "Đang hồi" reads as a claim about the company.

**The computation moved into a lib so both callers share one number.**
`/api/rrg/route.ts` held it inline; it is now a thin HTTP wrapper over
`rrgSectors()`. Two parallel computations would drift, and the drift here is
especially bad: the chart says a sector is improving while the filter drops
that sector's stocks, with nothing on screen to say which is right. That is
#96/#99's lesson applied before it could happen. The one-hour cache moved with
it, so opening the Heatmap chart and then scanning costs **zero** extra
requests.

**`GICS_TO_KEY` is load-bearing and was measured, not remembered.** The basket
file writes sectors as GICS names ("Information Technology"), the RRG uses its
own keys (`tech`). All 11 names were read straight out of `data/sp500.json`
(503 rows, exactly 11 distinct values) and a test asserts every one resolves —
plus that a near-miss ("Tech", "Healthcare", "Real estate") returns
`undefined` rather than falling back to some default sector, because a wrong
quadrant badge looks exactly like a right one.

Three more details:

- **Watchlist symbols now get their sector from the basket file**, the same
  `bySymbol` lookup `scan-job.ts` has always done. They previously carried
  `sector: ''` until Finviz answered at tier 2, so there was nothing to look
  the rotation up by at tier 0. Symbols outside the S&P 500 list stay unknown
  and pass with `?`.
- **The rotation is computed on every scan, not only while filtering.** 12
  requests behind a one-hour shared cache is small against ~6 batched quotes
  plus hundreds of tier-1 histories, and the payoff is that the sector-flow
  column reads even when no button is lit. A failure is not fatal: every RRG
  gate becomes `?` and the panel prints the real reason, which is a different
  sentence from "this sector is not in the selected quadrants" because the
  fixes differ.
- **Selecting all four quadrants collapses to "no filter"**, exactly as
  `parseCaps()` does, so the gate disappears rather than becoming a ✓ that
  rejects nobody and the saved-scan key grows no suffix.

The saved-scan key gains `:rrg=improving`, joining the universe, the SMA200
tickbox and the cap buttons; no selection adds no suffix, so records saved
before this shipped are still the no-filter records and nothing needs
migrating. `rrgDropped` counts what tier 0 removed, printed in `--warn`, for
the reason `belowSma200` and `capDropped` exist.

`ChipRow.tsx` was extracted when this became the second multi-select chip row:
two rows of buttons that look alike but behave differently — one remembering
`aria-pressed`, one not; one disabled mid-scan, one not — is the kind of thing
users find before developers do. `CapChips` and `RrgChips` are both thin
wrappers over it, and `.capchips` became `.chiprow`.

#### "Why did it fall?" — the answer's language, and a second news source

**The Vietnamese instruction was one English line at the very end of an
English prompt.** The owner reported the answer coming back in English with
the UI in Vietnamese. The plumbing was never broken: the panel sends `lang`,
the route defaults to `vi`, and the prompt did say *"Answer entirely in
Vietnamese."* — but it said it **in English, once, at the bottom**, after
~20 lines of English instruction, and the user message that follows is a
wholly English fact table with English headlines. That is the exact setup
where a single language line loses to its context.

The fix is structural rather than louder: `LANG_LINE` is written **in the
target language**, placed **first and repeated last**. An instruction written
in Vietnamese is a far stronger anchor than an English sentence asking for
Vietnamese, and putting it at both ends leaves no stretch of prompt where it
is out of sight. `/api/ai` — the sibling that has always worked — already put
its language line near the top rather than the bottom, which is the clue that
position matters here. Tests pin the anchor at both ends and that choosing
English leaks no Vietnamese; **whether Claude now actually answers in
Vietnamese can only be confirmed in production**, since the sandbox cannot
call Anthropic.

**The "why did it fall?" prompt also reads a live technical/IV snapshot
(`src/lib/technical.ts`), the same numbers the Analyze tab shows.** Long-term's
own pipeline only computes SMA200 and support zones — no RSI, MACD, Bollinger,
ATR, realized or implied vol. `technicalSnapshot()` is the exact computation
`/api/analyze` runs, extracted so BOTH routes call one function instead of two
that would drift — the #96/#99/#147 lesson again, and here the drift is
unusually visible: a user opening both tabs for the same symbol would otherwise
see two different RSI readings answering the same question. `/api/analyze/route.ts`
is now a thin wrapper over it, adding only what it doesn't own (earnings, news,
Finviz, FMP profile) — behavior-preserving, same three Schwab requests, same
JSON shape, same 401/404/500 split.

The why route runs it in parallel with the news fetch via `Promise.allSettled`
and fails **independently** — an expired Schwab session must not take the news
section down with it, and vice versa. Missing technical data says why, never a
silent gap. Deliberately NOT re-fetched: Finviz and news, since Long-term
already has its own reading of both on the row (`row.fa`, and the three-source
`news.ts`) — calling again would cost more and risk a number that disagrees
with what is already on screen beside it.

The system prompt treats the technical section as supporting colour, not causal
evidence: RSI, MACD and IV describe what the market is pricing right now, not
why the stock fell — fundamentals and news stay the primary evidence for "why".
Without that instruction, "RSI 28, oversold" reads far too easily as a REASON
for the fall rather than a SYMPTOM of it.

**Google News RSS is the third source (`src/lib/gnews.ts`), and the reason to
add it is that Yahoo alone was a single point of failure.** It is free, keyless
and needs no registration, and it is not one outlet but an aggregator of
hundreds — which matters because Yahoo only returns articles *it* has tagged
with `relatedTickers`, so an article Yahoo does not tag is one this app can
never see.

**It cannot be measured from the sandbox, and that says nothing about
production.** Measured 2026-09-18: `news.google.com` is refused **403 at
CONNECT** by the proxy — and so is `query1.finance.yahoo.com`, the source that
has been running in production all along. So "unmeasurable from here" is
exactly the status of the source already shipped and working, not a new risk.
This follows the CBOE precedent (#109): parse tolerantly, and when parsing
comes up empty, print what was actually received.

**The real difference, and it shapes the whole change: Google News does not tag
articles with tickers at all.** So `NewsItem.tickerCount` is now `number |
null`, and `null` means NOT KNOWN. Writing `1` there would assert the article is
about this company when nothing verified that — the degradation idiom again,
one source further down. Sorting places unknown at **1.5**: below a confirmed
ticker-specific article, above a confirmed market-wide one, which is exactly
where an unmeasured thing belongs. The prompt gets a third label and tells
Claude to discard a headline plainly about a different company; the Analyze news
list prints "chưa rõ có riêng mã này không" rather than "riêng mã này".

**The search goes by company name, not by ticker.** `ALL`, `ON`, `IT`, `KEY`,
`CAR` and `NOW` are all both tickers and ordinary English words, so a bare
ticker query returns a page of junk that looks exactly like real news. The why
route passes the name already on the row it was sent; corporate suffixes are
stripped because a quoted `"Nike, Inc."` matches almost no real headline. A test
pins that `Incyte Corporation` → `Incyte` — the suffix regex must not eat a word
*inside* a name.

Two smaller rules, both pinned: the trailing " - Publisher" is cut only when it
matches the item's own `<source>`, never at the last hyphen (plenty of headlines
contain one); and an item with no parseable date is dropped rather than shown
undated, since a headline that cannot be placed in time cannot answer "why did
it fall this week".

**Articles arriving from two sources are merged by normalised title, after
sorting**, so the surviving copy is the higher-ranked one. Without it the 8-item
budget fills with duplicates, and Claude reads one story repeated as two sources
independently confirming it — evidence stronger than the truth.

**A non-RSS body throws, carrying the first 160 characters.** A consent page or
a block page must read as *failed*, not as "no bad news exists"; a real feed
with no items returns `[]`. Two branches because the fixes differ.

**Reddit is deliberately not built, for two different reasons.** It still has a
free tier, but it needs an app registration producing a client id and secret —
a keyed host, which this repo probes before coding. More importantly it is
**chatter, not reporting**: people guessing at a cause *after* the fall, often
wrong. Feeding that straight into the "why did it fall" prompt invites exactly
the fabrication that prompt exists to prevent. If it is ever built it belongs in
a separate tier, labelled as unverified public discussion in both the prompt and
the UI. X/Twitter still has no free or keyless route at all.

**SEC filings are the second news source (`src/lib/secnews.ts`), and they
are not the same kind of thing as press articles.** A news article is an
outsider *writing about* the company; an 8-K is the company itself being
*legally required* to disclose a material event. For "why did this fall", the
second is usually the cause rather than a report of it.

**Measured, not remembered (2026-09-18, `data.sec.gov` answers 200 here):**
`filings.recent` carries 16 parallel arrays, and one of them is **`items`** —
for 8-Ks it holds the real item codes (`"2.02,9.01"`, `"5.02"`). That is what
turns a useless `8-K` line into *"Item 2.02 results of operations (earnings
release)"*. `primaryDocDescription` exists too but reads just `"8-K"`, so it
is unusable. Run end to end against live SEC: AAPL, NKE and **BRK/B** all
produce readable, high-signal lines (the slash normalisation from #141 is
what makes BRK/B work), while SPY and a nonexistent ticker both return an
empty list silently — correct, since an ETF has no filer.

Decisions worth keeping:

- **Form 4 is deliberately excluded.** The Insider Trade tab already reads it
  far more carefully (code-P only, 10b5-1 excluded), and by volume it would
  drown everything else — measured on AAPL: **591 Form 4s out of 1001 rows**
  against 103 8-Ks. Including it turns a news list into an internal paperwork
  log. The kept set is 8-K, 10-Q/10-K, 424B*/S-1/S-3 (a priced offering is a
  real cause of a fall) and SC 13D (activist stake) — but see the 424B
  correction below: it is capped at one entry and no longer called dilution.
- **Item 9.01 is dropped when other items exist.** It is the boilerplate
  "financial statements and exhibits" that rides along with almost everything;
  keeping it beside 2.02 only dilutes the line. It still prints when it stands
  alone.
- **An unknown item code prints verbatim and says the app does not know it**,
  never a guess — SEC adds items, and a wrong label looks exactly like a right
  one. Same posture as `ruleLabel()` in Options Flow.
- **The two sources fail independently** (`symbolNewsAll` → `{items, ok,
  failed}`). Yahoo dying must not erase the SEC filings, and the prompt now
  names which sources answered and which failed, telling Claude it is *partly*
  blind rather than fully. Collapsing those was the thing to avoid: "no news
  exists" and "half the sources are down" lead to opposite conclusions about
  whether the fall has been explained. `symbolNews()` keeps its old signature
  and throws **only when every source failed**.
- **Sort order is unchanged and now carries the new source correctly.** SEC
  items are `tickerCount: 1`, so they land in the top "specific to this
  ticker" bucket and compete there **by date** — a two-month-old 8-K does not
  outrank today's headline, while a market-wide wrap still sits below both.

**The 424B label was wrong, and Claude in production is what caught it
(#153).** Answering the owner, it volunteered that the app's "dilution" tag
was an unverified inference and that 424B filings are often debt. It was
right. Measured against `data.sec.gov`:

| Issuer | filing rows | 424B* | share | primaryDocDescription |
|---|---|---|---|---|
| Bank of America | 11,416 | 10,626 | **93%** | PRICING / PRODUCT SUPPLEMENT |
| Morgan Stanley | 19,909 | 16,716 | **84%** | `PRICING SUPPLEMENT NO. 18,867` |
| NVIDIA | 1,001 | **4** | 0.4% | just `424B5` |

Morgan Stanley's run to **pricing supplement number 18,867** — a
medium-term note programme, i.e. debt. The old label called every one of
them shareholder dilution: a confident false claim about a real company's
capital structure, tens of thousands of filings deep. It now states that an
offering was priced and says outright that the filing index does not reveal
equity from debt.

The same measurement exposed a second bug of a shape this repo had already
avoided once. 424B is **84–93% of a bank's filing index**; Form 4 was
excluded from this feed for drowning everything at 591/1001 (59%), and 424B
is worse yet was let through — so for any bank all four slots filled with
pricing supplements and every real 8-K was pushed out. Capped at one entry.
A test reproduces BAC's ratio: 200 pricing supplements plus 3 real 8-Ks now
yields all 3 of those 8-Ks, where it previously yielded none.

`primaryDocDescription` earns its place here, and the contrast is worth
keeping: #148 measured it **useless for 8-K** (it merely echoes `"8-K"`),
but for 424B it carries `PRICING SUPPLEMENT` / `PRODUCT SUPPLEMENT`, the
debt-programme signature. One field, dead weight on one form and
load-bearing on another.

Item 9.01 also gained its real meaning in `EIGHT_K_ITEMS`. `BOILERPLATE`
already named it, so printing "meaning not in this app's table" when it
stood alone was the app lying about its own lookup table. It is still
dropped when other items are present.

**Google News returned 503 in production, and the error could not say
why.** `if (!r.ok) throw` ran *before* reading the body, so #149's
print-what-you-received logic never fired on that branch and the first
reading could only report `Google News 503`. A Google 503 means either a
transient outage (retry works) or a datacenter-IP block (retry never works)
— and only the body separates them, since Google's block page says
"unusual traffic from your computer network" in as many words. The body is
now read and clipped into the error, **status first** so a 200-character cut
cannot eat it (#102's field-order lesson). No retry was added: stacking a
guessed workaround on an unmeasured cause is the exact failure this repo
keeps relearning. One more production press settles it.

**X/Twitter is not built, and the reason is the reason.** Search on X needs a
paid X API plan; there is no free or keyless route left (Nitter is dead), so
it cannot be measured from here at all. The repo's own rule for keyed hosts
applies — build a probe first, then code against the measurement — so this
stays an offer rather than an untested integration. `news.google.com` was
checked and is **not** on the sandbox allowlist (neither is Yahoo, the source
already in use), so any additional press source would be coded blind; SEC was
chosen precisely because it is the one that can be measured.

One small correction to the note at the top of this file: **bare `fetch` to
`data.sec.gov` returned 200 from the sandbox today**, where #142 measured a
403. Measured for that one host, on that one day — not a general reversal, so
keep using `curl` when a measurement has to be trusted.

#### SEC 10-K financials (`src/lib/secfacts.ts`, `companyFacts()` in `sec.ts`, `/api/secprobe`)

Finviz is a **snapshot** (trailing twelve months). It cannot answer the two
questions that matter most for buy-and-hold money: has revenue / EPS / free
cash flow grown for several years, and is the share count inflating? SEC's
XBRL `companyfacts` API answers both — free, keyless, ten years deep — and
`sec.ts` already had a working client to `data.sec.gov` (User-Agent,
`padCik()`, rate limiter) from the Form 4 work, so this is an extension of code
that has run in production, not a new integration. The owner brought a
"professional long-term screener" document proposing SEC → Alpha Vantage →
Nasdaq Data Link → AI-scored moat/TAM/risk → three-scenario DCF; this is the
one piece of it that is free, already wired, and not available from Finviz.
The rest was declined on the record: paid APIs that re-serve SEC data, LLM-
produced scores (this repo lets Claude interpret numbers, never produce them),
and a DCF whose three fair values are three assumptions wearing a suit.

**The shape was measured in production (2026-09-17, AAPL via
`/api/secprobe`)**, since `data.sec.gov` is 403-on-CONNECT from the sandbox.
The documented structure held: top-level `cik,entityName,facts`, taxonomies
`dei` and `us-gaap`, and a fact carries exactly
`start|end|val|accn|fy|fp|form|filed|frame` — `fy` is a **number**, `frame` is
`"CY2018"` for a full year and `"CY2018Q3"` for a quarter. The probe stays (not
`OWNER_ONLY`: SEC data is public and keyless) to measure other issuers.

That one reading exposed **two real bugs the hand-built fixtures could not**,
which is the whole argument for the probe idiom:

- **The tag ladder took the first tag with data, not the most recent.**
  Apple's `Revenues` stops at FY2018 — when ASC 606 arrived it moved to
  `RevenueFromContractWithCustomerExcludingAssessedTax` and the old tag was
  never updated — so `latestFy` read 2018, the 3-year CAGR was `null` and FCF
  margin was `null`, with the current tag sitting right beside it.
  `pickSeries()` now takes the series with the latest `end` (tie → longer).
  It deliberately does **not** splice two tags into one series: at a bank,
  `Revenues` and `RevenuesNetOfInterestExpense` are different definitions,
  and stitching them draws a growth line across a definition change.
- **Stock splits break per-share series, and a filing only restates three
  years back.** Diluted shares read 5.25B for FY2017 and **20.0B** for FY2018.
  Apple did not issue 4× stock: FY2018 was last reported by the FY2020 10-K,
  filed *after* the August 2020 4:1 split and therefore split-adjusted, while
  FY2017 was last reported by the FY2019 10-K, *before* it. A 10-K carries
  three comparative years, so adjustment reaches back three years and no
  further; the same seam sits at 2011→2012 (the 2014 7:1 split) and in EPS
  (9.21 → 2.98). Unchecked, a company that split two years ago reads as
  "+300%/yr dilution" and **fails the dilution gate for splitting**, while
  its EPS reads as a 75% collapse. `splitBreaks()` flags a ≥1.8× year-on-year
  jump in the share count (high enough not to catch a genuine 70% issuance —
  that *is* the dilution the gate exists for), `cagrAcrossBreaks()` returns
  `null` for any EPS or share-count span crossing a break, and both the drawer
  and the prompt say why. Revenue and FCF are totals, not per-share, and are
  untouched. For Apple the 2022→2025 window does not cross 2018, so the
  buyback CAGR still computes.

**Coverage measured on a 33-symbol stratified sample across all 11 sectors
(2026-09-17, direct from `data.sec.gov`):** full-year revenue **100%**, EPS 97%,
FCF 91%, share count 97%, 3-year revenue CAGR 100%. Every rung of the revenue
ladder earns its place — `Revenues` 17, ASC 606 *Excluding* 12, ASC 606
*Including* 3, and `RevenuesNetOfInterestExpense` exactly once, at Morgan
Stanley: the rung added on a hunch about banks turned out to be real.

**Financials have no CapEx tag at all.** BAC, MS and JPM carry not a single
`Payments*` capital-expenditure concept, so their FCF series is empty and the
FCF gate shows `?`. That is correct rather than broken, and it is also the
honest answer: free cash flow for a bank is not the same quantity it is for an
operating company, since operating cash flow swings with trading assets. EOG
(oil and gas) lands in the same bucket.

**Two further bugs, both found the hour the host opened:**

- **A unit slip between two filings, at American Tower.** The same `end`
  (2015-12-31) carries two facts: the FY2015 10-K says 423,015,000 diluted
  shares, the FY2016 10-K says **423,000** — the same number in thousands.
  "Latest filed wins" faithfully picked the wrong one, the series read
  400M → 0.4M → 429M, and that produced two phantom split breaks which then
  silenced the dilution gate. The tell is scale: **a genuine restatement
  essentially never moves a figure by 100×** — it corrects a few percent. So a
  ratio of ≥100× (or ≤1/100) between an older and a newer filing of the same
  period is treated as a unit error and the **older** value is kept, filed as
  it was by the people who computed that period. Tests pin both directions: a
  3.5% and even a 90% restatement still takes the newer value. After the fix
  AMT reads 399M → 400M → 423M → 429M with no breaks, and the nine genuine
  split breaks elsewhere in the sample are untouched.
- **Non-positive share counts are dropped.** A listed company cannot have zero
  weighted-average shares. `splitBreaks()` already guarded `a > 0 && b > 0` so a
  zero never produced a phantom break; the damage was subtler — `cagr()`
  returns `null` when the first point is ≤ 0, so one junk zero inside the
  three-year window **silences** the dilution reading while the data could
  answer perfectly well. The filter applies to share counts only: an EPS of 0
  is a real break-even and a negative FCF is real cash burn, and the gates need
  to see both.

**Berkshire settles that the duration filter earns its keep.**
`EarningsPerShareBasic` carries 32 facts in 10-Ks with `fp: FY` — and every one
of them is a **quarter** (89–91 days). Not one annual fact exists. Trusting
`fp: FY` without checking the span would have summed quarterly EPS into an
annual figure.

**Confirmed after deploy** (second probe run, AAPL): revenue tag is the ASC
606 one, `latestFy` 2025-09-27, revenue CAGR 3y **1.81%** / 5y 8.67%, FCF
margin 23.7% (98.8B / 416.2B), shares −2.77%/yr, EPS +6.86%/yr,
`splitBreaks` exactly `[2012-09-29, 2018-09-29]`. The sample facts are now
2026 10-Qs, including a nine-month year-to-date figure — both correctly
excluded by the 10-K-only, ~one-year-duration filter. One small known gap:
the FCF series lacks FY2014 (the CapEx tag has no matching period that
year); it does not touch the 3-year CAGR.

**Three known traps in `companyfacts`, each handled and each pinned by a test:**

- **One period appears in several filings.** A 10-K carries the prior two years
  as comparatives, all tagged with the *filing's* `fy`. Grouping by `fy` counts
  one year three times. `annualSeries()` groups by `end` and keeps the latest
  `filed` — which is also how restated figures are absorbed without ever
  detecting a restatement.
- **`fp: "FY"` does not mean "full year".** Q4 figures inside a 10-K carry
  `fp: FY` too. What separates them is duration: `start → end` must be 340–380
  days. Drop that check and a quarter is silently summed as a year.
- **One concept, many tags.** Revenue is `Revenues` at one company,
  `RevenueFromContractWithCustomerExcludingAssessedTax` at another (post ASC
  606), `SalesRevenueNet` in older filings. Each metric has a tag **ladder**,
  tried in order, and `tagsUsed` records the winner — the `TOKEN_VARIANTS`
  try-then-remember shape from tastytrade, applied to XBRL.

`cagr()` takes the **two real points** roughly `k` years apart (±120 days) and
divides by the actual day gap, so a company missing one annual filing is not
miscomputed and a two-year series asked for a 5-year CAGR returns `null` rather
than borrowing two years. A first point ≤ 0 returns `null`: going from a loss
to a profit is not "−200% growth". The test caught its own assumption here —
2023-09-30 → 2024-09-30 is 366 days, so a 10% step reads 9.98%; the code was
right and the test tolerance was wrong.

FCF is `OCF − CapEx` matched by fiscal-year end. A company with OCF but no
CapEx tag yields an **empty** FCF series, never FCF = OCF; FCF margin is `null`
unless FCF and revenue share the same year-end.

**Three new gates** — revenue CAGR 3y ≥ 0, latest-FY FCF > 0, diluted share
count CAGR 3y ≤ 5%/yr — pass-with-`unknown` when SEC has nothing, per the
standing #131 rule. The dilution gate is the single best idea in the owner's
document: EPS growth alongside a rising share count is growth being handed to
new shareholders, and buybacks (negative CAGR) pass freely. The score gained a
`growth` component (15) and the other four gave ground (25/25/20/15/15). With
no SEC data all four growth sub-scores are neutral, so `growth` = 7.5 and the
ranking is undisturbed.

Three reasons for "no SEC data" render as three different sentences because
they need three different fixes: `no-cik` (ETF, or a ticker missing from SEC's
directory — nothing to do), `no-data` with the diagnosis string (the tag
ladder needs a new rung), and a network error (retry next scan). `companyFacts`
is cached **7 days**, not one: annual figures move only on a new 10-K, and a
large filer's file is tens of MB.

### The one background loop (`src/lib/alert-runner.ts`, `alerts.ts`, `notify.ts`)

Everything else in this app is passive — computed only when a browser asks. Alerts needed something that runs on its own, so this is the only timer in the codebase. It lives **in-process**, not in a Render Cron Job, because `/var/data` (holding the Schwab token) attaches to one service only; a cron service could not read the token and would have to call back over HTTP anyway. Its weakness is invisibility, so My Portfolio prints the last-run clock — a dead timer reads as a frozen number rather than as "nothing is wrong".

Alerts cover what you must act on: Schwab session at 2/1/0 days left (the 7-day cap is non-renewable and its expiry stops the whole app), puts gone ITM, earnings before expiry, backwardation or elevated skew, sizing limits breached. **Daily P/L is deliberately excluded** — a thing that pings constantly is a thing you learn to ignore, including on the day it is right.

#### Live position events (`src/lib/liveevents.ts`)

Every alert above is computed from **price, greeks and dates**. None of them
reads a corporate event, so the app could not say that a CEO had resigned or
that a company had declared its own past financials unreliable. The owner asked
for that after considering X/Twitter; it turned out not to need X at all, since
an **8-K is the company itself being legally required to disclose a material
event** — the cause, not a report of the cause — and it is free and keyless.

**Measured 2026-09-18 against `www.sec.gov`, not remembered.**
`browse-edgar?action=getcurrent&type=8-K&output=atom` returns the newest 8-Ks
for the **whole market** in one request — the Congress-trading "one global feed,
filter in-app" shape, and far cheaper than asking per symbol, since
`recentFilings` is **uncached** (a few dozen symbols × 96 ticks/day is thousands
of requests). `count=100` → 100 entries / 72 KB, stable; `count=400` → still
100, so **100 is the ceiling**; 100 entries span **17h30m** while the newest 20
span 1h09m; CIK parsed 100/100 and item codes present 100/100.

That feed carries **two things `filings.recent` does not, both load-bearing**:
**minute-level timestamps** (the other has only a date, and without minutes
there is no real-time alert *and* no way to stop the re-alert bug below), and
**SEC's own wording for each item code**, so no lookup table of ours can go
stale.

**Running the parser against the real feed found three bugs, one serious.** SEC
escapes `<summary>` as HTML and separates items with `&lt;br&gt;`; once entities
are decoded those become **real tags sitting between the values**, so the item
regex matched only the **last** item of each filing — measured, 100 entries
yielded exactly 100 item codes, i.e. every multi-item filing was truncated. A
`2.02, 9.01` earnings 8-K therefore parsed as `9.01` alone → not material → **no
alert**. The single most valuable alert was being dropped silently. Stripping
tags *after* decoding gives 225 items across the same 100 entries, 75 of them
multi-item, and material filings go **9 → 48**. The same bug hid the accession
number behind a `</b>` (0/100 → 100/100) and left the CIK glued inside the
company name.

**The 90-minute freshness window is not an optimisation — it prevents a real
re-alert bug.** Dedup keys on the *trading day* and `prune()` drops yesterday's
keys, so an 8-K filed on Friday evening would read as unsent again on Saturday
and fire twice. Only filings from the last 90 minutes can alert, which makes
that impossible. 90 rather than 15 so one missed tick does not lose an event,
and the measured 17.5-hour span leaves ample margin. `windowShort` reports the
case where the feed no longer covers the window, rather than missing silently.

**The market-hours gate changed from "skip the whole run" to "decide which
sources run".** Portfolio alerts keep their exact previous behaviour; 8-K checks
run at any hour, because **most 8-Ks are filed after the close** — gating them
on market hours would miss precisely what they exist to catch. Three other syncs
here already sit outside `runOnce()` for that reason. The two halves now fail
**independently** via `allSettled`: an expired Schwab session no longer swallows
the SEC alerts, where before one throw from `collectAlerts()` killed the run.

**Quiet by design**, per this file's own rule that a thing which pings
constantly is a thing you learn to ignore. `MATERIAL_ITEMS` is an **allow-list**,
not an exclude-list, with four urgent codes: 1.03 bankruptcy, **4.02
non-reliance on past financials**, 1.05 cyber incident, 3.01 delisting notice.
Routine items (5.07, 9.01, 7.01, 8.01 — the last two being the form's widest
catch-alls) are **counted, not sent**, and an unknown code never alerts on a
guess but is surfaced as a number on screen, so "quiet" can never look like
"broken". Price moves alert at ≥7% (≥12% urgent) with **separate keys per tier**,
so 7% followed by 14% both reach the phone.

**Press headlines are a third tier (`src/lib/pressalerts.ts`), labelled as
such.** Ordered by strength of evidence: an 8-K is the company itself, legally
required to disclose; a headline is a third party writing about it — faster,
because a reporter does not wait for a filing deadline, but far weaker. Every
alert carries `[Báo chí]` at the front and says in its body that this is not
the company speaking.

News defaults to noisy, so three gates do the real work. **Only single-ticker
articles** — Yahoo tags each article with its own ticker list, so this is
measured, not guessed, and a multi-ticker article is almost always a market
wrap. It is deliberately *not* relaxed for urgent items: if something is
genuinely serious the 8-K tier catches it, and the two tiers covering each
other is the reason there are two. **A keyword allow-list**, same shape as
`MATERIAL_ITEMS`, whose urgent set is *derived from* the four urgent 8-K items
rather than invented — the same events, reported earlier — plus a trading halt;
non-matching headlines are counted, not sent. **Five alerts per run, one per
symbol**, with the overflow counted.

Yahoo only, and each other source is excluded for its own reason: the SEC
filings are already read by the 8-K tier through one market-wide feed, while
`secFilingNews()` asks per symbol and is uncached; and Google News does not tag
articles with tickers at all, so the first gate cannot apply — a keyword match
nobody confirmed is about *this* company is a push notification that can name
the wrong one.

Runs at any hour (the headlines that matter most land after the close) but
throttled to **1 tick in 4 (~60 min)**, because Yahoo costs one request per
symbol — the shape that burned the UW quota. The 90-minute window makes that
cadence lossless. `pressRan` separates "this run did not ask" from "asked and
found nothing"; without it the zeros on screen lie.

**The keyword matcher is where the real bugs were, and all three were silent.**
`recall` did not match "recalls" (English headlines are almost always
inflected, so the gate was skipping most real titles); `probe` did not match
"probing" (silent-`e` drop); `cut dividend` did not match "cuts **its**
dividend". The filler-word rule is kept tight on purpose — at most two words of
≤4 letters — so `cut costs to fund dividend` and `new products ceo says` still
do not match. Where that tightness lost a real headline (`FDA delays approval`,
a 6-letter filler) the fix is an **explicit keyword, not a looser rule**:
widening the gap once for one headline turns a deliberate allow-list into a net
that catches anything, and a wrong alert looks exactly like a right one.

Scope is **held positions ∪ watchlist**, deliberately *not* `trackedSymbols()`,
which also folds in the whole S&P 500 — right for the shared Form 4 cache, wrong
for a phone notification, where 500 symbols is a feature muted in week one.

Two pieces of text that became false were fixed rather than left: `al.closed`
and the README both said no check runs outside market hours (#136's trap).

Anti-spam matters more than the rules: checking every 15 minutes with one put ITM would otherwise mean 96 notifications a day. Each alert key sends at most once per New York trading day, state on disk so a redeploy does not re-fire everything, and keys are marked sent only once a channel actually accepted them so an outage retries instead of being swallowed. Checks skip outside market hours.

Telegram and web push both self-disable when unconfigured, matching the middleware gates — no env vars means the machine behaves exactly as before rather than erroring. Failures surface the provider's own words (a bad bot token and a bad chat id are different problems).

### Alerts tab (`src/lib/pricealerts.ts`, `pricewatch.ts`, `/api/pricealerts`, `AlertsPanel.tsx`)

Two things, both price *readings* rather than guesses: symbols from
`alertSymbols()` (held ∪ watchlist — the same scope as the press and
price-move tiers, deliberately not the S&P 500) that are **falling toward a
support zone**, and **user-set price levels** per symbol. Zones are
`supportZones(pivotLows(historyCandles(sym, 3)))` + `readSupport()` — the
Long-term tab's arithmetic, not a second one.

Rules in `watchSupport()`, each pinned by a test and a mutation: *near* needs
distance ≤ `NEAR_PCT` (3%) **and** falling (below the close `FALL_SESSIONS`
= 5 sessions ago) — a stock parked 2% above support for a month is not worth
a phone buzz; *just broke* is `readSupport().broken` only when the close 5
sessions ago was still above the zone's lower edge, otherwise a zone lost
months ago satisfies the condition forever; no quote → `noquote`, never
`ok`. Keys are `support-<status>-<day>-<symbol>-<zone>` (one per zone per
trading day). **SMA 50/100/200 (#254)** ride the same candles and the same two rules
(`watchSmas()`): near = ≤ `NEAR_PCT` above and falling; just broke = below
now while the close `FALL_SESSIONS` ago was above the SMA *as of then*
(the SMA drifts; comparing with today's SMA mixes two moments). They alert
under their own keys, separate from zones — an SMA is a watched line, not a
place price has bounced — and only an SMA200 break is urgent. `smas` is
optional on the row so snapshots written before this render as dashes.
Levels: direction is inferred from the price at creation
(below → wait for a fall, above → wait for a rise, unknown → fall), a hit
writes `hitAt`/`hitPrice` and the level stays quiet until re-armed; the key
includes `armedAt` so a re-armed level that hits again the same day still
sends.

`runPriceAlerts()` runs inside `runOnce()` **before** the channel gate — the
tab reads the snapshot it writes, so it must run with no Telegram
configured — gates on market hours itself (outside hours it keeps the old
table and says so), and fails independently of the other two sources. One
batched `/quotes`, candles through `mapWithLimit(4)` on the daily cache.
Levels are checked for every user but only the **owner's** are sent: the
channels are the owner's. Stores (`price-levels.json`, `support-watch.json`)
sit beside `SCAN_PATH`; no new env var. `/api/pricealerts` is open to
members (their own levels, rows filtered to their watchlist);
`/api/pricealerts/run` is `OWNER_ONLY` because it is `runOnce(true)`.

### The self-diagnosing degradation idiom

Repeated deliberately across this codebase: when an external API's exact field names or shape can't be verified from this sandbox (no live Schwab network access), code captures and surfaces the *real* raw keys/values on a mismatch instead of guessing silently or crashing. Examples: ticker tape's `missing`, fear/greed's `topLevelKeys`, trader-check's status parsing, cash balances' `keys` (`mapCashBalances`), positions' `rawKeys`/`raw` (full raw Schwab object dumped when a guessed field fails to resolve), positions' `earningsUnknown`/`earningsDataGap`, volwatch's `volWarmingUp`/`volErrors`, and the alert panel's channel state. The rule extends past field names to *state*: "not computed yet" must never render the same as "nothing is wrong", because silence reads as all-clear — which is exactly how CRWD's earnings were missed. The alert panel originally returned `null` while its status was unknown and so vanished entirely; it now always renders and prints the real HTTP status. Follow this pattern for any new field read from an API whose response shape isn't pinned down by a type from Schwab's own docs.

### Screener (`src/lib/screener.ts`, `src/app/api/screen`)

Two-tier scan to stay under the rate limit: a cheap batched `/quotes` pass eliminates symbols where `spot × 100 > max capital` (no strike could fit the budget), then only survivors get the expensive `/pricehistory` (SMA200/HV20, cached daily) and `/chains` (DTE-windowed) calls. Results stream as NDJSON (`{type: 'phase'|'progress'|'candidate'|'skip'|'error'|'done'}`) so the UI fills in row by row instead of waiting for the whole scan. Scoring is a weighted sum documented in `README.md` (annualized ROC 45, cushion 25, IV/HV 15, liquidity 15) — don't recompute this from first principles, it's a product decision, not a derived formula. `scoreComponents()` returns the four pieces and `scoreOf()` only sums them, so `Candidate.scoreBreakdown` can show *why* two candidates tie on the same total.

The chain fetch is `fullChain` (contractType ALL), not puts only, because term structure and put skew need call IV from the same request. `windowFrom`/`windowTo` therefore always widen to bracket 20-65 DTE regardless of the user's DTE filter — free, since Schwab answers with one request either way.

**Hard gates** (`Filters.hardGates`, default on) are seven fixed pass/fail checks that drop a contract outright: VRP ≥ 1.0, no earnings in the contract window, OI ≥ 500 and volume ≥ 100, spread ≤ 5%, not down >20% over 20 sessions, term structure ≥ 0.95, put skew z ≤ 2. Unlike every other criterion these thresholds are *not* user-editable, and a high score never rescues a failure. `Candidate.gates` is computed for every candidate regardless of the toggle, so switching gates off turns the drawer's checklist into real ✓/✗ annotation with no separate code path. A null reading (missing HV20, missing history) **passes** — a data gap is not evidence of a problem.

**The earnings gate has three answers, not two — and collapsing them was the
app telling its worst lie.** `data/earnings.json` is built by
`scripts/earnings-sync.js` for **watchlist symbols only**, so on a full S&P
500 scan most symbols have no entry at all. The gate read
`passed: !earn`, and `earn` is undefined in two completely different
situations: *checked, and no earnings falls in the contract window* versus
*nothing is known about this symbol*. Both rendered as a green ✓ in the
drawer's checklist — a screen saying "verified clear" about a symbol nobody
had ever looked up. That is exactly the failure the degradation idiom names,
and the shape of the CRWD miss.

The fix is **not** to fail unknown symbols: that would drop ~450 of 503 on a
basket scan and hand back an empty table, and it would break the repo's own
standing rule that a data gap is not evidence of a problem (`ivHv`,
`chg20Pct` both pass on null). So `passed` is unchanged and the pass count is
identical — a test pins that. What changes is that the gate carries
`unknown: true`, the drawer draws `?` in `--warn` with a "chưa có dữ liệu"
tag instead of a ✓, and `Candidate.earningsUnknown` exposes it.

**The pattern was already in this codebase, on the other tab.** My Portfolio
has done this correctly since it was written — `portfolio.ts` computes
`earningsUnknown: !(p.symbol in earnings)` per row and `earningsDataGap` for
the summary. The Screener simply never got the same treatment. Worth
remembering as a search strategy: when a gap like this turns up, grep for
whether some other surface of the same app already solved it, before
inventing an approach.

**Put skew z-score has the same bootstrapping problem as IV Rank**: it needs a rolling mean/std that cannot exist on day one. `.cache/skew-history.json` accumulates one reading per symbol per day (mirroring `iv-history.json` exactly) and `skewZScore()` returns null until ~60 readings exist. Term structure needs no such warm-up — it is a same-day ratio, live from the first scan.

### The scan outlives the browser (`src/lib/scan-job.ts`, `src/lib/scan-store.ts`)

A full-basket scan takes 4-8 minutes. Originally the scan *was* the body of the NDJSON stream, so closing the tab cancelled the stream and killed the scan partway. The work now lives in a job in the server process; the route only follows it and forwards events. A closed tab stops the stream and nothing else.

Consequences worth knowing: pressing scan while one runs **joins** it rather than starting a second (two concurrent full scans would throttle each other against the shared 100/min limit); a stream attaching part-way replays from the first event so a reopened app shows what was already found; and `GET /api/screen` reports whether one is in flight, which the page checks *before* loading a saved scan so yesterday's results never bury a run in progress.

Finished scans are saved to `SCAN_PATH` **per universe** — a 30-second watchlist pass must not overwrite the 8-minute basket run. Restored results are a snapshot, so the UI prints the scan time and says prices are stale; a table of numbers looks identical whether it is live or four hours old.

### GEX (`src/lib/gex.ts`)

Self-computed from option-chain gamma × open interest, not a paid data feed — the point of `README.md`'s "no membership needed" framing. Formula and interpretation (put wall / call wall / zero gamma) are in the README; the code should stay a straightforward implementation of that documented model.

`GexExposurePanel.tsx` (tab Heatmap) is a second consumer of the same `GexChart.tsx` used by Analyze — a ticker-switchable "Market Maker Exposure" view (SPX default, plus QQQ/IWM/VIX presets and free-text search), modeled on tapchiphowall.com/options-gamma's default "Absolute Gamma" view but self-computed from the account owner's own Schwab chain rather than CBOE's 15-minute-delayed feed. `GexChart` grew two props for it: `refreshMs` (auto-refetch on an interval **without** clearing the currently shown chart first — a stale-but-present chart beats a "computing…" flash every 10 minutes, same principle as `TickerTape`) and `zoomPct` (how far past spot the strike axis extends, driven by a slider so the user can widen or narrow it). The reference site's own "GEX Heatmap for All US Tickers" turned out not to exist when checked directly — their heatmap is the ordinary price-change treemap, GEX is single-symbol only there too — so this app's version stayed single-symbol as well rather than inventing a market-wide scan the reference never had.

`$SPX`/`$VIX` as the index symbols passed to `/api/gex` follow the convention already used for quotes elsewhere (`TickerTape`, `/api/md/volatility`) — **unconfirmed against the `/chains` endpoint specifically**, since this sandbox has no outbound network to Schwab. If wrong, the existing error surfacing (`/api/gex`'s `REAUTH_REQUIRED`-vs-generic-failure split, rendered as-is by `GexChart`) will show the real failure rather than a wrong chart, so it's a one-line fix once verified against a live session rather than a silent wrong number.

**Chart layout follows the user's own reference screenshot** (tapchiphowall.com's GEX chart), redrawn in `GexChart.tsx`: a labelled value axis in $M with round ticks, red call bars up / blue put bars down **on one shared scale** (splitting the plot height in half would silently magnify the smaller side), a key-levels box and legend in the top-right corner, dashed lines for put wall / call wall / abs gamma plus the current price and the user's own strike, the ticker as a faint watermark, and a hover/tap tooltip per strike.

Two things about that chart that are easy to get wrong:

- **The strike axis is categorical, not a linear price scale.** Listed strikes thin out away from spot, so a linear axis leaves large gaps. Bars sit at evenly spaced slots and any *price* (spot, a wall, your strike) is interpolated between the two strikes bracketing it (`xOfStrike()`). A level outside the zoom window draws **nothing** rather than being clamped to the edge — a line pinned to the border looks exactly like a real reading.
- **Red/blue here is classification (call vs put), not the green/red sign rule** documented in `ColorLegend.tsx`. That rule governs the sign of a number; these are two categories. Hence separate `--gexcall` / `--gexput` / `--gexabs` custom properties rather than reusing `--risk`/`--credit` — and, per the theming rule below, they are defined in **all three** blocks of `globals.css`.

**The walls are computed on NET gamma per strike (call + put), not on a one-sided max.** This changed after comparing TSLA against tapchiphowall on real screens (2026-09-05): put wall (355), abs gamma (355) and spot matched exactly from two different data sources — but their call wall read 400 while the tallest call bar *on their own chart* was at 355. So their "wall" cannot be a one-sided max. Net gamma reproduces all three of their labels at once: most-negative net → put wall 355, most-positive net → call wall 400, largest |call|+|put| → abs gamma 355.

The old one-sided rule had a visible failure mode, not just a definitional one: the ATM strike is usually the biggest on *both* sides, so put wall, call wall and abs gamma all collapsed onto one strike sitting at spot — three lines drawn on top of each other, naming neither support below nor resistance above. A strike can only be net positive *or* net negative, so net gamma always separates the two sides.

A chain with no net-positive strike has **no call wall**: `callWall` is null and the screen prints `—` rather than picking the least-negative strike, which would draw a resistance line that does not exist.

`GexProfile.absGamma` is the strike carrying the most gamma of either sign combined. It is deliberately a third number next to the walls: each wall is one-sided and zero gamma is a crossing rather than a strike, so a strike can be the biggest overall while being neither wall.

**`Number.isFinite()` does not coerce strings, and that is a silent whole-chain killer.** `Number.isFinite('0.0012')` is `false` — it is true only for values already of type number. The contract filter used it directly on `c.gamma`, so if Schwab returns greeks as strings for a symbol, *every* contract is dropped and the screen says "chain has no gamma data" while Schwab in fact returned a complete chain. This is exactly what SPX showed once it got past the 502: top-level keys included `callExpDateMap` and `underlyingPrice`, and still nothing computed. Everything numeric read off a Schwab contract now goes through `num()`, which accepts a number or a numeric string and rejects empty strings (`Number('')` is `0`, so an empty field would otherwise become a real-looking zero).

**Schwab uses `-999.0` as "greek not available"**, inherited from TD Ameritrade — not null, not absent. That value is finite, so it passes every naive check and would be summed as if it were real gamma, producing a wildly wrong GEX that still looks like a number. `gammaOf()` drops it explicitly.

**A regression worth remembering: #96 fixed SPX's error and thereby broke SPX's display.** The owner reported "SPX used to work" — and it did, by falling through Schwab's 502 to the UW levels. #96 stopped Schwab throwing (it now returns a chain, just an unusable one), which moved SPX off the "Schwab threw" branch and onto the "Schwab succeeded" branch — where `!profile` returned a bare 404 and **discarded the UW levels already fetched in parallel**. Fixing the error made the screen worse.

The lesson is structural, not about SPX: "Schwab threw" and "Schwab returned something useless" are the same thing to a user, so they must share one degradation ladder. `schwabUnusable()` is that ladder — UW levels → the saved reading on disk → an error — and both branches now call it. Two parallel ladders is what let them drift apart in the first place.

**SPX's real cause, measured from production (2026-09-06):** Schwab returns `status=SUCCESS`, `numberOfContracts=3600`, **28 expirations and 3600 contracts** — a complete-looking chain — with `openInterest: 0` on **all 3600** (and gamma `0`, plus 38 at the `-999` sentinel). Not a parse failure: the fields are typed `number` and their value genuinely is zero. GEX is `gamma × OI`, so a chain with no open interest cannot produce one no matter what the app does.

That also exposed a gap in the index-symbol fallback: it only advanced to the next spelling on a **400**. Once `$SPX` started returning 200-with-hollow-data, the loop stopped there and **never tried `$SPX.X` or `SPX`** — the two spellings that exist for exactly this reason. A chain with zero usable contracts now advances to the next candidate just like a 400 does (`usableContractCount()`), and the attempted spellings are printed in the detail on both the UW-fallback and the error path.

Whether another spelling carries real open interest is still unproven — but "we never asked" is now off the table.

**SPX now gets its chain from CBOE (`src/lib/cboe.ts`, `src/lib/gexchain.ts`) — the source tapchiphowall.com reads.** The owner asked how that site draws an SPX chart when neither Schwab nor UW can. Answer: it does not use a broker at all. CBOE, the exchange that lists SPX, publishes a free, keyless, 15-minute-delayed JSON chain per symbol at `cdn.cboe.com/api/global/delayed_quotes/options/_SPX.json` (indices carry a `_` prefix, equities do not: `AAPL.json`), with `open_interest`, `gamma`, `delta`, `iv`, bid/ask, volume and spot. Nearly every open-source SPX GEX tool reads exactly that file. So the ladder is now **Schwab → CBOE → UW → disk → error**, and SPX has the bar chart and AI briefing again.

Structure, because #96/#99 taught that two parallel ladders drift: `loadGexChain()` in `gexchain.ts` owns the Schwab→CBOE rungs (all three index spellings, then CBOE), returns `{source, chain, window, profile, schwabDetail?, cboeAsOf?}` or throws `GexChainError` carrying **both** sources' real reasons plus a `reauth` flag, and **both** `/api/gex` and `/api/tradebrief` call it — the earlier layout had the briefing route calling Schwab directly, so SPX would have shown a chart with a briefing button that still 404'd. `/api/gex` keeps UW→disk→error. Session expiry stops the ladder before CBOE (401, never papered over — #101).

`cboeToChain()` converts the CBOE payload into the exact Schwab shape (`callExpDateMap`/`putExpDateMap`, `"YYYY-MM-DD:dte"` keys, Schwab field names, IV as percent not decimal) so `computeGex()`, `flattenPuts()`/`flattenCalls()` and the briefing read it unchanged — one calculator, not two. It filters to 60 days to match the Schwab window. The conversion still reads every field tolerantly and, when it yields no contracts or no spot, throws with the **real top-level, `data`, and per-option keys**.

**MEASURED END TO END, 2026-09-17** (`cdn.cboe.com` is now on the allowlist), and the guess written in #109 was right in every particular:

- Payload is `{timestamp, data, symbol}`; `data` carries `options` plus
  `current_price`, `iv30`, `security_type: "index"`. Each option has
  `option` (an OSI symbol), `bid`, `ask`, `iv`, `open_interest`, `gamma`,
  `delta`, `vega`, `theta` — all **numbers**, not strings.
- 29,914 contracts in, **15,586 kept** over **32 expirations** after the
  60-day filter; spot 7637.76; total open interest 25.9M.
- `computeGex()` runs on the converted chain unchanged and returns sensible
  SPX levels: put wall 7500, call wall 7800, abs gamma 7600.
- **The ×100 on IV is correct**, and a first look suggested otherwise: the
  first nonzero `iv` values in file order are 7.99, 7.71 — which look like
  percentages already. They are junk contracts at absurd strikes (a
  200-strike call on a 7637 index). Near the money `iv` is `0.1362`, so
  ×100 gives 13.62%, matching CBOE's own published `iv30: 12.155`. Sample
  near spot, not from the head of the array.
- **`zeroGamma: null` for SPX is correct, not a gap.** Cumulative net gamma
  is negative at all 498 populated strikes and never crosses zero — dealers
  are net short gamma across the whole range in that snapshot. Individual
  strikes can still be net positive (hence a call wall at 7800) while the
  running total stays negative. The crossing scan is deliberately
  one-directional (negative → positive): that *is* the definition of the
  gamma flip, and reporting a positive → negative crossing under the same
  name would invert its meaning.
- Both `SPX` (10,040 contracts) and `SPXW` (19,874) roots are in the file
  and both are kept. That is right: they are the same index, and total
  dealer gamma is what the chart is about.

**The file-name ladder is load-bearing and its comment was wrong.** Measured:
`_SPX.json` → 200, `SPX.json` → **403**, `_VIX.json` → 200, `AAPL.json` → 200.
So indices take the underscore and equities do not, exactly as guessed — but
a wrong file name earns a **403, not a 404**. The code already advanced on any
non-OK status, so behaviour was correct; the comment beside it said 404 was the
name-is-wrong signal and that other codes were merely cheap to retry. A later
reader tidying that into "only advance on 404" would have killed the CBOE path
for every symbol whose first spelling misses — the #100 bug exactly. The
comment now carries the measurement.

What the screen says when CBOE is in use: source and CBOE timestamp under the chart, why Schwab was unusable, `App (CBOE)` as the comparison table's left column, and a warning above the AI briefing that bid/ask are 15 minutes stale. History records CBOE-derived levels in a separate `cboe` slot, never in `schwab` — the log exists to show which source died when.

**SPX is NOT an entitlement limit — that conclusion was wrong, disproven 2026-09-06 by the owner's own thinkorswim screen.** Read this before acting on anything below it.

thinkorswim, logged into **the same brokerage account, 26 minutes after** the API reading below (16:49 vs 17:15 ET, same day), shows **real open interest on the same contracts**:

| SPX 8 SEP 26 | thinkorswim OI | Trader API `openInterest` |
|---|---|---|
| 7800 Call | 5,671 | 0 |
| 7650 Put | 3,653 | 0 |
| 7675 Put | 2,841 | 0 |
| 7750 Call | 2,653 | 0 |
| 7750 Put | 2,146 | 0 |

Open interest is **exchange-reported data, not derived locally** by a platform — so if thinkorswim is serving it to this account, the account has the data and `/marketdata/v1/chains` is simply not returning it. That makes this a Schwab API defect for `assetMainType=INDEX`, not something the owner needs to buy.

Two lessons worth keeping, because both are the same shape of error:

- **"The account lacks the data" was inferred, never measured.** Every reading came from one surface (the API). The moment a *second* surface was checked, the inference collapsed. When an external system explains a gap, check whether another window onto the same system agrees before writing the explanation down as settled.
- **Greeks would have been the wrong evidence.** thinkorswim computes greeks client-side, so gamma appearing there proves nothing about the feed. Only open interest — which cannot be computed — could settle it. Picking the field that *can't* be derived is what made the test decisive.

Status: reported to `traderapi@schwab.com` as a defect (see the questions in that email: known defect / API-specific entitlement / silent-failure flag). Until Schwab answers, the UW fallback and the SPY×10 idea below both still stand as workarounds — but the door is open again, not closed.

---

The measurement below is still accurate and worth keeping; only its *interpretation* was wrong. With the detail line finally readable (#102), production shows all three spellings were tried and all three behave identically:

```
đã thử: $SPX, $SPX.X, SPX · 28 kỳ · 3600 hợp đồng ·
loại: gamma thiếu 0, gamma=-999 38, OI=0 3600, strike thiếu 0 ·
mẫu: {"gamma":0,"gammaType":"number","openInterest":0,"oiType":"number","strikePrice":7420}
```

Schwab returns a full contract skeleton — right strikes, right expirations, `status=SUCCESS`, `assetMainType=INDEX` — with **both `gamma` and `openInterest` at 0** on every contract. GEX is `gamma × OI`; two zeros cannot produce one, so nothing in this repo can compute SPX GEX *while the API answers this way*. What that does **not** mean — see the correction at the top of this block — is that the account lacks the data: it has it, and thinkorswim proves it.

**NARROWED AGAIN, 2026-09-23 (#213): the defect is bound to the MULTI-EXPIRY
request, not to index chains as such.** The GEX screenshot shows `32 kỳ · 3732
hợp đồng · OI=0 3732` for a 60-day window. The **0DTE table**, same symbol,
same day, shows **real open interest** (calls 430 / 1117 / 2412, puts 1391 /
2509 / 2710) with no UW source line — so Schwab itself served it. The only
difference between the two calls is the shape of the request: the 0DTE table
asks `fullChain(sym, today, today, { strikeCount: 40 })`, i.e. **one
expiration**.

So "the account lacks index data" was already retracted, and now "the index
chain endpoint always returns zeros" is retracted too. What is true is
narrower: **ask for several expirations at once and the open interest comes
back zero; ask for one expiration and it does not.**

`fullChainSliced()` (#96) already requests one expiration at a time — but it
only ran on a 502 `TooBigBody`, and SPX now answers 200, so the right rung
existed and was never reached in the case that needed it. `slicedRetry()` in
`gexchain.ts` now fires it on a hollow chain as well, for index symbols only,
once per load, cached 120s, and re-checks the stitched chain before returning
it so a still-hollow result cannot block the UW rung below. That is what makes
SPX live Schwab data instead of a 15-minute-delayed CBOE feed; the screen says
`Ghép từ N kỳ đáo hạn GẦN NHẤT` when it happens.

Still unmeasured, and worth someone's curiosity: whether the cut-off is the
number of expirations, the total contract count, or something else — the
sliced path fixes the symptom without settling that.

So the symbol-spelling hunt of #86–#91 is now definitively closed — it was never the symbol. `usableContractCount()` (#100) is still worth keeping: it is what proved all three spellings behave the same, instead of leaving it a guess.

SPY and QQQ (ETF options) compute normally, so the split is exactly index-vs-ETF — but on the API surface only, and it is a defect boundary rather than an entitlement boundary. UW remains the source for SPX and the screen says so. **A cheap alternative nobody has built:** SPY tracks SPX at roughly 1/10, and SPY options are fully served by this account — a SPY chain with strikes ×10 would give a real bar chart and AI briefing at SPX-equivalent levels, which the UW levels can never provide. Not built; it is an approximation and would need to say so on screen. SPY and QQQ (ETF options) compute fine; SPX (an index option) does not, with the chain coming back present but yielding nothing. When the maps come back *empty*, every "dropped" counter reads 0 and the diagnosis says nothing — so it also reports Schwab's own top-level fields (`status`, `numberOfContracts`, `isIndex`, `isDelayed`, `isChainTruncated`, `assetMainType`), which are what actually separate an index from an ETF and an entitlement problem from a parsing one.

**Schwab can return HTTP 200 with `status: "FAILED"`** — a valid symbol it will not serve a chain for. From the app's side that is indistinguishable from a successful empty chain, but the fixes are opposite (data entitlement vs. how a field is read), so `chainStatusFailed()` splits them into two different messages instead of one.

**Where a diagnostic string is truncated decides what you can read, so field order is load-bearing.** The detail line is clipped for the screen, and #100's "which spellings were tried" list was appended at the *end*, after a ~120-character raw sample — so the 300-char cut landed mid-JSON (`"strikePrice":74` in the owner's screenshot) and the tried-spellings list **never appeared at all**, despite being the whole point of that change. Same mistake as #90. Fields are now ordered by information value — spellings tried, then counts and drop reasons, then Schwab's flags, then the raw sample last — the cap is one shared constant, and a clipped string ends in `…` so a cut never reads as "Schwab only sent this much".

**`gexDiagnosis()` exists because listing top-level keys was not enough.** It reports the expiration and contract counts, the number of contracts dropped **per reason** (missing gamma / `-999` gamma / zero OI / missing strike), and one real contract verbatim with the **type** of each field. The type is the whole point: it is the only thing that separates "Schwab did not send gamma" from "Schwab sent gamma as a string", and the first version of this error could not tell those apart.

**SPX needed a fourth rung below the narrowing ladder.** `fullChainAdaptive` tries 60d/all → 21d/120 → 7d/60, and for SPX all three could still come back `502 TooBigBody`. `fullChainSliced()` is the fallback: the smallest unit `/chains` still accepts is **one expiration**, so it discovers the expiration list with a cheap `strikeCount=1` probe and then requests expirations one at a time (nearest first, `strikeCount` capped), merging the `callExpDateMap`/`putExpDateMap` into one chain object that `computeGex()` reads unchanged. Each response is then bounded no matter how large the full chain is.

Two deliberate limits. There is a **request ceiling** (12 expirations): SPX expires almost every trading day, so 60 days is 40+ expirations and fetching all of them would leave the user waiting tens of seconds on a screen they just opened — gamma concentrates in the near expirations anyway. And a single expiration that fails is **skipped rather than fatal**; only an empty result throws. The count actually retrieved comes back in `window.expirations` and the screen says so (`gex.sliced`), because a wall computed over 12 expirations must not look like a wall over the whole chain.

Slicing only ever engages on `TooBigBody`. A 401, a bad symbol or a network error still throws straight out — asking for less data does not fix those, and retrying 13 more times would just multiply the failure. When slicing also fails for the same size reason, the **original** narrowest-rung error is what surfaces, since that one describes the actual problem.

**UW DOES expose per-strike gamma and delta. Measured 2026-09-22, SPX and SPY, and it overturns what this section used to claim.** Every guessed endpoint answered `ok: true` — no 403, no 404 — so this plan opens all of them.

The 2026-09-06 findings still hold **for the three endpoints they measured**: `greek-exposure` is 251 rows keyed by `date`, `spot-exposures` is ~300 rows keyed by `start_time` with one price per bucket, `gex-levels` is four aggregate levels on `source: "vol"`. Writing those three up as *"nothing UW sells on this plan can drive a per-strike bar chart"* was a claim about the whole catalogue drawn from three samples. The owner reads UW's own site, which renders a per-strike Gamma/Delta tab live — a **second surface** — and it was right. Same shape as #108: infer from one surface, second surface overturns it, which is the lesson written at the top of the SPX section and then repeated here.

| endpoint | shape (SPX / SPY) | what it can serve |
|---|---|---|
| `greek-exposure/strike` | **802 / 483 strikes**, `call_gex` `put_gex` `call_delta` `put_delta` | panel 1, one request |
| `spot-exposures/strike` | 50 strikes × `_oi` `_vol` `_bid` `_ask` bases | **panel 2** — the only one carrying both OI and volume bases |
| `greek-exposure/strike-expiry` | 264 / 157 rows, strike + expiry + dte | panel 3 |
| `greek-exposure/expiry` | 58 / 32 rows by expiry | the expiry selector |
| `greeks` | **empty for SPX**, 157 rows for SPY — raw greeks by strike, no OI | half a chain |
| `oi-per-strike` | 536 rows, `call_oi` `put_oi` as **numbers** | the other half |
| `option-contracts` | 50/page, raw `delta` `gamma` `open_interest` `volume` NBBO as **numbers** | **a raw chain** |
| `option-chains` | 30,470 / 12,380 contract symbols, strings only | an index, not data |

**Two bugs in the probe itself, both found by the second reading, and both the reason the first answer was wrong.**

`GAMMA_HINTS` had no `'gex'`, so `greek-exposure/strike` — the most valuable endpoint in the sweep — reported `gammaKeys` of only charm and vanna and a verdict of `usableForExposure: false`. A **false negative**, worse than #106's `price`-as-strike false positive because it is silent: a good endpoint drops off the table and nobody re-checks it.

And the probe fired all twelve endpoints through `Promise.allSettled`, which earned a **429: "You have exceeded 3 concurrent requests, the maximum allowed for your current plan."** So `oi-per-strike` — real and working — read exactly like an endpoint that does not exist. **That cap is account-wide, not probe-specific**, so every UW caller in this app shares it and the background alert loop can be holding a slot; `mapWithLimit` caps at 2 to leave one. The `RateLimiter` in `unusualwhales.ts` does not cover this — rate is calls per minute, concurrency is calls in the air.

**The cleanest route is `option-contracts` → a chain, not a panel feed.** It carries raw `delta`, `gamma`, `open_interest`, `volume` and NBBO as numbers, so it converts to the Schwab chain shape exactly as `cboeToChain()` does — and then `computeGex()`, `mmexposure.ts`, the trade briefing and the 0DTE table all run **unchanged**, in this app's own units and sign convention, with no second computation path and no unit calibration. `usableAsRawChain` names that separately from `usableForExposure` because it answers the better question: not "can a panel be drawn" but "can one calculator keep serving every screen".

**The blocking fact is paging, and it is unmeasured.** 30,470 contracts for SPX at `limit=50` is 610 pages, which dies at a cap of 3 concurrent. Three probe steps now ask whether `limit` goes past 50 and whether one expiry can be filtered (one SPX expiry is a few hundred contracts, i.e. one or two pages — enough for the panels and for the 0DTE table).

**Two traps to respect if the pre-computed endpoints are used instead.** The **units differ** from this app's (`spot² × 0.01 × 100`): SPX `call_gex` at the front expiry reads ~59,025 while the app's own scale is ~6.0e7 per unit of gamma, so a number that looks fine would disagree with `/api/gex` on the next screen. And **UW already applies the dealer sign** — `put_gex` arrives negative — so applying `mmexposure.ts`'s own negation on top inverts the chart while it still looks perfectly normal, which is the exact failure that file was written to prevent.

**Where a switch actually pays: SPX and nowhere else.** SPY/QQQ/IWM already come from the live Schwab chain; SPX falls to CBOE at a **15-minute delay** because of the #108 defect. The reasons not to reach for UW casually (the 30,000/day cap #78 burned through, the 3-concurrent cap, two computation paths that drift #96/#99/#147, and UW's `vol` basis versus this app's `oi`) are constraints on *how* to use it — they were never evidence about what it has.

**One side finding, free:** `news-headlines` returns `headline`, `source`, `created_at`, `is_major`, `tickers`, `tags`, `sentiment`, `meta` — so `parseUwNews`'s remembered field names in `newsfeed.ts` are **confirmed correct**.

**Two things worth keeping from the 2026-09-06 reading.** `spot-exposures` exposes gamma in three bases — `_oi`, `_vol`, `_dir` — and the `_oi` one is directly comparable to this app's own OI-based computation, while `gex-levels` runs on `source: "vol"`; that basis difference is a concrete, previously unexplained source of divergence in the comparison table. And UW quantifies as `gamma_per_one_percent_move_*` — **the same unit this app uses**, so UW numbers need no unit conversion (the ~3.5× gap seen against tapchiphowall is that site's own convention, not UW's). Every value arrives as a **string**, exactly as `uwgex.ts` already assumes.

**Second reading settles `spot-exposures`: it is a time series, not a curve.** `curveShape` came back `{groupedBy: "start_time", timestamps: 564, pricesPerTimestampMax: 1, pricesPerTimestampMin: 1, looksLikePriceCurve: false}` — 564 buckets holding exactly one price each. So the 11 distinct prices were simply spot moving through 11 levels over the session, not 11 price points sampled at one moment. Nothing here can be drawn against price, which closes the last route to an SPX chart: Schwab sends index contracts with gamma and OI both zero, and UW sells only aggregates. **SPX stays four numbers unless Schwab opens index-option market data.**

**What UW's two unused endpoints CAN draw is a time chart, and the app has nothing like it.** `greek-exposure` is 251 daily rows of chain-wide call/put gamma, delta, charm and vanna; `spot-exposures` is 564 intraday points of the same per 1% move. Neither is per-strike, but both answer a question the current GEX screen cannot: *is dealer gamma rising or falling*. It works for any ticker, not just SPX. Not built — recorded so the next session can offer it rather than rediscover the endpoints.

Worth noting from the sample: for SPX only the `_oi` basis carries a value; `_dir` and `_vol` are `"0"`. Do not read a zero there as "no exposure" without checking which basis is populated for that symbol.

**The probe's own heuristic misfired on the first run, and that is worth remembering.** It reported `looksPerStrike: true` for `spot-exposures` because `price` was in its strike-hint list — but at an endpoint literally named *spot*-exposures, `price` is the spot price, not a strike. A confident wrong label is worse than no label: it points the reader at a conclusion that is not there. `STRIKE_HINTS` is now `['strike']` only. The follow-up also groups rows by their **bucket** key (`start_time` preferred over the per-row `time` — grouping by `time` puts one row in each group and measures nothing) to separate a real gamma-vs-price curve from a plain time series of spot.

**`/api/uwprobe` is a diagnostic, kept deliberately.** It was written as throwaway scaffolding and the plan was to delete it after one reading — but it earned its place inside a single day: it answered the per-strike question, caught its own false positive, and then settled the curve-vs-series question, each time turning a guess into a measurement. This repo keeps meeting external APIs whose real shape differs from their docs, and UW is unreachable from the dev sandbox, so a gated route that costs nothing unless called is worth more than the tidiness of removing it. `api.unusualwhales.com` is not on this sandbox's egress allowlist, so UW cannot be called from development as things stand — and calling it would need the API key in-session anyway, which is its own reason not to. Reading the docs then coding to them has been wrong repeatedly here (`congress-trader`'s silent `name` default, `gex-levels`' all-string values). The route calls `greek-exposure`, `spot-exposures` and `gex-levels` once each and reports only the *shape*: top-level keys, whether the payload is an array, record keys, field **types**, and one capped sample — never the full payload (an option chain is thousands of rows) and never the API key. Its one real output is `looksPerStrike`: `gex-levels` gives four aggregate levels and so can never drive a bar chart, but if `greek-exposure` carries gamma per strike then SPX gets the chart and the AI briefing from a source already paid for. Run it once in production, code against what it measured, then it can go.

**`/api/gex` calls Schwab and UW in parallel on every request** (`Promise.allSettled`), rather than reaching for UW only after Schwab returns a 400/502. Two reasons, both from the owner: a permanent on-screen comparison (one manual comparison against tapchiphowall is what caught the call-wall definition bug in #94 — leaving it on screen means the next divergence surfaces itself), and UW covering *immediately* when Schwab fails for any reason, not just the two error codes previously matched. The UW quota cost is small and bounded — `/api/gex` only runs when a GEX screen is open, and the Heatmap panel refreshes every 10 minutes, so the worst case is ~144 requests/day against 30,000. That is nothing like dark pool, which blew the cap by calling per-symbol from the background loop.

Five response shapes, deliberately distinct so the UI cannot render a degraded state as a healthy one:

- Schwab OK → `GexProfile` + `uw` (levels, or null) + `uwDetail` (why UW failed). A failed UW call replaces the comparison table with its real error, rather than silently dropping the table.
- Schwab unusable, CBOE OK → the same `GexProfile` shape plus `source: 'cboe'`, `cboeAsOf`, `cboeSymbol` and `schwabDetail` — full chart and briefing, with the screen saying which chain it is.
- Schwab and CBOE fail, UW OK → `GexLevelsResponse` (`source: 'uw'`) with `schwabDetail` **and** `cboeDetail` — levels only, no bar chart, no AI briefing, both of which need a live chain.
- All three fail → `GexCacheResponse` (`source: 'cache'`) carrying the newest saved reading (Schwab or CBOE slot) and its timestamp, behind a red banner. **Session expiry is exempt**: `REAUTH_REQUIRED` always returns 401 and is never papered over by CBOE, UW or cache, because the user needs to reconnect, not to see a GEX table that looks fine.
- All three fail with no history → the error, with all three sources' real messages. (Before this, the hollow-chain branch put only Schwab's reason in `detail` and dropped UW's — so an expired UW trial key was invisible on screen.)

`src/lib/gexhistory.ts` keeps the readings: one file on `/var/data` (`GEX_HISTORY_PATH`), at most one record per symbol per **15 minutes** (the Heatmap panel's 10-minute refresh would otherwise write ~144 records/symbol/day for no new information), pruned to **30 days**. Failed reads *are* recorded with a null side — a run of nulls is the evidence that a source is down, not noise. Every function swallows its own errors: a broken history file must never take `/api/gex` down with it, since history is the extra, not the point.

The stale banner uses its own `.gexstale` class, **not `.cap.bad`**. `.bad` and `.cap` have equal specificity and `.cap` is defined later, so `.cap.bad` renders grey — the same specificity trap that swallowed the sign colour in #58, and worse here: a "do not trade off this" warning that looks like an ordinary caption is a warning nobody reads.

**This same trap caught a third victim in #117, this time app-wide.** `.hint-warn` alone has specificity (0,1,0), identical to `.hint`, and a `.hint { color: var(--muted) }` block defined *later* in the file wins — so every `className="hint hint-warn"` in the app (AiRead, FearGreed, FilterPanel×3, GexChart, TradeBriefingPanel×3, ten call sites total) was silently rendering the muted grey instead of `--warn`, undetected until it was measured. **The general lesson: never trust CSS cascade order by reading the file — render the real element and read `getComputedStyle(el).color` back out of a browser.** Reading source order by eye is exactly how this trap survives past review three times. `.hint-warn`'s selector is now the compound `.hint.hint-warn` (specificity (0,2,0)), which wins unconditionally regardless of future reordering — a structural fix, not a reordering that could silently break again.

### Ask Claude in Analyze (`src/lib/airead.ts`, `/api/ai`, `AiRead.tsx`)

One reading of **every** indicator on the Analyze page — technical, implied vol, fundamentals **and the GEX profile** — on a button, streamed. The owner's ask was "gom technical và gex tất cả chỉ số": before this the technical read and the GEX chart sat on the same page and Claude never saw the chart.

`lib/airead.ts` owns the prompt (`facts()`, `gexFacts()`, `system()`), outside the route because Next route files may only export handlers and the table needs a standalone test. `facts()` takes the analysis object the page is displaying plus the `/api/gex` payload the page's own `GexChart` already fetched — `GexChart` grew an `onData` prop, `AnalysisPanel` holds the value and hands it to `AiRead`, so no second chain request. If the chart has not answered when the button is pressed, `AiRead` fetches `/api/gex` once itself; if that fails too it sends `gexError`, and the prompt says **NOT AVAILABLE and why** rather than leaving a gap — to Claude an absent section reads as "no gamma structure worth mentioning", which is a wrong conclusion, not a missing one. `gexFacts()` handles all four `/api/gex` shapes (Schwab / CBOE profile, UW levels-only, disk cache) and labels stale or levels-only readings as such.

Two things fixed on the way, both silent before: the prompt read `macd.histogram` while the analyze route emits `macd.hist`, so the histogram was always `n/a`; and Bollinger %B, bid/ask/volume, sector/industry and dividend amount were computed but never sent. Keep the field list in `facts()` in step with the `Analysis` type in `AnalysisPanel.tsx` — there is no type linking them.

#### What the market is saying about the move (`moveread.ts`, `moveload.ts`, `newsFacts()`)

Since #229 the read prompt's first section answers *is it falling, rising or flat, and why*. The two hard halves are computed, not left to Claude: `readMoves()` gives the stock's % change over 1/5/20 sessions against SPY and the sector SPDR ETF, labels it up/down/flat relative to the stock's own HV20 (`FLAT_SIGMA` 0.5σ scaled to the window — a fixed % threshold would call 2% a crash for a utility and noise for a biotech), and names the driver: with the market (`REL_SIGMA` 0.5σ from SPY), with its sector, or on its own. A stock moving with the market needs no company story, and without that comparison every negative headline looks like the cause. Only bars from sessions **closed before** the session date count (Schwab can return today's partial daily bar), and the session date comes from SPY's quote time so a Saturday compares Friday with Thursday. `newsFacts()` keeps three states apart — every source failed / answered with nothing / headlines — tags each headline with its age against those windows, says Claude saw headlines only, and flags an earnings report inside 28 days. `/api/analyze` now uses `symbolNewsAll()` with the basket's clean company name (so news still runs in parallel with Schwab) and returns `newsStatus`; before, a failure was swallowed into `[]` and read as "no news". Because the table now carries a dozen English headlines, the read prompt's language anchor is written in the target language at **both ends** (#148).

#### StockTwits and Reddit for one symbol (`stocktwits.ts`, `reddit.ts`, `social.ts`, `/api/analyze/social`)

Since #232 two blocks sit under Posts on X and both prompts read them as
**unverified chatter** in section 1. Neither host is reachable from the
sandbox, so both are the probe idiom in place: every failure prints the HTTP
status, a body snippet and (on a parse miss) the real keys, classified by body
before status — `blocked` (Cloudflare / HTML) is never allowed to read as "no
one is talking". StockTwits is keyless; its Bullish/Bearish counts are
**poster-declared** and always shown with the time span the ~30 posts cover.
Reddit uses the keyless public JSON unless `REDDIT_CLIENT_ID`/`SECRET` are set,
then app-only OAuth (read-only). **Those keys cannot be self-created any more
(measured 2026-09-28 from the owner's screenshots):** pressing *create app* at
`reddit.com/prefs/apps` creates nothing and points to Reddit's Responsible
Builder Policy, and `r/reddit.com/wiki/api` says new Data API apps must be
*requested* — framed for "a valid moderation use case", which a personal
stock-chatter reader is not. So the keyless route is the real one; the OAuth
code stays because it costs nothing unset. Do not tell the owner to create an
app at prefs/apps again. `mentionOf()` is the Reddit counterpart of X's
`symbolsIn()`: a post is kept only for `$TICKER`, the company name, or the
ticker in capitals on its own — and the last is refused for one-letter
tickers and the `AMBIGUOUS` word list. One request per source per symbol per
30 minutes, failures cached too; the two sources fail independently.

#### Price scenarios (`src/lib/outlook.ts`, `OutlookMap.tsx`)

**Since #239 this is no longer a separate mode.** There is one prompt,
`system()` in `airead.ts`, with eight sections in the order the owner asked
for — chart, indicators, gamma, money flow, news, conclusion, the road ahead
(lean + three conditional scenarios from the map), what weakens it. The price
map below always renders, `outlookSystem()` is gone, and a `mode` field from
an old page is ignored. The rules that follow still hold, now for sections 6-7.

The owner asked *"tôi muốn claude phân tích stock sẽ về đâu được không?"* — and
the read prompt above forbids predicting a price, correctly. The honest answer
to "where will it go" has two computable halves, and `outlook.ts` keeps them in
code: the **range the option market is pricing** (IV from the Schwab chain →
lognormal 1σ/2σ bands at 7 and 30 days, falling back to HV20 only with a
warning that it is past movement, not pricing) and a **level map** (swing-low
and swing-high zones, SMA20/50/200, Bollinger bands, 52-week high/low, GEX
walls from any `/api/gex` shape, Finviz's analyst target), each with distance
and the option market's **risk-neutral** probability of closing beyond it
(`N(±d2)`) and of touching it (≈ 2× by the reflection principle, capped at 1).
Claude only writes the lean and three conditional scenarios, and **every price
it writes must be copied from the map** — the repo's rule that Claude
interprets numbers and never produces them (#138's rejected LLM moat score).

Load-bearing details:

- **The map is built twice from one function.** `OutlookMap` renders it in the
  browser for free; the route rebuilds it from the same two payloads with the
  same `buildOutlook()` rather than accepting a client-computed map, so the
  prompt cannot hold a number the screen does not show.
- **Zones come from `priceZones()` in `technical.ts`**, i.e. `pivotLows` +
  `supportZones` (Long-term) and `pivotHighs` (Patterns) over the 2 years of
  daily bars Analyze already fetched — zero extra requests, and three tabs
  name the same zones. The window differs (Long-term reads 3 years), the
  arithmetic does not. They are selected by **position** (3 nearest above and
  below spot) but keep their **origin** in `kind`, because a broken support
  now above price is a different story from an old high.
- **Probabilities are labelled as what they are**, in the prompt and on
  screen: option-implied, not the odds the indicators favour. The prompt
  forbids Claude from turning its own lean into a probability. Values under
  1% print `<1%`, never `0%` — a far level is unlikely, not impossible.
- **Earnings inside 30 days is flagged**, because a gap is not lognormal and
  the bands understate it; `nextEarnings` in the past is ignored.
- The language anchor is written in the target language at **both ends** of
  the system prompt (#148).
- A narrow-screen bug caught only by measuring: at 400px the confluence badge
  (`nowrap`) and one-line headers pushed both probability columns — the most
  useful part — out of the scroll box. Below 560px headers and the badge wrap;
  a Playwright assertion pins `table.scrollWidth <= wrap.clientWidth`.

#### Unusual Whales context for one symbol (`uwsummary.ts`, `uwcontext.ts`, `/api/analyze/uw`, `UwContextCard.tsx`)

The owner then asked for the Analyze reading to use UW data too. Both modes
(read and scenarios) now get an UNUSUAL WHALES section: options-flow alerts
over 7 days (call/put premium, fills at ask vs bid, sweeps, volume > OI,
top strikes), dark-pool prints ≥ $1M over 14 days (total, estimated buy/sell
shares, the price levels with the most money) and Congress trades over 90
days. The top flow strikes and dark-pool levels also join the price map as
`flowStrike` / `darkpool` levels.

- **Asked live, per symbol, not read from the Insider Trade stores.** Those
  stores cover only S&P 500 + watchlists + holdings and sync only in market
  hours (#78); Analyze opens any symbol at any hour, so reading the store
  would be empty for exactly the symbols people are curious about, and
  "not tracked" would look like "nobody traded". Two requests per symbol
  (`flow-alerts?ticker_symbol=` measured in #220, `/api/darkpool/{ticker}`
  running in the sync loop), sequential for the account-wide 3-concurrent
  cap (#209), cached 10 minutes in the route's RAM **including failures**.
  Congress is read from the store (0 requests) and the screen says the
  store only covers tracked symbols.
- `uwTicker()` maps `$SPX` → `SPX` (#210) and `BRK/B` → `BRK.B`; the dot form
  for class shares is **unmeasured** and a wrong guess shows UW's own error.
- Each half fails independently with UW's words, status first (#102). The
  flow half also refuses rows for a different ticker, in case UW ignores
  `ticker_symbol`; the dark-pool half re-applies the $1M floor, the 14-day
  window and drops `canceled`, since the per-ticker endpoint was never
  confirmed to honour `min_premium`.
- The client posts the UW payload it displays (like `gex`), and `uwFacts()`
  / `buildOutlook()` tolerate a malformed one rather than throwing.
- **#227 computes how the flow is evolving** (`flowTrend()`): earlier vs
  later half of the complete New York sessions in the window (a session
  still trading, the partial first session and weekend alerts are shown but
  never compared — comparing a partial total manufactures a "fading" trend),
  labelled on named thresholds, no label below 3 alerts per half. Both
  prompts read the labels and may not describe a trend they do not carry.
- **#226 added a visible per-symbol Options Flow block** (`SymbolFlow.tsx`)
  on the same payload — no extra request. `FlowTable.tsx` was extracted from
  `LiveFlowPanel` so both screens draw one table (Live Flow's 120-assertion
  suite still passes unchanged). `summarizeFlow()` gained `byDay` (New York
  date) and `byDte` buckets (0-7 / 8-30 / 31-90 / 90+ / ?), `other`-typed
  alerts kept out of both, and the prompt gets both plus the top 12 alerts.
  The loader pages back with `older_than` until 7 days are covered, a page
  is short, a page brings nothing new (UW ignoring the parameter), or 3
  pages — `capped` says when the oldest days may be missing. Worst case
  4 UW requests per symbol per 10 minutes.
- Caveats ride in both the card and the prompt: an ask fill is not proof of
  bullishness, dark-pool side is an estimate (`estimateSide`), Congress
  trades are disclosed late.

### Company profile translation (`src/lib/profiletranslate.ts`, `/api/ai/profile-translate`)

`sector`/`industry`/`country` come from Finviz's quote page, `description` from FMP — both English-only sources. Every other label on the page goes through `i18n.tsx`, so with the UI in Vietnamese these four fields were the one spot still reading English (reported by the owner: "phần thông tin công ty lúc tiếng việt phần thông tin vẫn là tiếng anh").

Translating is not the same cost shape as Ask Claude. Ask Claude reads live indicators that change every time the page opens, so it stays a button the owner presses on purpose. A company's sector or business description barely ever changes, so `translateProfile()` caches the Vietnamese result **on disk, keyed by symbol**, hashing the four source fields to know when a re-translation is actually owed (Finviz/FMP data changed) versus when the cache still applies. The practical effect: Claude is called once per symbol, ever — not once per page view — so `AnalysisPanel` can fire the request automatically whenever the UI is in Vietnamese and a profile is loaded, with no per-view spend after the first.

Cache is checked **before** the `ANTHROPIC_API_KEY` check, not after — a translation already on disk must keep working even if the key is later rotated or removed, since serving it needs no API call at all. Only an actual cache miss (new symbol, or source text that changed) needs a live key.

**A miss now says WHY, instead of silently showing English (fixed in #117, after the owner reported the exact same "chọn tiếng Việt mà vẫn tiếng Anh" symptom a second time).** The original version treated every failure — no key configured, a rejected key, a rate limit, a network error, unparseable JSON back from Claude — as the same `null`, on the stated reasoning that this is "a display nicety, not core data." That reasoning missed the actual cost: from the screen, "not translated yet" and "translated and permanently failing" look identical, so there was no way for the owner to tell the feature was broken versus just not run yet — and no way for *either* Claude account to diagnose it without new instrumentation, which is exactly what happened. `translateProfile()` now returns `{ vi, reason? }`, classifying real failures the same way `/api/ai/route.ts` already classifies Anthropic SDK errors (`AuthenticationError` → `bad-key`, `RateLimitError` → `rate-limited`, anything else → `failed`; no key configured → `no-key`). "Nothing to translate" (empty profile fields) still returns no reason — that path was never broken and doesn't need a caption. `AnalysisPanel` shows the reason as a real caption (`.hint.hint-warn`) naming the fix (add the env var / check the key / wait and reopen), the same idiom the rest of this repo already follows for exactly this shape of problem. It is still true that nothing else on the Analyze tab depends on the translation working — that part of the reasoning was fine. What was wrong was silence.

**The actual root cause, found on the third report: `max_tokens` was 3072 and adaptive thinking ate it.** #112 built the feature and #117 made its failures visible, but neither fixed anything — the owner reported the identical symptom a third time. The defect: `claude-opus-5` runs adaptive thinking **by default** when `thinking` is not passed (a behaviour change from Opus 4.8/4.7, where omitting it meant no thinking), and those thinking tokens are billed against the *same* `max_tokens` ceiling as the answer. `profiletranslate.ts` set that ceiling at 3072 on the stated reasoning that "effort thấp - dịch không cần suy luận sâu" — but `effort` only tunes how deeply the model thinks, it never turns thinking off. Add a paragraph-length FMP `description` translated into Vietnamese (diacritics tokenize far worse than English) and the response hits the cap: the JSON comes back cut mid-string, `JSON.parse` throws, and the old code filed that under `failed` — indistinguishable from a transient network blip, which is why two rounds of work never found it.

`/api/ai` — the sibling route that has always worked — documents this exact hazard at its own `MAX_TOKENS = 16_000` ("adaptive thinking counts against the same limit, and truncating mid-sentence is a worse failure than a generous cap"). `profiletranslate.ts` had diverged from that number with no reason recorded. It is now 16_000 too. A ceiling is not a spend: output is billed on what Claude actually writes, so a short translation costs exactly what it did before.

Two new reasons come with it, because collapsing them is what hid the bug. `truncated` (`stop_reason === 'max_tokens'`, checked **before** the parse so a missing text block and a cut-off one report the same real cause) is fixed by raising the cap, not by retrying. `bad-request` (`Anthropic.BadRequestError`) is a permanent code bug, not a service blip — added deliberately because `output_config: { effort: 'low' }` here is the only use of that parameter in the whole repo and the sandbox has no network, so it has never once run against the live API; if it is ever rejected, the screen now says so instead of inviting an endless retry. A complete-but-unparseable answer stays `failed`.

The general lesson, and it is not about translation: **a model-default that changed between versions can silently consume a budget you sized for the old default.** The `max_tokens` value was never wrong when written — it was wrong once thinking became opt-out rather than opt-in, and nothing in the type system or the build can see that.

`AnalysisPanel` merges the translated fields over the English `profile` object before handing it to `CompanyProfileCard`, so the card itself stays language-unaware (it renders whatever `p` it's given) and only gets a `translated` flag to show the disclaimer note, plus `translateReason` to show the failure caption when there is one. Switching back to English needs no reverse translation — the original fields are English already.

### AI Trade Briefing (`src/lib/tradebrief.ts`, `TradeBriefingPanel.tsx`)

A GEX-aware options trade briefing shown inside `GexChart`, so it appears everywhere GEX does (Analyze, DetailDrawer, the Heatmap SPX panel) with one wiring point. Modeled on a sample the user provided (a "TSLA MODEL 2 TRADE BRIEFING" — regime read, key levels, short/medium-term trade ideas with strikes, greeks, max gain/loss, breakeven), but split cleanly by responsibility: **every number is computed in code from real listed option prices, never written by Claude.** `/api/tradebrief` does the computation (regime, put/call wall, gamma flip, expected move, term structure/skew, curated trade ideas) and returns it as plain JSON, no LLM call. `/api/ai/trade-briefing` then receives that same object back from the client (same pattern as `/api/ai`: "post what you're already displaying") and streams *only* Claude's narrative interpretation — the system prompt explicitly forbids restating or inventing any of the numeric fields.

**Payoff math (`evaluateTrade()`) is generic, not per-strategy.** Rather than hand-deriving a separate max-gain/max-loss/breakeven formula for each of vertical/butterfly/BWB/naked/strangle (error-prone — sign conventions differ by debit vs. credit and by which leg is long), it evaluates the piecewise-linear payoff function at every listed strike plus a synthetic far point, taking the min/max and scanning each linear segment for zero-crossings. This one function handles every leg combination correctly. Verified against 7 entries transcribed by hand from the user's own sample (matched to the cent on 6 of 7) — the mismatch (a broken-wing butterfly's second breakeven) was traced to an actual arithmetic error in the *sample itself* (its lower tail is mathematically flat and positive — a credit — so it can never cross zero there); the code was not made to match it. Unlimited loss is reported **only** when a leg combination has genuine unbounded upside risk (a naked short call) — a naked short put's max loss is computed as the true finite value (strike − credit, since price can't go below 0), not the loose "Unlimited" label commonly used and present in the reference sample.

**Deliberately not built, not silently dropped:** the sample's Heston-style volatility model (spot vol → long-run vol with a half-life, forward curve at 7d/30d/90d) needs its own historical multi-tenor IV time series (the app currently only keeps one reference-tenor IV/skew history per symbol) and a mean-reversion calibration — real infrastructure work, scoped as a follow-up rather than approximated here. Vol is read instead from IV vs. HV20/HV60 and the term-structure ratio the app already computes (`realizedVol`, `termStructureAndSkew` — both reused directly, not reimplemented). Calendar spreads are also out of scope: unlike every other structure here, a calendar's max gain depends on the near leg's remaining time value when the far leg expires, which needs an option-pricing model rather than intrinsic-value arithmetic.

`ChainContract` (`screener.ts`) grew `theta`/`vega` fields, additive and unused by existing callers, so `tradebrief.ts` can build real multi-leg positions from `flattenPuts`/`flattenCalls` without a second, competing chain-flattener.

### i18n and theming

`src/lib/i18n.tsx`: every string keyed by a dotted path in one `DICT`, `{ vi, en }` per key, value is either a literal or a function for interpolation (`t('pf.days', n)`). Deliberately centralized rather than co-located with components, so a missing translation is visible while writing the key rather than at runtime (the lookup falls back to printing the raw key on a miss).

**The dark palette is sampled from the owner's own Schwab app screenshots (2026-09-08), not eyeballed.** Every pixel of both screenshots was classified by colour family and the modal value taken, so these are the real values rather than an impression: page `#111518`, card `#161a1d`, primary text `#f2f3f4`, gain `#4cb84c`, loss `#e5484d`, accent/link cyan `#009dda`, brand pill `#016e99`, orange `#ed7e12`. The one most characteristic value is `--muted: #8f99a3` — a **blue-tinted** grey, not a neutral one, and it repeated across thousands of pixels in both images. Both screenshots agreed on every background value, which is what makes them trustworthy rather than JPEG noise.

Every foreground/background pair was checked for contrast before shipping; the tightest is loss-red on card at 4.47:1 (above the 3.0 needed for the large bold numbers it is used on) and all ordinary text clears 4.5:1.

**Only the dark blocks changed** — the light palette is untouched, matching the owner's standing preference. Type sizes are theme-independent so they moved for both: `body` 14→15px and `.stats dd` 15→18px. That last one comes from measuring the reference: Schwab's muted-label to primary-number ratio is 0.72, and this app was already at 0.73 (11/15) — the proportions were right, the absolute scale was just small. `.stats dd` went further than a pure scale-up because the signature of that reference is *large numbers with small labels*, and 15/11 read as nearly the same size.

The font family was deliberately **not** changed. The reference uses Roboto; this app uses Be Vietnam Pro, chosen because it draws Vietnamese diacritics without collisions. Matching the reference's font would cost the thing the interface is actually read in.

`.run` (the primary action) became a blue pill instead of an inverted white button: on a near-black page a white block is the brightest thing on screen and pulls the eye harder than the numbers do, which is the opposite of the reference, where the blue pill sits calmly and the data leads.

`src/app/globals.css`: colors are CSS custom properties defined three times — bare `:root` (light default), `@media (prefers-color-scheme: dark) { :root:not([data-theme]) }` (OS-driven dark), and `[data-theme='dark']` (explicit user toggle wins over OS). Editing a color always means updating all three blocks identically, or light/dark/OS-dark drift apart. Everything else in the file should reference these variables rather than hardcoding colors.

### Deployment (`render.yaml`, `DEPLOY.md`)

Render, persistent disk at `/var/data` for anything that must survive a redeploy — `TOKEN_PATH` (OAuth), `WATCHLIST_PATH`, `SCAN_PATH` (last scan per universe), `ALERT_STATE_PATH` (alert dedupe — off the disk it resets on every deploy and re-fires every alert already sent that day) and `PUSH_SUBS_PATH`, all declared in `render.yaml`. Telegram needs `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID` and web push needs `VAPID_PUBLIC_KEY` + `VAPID_PRIVATE_KEY`, set by hand in the dashboard since they are secrets — the rest of the filesystem is rebuilt from scratch on every deploy, so anything written elsewhere (e.g. `.cache/*`) is expected to be lossy/regenerable. `DEPLOY.md` has the full runbook including the custom-domain migration history and Google Safe Browsing false-positive process — read it before touching deploy config, it documents *why* several non-obvious things are set the way they are (e.g. why `SCHWAB_CALLBACK_URL` doubles as the source of truth for the app's public origin).
