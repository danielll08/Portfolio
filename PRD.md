# PRD — Đặng Tuấn Kiệt Portfolio 3D

Tài liệu yêu cầu duy nhất cho portfolio mới. Quyết định giao diện khởi đầu: `DESIGN.md`; sự thật sản phẩm: `PRODUCT.md`; tiến độ agent: `docs/agent-workflow/STATE.md`.

## 1. Yêu cầu người dùng

Người dùng nói:

1. “tôi muốn xây dựng 1 portfolio cho riêng mình để khoe ra những dự án đắt giá của tôi.”
2. “nhưng mà nó phải hiệu ứng đẹp lên cực kì đẹp 3d sắc nét rồi chia sẻ ra những dự án tôi làm họat dộng như nào nói chung tôi gợi ý như vậy bạn dựa theo đó mà phát triển thêm nhiều nhiều thứ mới mẻ hơn”
3. “tieeps tujc di”
4. “https://phonh.io.vn/ không đẹp làm như này nè.”
5. “Bạn học theo cái đó nhưng đừng làm giống làm cái kiểu của mình”
6. “xấu quá học cách làm như phong ấy website portfolio nó phải như vậy”
7. “https://phonh.io.vn/ Xây dựng cho tôi 1 portfolio giống như này bỏ portfolio cũ lại làm giống như đường link có thể đổi lại xíu nhưng giống gốc.”
8. “bạn giúp tôi giao việc cho nó bên đó làm đẹp lại cái portfolio đi dùng devin với codex làm không được claude.”
9. “cái thanh task bar ở trên bị lỗi nữa tôi thấy có nhiều chỗ không đẹp lắm. Bạn kêu nó đưa đường link rồi ghi vô thêm”
10. “Make lại khúc này nữa trông nó xấu kiểu gì ấy” — nói về system index và contact trong ảnh phone desktop-mode.
11. “Và thêm 1 xíu intro có nhiều kiểu giật giật ghép lại cho nó xung động lên ấy”
12. “chắc B đi” — chọn hướng intro **B · Glitch Reel** sau khi xem hai frame-strip options.

Các lựa chọn đã chốt trong hội thoại:

- Mục tiêu chính: **Khoe dự án đẹp**.
- Thế giới thị giác mới nhất: **Aurora Orbital Cinema** — deep-navy/ice-cyan cinematic observatory, intro dài khoảng 17.8s gồm các scene có biên đạo, project-first procedural system cards, film cuts/flash/light-leak/iris handoff, typography lớn và HUD mono tinh gọn. Học sâu pacing/finish của `phonh.io.vn` nhưng không copy và không dùng màu xanh lá hay violet neon lệch.
- Direction cũ: **close-reference cinematic console** theo `phonh.io.vn` — true-black noisy space, green mono HUD, boot/scan intro, scroll chapters, typography trắng rất lớn, project visual cards và system ledger. Instruction mới nhất của người dùng yêu cầu giống bản gốc hơn, chỉ đổi một chút.
- Không copy text, screenshot, assets, code hoặc identity của Phong. Điểm giống nằm ở cấu trúc trải nghiệm, nhịp scroll, typography, màu sắc, HUD và cảm giác cinematic; nội dung và visual là của Kiệt.
- Bỏ cấu trúc tủ kính/bảo tàng nặng nề và bỏ layout black-console hiện tại nếu nó cản trở sự giống reference; dự án chiếm trung tâm bằng cinematic scene/visual lớn.
- Trải nghiệm chính: boot/intro cinematic ngắn rồi **scroll-driven chapters** qua hero, project showcase, system/automation ledger và contact close.
- Người dùng cho phép agent phát triển thêm ý tưởng mới dựa trên gợi ý đó.

- Redesign wave 14/12/2026 đã chốt qua consultant: giữ thế giới đại dương sâu/aurora nhưng redesign intro thành hành trình lặn ít noise hơn, hero desktop/mobile riêng với artifact có thông tin, project index/feature theo editorial bất đối xứng và capture color-grade vào thế giới xanh, automation/archive/contact ít hộp và giàu không gian hơn.
- Top HUD/taskbar là đúng thanh user chê; redesign nhẹ và intentional hơn: language toggle gọn, mobile distribution rõ, mobile có tên chương, vocabulary nhất quán, menu opaque và có trạng thái đóng rõ, top+bottom HUD slim hơn.
- Intro hit style: user chọn **B · Glitch Reel** — 6–8 hit gồm slice jump, RGB split, frame repeat, hard flash và ghost echo. Guardrails bắt buộc: hit đặt tại scene changes/beat, không che copy đang đọc, water vẫn mượt và không frame-drop thật, pacing ~17.8s, reduced-motion chỉ dùng plain cuts.
- Staffing wave này binding: chỉ Devin và Codex; không Claude agent và không Claude model bên trong Devin; UI/taste dùng tier non-Claude mạnh nhất khả dụng.

## 2. Mục tiêu sản phẩm

Portfolio phải khiến người xem cảm nhận ngay các dự án của Kiệt là hệ thống thật, có chiều sâu kỹ thuật và cảm giác “đang sống”, thay vì một CV tĩnh. Trải nghiệm chính là một cinematic orbital console: intro có biên đạo, scroll-driven chapters, project-first procedural system cards và machine flow input → xử lý → kết quả.

Thành công tối thiểu:

1. Viewport đầu tiên đã có cảm giác cinematic/orbital rõ, sắc nét, khác biệt; không giống template portfolio thường.
2. Mỗi dự án chính có procedural system card/artifact riêng, mô tả đúng sự thật, và một chuỗi “cách hoạt động” bằng chuyển động hoặc sơ đồ tương tác.
3. Người xem không cần hiểu kỹ thuật vẫn nắm được dự án làm gì; người kỹ thuật thấy đủ chiều sâu để tò mò.
4. Mobile 390 px không vỡ layout, không cuộn ngang, vẫn có artifact/visual riêng.
5. Có fallback không WebGL và reduced-motion với đầy đủ nội dung.

## 3. Phạm vi

### Trong phạm vi đợt này

- Thay thế trải nghiệm portfolio cũ trên repo public `danielll08/Portfolio` bằng static web app hiện đại.
- Trang một cuộn chính/Exhibition home với các phòng dự án.
- Tối thiểu 6 dự án nổi bật:
  1. Control Desk — trung tâm điều phối agent, ca đêm, quota, review và hành động có kiểm soát.
  2. DuoSync — không gian làm việc hai người, giao việc cho AI, theo dõi dự án từ yêu cầu đến bàn giao.
  3. Reel Desk — xưởng sản xuất video ngắn và quản lý hai kênh TikTok/YouTube với các cổng duyệt.
  4. Tern — phòng luyện IELTS: Reading/Writing/Listening/Speaking và vocabulary (tên brand Tern, đổi từ IELTS Tutor theo yêu cầu user 06/12/2026).
  5. LexiNote — app ghi chú Markdown kèm bắt từ vựng, SRS và popup học từ.
  6. PaintCode Finder — SaaS tra mã sơn xe theo biển UK/VIN, trả credit qua Stripe, xây cùng Phong (user 06/12/2026: thay thế Dynamic Taskbar, đã bỏ Dynamic khỏi lineup).
- Có thể thêm “Early foundations” nhỏ cho các website học kỳ cũ, nhưng không làm lu mờ 6 dự án chính.
- Phần About/Contact ngắn dùng dữ liệu thật từ portfolio cũ: tên, vai trò, email, địa điểm, GitHub, CV nếu còn dùng.
- Hỗ trợ tiếng Việt trước; cấu trúc nội dung cho phép tiếng Anh.
- Build static và deploy lên GitHub Pages hiện có.

### Không làm đợt này

- Không backend, không CMS, không form liên hệ gửi thật.
- Không hiển thị dữ liệu vận hành thật của Control Desk/DuoSync nếu có thể lộ thông tin riêng tư.
- Không tự xưng số liệu khách hàng, hiệu năng hoặc thành tích chưa có bằng chứng.
- Không sao chép template hoặc assets có bản quyền.

## 4. Trải nghiệm và IA

### 4.1 Aurora Orbital Cinema home

1. **Directed intro**: khoảng 17.8 giây, các scene có biên đạo theo `src/content/intro-sequence.ts`; mở tín hiệu, orbital blueprint, hai project-reel scenes, automation flow, system index, convergence và handoff vào hero. Có skip pointer/Escape, auto-complete và không bẫy keyboard.
2. **Cinematic chapter route**: scroll đi qua blueprint, hero Daniel, project index, project feature, automation, system archive và contact; HUD mono giữ chapter counter, timer, trạng thái 3D, âm thanh và điều hướng.
3. **Project-first presentation**: mỗi project có procedural browser/system card riêng, tên/vai trò/mô tả/công nghệ factual, nút “Xem cách hoạt động” và caption rõ là mô phỏng khi visualize.
4. **Machine mode**: dialog tập trung giữ chuỗi input → process → output, keyboard operable, Escape đóng và trả focus về trigger.
5. **System archive**: một orbital console index cho phép quét/chọn cả 6 dự án bằng pointer hoặc keyboard, với detail/actions nhảy vào hành trình hoặc machine console.
6. **About/contact**: đóng gọn, factual, Daniel làm brand chính; email/GitHub/CV ưu tiên nhìn thấy rõ trên mobile và desktop.

### 4.2 Project artifact direction

- Control Desk: mission-control machine — orbit/lanes của agents, job cards đi qua review gate, quota rings.
- DuoSync: hai bàn làm việc/nodes nối bằng các luồng PRD, demo, báo giá, bàn giao; AI office như tòa nhà mô phỏng.
- Reel Desk: conveyor/pipeline dọc — idea, script, verification, voice, render, approval, publish gates.
- Tern: layered open book/reading prism — passage, vocabulary, writing feedback, speaking/listening stations.
- LexiNote: notebook và floating word particles — capture, dictionary, SRS cards, notes.
- PaintCode Finder: lookup console — biển UK/VIN vào, xác minh credit Stripe, mã sơn OEM ra.

## 5. Kiến trúc kỹ thuật

- Vite + React + TypeScript.
- Three.js qua React Three Fiber; drei chỉ dùng khi thật cần.
- Styling bằng CSS custom properties và CSS modules/plain CSS, không dùng CDN font/runtime.
- Font tự host hoặc package font, phải render tốt tiếng Việt.
- Nội dung dự án nằm trong một contract typed (`src/content`), tách khỏi scene components.
- Scene graph tách thành:
  - `src/scene/` renderer, camera, controls, shared materials;
  - `src/components/` UI overlay, labels, navigation, fallback;
  - `src/projects/` artifact components cho từng project;
  - `src/content/` project data và copy.
- GitHub Pages: ưu tiên GitHub Actions deploy static `dist`; nếu không đổi được Pages config, dùng cơ chế copy build phù hợp nhưng phải ghi rõ trong README.
- Không dùng asset nặng không cần thiết; geometry procedural trước, texture tự tạo sau.

## 6. Hiệu năng và truy cập

- Tối ưu cho laptop yếu: giới hạn device pixel ratio, render on demand khi có thể, instancing/merged geometry cho vật lặp, không post-processing nặng mặc định.
- Mobile: giảm geometry, giảm pixel ratio, giữ artifact chính; không bắt người dùng xoay camera phức tạp.
- Fallback: `prefers-reduced-motion`, không WebGL, hoặc hiệu năng thấp → static project panels với cùng facts.
- Keyboard/screen reader: canvas có label, overlay điều hướng được, project facts nằm trong DOM thật.
- Contrast body ≥ 4.5:1; focus visible; touch target ≥ 44 px.

## 7. Nội dung và an toàn

- Copy phải đúng sự thật từ PRODUCT.md và các README/PRODUCT của dự án nguồn.
- Không lộ token, customer message, private data, email người khác hoặc hệ thống nội bộ nhạy cảm.
- Khi artifact mô phỏng hoạt động nội bộ, caption phải nói “Visualization” hoặc “Mô phỏng cách hoạt động”.
- Link GitHub cá nhân phải kiểm chứng trước khi public; portfolio cũ có mâu thuẫn `dangkiell08` trong URL và `danielll08` trong text.

## 8. Acceptance criteria

1. `npm run typecheck`, `npm test` (nếu có tests), `npm run build` pass.
2. Headless screenshots 1440×900 và 390×844 không tràn ngang, không che text chính, màu thật khớp DESIGN.md; evidence phải nhìn ra HUD đen, intro/scan, project-first visual, automation flow và system ledger gần reference.
3. Home hiển thị được 6 projects, ít nhất một project feature scene có typography/visual xếp lớp, và machine/flow ít nhất cho từng project chính hoặc trong ledger.
4. Không dùng CDN runtime; không secrets; không placeholder text.
5. UI gate evidence `.ui-gate/evidence.json` mới sau khi UI xong.
6. Deploy lên GitHub `danielll08/Portfolio`; URL user xem được là `https://danielll08.github.io/Portfolio/` hoặc preview nội bộ nếu chưa deploy.

## 9. Quyết định mở đã tự chốt

- Repo đích: dùng repo public hiện có `danielll08/Portfolio` vì user muốn “chia sẻ” và repo đó đang là portfolio cũ.
- Visual direction cũ: “Suspended glass atrium”. Redirection 05/12/2026 sau khi user đưa `phonh.io.vn`: học cinematic/system feeling nhưng không copy; dùng midnight control-atrium màu riêng, scroll-driven journey và system archive.
- Người dùng đã nói “tiếp tục đi”, nên agent tự quyết các chi tiết chưa chốt và ghi assumption thay vì hỏi thêm.

## 10. Reference inventory — phonh.io.vn (ghi nhận 05/12/2026)

Những điểm phải bắt chước sát ở mức trải nghiệm, nhưng implement độc lập:

1. **Khung HUD cố định**: thanh đen trên/dưới ôm toàn màn; logo/ký hiệu cá nhân bên trái, chapter counter dạng mono bên phải; thanh dưới có timer, trạng thái 3D, âm thanh/skip. Khoảng 64–76 px desktop, 48–60 px mobile.
2. **Nền cinematic**: true-black, noise rất mịn, grid đo đạc mờ, bokeh/particles xanh lá phát sáng; không phải dashboard phẳng.
3. **Intro ngắn nhưng có trình diễn**: chấm/ring focus giữa màn, cảm giác khóa tín hiệu, scan/blueprint rồi chuyển vào nội dung; người dùng có thể bỏ qua.
4. **Scroll thành chapters**: mỗi chapter chiếm một nhịp lớn, có counter `01 / 08`, transitions bằng flash/cut/leak mượt; scroll không cảm giác như trang documentation.
5. **Typography**: chữ trắng rất lớn, tracking âm vừa, nhiều khoảng thở; một số câu nhấn bằng italic/display mềm; mono xanh chỉ cho đo lường/HUD.
6. **Project-first**: card/visual lớn chiếm trung tâm, tên dự án khổng lồ có thể đè lên visual; browser-frame/mock UI/artifact xếp lớp; counters và progress ticks rõ.
7. **Automation moment**: một scene flow network input → agent/xử lý → output, particles chạy trên đường cong, câu lớn kiểu “để máy tự chạy” nhưng copy riêng của Kiệt.
8. **System ledger**: danh sách/index dạng console gọn, số thứ tự mono, pulse xanh, tech stack chips; không phải bảng admin nặng.
9. **Kết thúc trao tay**: contact compact, factual, vẫn trong cùng thế giới cinematic; không footer generic.
10. **Mobile**: HUD vẫn nhận diện được nhưng gọn; typography/visual scale xuống có chủ đích; không tràn ngang, không vỡ nhịp.

Các điểm không được copy: tên Phong, copy nguyên văn, screenshots của các dự án Phong, danh sách dự án/automation của Phong, assets và implementation code. Nếu cần visual dự án, dùng procedural mock/browser-frame do Kiệt tự tạo hoặc artifacts hiện có.
