# PRD — Đặng Tuấn Kiệt Portfolio 3D

Tài liệu yêu cầu duy nhất cho portfolio mới. Quyết định giao diện khởi đầu: `DESIGN.md`; sự thật sản phẩm: `PRODUCT.md`; tiến độ agent: `docs/agent-workflow/STATE.md`.

**Current-wave precedence — 25/12/2026 Deep Signal staged redesign:** the user approved option **B — Trường tín hiệu sâu** and asked “Nhiệm vụ đầu tiên của bạn là nâng cấp cái portfolio của tôi lên lại đi.” Section 12 below is the active product/design contract for the current candidate on staging branch `redesign/phonh-20261215`. Sections 1–11 and the older Aurora/Glitch direction in `DESIGN.md` remain historical evidence and scar context only; they are not requirements for this candidate. Do not merge or deploy this candidate to `main` or GitHub Pages until the user has seen the final screenshots and explicitly approved.

**Previous-wave precedence — 15/12/2026 phonh-informed redesign (historical):** the asks below drove the direction analysis and option mockups. Learn principles only; never copy Phong's text, colours, code, images, projects, assets, identity, torus/ring object, exact layout or scene choreography. The approved five-part structure is opening → selected work → separate automation-systems section → short how-I-work principles → contact, Vietnamese-first with English support, a 3D hero, smooth scrolling and small hover/tap details. Factual project/content requirements remain binding.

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

**Historical acceptance criteria below belong to the superseded Aurora/Glitch implementation.** They remain useful for invariants, but their old HUD/intro/scene expectations are not active direction for the 15/12 redesign. The redesign wave must rewrite this section after the user picks a palette/hero option; invariants that remain binding are factual six-project content, Vietnamese-first bilingual support, typecheck/tests/build, 1440×900 and 390×844 evidence, keyboard/reduced-motion/no-WebGL paths, no CDN runtime, no secrets, no placeholders, contrast, zero horizontal overflow and deploy only after explicit approval.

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

**Superseded framing, 15/12/2026:** this 05/12 inventory is historical context only. Its older “bắt chước sát” wording must not be read as permission to imitate phonh.io.vn’s exact world, layout, HUD, colours, typography, project treatment, scenes or implementation. The binding reference interpretation is the never-copy principle extraction in section 11. The numbered notes below remain only as a record of what was noticed on 05/12, not as current design instructions:

Những điểm từng được ghi nhận ở mức trải nghiệm, nhưng implement độc lập:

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

## 11. [THAM KHẢO] phonh.io.vn fine-detail reference analysis — captured 15/12/2026

Reference URL: https://phonh.io.vn/. This section is a no-copy principle extraction for the next redesign wave, not a clone specification and not product copy. Evidence came from static HTML/CSS/JS inspection plus remote GitHub Actions reference captures at 1440×900 and 390×844, retained only in gitignored `.tmp/phonh-reference/captures/`; no local Chromium capture was run.

### Measured foundations

- **Viewport/type geometry:** at 1440×900 the measured hero H1 is about **80.6px**, work title **135.4px**, automation title **103.7px**, about title **66.2px**, contact title **146.9px**, project titles **49px**, side gutter **64.8px**, shell width **1310.4px**, section vertical rhythm **201.6px**, header **72px**, and work-index rows **95px** high. At 390×844 the same system compresses deliberately to hero H1 **43.2–49.1px**, work/automation titles **36.8px**, about **40px**, contact **39.8px**, project title **35.2px**, side gutter **20px**, shell width **350px**, section rhythm **96px**, and header **60px**.
- **Content priority by scroll length:** desktop scroll height about **14,529px**; work occupies about **51.4%**, automation **19.6%**, principles/about **12.3%**, contact+footer about **10.2%**. Mobile scroll height about **15,075px**; work **41.4%**, automation **37.9%**, principles **9.0%**, contact+footer **5.7%**. The page is project-led, not biography-led.
- **Contrast discipline:** measured reference colors include paper `#e8efe9` on ink `#040705` at **17.30:1**, secondary text **8.99:1**, faint text **5.62:1**, accent on ink **12.55:1**, and dark text on the accent **11.75:1**. These exact green ink/accent colors are forbidden for Daniel; the transferable lesson is the contrast ladder.
- **Asset discipline:** subset self-hosted fonts total about **231KB** if every Latin+Vietnamese variant loads; Vietnamese subsets are small (Archivo VI **34.5KB**, Fraunces VI **12.9KB**, JetBrains Mono VI **7.5KB**). Hero fallback WebP is **37–63KB**. Six 960px project AVIF captures total about **145KB** versus **188KB** WebP; 1600px AVIF total about **249KB** versus **438KB** WebP. Core JS is about **277KB raw / 101KB gzip-estimate**; the lazy scene and worker bundles are each about **539–544KB raw / 134KB gzip-estimate** and load after the opening calm moment.
- **Opening length:** the reference’s full intro is eight directed beats, about **21.57s** plus a hero-readiness hold capped around **1.4s**; repeat/save-data visits use a short path of roughly **1.5s**, reduced-motion uses a fade, direct hash/off cases bypass it, and completion is an explicit `fx-intro-done` state. Daniel must not copy this duration; the lesson is stateful, adaptive choreography.

### Learned principles translated to Daniel’s portfolio

1. **Adaptive opening, not a repeated barrier.**
   - Learned/measured: full/short/fade/off opening modes are chosen before paint from session state, save-data, reduced-motion and hash context; skip is always available and the intro auto-completes through a real readiness state.
   - Daniel translation: recommend Daniel’s opening as a very short, non-blocking or skippable opening/calibration moment (exact rhythm subject to the pending palette/hero direction pick), make repeat visits materially shorter, keep reduced-motion as a complete calm cut, and expose an explicit completion state for tests. Do not copy the reference’s scene order, film-reel metaphors or exact timing.

2. **Typography is an engineered Vietnamese system.**
   - Learned/measured: fluid `clamp()` scales, tight display tracking, condensed tabular numerals, small uppercase mono labels, Vietnamese font subsets and tuned fallback metrics keep both languages stable. The reference pairs a variable grotesque, an italic serif and a mono family.
   - Daniel translation: keep Daniel’s own voice in **Be Vietnam Pro** with **JetBrains Mono** for instruments. Create contrast through size, weight, tracking, spacing and selective italic/soft emphasis rather than copying Archivo/Fraunces or the exact wide/condensed pairing. Vietnamese line breaks must be authored, not accidental.

3. **Negative space is a feature; scale is editorial rather than inflated.**
   - Learned/measured: large titles are balanced by narrow reading columns (hero copy about **307px** desktop), broad side gutters, 12-column compositions and long quiet intervals. The desktop project feature uses roughly a 7-column artifact beside a 5-column copy column; mobile stacks them intentionally.
   - Daniel translation: use generous breathing room while respecting the scar rule of medium balanced scale. Captures and copy sit side-by-side on desktop without overlap, then stack in a designed mobile order. No boxed equal-grid museum and no oversized type used merely for volume.

4. **Scroll is the primary discovery mechanism.**
   - Learned/measured: all projects appear in the normal scroll; the desktop index is a shortcut, not a gate. It exists only at desktop width, uses hairline rows around **95px** tall, precise hover/focus feedback, and hides on mobile where cards begin immediately.
   - Daniel translation: project and automation content must reveal through scrolling, never require tab-by-tab clicking. A Daniel system index may use thin low-contrast separators, strong row hierarchy and full descriptions, but must not copy the reference’s exact row grid, green underline/arrow choreography or typography.

5. **Project evidence is framed honestly and dimensionally.**
   - Learned/measured: screenshots keep a truthful 16:10-ish browser-capture ratio inside rounded artifact stages; procedural illustrations are labelled as illustration for projects without real captures; details use native disclosure with role/what/technology facts.
   - Daniel translation: use real safe captures where Daniel has them, color-grade them into Daniel’s chosen redesign world, and use clearly labelled procedural/mô phỏng artifacts where no capture exists. Never fake a screenshot, never stretch a capture into a banner, and never paste a raw rectangle over the scene.

6. **Automation is machine truth moving through space.**
   - Learned/measured: automation copy is concrete about step counts and default behavior while staying factual; private/public code status is labelled honestly; each pipeline uses input/process/output nodes, directional links, progress percentages and compact log lines. Narrow containers become vertical flows; wider containers become horizontal flows.
   - Daniel translation: make Control Desk, DuoSync, Reel Desk, Tern, LexiNote and PaintCode Finder read as different working machines/instruments with visible input → process → output behavior. Copy remains factual Vietnamese-first, synthetic only when labelled mô phỏng, and never copies the reference’s systems or wording.

7. **Chrome is slim, stateful and mobile-specific.**
   - Learned/measured: the reference header is sticky at **72px/60px**, transparent at the top, gains blur only after scrolling, carries a 1px scroll-progress hairline, tucks away on downward scroll, uses at least 44px nav targets, and replaces desktop nav on phones with an opaque full-screen menu.
   - Daniel translation: redesign the HUD as quiet instrument chrome: lighter language control, intentional mobile brand/menu/counter distribution, consistent chapter names, opaque menu with clear close state, no content trapped under either HUD. Do not copy the exact reference header layout or green progress treatment.

8. **The ending is composed, not administrative.**
   - Learned/measured: a short principles section uses numbered rows and progressive emphasis; contact is a large editorial statement with email as the primary action, copy feedback, GitHub secondary, live local time and a giant clipped footer word. On mobile the circular desktop CTA becomes a wide rounded rectangle and contact content appears early.
   - Daniel translation: end the journey with a calm signal handshake: email primary, GitHub secondary, a few truthful personal facts integrated with restraint, and a Daniel-specific footer mark. Do not copy the giant PHONG word, the circular CTA geometry, marquee email arrangement or exact contact copy.

9. **Motion is layered enhancement with real degradation.**
   - Learned/measured: common post-intro durations are short (about **0.2/0.6/0.9/1.4s**), stagger units are small, smooth wheel scrolling is enabled only when appropriate, touch remains native, magnetic movement is only a few pixels, tilt is a few degrees, and motion can be paused. Low tiers remove expensive grain/cursor/effects.
   - Daniel translation: keep the user-requested visible cinematic motion, but every hit must be authored and beat-anchored. Pointer richness stays subtle, hit geometry does not move away from the pointer, keyboard/focus behavior remains unchanged, and reduced-motion users receive complete readable content rather than a broken imitation.

10. **3D and atmosphere are lazy, reactive and disposable.**
    - Learned/measured: a static fallback image exists before the realtime scene; scene code loads after the opening calm moment; OffscreenCanvas/worker rendering is preferred with main-thread fallback; DPR/geometry/frame rate adapt by quality tier; rendering pauses offscreen and context loss is handled. The atmosphere reacts to scroll velocity, pointer position and section mood through damped interpolation.
    - Daniel translation: keep Daniel’s realtime machine-room or signal-field instrument alive but subordinate it to legibility and smoothness. Lazy-load after the opening handoff, degrade to the complete static exhibition, dispose GL correctly, and let the chosen instrumentation react to scroll/pointer without copying the torus/ring object or green fog world.

11. **Bilingual craft is structural, not a toggle afterthought.**
    - Learned/measured: `/` and `/en/` are statically rendered with correct `lang`, canonical and hreflang metadata; the same DOM carries parallel VI/EN strings and attributes, runtime switching updates text/attributes/title/live status, and text splitting is rebuilt after language changes.
    - Daniel translation: Vietnamese remains primary and factual; English is parallel craft rather than literal translation. Preserve structural parity, correct metadata, accessible switch state and stable layout in both languages.

12. **Performance and accessibility are part of the beauty.**
    - Learned/measured: semantic landmarks, one clear heading hierarchy, skip link, native details, image dimensions/lazy loading/decoding, preload only critical fonts, immutable hashed assets, focus-visible styling, forced-colors/print handling and aria-live copy feedback are all present. Remote captures reported zero console errors, page exceptions, network failures or HTTP errors.
    - Daniel translation: the redesign wave must treat semantic completeness, contrast AA, keyboard operability, reduced-motion/no-WebGL fallback, optimized media and honest loading states as craft floor, not post-polish.

### Explicitly not taken

Do **not** take Phong’s name, identity, portrait/mark, text, translations, screenshots, project list, automation list, asset files, implementation code, exact layout, exact scene sequence, exact HUD composition, exact giant-name mask, torus/ring object, green/black color world, exact Archivo/Fraunces type pairing, exact hover choreography, or the long 21.57s intro duration. Similarity is limited to transferable craft: sequencing discipline, negative space, Vietnamese typography care, project-first pacing, machine-flow clarity, adaptive enhancement, performance and accessibility finish.

## 12. Deep Signal — staged redesign (25/12/2026)

**Status:** implemented on `redesign/phonh-20261215`; awaiting the user's review of exact-SHA screenshots. `main` stays at `498c06f` until explicit approval.

### Direction
Option **B — Trường tín hiệu sâu** is an editorial machine room for Daniel's six working systems. It replaces the orbital/Aurora narrative with a six-channel signal rack that reads left to right as input → process → result. It is Daniel's own instrument language, not a phonh.io.vn re-skin and not an orbital constellation revival.

### Five-part information architecture
1. **Opening / hero** — fixed quiet header with chapter indicator, VI/EN switch and mobile menu; `DANIEL.` title; one-line positioning statement; short factual paragraph; two actions (“Nghe 6 tín hiệu”, “Xem luồng máy”); 06 systems / 18 machine steps / stack line; interactive CSS signal rack paired with a lazy-loaded Three.js signal-field backdrop.
2. **Selected work** — editorial introduction, a quick index of all six systems, then six project cases in alternating capture/copy layouts. Each case keeps truthful WebP capture aspect ratio, role, hook, summary, native `<details>` context, technology chips and project links.
3. **Automation systems** — six three-step machine flows (18 steps total) labelled “Mô phỏng” with explicit “không phải dữ liệu vận hành thật” copy, followed by the retained system archive as a compact six-row ledger linking back to cases and flows.
4. **How I work** — four concise principles with a restrained signal diagram.
5. **Contact** — email as primary action with copy feedback, GitHub secondary, factual name/location/live Vietnam clock and an open-channel signal handshake; bold `DANIEL.` footer wordmark.

### Visual system
- Palette tokens: background `#07121e`, deep `#030a12`, surfaces `#0d1d2c` / `#13283a`, text `#edf4f7`, secondary `#bfd1d9`, muted `#8fa5b1`, accent `#91c9d8`, accent-ink `#06121c`.
- Type: **Be Vietnam Pro** for display/body Vietnamese and English; **JetBrains Mono** for ordinals, states, timing and machine labels. Medium editorial scale with narrow reading measures.
- All active styles live in `src/styles/deep-signal.css`; old Aurora modules/tests remain in the repo for regression safety but are not imported by `src/main.tsx`.

### Interaction and accessibility
- Lazy Three.js hero scene loads only after capability checks; no-WebGL, reduced-motion, route error and low-capability paths keep the complete CSS `SignalRack` and page content. WebGL context/shaders are disposed on unmount.
- Pointer tilt/sheen on the CSS rack is purely decorative; keyboard order and content geometry do not move.
- Smooth scrolling honours `prefers-reduced-motion`; reveal animations become immediate; headings and copy stay fully visible.
- Mobile menu is a modal dialog with body scroll lock, focus moved to the first navigation link, Tab cycling, Escape close and focus restoration to the menu button; closed state is `hidden`.
- Touch targets are at least 40 px wide and 44 px tall on narrow screens; copy feedback uses `aria-live`.
- No horizontal overflow at 1440×900, 390×844, 924×2000 or 1366×768; text contrast measured at AA or better.

### Content and safety
- All copy is typed in `src/content/redesign-copy.ts` with structurally equivalent VI/EN dictionaries; factual project data comes from existing `src/content/projects.ts` and `src/content/profile.ts`.
- No invented metrics, private operational data, customer message content or copied phonh.io.vn copy/assets.
- Real project captures are the six safe WebP files under `public/assets/project-captures/`; machine chains are explicitly labelled simulations.

### Verification contract
- Unit contracts check VI/EN structural parity, non-empty strings and matching interpolation slots, the six-system/18-step facts, safe capture paths and absence of superseded Aurora/Glitch/phonh references in active sources.
- Browser evidence harness `tests/e2e/beauty-wave-cdp.mjs` binds to the exact 40-character candidate SHA and runs typecheck, unit tests, build, then headless Chromium at 1440×900, 390×844, 924×2000 and 1366×768 plus reduced-motion and no-WebGL fallback paths. It checks structure, lazy captures after real scroll, overflow, AAA/AA contrast, touch targets, 3D canvas mount, language round-trip, CTA navigation, details disclosure, mobile menu open/Escape/focus and zero console/page/HTTP errors.
- Evidence is produced by exact-SHA GitHub Actions run `.github/workflows/verify-candidate.yml`; local browser runs are not approved. Artifacts include evidence JSON and PNG frames.
