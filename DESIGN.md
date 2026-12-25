# Design — Daniel Portfolio

> Active staged visual system (25/12/2026): **Deep Signal — Trường tín hiệu sâu** on `redesign/phonh-20261215`, awaiting user approval before merge/deploy. Everything from the older Aurora/Glitch sections below is historical scar tissue unless repeated in this contract.

## Deep Signal — staged redesign (25/12/2026)

### Identity card
- **Own soul:** an editorial machine room for six working software systems. The page behaves like a calm signal console: a six-channel rack, ordered project files and input → process → result chains. It is explicitly not a phonh.io.vn re-skin and not an orbital/Aurora constellation.
- **Three words:** restraint, signal, evidence.
- **Core motif:** one horizontal signal path through three gates — input, processing, result. It repeats as the hero rack, project step count, machine-flow stations and contact handshake.

### Palette (measured tokens in `src/styles/deep-signal.css`)
- Background `#07121e`; deep footer/ambient `#030a12`.
- Surfaces `#0d1d2c`, `#13283a`.
- Text `#edf4f7`; secondary `#bfd1d9`; muted `#8fa5b1`.
- Single accent family `#91c9d8`, bright `#c7eef7`, accent ink `#06121c`.
- Hairlines are low-opacity ice or pearl; no neon cyan, violet, phosphor green or warm copper drift.

### Typography and scale
- Vietnamese-first display/body: **Be Vietnam Pro** 400–700.
- Instrument labels/ordinals/time: **JetBrains Mono** 400–700.
- Hero `DANIEL.` is the single atmospheric display moment; section titles stay editorial and wrap deliberately. Body copy remains 13.5–16 px with narrow measures. Mono metadata stays quiet but legible; no giant outlined email backdrop.

### Composition by part
1. **Header:** fixed slim bar, 1 px scroll progress at top, wordmark + legal name on desktop, four chapter links, `NN / 05 · Chapter` indicator, compact VI/EN switch, tucked state on downward scroll. Mobile keeps wordmark, language switch and a 44 px menu button; chapter name lives in the open menu rows.
2. **Hero:** two-column desktop (copy left, signal rack right) with a separate mobile stack. Background field is a lazy Three.js plane of six glowing signal rails, packets, clocks and dust, masked away from copy; the CSS rack is always present and carries the same six channels, states and input/process/result legend. CTAs scroll to work/flow.
3. **Selected work:** eyebrow/title/lede, six-row quick index with hairline separators, then six alternating capture/copy cases. Real WebP captures keep their aspect ratio inside a restrained browser frame with dots/title/order and sheen; copy column carries role, name, hook, summary, native disclosure, tech chips and links. Mobile stacks capture → copy without truncation.
4. **Automation systems:** six numbered flow panels, each with a simulation chip and three numbered stations connected by a line with node dots. Each station carries a concrete title, body and input/result pair. A compact system ledger below gives order, role, result, step count and jump links; mobile folds columns into labelled rows.
5. **How I work:** sticky left title/lede with four-bar signal diagram; right column of four numbered principle rows with hairline dividers and a hover/focus lift. Mobile keeps rows single-column and hides the decorative rail label.
6. **Contact/footer:** generous open top with large editorial statement, left copy/email/copy button/GitHub/facts and right dark handshake panel with six animated lanes. Footer uses a large low-contrast `DANIEL.` wordmark sized to fit the shell, meta row and location line.

### Motion and interaction
- Reveal on scroll uses `IntersectionObserver`; items already in view reveal immediately; reduced motion reveals everything without transforms.
- Rack panels animate packets/scanlines via CSS; pointer movement tilts the CSS hero rack a few degrees and shifts a sheen. Project captures lift subtly on hover; links/buttons keep focus-visible outlines.
- Three.js scene loads lazily after first paint/capability checks with DPR cap and reduced-motion/pointer guard; it renders six signal rails with pulsing packets, a scan rail, ambient dust and a pointer-responsive camera. It cleans up geometry/material/context on unmount. Failure or no WebGL falls back to the complete HTML/CSS experience with zero content loss.

### Responsive rules
- Breakpoints at 1120, 900, 760, 640 and 390 px. Desktop uses 1312 px max shell and fluid gutters; mobile uses `clamp(20px, 4.5vw, 64px)` side gutters.
- Header goes compact at 900 px; hero stacks; project grids stack; machine flow turns vertical; ledger turns into labelled stacked rows at 760 px; contact stacks; footer wordmark fits within shell at every width.
- Narrow touch targets stay ≥40 px wide and ≥44 px tall; footer wordmark at ≤640 px is capped at `clamp(4.1rem, 22.5vw, 8rem)` so `DANIEL.` never overflows the shell.

### Accessibility and fallback floor
- Semantic header/main/section/article/figure/nav/footer, one `h1`, section-labelled headings, skip link to content.
- Mobile menu dialog: `aria-expanded`/`aria-controls`, `role=dialog`, `aria-modal`, hidden when closed, body scroll lock, focus to first nav link, arrow-key navigation, Tab loop, Escape close and focus restoration.
- Copy button feedback via `aria-live`; external links `rel=noreferrer`; captures carry localized alt text.
- Reduced motion and no-WebGL paths keep full copy, rack and machine flows. Contrast measured in browser evidence stays above AA (lowest measured token pair in the initial evidence: 7.28:1).

### Rejected anti-patterns
- No orbital rings/constellations, Glitch Reel intro, 17.8 s gate, giant outlined email, aquarium/aurora backdrop or boxed equal-card museum grid.
- No clipped footer wordmark, tiny sub-40 px mobile language controls, focus left outside the open mobile menu, or sub-44 px copy control.
- No fake live telemetry: every machine chain is labelled simulation; captures show real safe interface evidence.

## Đã bị chê
- 25/12/2026 — "thôi tôi nghĩ bạn không nên làm giao diện xấu quá." (sau khi xem bộ ảnh staging Deep Signal): bản Deep Signal chưa được người dùng chấp nhận về mặt thẩm mỹ; dừng trước khi merge/deploy, ghi nhận đây là lời chê trực tiếp và cần chốt lại hướng/gu trước khi sửa tiếp. Không coi Deep Signal là đạt.
- 14/12/2026 — "cái thanh task bar ở trên bị lỗi nữa tôi thấy có nhiều chỗ không đẹp lắm. Bạn kêu nó đưa đường link rồi ghi vô thêm" + "Make lại khúc này nữa trông nó xấu kiểu gì ấy" (ảnh phone desktop-mode của system index và contact) + "Và thêm 1 xíu intro có nhiều kiểu giật giật ghép lại cho nó xung động lên ấy": top HUD/taskbar phải được audit và redesign cùng wave; `Chỉ mục hệ thống` và `Trao tay` phải REDESIGN, không tweak — không chen sát top bar, không row bị bottom bar che/cắt, không mô tả truncated, không box-row chật/trùng lặp hoặc table key-value rẻ; intro cần thêm một ít hit giật/jump-cut có chủ đích theo beat để xung động, nhưng phải là designed cuts mượt (không frame-drop thật, không che chữ đang đọc, giữ pacing 17–18s và reduced-motion plain cuts).
- 09/12/2026 — "khung và cỡ chữ quá to làm xấu hình ảnh... bên trong làm vừa vặn mức trung bình lại nó to quá" + "bố cục ẩu thả với trả có gì đặc biệt" (depth-stop DuoSync là thẻ đen dán cạnh screenshot): scale mặc định phải MEDIUM cân bằng — title/capture không được max-out; khung hộp viền là anti-pattern, content phải nổi trong nước tách biệt bằng ánh sáng/độ sâu/bóng đổ; mỗi cảnh cần signature moments và chuyển cảnh metamorphosis (đàn cá), không phải layout tĩnh an toàn.
- 09/12/2026 — "lỗi kìa cho ảnh với thông tin chung 1 hàng" (ảnh capture chồng đè lên phần thông tin trong feature panel): capture và copy phải nằm NGANG HÀNG trong cùng một hàng rõ ràng — KHÔNG chồng lấn, KHÔNG capture trôi đi để lại void. Layout side-by-side là cấu trúc, không phải hack vật lý (buoyancy counter-scroll chỉ che giấu vấn đề và gây overlap).
- 09/12/2026 — "có chậm lại nhưng chậm quá kiểu vừa vừa thôi... chuyển cảnh đồ chưa có gì đặc biệt" + "cái nước nó hơi kh được mượt": pacing điểm ngọt nằm GIỮA 14.8s (gấp) và 21.6s (chậm quá) ~17-18s; transition phải có SIGNATURE MOMENT thật sự wow chứ không chỉ có chuyển động; nước phải mượt trên máy thật — audit render cost (shader complexity/DPR/timestep), headless swiftshader không đánh giá được smoothness nên phải tối ưu chủ động.
- 08/12/2026 — "sao 1 khung nó dài vậy xấu quá" (capture Control Desk trong feature panel bị kéo dài ngang thành banner mất tỉ lệ) + "thấy cái khung bao quanh xấu không" (contact/archive có khung viền chữ nhật mỏng bao quanh nội dung trông rẻ): capture phải dominant nhưng GIỮ tỉ lệ artifact đẹp, không kéo dài vô tội vạ; bỏ/redesign khung viền bao quanh thô.
- 07/12/2026 — "ở ảnh 1 bị lỗi, ảnh 2 phải full màn trang web luôn bị cắt nửa vậy" (ảnh hero có dải nội dung lạ lòi mép phải viewport; capture Tern bị cắt/tràn ra ngoài khung nhìn thay vì trình diễn trọn vẹn trong màn hình): composition tích hợp sau wave motion vẫn vỡ ở trạng thái thật — hero phải phủ kín cho tới khi handoff hoàn tất (zero sliver), capture artifact không bao giờ bị viewport cắt trong mọi trạng thái motion.
- 06/12/2026 — "intro gần như đúng ý tôi rồi nhưng cái khúc này vẫn đang hiện thanh nè" (ảnh: beat giọt nước mở đầu vẫn thấy top HUD/nav/counter/rail/bottom bar): chromeless phải phủ TOÀN BỘ intro kể từ frame đầu, không chỉ mid-descent — chỉ giữ skip tối giản. Kèm: "nâng cấp bên trong nữa... thật tuyệt đẹp" — tiếp tục đẩy richness nội dung lên mức cao nhất.
- 06/12/2026 — "lúc mà nước chảy xuống ấy thì bỏ bớt mấy cái thanh đi với lại chọn màu kiểu xanh đen nhưng đen nhiều hơn xíu ấy": trong lúc descent phải gỡ bớt chrome (HUD/nav/rail/progress bars) để immersion trọn vẹn — chrome chỉ trở lại khi handoff; palette đen-xanh nhưng nghiêng đen hơn nữa, radiance vẫn giữ để không âm u phẳng.
- 06/12/2026 — "Nhìn cái nước chưa thật với tự nhiên lướt ngang nhìn nó xấu quá... nhiều chỗ nó cứ bị kiểu bí bách": (1) nước phải thật hơn; (2) BỎ hoàn toàn motion trượt ngang film-strip — user chốt intro thành CAMERA LẶN XUỐNG BIỂN SÂU: sau impact camera lao xuống nước, hành trình chìm dần với god-ray, nội dung hiện dọc độ sâu, DANIEL ở cuối; (3) các section nội dung (feature/automation/archive) đang bí bách — phải giãn spacing, giảm mật độ đồng thời, nhiều không gian thở hơn.
- 06/12/2026 — "làm intro được hơn xíu đi nó cảm giác chưa được lắm" → user xác nhận vấn đề là "rời rạc như slideshow": intro phải như MỘT camera-move liên tục xuyên suốt — yếu tố hình học/typography/ánh sáng tồn tại và biến đổi liên tục qua các cảnh, không cắt rời từng slide.
- 07/12/2026 — Intro phải chromeless ngay từ frame đầu: trong toàn bộ intro chỉ còn nước/cinematic scene và nút skip tối thiểu; HUD/nav/rail/progress chỉ quay lại ở hero handoff hoặc ngay khi skip. Imagery project ưu tiên UI thật an toàn (Control Desk, DuoSync, Reel Desk, Tern, LexiNote, PaintCode Finder) trong khung artifact đại dương. Nước mở màn cần phản chiếu/specular, splash, refraction, god rays và depth grading giàu hơn nhưng vẫn dispose GL/fallback đúng.
- 06/12/2026 — "tôi bảo đổi màu cho nó tối xíu mà đen xanh đó cũng được": bản luminous azure quá sáng — user chốt "đen xanh sâu + vẫn rực sáng": nền đen-xanh sâu cinematic nhưng GIỮ glow/gradient/ánh sáng rực và bo góc mềm; điểm ngọt là tương phản nền sâu × ánh sáng mạnh, không quay về void đen âm u.
- 06/12/2026 — "nó hơi ma mị xíu" + "cứ hay làm website mà nó cứ mấy cái nút vuông vuông ấy": palette deep-navy gần đen cho cảm giác âm u/ma mị — phải giữ cinematic tối nhưng rực sáng hơn (azure sáng, nhiều ánh sáng sống động); hình học UI quá vuông vức/boxy — phải mềm hơn (bo góc, control pill), vẫn giữ chất instrument.
- 06/12/2026 — “Giới thiệu chưa đủ hấp hấp hẫn… như lướt như bên phong là show hết tất cả còn bây giờ hiện tại mình phải bấm từng cái để coi”: scroll phải là cơ chế khám phá chính; nội dung project/automation quan trọng không được bắt người xem bấm từng tab/card mới thấy. Click chỉ là shortcut/kiểm soát phụ.
- 06/12/2026 — “Nâng cấp thêm nhiều thứ nữa đi… không phải cv đồ đâu bỏ đi đưa gmail github đồ thôi… làm 2 bản tiếng anh tiếng việt”: portfolio phải giàu cinematic hơn nữa theo cảm hứng phonh.io.vn, bỏ CV/résumé framing, contact chỉ ưu tiên Gmail/GitHub và có song ngữ Việt/Anh.
- 06/12/2026 — “Intro dở quá chưa đặc sắc như phong tôi muốn nó thực sự bùng nổ hơn”: intro phải có impact mở màn, typography/scene scale mạnh, flash/cut/light-leak rõ hơn và handoff kiểu detonate → lock → reveal, nhưng vẫn không copy Phong.

- 05/12/2026: “Lỗi quá nhiều bạn xem làm kĩ lại từng cái nâng cấp nhiều lên đừng có làm vội như vậy” — stop hot-patching; audit rendered frames carefully before shipping.
- 05/12/2026: “Bây giờ tôi đi ngủ bạn có mọi quyền quyết định. Nâng cấp cực kì lớn cho tôi siêu lớn làm siêu nhiều dài và đẹp nhiều hiệu ứng” — full decision authority while the user sleeps; deliver a very large, long, beautiful, effect-rich but carefully choreographed upgrade.
- 05/12/2026: “chưa đẹp lắm nâng cấp nhiều thứ lên nữa đi kiểu đang hơi lệch màu” — violet/cyan neon mixing reads as disharmonious; use a disciplined cool palette instead of random saturated accents.
- 05/12/2026: “Phân tích sâu hơn làm kĩ vào hơn đi nhìn phong như nào mà mình sao dở như vậy” — learn the reference’s sequencing, restraint, typography, project-first content and finish; do not mistake simultaneous visual noise for cinematic quality.

- 05/12/2026: “https://phonh.io.vn/ Xây dựng cho tôi 1 portfolio giống như này bỏ portfolio cũ lại làm giống như đường link có thể đổi lại xíu nhưng giống gốc.” — latest direction overrides the looser earlier interpretation: the replacement must feel close to the reference in structure, pacing and cinematic finish, with only small deviations required by Kiệt’s own content and assets.
- 05/12/2026: “xấu quá học cách làm như phong ấy website portfolio nó phải như vậy” — user rejected the midnight control-atrium as not beautiful enough and required a portfolio much closer to the cinematic/system quality of the Phong reference.
- 05/12/2026: “https://phonh.io.vn/ không đẹp làm như này nè.” / “Bạn học theo cái đó nhưng đừng làm giống làm cái kiểu của mình” — learn the reference’s craft, clarity and pacing, but do not copy its text, assets, identity, exact layout or proprietary implementation.
- 04/12/2026: user asked the portfolio to be “cực kì đẹp 3d sắc nét”; the result must feel premium and cinematic, not like a flat template or a generic dashboard.


## Close-reference direction — superseded context

This earlier instruction established the cinematic reference class before the newer orbital-observatory refinement superseded it. It required close experiential parity with `phonh.io.vn`: black filmic space, fine noise/grid texture, green mono HUD fixed at the edges, a short signal/boot sequence, scroll-driven chapters, very large white Vietnamese typography, project-led layered visual cards, an automation/system flow moment, a compact system ledger and a quiet contact close. Daniel’s version may change details, project order, shapes and copy, but the first impression must be recognizably the same class of cinematic portfolio.

Hard boundary: do not copy Phong’s text, screenshots, image assets, implementation code or personal identity. Use independently built procedural visuals and Daniel’s factual project content. Similarity is in composition, pacing, restraint, contrast and finish quality.


## Orbital observatory refinement — 05/12/2026 latest

The user says the current version is good but feels the intro is missing/too slight, wants a larger beauty upgrade, and wants the style less close to Phong. The approved direction is not another reference copy and not a wholesale reset: deepen the already-approved **Daniel orbital console** into an original orbital observatory.

Required signature:
- Intro must be a real cinematic moment, impossible to miss but still fast and skippable: a full-viewport orbital launch/calibration sequence, Daniel/D mark or wordmark assembly, six project nodes igniting, radial scan/progress instrumentation and a clear skip control. It must auto-complete, never trap keyboard users and require no sound.
- Differentiate further from the reference through circular/elliptical orbital instruments, satellite nodes, scan arcs and diagonal/off-axis composition rather than rectangular blueprint/film-card mimicry. Keep true black, signal green, oversized Vietnamese/English display type and restraint.
- Upgrade richness: layered dimensional project artifacts, more deliberate chapter transitions, parallax/scan depth and a more spatial automation orbit. Motion must remain purposeful, performant, keyboard-safe and reduced-motion/no-WebGL fallback-complete.
- Daniel remains the primary brand; no user photo in UI/data path; factual project copy stays unchanged in truth.


## Aurora Orbital Cinema — latest replacement direction

The newest sleeping-user authorization supersedes the earlier black/green and violet-leaning passes. The target is **Aurora Orbital Cinema**: a long, directed, project-first cinematic sequence with many effects, but every effect has a role in the cut. Learn deeply from Phong’s sequencing, negative space, typography, film HUD, scene changes and project-card richness; do not copy his exact scenes, project imagery, copy, assets or identity.

Mandatory direction:
- Intro length about **17.8 seconds**, skippable and auto-completing. It is a directed sequence of eight scenes defined in `src/content/intro-sequence.ts`, not a boot poster with simultaneous ornaments.
- First impression must feel expensive through restraint: a deep black-blue dimensional background, very subtle grain/vignette/scanline, living ocean-azure instrumentation and large pearl-white Vietnamese typography. It must read as a deep-space observatory at night: moody base layers with stronger radiant light contrast, never a flat funereal void.
- Project scenes inside the intro must show **content-rich procedural browser/system cards** (interface chrome, panels, data blocks, project-specific structure), not just abstract wireframes. The cards are visualizations, not copied screenshots.
- Transitions use film grammar: hard cut, controlled flash, light leak, iris/handoff. Scenes enter and exit with intent; type appears late in the sequence, after the system story has been established.
- Palette is disciplined deep ocean azure: deep azure `#041a2c`, pearl `#f2f8ff`, ocean azure `#6fc8ff`, steel blue `#8ab8ff`, muted blue-gray `#9fb4ca`. Violet is not a primary accent. No phosphor green, teal drift or purple-neon mixing remains in the new visual system.
- The final intro handoff must visually connect to the hero orbital instrument. Continuity matters more than adding another unrelated effect.
- Page chapters keep the strong existing layout skeleton, but every chapter must be harmonized into the same aurora world and enriched: project artifacts become more interface-like and dimensional; automation becomes a legible spatial system flow; contact remains quiet but more composed.
- Mobile is not an afterthought: intro frames and chapter compositions must be designed for 390px, with no horizontal overflow and no essential text hidden beneath HUD bars.

## Beauty redesign contract — 14/12/2026 current wave

This amendment is the repair authority for the failures the user criticized on 14/12: obscured hero content, pasted/boxed project imagery, cramped system index/contact, awkward top chrome and an intro that lacks impact. Its older deep-sea naming, water-descent assumptions and Aurora/orbital specifics are now historical context only. For the coming redesign wave, the identity card below explicitly supersedes them until the user picks the final palette and hero option.

### Visual identity frame — pending palette and hero pick

The redesign frame is a **quiet technical instrument space**: a calm, dark environment where Daniel’s software systems appear as working evidence, signal paths and machine behavior rather than as dashboards, museum cards or cinematic décor. Three personality keywords: **restraint, signal, endurance**. In one sentence: unlike phonh.io.vn’s green personal cinema, and unlike Daniel’s project-specific app/dashboard identities, this portfolio should become Daniel’s own precise Vietnamese-first engineering room, illuminated by one disciplined muted accent. The exact expression remains open for the user's option pick: warm machine room, deep signal field, or quiet measured field.

Accent world: use tinted charcoal/ink neutrals with **one** muted accent selected through the pending palette decision (candidate families include copper, amber, ice, sea or sage). The final accent must hold WCAG AA on the chosen ink, support dark text when used as a filled control, and never drift toward the reference’s phosphor green, generic neon cyan/violet, or a funereal pure-black void. Steel-gray secondary lines and restrained pearl text carry most of the interface.

Type voice: **Be Vietnam Pro** is the primary Vietnamese display/body voice; **JetBrains Mono** is the instrument voice for ordinals, state, timing and machine labels. The learned lesson from the reference is typographic discipline, not its exact font pairing: fluid but moderate scale, narrow reading measures, strong weight/size contrast, intentional Vietnamese line breaks, compact tabular numerals and quiet uppercase metadata. Giant type is atmospheric or navigational only; functional copy remains medium and readable.

Design laws for this wave:
1. **Legibility beats atmosphere.** Particles, scanlines, machine glow, noise and depth cues stay behind the focal plane. Copy and captures receive a calm clear stage; nothing important is blurred, crossed by effects or hidden under decorative texture.
2. **Medium balanced scale.** No oversized frames/type merely for volume. Use hierarchy, not inflation. Boxes and borders remain an anti-pattern: separate surfaces through light, depth, whitespace and soft shadow.
3. **Editorial machine rhythm.** Project index and feature scenes need deliberate focal hierarchy rather than a grid of equal boxes. Captures keep truthful aspect ratio and sit side-by-side with copy on desktop; mobile gets a designed stacked composition rather than a shrink.
4. **Spatial machine truth.** Automation must read as input → process → output moving through space, with concrete machine states and honest mô phỏng labels. Archive and contact must feel like the end of a composed system walkthrough, not admin tables.
5. **Instrument chrome, not taskbar clutter.** Fixed chrome is slim, quiet and intentional. Mobile gets a deliberate distribution rather than a shrunken desktop bar. Chapter vocabulary is consistent everywhere.
6. **Designed impact, never jank.** Glitch/stutter moments are authored signal cuts. They must not be real frame drops, must not freeze the realtime scene globally, and must never make active copy unreadable.

Surface directions:
- **Intro:** replace the old long descent assumption with a **very short, non-blocking or skippable opening/calibration moment** (exact rhythm subject to the pending hero/palette pick). It should establish the world, introduce real system evidence early, then hand off cleanly to the hero. Repeat visits become materially shorter; reduced-motion users receive plain complete cuts. Beat-anchored hits may still use slice jump, RGB split, frame repeat, hard flash or ghost echo where they serve the ignition, but only between reading beats and only as authored editorial cuts.
- **Hero:** desktop and mobile need separate compositions. DANIEL must be sharp, the positioning copy short, and the supporting artifact must carry real meaning — for example a six-system signal map, machine-room instrument or process constellation — not an empty glow. The exact hero form waits for the user’s option pick.
- **Project index/feature:** move away from equal boxed cards. One system may become the focal exhibit while the rest remain scannable through scroll. Each feature keeps capture and copy in a coherent side-by-side composition on desktop and a designed stacked composition on mobile. No overlap, no empty capture void, no viewport-clipped artifact.
- **Automation:** replace stacked box clusters with a spatial flow: input, processing and output stations connected by directional motion/lighting. It may remain stylized/mô phỏng, but the flow direction and per-project differences must be visible.
- **System index:** redesign, do not tweak. It may occupy multiple scroll positions instead of cramming all rows into one viewport. Rows must show full, useful descriptions without truncation, be readable on desktop-mode phone screenshots (~924×2000 browser viewport class) and ordinary 390px responsive mode, and never be jammed beneath the top HUD or cut by the bottom HUD. Thin row separators/lighting are acceptable; boxed equal cards are not the default answer.
- **Contact:** redesign as the final signal handshake. Email is the primary action, GitHub secondary, and personal facts are integrated with restraint rather than a cheap key-value table. Remove or subordinate the giant outlined email backdrop. On mobile the contact content appears early and high enough to avoid the existing void.
- **Top and bottom HUD:** make the language control visually lighter (not a giant bright pill), distribute mobile brand/menu/counter/language intentionally, show a short chapter name on mobile, use one consistent chapter vocabulary (`Liên hệ`/`Contact` or the chosen bilingual equivalent everywhere), make the mobile menu opaque with a clear close state, and slim top+bottom chrome so short-height screens regain reading space. Touch targets stay at least 44px even if visual glyphs become quieter.

Regression guardrails: Vietnamese-first factual copy and bilingual parity remain; keyboard operability, focus restoration, reduced-motion/no-WebGL fallback, skip/auto-complete intro behavior, readable contrast and zero horizontal overflow are non-negotiable. The finish reviewer must explicitly answer whether this feels like Daniel’s own soul or a re-skin; re-skin is NO-SHIP.

## Superseded visual implementation record — historical only

Everything from the next `## Visual world` heading onward is the old Aurora/Glitch Reel implementation record, preserved for regression scars, accessibility lessons and asset provenance. It is **not** active direction for the 15/12/2026 redesign. Do not treat the ocean palette, 17.8-second intro, eight-chapter film route, giant `DANIEL.` arrangement, exact HUD composition, old artifact forms or underwater/orbital motifs as requirements unless the final approved palette/hero contract explicitly reuses a detail. The active design authority right now is the pending identity frame above plus the future user-approved option.

## Visual world

**Luminous-console system walkthrough.** The portfolio is a cinematic operating console for six software systems. The screen is deep black-blue rather than flat black, quiet and spacious; mono HUD instruments frame a scroll-driven sequence in which each project dominates the viewport as a lit machine artifact. The experience should feel like walking through a high-end systems portfolio: precise, confident, engineered and slightly theatrical.

This direction intentionally learns from the feel of `phonh.io.vn`: black cinematic space, disciplined neon signal color, mono HUD, timer/counter/section numbers, strong negative space, project-first pacing and a console-style index. It must remain Daniel’s own portfolio: Vietnamese-first factual copy, different project content, different artifact forms, different archive composition, no copied assets or text.

## Palette and materials

- Deep-space background: ocean black-blue `#041a2c`; deepest shadow `#010b16` rather than pure black. Large quiet areas stay moody while instrument glow remains radiant.
- Console surfaces: `#0a243a`, `#10344f`; surfaces remain restrained outlines/panels with consistent soft corners, never heavy glass furniture or sharp brutalist boxes.
- Primary text: pearl white `#f2f8ff`; secondary `#bdd0e3`; muted `#9fb4ca` only where contrast remains sufficient.
- Primary accent: luminous ocean azure `#6fc8ff`; dim `#3eb2f2`; steel blue `#8ab8ff` for secondary orbital geometry.
- Hairlines: translucent azure `rgba(111, 200, 255, 0.18–0.42)` or quiet pearl `rgba(242, 248, 255, 0.10)`.
- Violet is not a primary accent; phosphor green belongs to superseded iterations and must not remain in active UI.
- Radius system: small HUD controls use pill geometry; ordinary controls and chips use 10–14px; cards and machine artifacts use 14–20px; large feature/automation/contact panels use 20–28px. Mixed square leftovers are defects.
- Scene materials: dark technical metal, ocean-azure instrument edges, porcelain/emissive machine cores, sparse steel-blue rings and scan pulses. No heavy museum vitrines, no ivory gallery, no amber/teal control-atrium remnants.

## Typography

- Display family: self-hosted **Be Vietnam Pro** 400/500/600/700 for Vietnamese headlines and body copy.
- Mono family: self-hosted **JetBrains Mono** 400/500/700 for HUD, metadata, timers, ordinals, controls and machine labels.
- Display copy is oversized, compact and confident. Vietnamese line breaks are intentional and must remain readable at mobile widths.
- HUD copy is small uppercase mono, but all operational controls and project facts remain legible.

## Composition and route

The cinematic route is an eight-chapter film reel. Each chapter is a full viewport or intentionally compact console scene; the fixed top/bottom HUD carries owner identity, section label, ordinal, elapsed time, sound control and the next journey action.

1. **Boot:** a full-viewport orbital launch/calibration sequence with radial scan arcs, Daniel/D wordmark assembly, six project-node ignitions, progress instrumentation and a keyboard-operable skip control. It must auto-complete and never trap focus.
2. **Blueprint:** a dimensional signal drawing bridges boot and identity, with sparse coordinates and the line “Ý tưởng chỉ bắt đầu khi hệ thống chịu chạy.”
3. **Hero:** pure black opening frame, oversized owner typography “DANIEL.”, compact role/location caption and one clear project action.
4. **Project index:** all six systems appear as an editorial numbered index with project-specific procedural visual cards and direct controls.
5. **Project feature:** one selected project owns the cinematic frame through giant type, factual copy, technologies, layered artifact and machine-console action; the other systems remain selectable without losing the filmic composition.
6. **Automation:** a signal-flow diagram makes **đầu vào → xử lý → đầu ra** spatial and kinetic, labelled as a mô phỏng rather than live data.
7. **System index:** “Chỉ mục hệ thống.” compresses all six systems into one readable ledger with order, name, role/outcome, technologies and machine-step count. Its command strip exposes the selected outcome plus actions back into the feature journey or machine console; it does not need to repeat the full three-step flow inside the strip.
8. **About/contact:** compact factual close after the index; it must not interrupt the project-first sequence.

## Motion and interaction

- Scroll is the primary cinematic control. Chapters feel cut/composed like film frames rather than a continuous camera ride; HUD counters and progress remain synchronized.
- Keyboard wayfinding, project selection, machine dialog controls, archive actions and contact links remain fully operable without a pointer.
- Machine mode is a focused dialog preserving the exact chain **đầu vào → xử lý → kết quả** and state vocabulary **Đã xong / Hiện tại / Đang chờ**. Explicit close restores focus to its trigger.
- Archive inspect actions move both visual scene and keyboard focus into the project feature; focus must never remain on an invisible offscreen control or beneath either fixed HUD. The page uses scroll padding matched to the HUD height.
- Sound is optional and off by default. WebGL signal scenes are lazy, low-power and destroyed when far outside the viewport; weak software WebGL, reduced motion, low-memory devices or context loss delegate to the complete static exhibition.
- Scanline/noise treatment is extremely subtle and atmospheric. It must never reduce text readability or turn the page into a noisy terminal parody.

## Accessibility and fallback

- Keyboard: room navigation, machine open/close, machine-step controls, archive selection and action buttons are operable without a pointer.
- Machine dialog uses `role="dialog"`/`aria-modal="true"` and contains Tab/Shift+Tab focus while open.
- WebGL scenes are decorative signal material; project facts, machine steps, ledger and contact exist in DOM text, not only inside canvas.
- One stable document `h1` remains outside changing visual states in both cinematic and static routes.
- Every UI-gate run records measured text/background/accent contrast in `.ui-gate/evidence.json`; failing contrast below WCAG AA is a blocking defect.
- Reduced-motion, no-WebGL and low-power modes use the static exhibition. It preserves all six project facts and all 18 machine steps; archive actions scroll to the relevant static project rather than appearing dead.
- Mobile evidence must show no horizontal overflow and no interactive target below 40 px.

## Artifact language

The six project visuals are independent procedural artifacts, not copied reference imagery. They appear as layered editorial cards/schematics inside the black filmic space and must remain recognizably different per system:

- **Control Desk:** control-room/dashboard geometry with queue, permission and agent-signal structure.
- **DuoSync:** paired workspace/browser planes linked by contextual milestones and reopenable state.
- **Reel Desk:** vertical video/pipeline composition with script, QA gate and publish path.
- **Tern:** layered learning objects for reading, practice and vocabulary retention.
- **LexiNote:** notebook/Markdown planes with lookup/enrichment and spaced-review structure.
- **PaintCode Finder:** public SaaS capture and lookup instrument geometry for VRM/VIN → verification/credit → OEM paint code.

Artifacts are visualizations of system shape and behavior. Copy must continue to say they are simulations/mô phỏng, not live operational data.

## Asset provenance

- Owner portrait assets are intentionally absent from the React public asset set; the portfolio and social image use typography/orbital marks instead.
- `public/assets/cv-dang-tuan-kiet.pdf` — regenerated public-safe Vietnamese CV: selectable text, correct metadata, no portrait, no phone number, no full birth date and no third-party reference contact details.
- `public/favicon.svg` — hand-authored Aurora orbital Daniel mark: deep-navy field, ice-cyan orbital ring, steel-blue ellipse and pearl D signal glyph.
- `public/assets/og-cover.jpg` — authored 1200×630 in-world social card generated locally for the orbital-observatory system: deep-navy aurora console field, Daniel identity, Vietnamese-first system premise, six-system strip and orbital input/process/result diagram; no portrait, external imagery or copied reference assets.
- No stock photography, copied reference imagery or third-party image asset ships in the React app. Project artifacts are procedural DOM/CSS geometry; only the sparse blueprint/automation signal scenes use lazy Three.js/WebGL.


## Cursor-light interaction and narrative richness — 07/12/2026 wave

The approved richness wave is **“Tương tác con trỏ + hover”**, extended by the user to make the intro and post-intro interior copy/effects substantially more captivating. The interaction must feel like a diver’s lamp moving through bioluminescent water, not like a generic flashlight circle or a decorative particle trail pasted over the page.

Interaction contract:
- Cursor light is layered and directional: a small instrument ring/dot remains precise, while a soft forward lamp cone, trailing plankton-like motes and speed-sensitive opacity create the underwater beam. It stays subtle enough never to obscure text.
- Magnetic controls pull only a few pixels toward the pointer with spring damping. Hit geometry never follows the visual offset as a moving target; keyboard focus order and click behavior remain unchanged.
- Project artifacts tilt physically in 3D with damped spring response. Tilt is a few degrees, paired with a small depth lift and localized specular sheen inside the artifact window.
- Hover richness favors glow intensification, depth lift and directional specular sweeps on project cards, machine-chain nodes, automation tabs/nodes, archive rows/actions and primary controls. Existing focus-visible styling must remain visible and must not be replaced by pointer-only affordances.
- Effects exist only under `(pointer: fine)` and no reduced-motion preference. Touch/coarse-pointer devices receive no cursor, magnetic or tilt effect and no broken layout; reduced-motion users receive the complete static exhibition with zero cursor effects.
- Runtime writes are batched in rAF, use passive listeners, and write only transforms/CSS custom properties. Pointer effects must compose with — never overwrite — the scroll-first surfacing system or the 6/6 project-feature plus 6/6 automation wheel activation contract.

Narrative contract:
- Copy is Vietnamese-first factual storytelling: concrete systems, real use, boundaries, approval gates, memory and operating rhythm. It may be evocative but must not invent metrics, production claims, users, customers or outcomes.
- Each project carries a short `hook` for cinematic depth-stops and feature/automation scenes. The hook is the sharpest truthful sentence about why the system matters; role/summary/detail remain factual evidence.
- English copy must be written as parallel craft, not literal translation. Bilingual structural parity is still required.
- The intro’s underwater descent now uses volumetric diver-lamp shafts, sparse plankton, a live depth gauge, focused project sonar/reveal states, real interface captures where available and short machine-chain copy. The effect stack must remain subordinate to readability and skip/auto-complete behavior.

## Viewport-fit scale contract — 07/12/2026

The cinematic system must remain spacious, but laptop viewport fit is part of the art direction rather than a responsive afterthought. Desktop compositions use fluid `clamp()` sizing that responds to both width and height; 1366×768 is a first-class target at 100% browser zoom, and 1280×720 must remain readable without forced browser zoom-out. Large typography stays oversized where it carries the scene (hero identity, chapter statements), while supporting panels, captures, ledgers and control strips compress proportionally on shorter screens. Mobile below 721px keeps its own editorial scale and is not constrained by the desktop fit rules.

- Project-index cards are a complete six-system overview: compact captures, labels and metadata must fit the usable viewport on laptop-class screens.
- Project-feature panels keep giant type and real capture artifacts, but the artifact, factual copy, machine strip and primary action form one coherent panel rather than an oversized collage.
- Automation panels remain airier than dense dashboards, yet their sticky wayfinding controls must not become a full-width curtain over the content.
- The system archive becomes a true ledger on short screens: two-line rows, compact metadata and a command strip with the selected outcome plus actions. Secondary telemetry is reserved for taller viewports because the same facts already exist in the ledger rows and machine console.
- Contact keeps the oversized closing statement, balanced against a compact facts card; decorative oversized email text stays behind content and never dictates layout height.

## Content lineup and interior richness — 07/12/2026 wave

The system lineup is exactly six: Control Desk, DuoSync, Reel Desk, Tern, LexiNote and PaintCode Finder. “Tern” is the new public portfolio brand for the same factual IELTS practice product; its existing real capture may retain old in-product branding because that is honest evidence. Dynamic Taskbar is removed from the portfolio rather than visually hidden. PaintCode Finder is a real public SaaS built together with Phong; copy stays factual: UK registration/VIN lookup, verification plus credit check, OEM paint-code result, Stripe-backed credits. No invented metrics.

Post-intro richness must keep the feeling of one continuous ocean: faint god-rays, sparse marine snow, caustic echoes and abyssal glow continue through hero, project, automation, archive and contact with intensity varying by chapter. These layers are atmospheric and never reduce body-copy contrast. Hero instrumentation reacts to pointer position/energy inside the existing fine-pointer cursor system; touch and reduced-motion paths stay clean. Automation chains read as physical flow: input energizes, process transforms, output crystallizes, with scroll-driven sequential lighting. Feature panels receive layered shadows/internal parallax; archive and contact receive telemetry detail and micro-interactions. All effects remain transform/opacity/CSS-variable based, reduced-motion and no-WebGL users receive the complete static exhibition, and GL disposal contracts remain unchanged.

## Finish review ledger

- Direction check, 05/12/2026: user answered “đúng” to black console/cinematic near-Phong, removal of the heavy vitrine museum structure, and close learning without copying exact text/assets/layout.
- Dev-11 implementation evidence, 05/12/2026: typecheck passed, 4/4 unit tests passed, production build passed, constrained production screenshot evidence at 1440/390 captured, fallback captured, measured lowest contrast 9.96:1, zero small targets, no console errors or page exceptions. Evidence path in worker worktree: `.ui-gate/evidence.json`.
- Dev-12b layout/craft repair, 05/12/2026: replaced bulky boot card with sparse signal console, recomposed artifact/camera scale and lighting, redesigned mobile/tablet wayfinding, tightened archive/contact rhythm and repaired archive focus restoration. Worker verification: typecheck pass, 4/4 unit tests pass, production build pass, full CDP harness 61/61 with zero console/page/HTTP/network failures, focused final visual verification across 1366/1440/1920/768/390 with zero overflow and zero small targets. Leader inspected boot, opening, project scene, machine console, mobile and archive screenshots; degraded finish verdict: ship.
- Constrained-environment disclosure: laptop memory stayed below the normal heavy-check floor; the user approved one constrained Chromium evidence pass for this wave. The broad legacy CDP suite was not rerun by the worker. Harness copy/selector expectations were updated by the leader for the new black-console semantics, but a fresh full browser aggregate remains pending memory/approval.
- Leader visual review, 05/12/2026: inspected boot, first viewport, Control Desk, Reel Desk, machine console, system index and mobile captures. Verdict: replacement direction matches the approved black-console cinematic brief and is materially closer to the reference’s clarity/pacing while retaining Kiệt’s own content and artifact forms. Degraded leader finish review used because a fresh-context reviewer was not available within the machine/budget constraints; disclosed rather than hidden.

## Viewport-fit repair contract — 07/12/2026

Fit-to-viewport compression must never be achieved by shrinking interaction geometry. Feature sequence controls, automation tabs, archive actions and primary buttons remain at least 44×44 px after transforms; archive actions keep their 48px base. Desktop feature panels keep generous padding (about 52px vertical and 47px+ horizontal) and automation panels keep about 48px+ padding. Laptop fit instead comes from wider/two-column supporting copy at short heights, smaller artifact capture zones, tighter nonessential metadata, reduced sticky-control overlap allowances and shorter archive chrome.

Scroll-motion depth variables may still drive blur, opacity, parallax and staggered internal items, but sequence panel containers must not use scroll-progress transforms that move their layout target after `scrollIntoView` alignment. This is the hard mechanism that keeps post-transform hit targets stable and panel edges inside the HUD-free viewport at laptop sizes.

## Three-zone descent intro — 07/12/2026

The opening descent is one continuous vertical camera move through three overlapping water zones, never three separate scenes or lateral wipes:

1. **Sunlit shallows (`0→38%` descent)** — bright radiant azure, strong surface god-rays and active caustic webs. Opening copy sits inside the light but must remain legible; the water is luminous rather than white.
2. **Twilight (`25→73%` descent)** — the same water cools and dims while marine snow thickens and sparse bioluminescent motes pulse past the camera. Middle project depth-stops inherit those cyan glimmers without letting particles sit on top of reading copy.
3. **Midnight deep (`60→100%` descent)** — near-black blue pressure darkness with a sparse falling particulate field. The orbital instrument appears earlier as a faint abyssal glow and becomes the dominant light source for convergence, `DANIEL.` and handoff.

Zone boundaries are continuous environmental weights shared by the WebGL shader and CSS (`--zone-sunlight`, `--zone-twilight`, `--zone-midnight`, `--abyss-glow`). Do not implement them as hard scene cuts. The shader owns water colour, ray/caustic energy, snow and bioluminescent density; the DOM atmosphere owns readable foreground depth cues; depth-stop chrome inherits the same weights. Camera motion remains z-depth-only, and the reduced-motion/no-WebGL route remains the complete static exhibition rather than a moving imitation.
