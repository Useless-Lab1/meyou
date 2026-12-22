# 미유쿠지 — 크리스마스 에디션 이미지 제작 규격표

> 이 페이지(`kuji.html`) 전용 크리스마스 테마 에셋 목록입니다. 기존 해바라기 테마는 쓰지 않고, 전부 아래 크리스마스 톤으로 새로 제작합니다.
>
> **공통 톤앤매너**: 딥레드(#9c2b2b류) + 포레스트그린(#1f5c3f류) + 골드(#d4a84b류) + 눈처럼 흰 크림색, 반짝이는 글리터 질감, 손그림 느낌의 세미리얼 페인터리 일러스트 스타일(기존 사이트와 동일한 일러스트 터치 유지, 색상 팔레트만 겨울/크리스마스로 전환). 모든 PNG는 **투명 배경**, 텍스트 없이 제작(타이틀 배너 제외).
>
> 완성되면 전부 `assets/kuji/` 폴더에 아래 파일명 그대로 넣어주세요.

---

## 1. 배경 · 분위기

| 파일 | 용도 | 사이즈 | 투명 |
|---|---|---|---|
| `assets/kuji/bg-christmas-scene.jpg` | 페이지 전체 배경 | 1920×1280px | 아니오 |
| `assets/kuji/snowflake-particle-set.png` | 눈 내리는 모션용 스프라이트 시트 (여러 개 눈송이를 한 장에) | 1400×1000px | 예 |

**bg-christmas-scene 프롬프트:**
```
Cozy painterly illustration of a warm Christmas living room scene at night, soft snow falling outside a frosted window, a decorated Christmas tree with warm fairy lights in the corner, a crackling fireplace with stockings, deep red and forest green color palette with gold accents, warm ambient glow, semi-realistic painterly illustration style, wide horizontal composition, soft blurred edges suitable as a page background, no text.
```

**snowflake-particle-set 프롬프트:**
```
A sprite sheet of 20-30 individual Christmas particle elements on a transparent background: delicate white snowflakes in various sizes and intricate patterns, soft glowing snow dots, tiny sparkle stars, thin glitter streaks, a few small holly leaf and red berry clusters. Each element clearly separated with empty space around it so they can be cut out individually. Painterly soft-shaded illustration style, white and silver tones with a few gold sparkle accents, no text, no background.
```

---

## 2. 공통 UI — 타이틀/배지/프레임

| 파일 | 용도 | 사이즈 | 투명 |
|---|---|---|---|
| `assets/kuji/title-banner-xmas.png` | 페이지 상단 "MEYOU KUJI · X-MAS" 영문 레터링 배너 | 1200×360px | 예 |
| `assets/kuji/badge-rank-small.png` | 등수 배지 (작은 사이즈, 필터 칩/티어 라벨용) | 160×160px | 예 |
| `assets/kuji/badge-rank-large.png` | 등수 배지 (큰 사이즈, 개봉 연출 중앙 표시용) | 480×480px | 예 |
| `assets/kuji/badge-lastone.png` | 라스트원 전용 특수 배지 | 520×520px | 예 |
| `assets/kuji/frame-modal-wreath.png` | 개봉 연출 모달 테두리용 리스(wreath) 장식 프레임 | 900×900px (가운데 비움) | 예 |

**title-banner-xmas 프롬프트:**
```
Festive hand-lettered English typography banner reading "MEYOU KUJI" on the top line and "CHRISTMAS EDITION" in smaller script below, playful bold holiday script font with a slight candy-cane twist on a couple of letters, deep red and gold gradient lettering with white snow-dust highlights, small holly leaves and a tiny bow accent near the text, isolated on transparent background, no background scene, horizontal banner composition.
```

**badge-rank-small 프롬프트:**
```
A small round Christmas-themed rank badge icon, ornament-ball style with a glossy red or gold surface, a thin ribbon loop at the top, simple and clean enough to read at small size, painterly illustration style matching a festive color palette, isolated on transparent background, no text (text will be added separately).
```

**badge-rank-large 프롬프트:**
```
A large, more detailed Christmas ornament-style badge/medallion, round glossy ornament ball in deep red with gold swirl patterns, a holly leaf and berry sprig attached at the top with a gold ribbon bow, soft sparkle highlights, painterly illustration style, isolated on transparent background, no text.
```

**badge-lastone 프롬프트:**
```
An extra-special, more elaborate Christmas ornament badge for a "last one" bonus prize: a golden ornate ornament ball with a star-shaped topper, wrapped in a red and gold ribbon with a large bow, surrounded by a few small sparkle and snowflake accents, radiating a soft golden glow, painterly illustration style, isolated on transparent background, no text.
```

**frame-modal-wreath 프롬프트:**
```
A circular Christmas wreath made of pine branches, holly leaves, red berries, small gold ornament balls, and a red ribbon bow at the bottom, the center of the wreath left empty/hollow so content can be placed inside it, painterly illustration style, isolated on transparent background, square composition, no text.
```

---

## 3. 지류 뽑기 전용

| 파일 | 용도 | 사이즈 | 투명 |
|---|---|---|---|
| `assets/kuji/ticket-front.png` | 뽑기 전 티켓 앞면 | 450×600px | 예 |
| `assets/kuji/ticket-torn.png` | 뽑은 후 찢어진 단면 | 450×600px | 예 |

**ticket-front 프롬프트:**
```
A cute illustrated Christmas lottery/gift ticket, cream-colored card stock with a perforated scalloped edge on one side, a small illustration of holly leaves and a red bow in the corner, thin gold foil border, blank center area (no text), painterly illustration style, isolated on white background.
```

**ticket-torn 프롬프트:**
```
The same Christmas lottery ticket design but shown torn open along the perforated edge, slightly curled and rough torn paper texture at the tear line, soft shadow under the paper, same cream and gold palette with holly leaf corner illustration, isolated on white background, no text.
```

---

## 4. 캡슐 뽑기 전용

| 파일 | 용도 | 사이즈 | 투명 |
|---|---|---|---|
| `assets/kuji/capsule-closed.png` | 캡슐 (닫힘) | 400×400px | 예 |
| `assets/kuji/capsule-open.png` | 캡슐 (열림, 양쪽 벌어짐) | 500×400px | 예 |
| `assets/kuji/capsule-machine-body.png` | 뽑기 머신 본체 (돔+몸체 전체) | 700×900px | 예 |
| `assets/kuji/capsule-dome-small.png` | 돔 안에 쌓인 작은 캡슐 아이콘 (반복 배치용) | 100×100px | 예 |

**capsule-closed 프롬프트:**
```
A round Christmas ornament-style gacha capsule toy, two-tone glossy shell split in the middle (deep red top half, forest green bottom half), a thin gold ribbon seam where the halves meet, small holly berry accent on top, soft glossy highlight, painterly illustration style, isolated on pure white background, no text.
```

**capsule-open 프롬프트:**
```
The same Christmas ornament capsule toy split open into two halves with a gap between them, a warm golden glow and a few sparkle/snowflake particles floating out from the opening, same red and forest-green glossy color palette, painterly illustration style, isolated on pure white background, no text.
```

**capsule-machine-body 프롬프트:**
```
A charming Christmas-themed gacha capsule vending machine, a round glass dome on top filled with small red and green ornament-ball capsules, snow dusted on top of the dome, the machine body painted deep red with gold trim and a string of small warm fairy lights wrapped around it, a holly wreath decoration on the front, a gold turning handle on the side, painterly illustration style, front-facing view, isolated on white background, no text.
```

**capsule-dome-small 프롬프트:**
```
A tiny simplified icon version of a round Christmas ornament capsule (red or green glossy ball with a small gold ribbon), designed to be scattered/repeated many times inside a glass dome illustration, painterly illustration style, isolated on transparent background, no text.
```

---

## 5. 개봉 연출(리빌) 전용 — 등급별 연출 강도

연출 3단계(기본/중간/화려함) + 라스트원 전용으로 구분해서 각 1~2개씩만 있으면 코드로 재생 타이밍/반복/합성은 처리합니다.

| 파일 | 용도 | 사이즈 | 투명 |
|---|---|---|---|
| `assets/kuji/fx-basic-glow.png` | 기본 등급 — 은은한 흰빛 번짐 | 800×800px | 예 |
| `assets/kuji/fx-mid-sparkle-burst.png` | 중간 등급 — 반짝이 사방 확산 | 1000×1000px | 예 |
| `assets/kuji/fx-high-beam.png` | 화려함 등급 — 금빛/레드 대각선 빛줄기 + 별가루 폭발 | 1200×1200px | 예 |
| `assets/kuji/fx-lastone-starburst.png` | 라스트원 전용 — 가장 화려한 별 폭죽 + 금빛 광선 | 1400×1400px | 예 |

**fx-basic-glow 프롬프트:**
```
A soft, simple radial glow burst in warm white and pale gold, gentle soft-edged light with a few tiny sparkle dots scattered around the center, minimal and subtle, isolated on transparent background, centered composition, no text.
```

**fx-mid-sparkle-burst 프롬프트:**
```
A festive sparkle burst radiating outward from the center, mix of gold and silver star-shaped sparkles, small snowflakes, and soft light rays, moderate intensity, warm golden-white glow at the core fading outward, isolated on transparent background, centered composition, no text.
```

**fx-high-beam 프롬프트:**
```
A dramatic diagonal beam of light in red, gold and white crossing through the center, surrounded by a radiant burst of gold sparkles, snowflakes, and small light particles, a soft circular glow at the core, high energy and celebratory feeling, isolated on transparent background, centered composition, no text.
```

**fx-lastone-starburst 프롬프트:**
```
The most elaborate and dazzling light effect: a large glowing gold star at the center bursting outward with radiant light rays, swirling gold and red sparkle particles, small snowflakes and confetti-like ribbon pieces scattered throughout, warm golden-white intense glow, celebratory fireworks feeling, isolated on transparent background, centered composition, no text.
```

---

## 6. 우선순위 (먼저 만들어도 되는 순서)

1. `capsule-closed.png` / `capsule-open.png` — 캡슐 모드 핵심
2. `ticket-front.png` / `ticket-torn.png` — 지류 모드 핵심
3. `fx-high-beam.png` / `fx-lastone-starburst.png` — 개봉 연출 임팩트
4. `capsule-machine-body.png`
5. `badge-rank-small.png` / `badge-rank-large.png` / `badge-lastone.png`
6. `title-banner-xmas.png`
7. `bg-christmas-scene.jpg` / `snowflake-particle-set.png`
8. `fx-basic-glow.png` / `fx-mid-sparkle-burst.png`
9. `frame-modal-wreath.png` / `capsule-dome-small.png`

1~3번만 있어도 핵심 플로우(뽑고 → 열리는 연출 보기)는 바로 실제 느낌으로 테스트 가능해요.
