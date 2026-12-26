# BlackLedger — Daily 7-Day Viral Reel Schedule (`darkdoc/`)

Grounded in `ig-viral` (`swipe.md`: 42 Shorts across 6 channels) + `ig-plan` rotation rules (never run the exact same sub-format two days in a row).

## Daily Content Rotation (7 Uploads / Week + Daily IG Stories & Engagement)

| Day | Time (IST) | Sub-Format | Hook Formula (`ig-reel/hooks.json`) | Angle & Audience Trigger | Repo Skills Used |
|---|---|---|---|---|---|
| **MON** | 7:30 PM | Wallet-Shock Scam / Law | Unclassified `₹ -> Penalty` (`@LabourLawAdvisor` `3.9x/2.0x`) | Asymmetric rupee fines, hidden billing traps, consumer law loopholes | `ig-viral`, `ig-reel`, `ig-human`, `ig-caption` |
| **TUE** | 7:30 PM | Market / IPO Data Proof | `#3 Nobody Tells You` (`76.6 STRONG`, `@Zero1byZerodha` `4.5x`) | Verified SEBI/RBI/NSE data busting retail FOMO (`ep01-sebi-ipo-reality`) | `ig-reel`, `shot-director`, `still-to-film`, `ig-caption` |
| **WED** | 7:30 PM | In-Scene Corporate Collapse | Unclassified `In-Scene Drop` (`@MagnatesMedia` `4.3x`) | Second-person drop into a verified corporate downfall & audit trail | `shot-director`, `still-to-film`, `image-generator`, `rea-video` |
| **THU** | 7:00 PM | Hidden Mechanism + Carousel Companion | `#9 The Steal` / `ig-carousel` (`1080×1350`) + Reel cut | Bank/credit card/broker fee clauses viewers screenshot & save (`DM: FEES`) | `ig-carousel`, `ig-repurpose`, `ig-dm`, `ig-caption` |
| **FRI** | 7:30 PM | Contrarian Wealth Opinion | `#2 Negative Command` (`78.7 STRONG`) | Idle bank cash inflation decay, EMI traps, lifestyle creep | `ig-reel`, `ig-human`, `ig-comment`, `ig-story` |
| **SAT** | 6:30 PM | Founder / Billionaire Forensic Story | `#16 Verbatim Question` / `#25 Result` (`@MagnatesMedia` `2.3x`) | Real balance-sheet moves, asset loops, tax/equity structure facts | `ig-reel`, `watch`, `rea-video`, `shot-director` |
| **SUN** | 6:00 PM | Macro → Wallet Chain Reaction | Cause→Effect (`@Zero1byZerodha` `2.0x`) | US Fed / Crude Oil / Rupee / FII moves decoded to Indian monthly budgets | `ig-reel`, `ig-audit`, `ig-plan`, `ig-story` |

## Daily 20-Min Pre-Post Engagement Routine (`ig-comment`)
Comment thoughtfully before uploading each Reel (1–3 sentences, numbered datum or sharp extension, never `"Great post"`, never pitch):
- **5 Reach:** `@aevytv`, `@zero1byzerodha`, `@labourlawadvisor`, `@thinkschool`, `@financewithsharan`
- **3 Peers:** `@finshots`, `@pranjalkamra`, `@namaskarprasad`
- **2 Ecosystem Sponsors:** `@dhan.hq`, `@indmoney`

## Per-Video Output Folder Standard
Every episode exports a clean self-contained bundle under `output/darkdoc/<slug>/`:
- `video.mp4` (`1080×1920`, `30fps` H.264 + AAC `-15 LUFS`)
- `cover.png` (`1080×1920` `4:5`-crop-safe dark poster)
- `caption.txt` (humanized & linted via `caption.py` + `detect.py`)
- `youtube.txt` (YouTube Shorts SEO Title `<= 100 chars` + full Description + hashtags)
- `script_and_beats.md` (scored hook, verified sources, Hinglish VO, shot sheet)
- `engagement_kit.md` (first comment, 4-frame `ig-story` poll/question tie-in, keyword `ig-dm`)
- `metadata.json` (`slug`, `duration`, `formula`, `hookScore`, `sources`, `lufs`)
