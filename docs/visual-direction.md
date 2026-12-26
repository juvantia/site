# juvantia.org visual direction

Internal design record for the public site. It captures the goal, how Neon Vitrum is applied here, the decisions taken with the product lead, what was tried and rejected, and what is still open. Last updated 2026-10-17, when the redesign was built on the branch `design/site-vitrum` and merged to `main` in one deploy.

`../../style/AI_GUIDE.md` (Neon Vitrum) is the shared language. This file records only what is particular to the site.

## 1. Goal

- **UI and UX only.** The content was already right, so the redesign changes no words (the product lead, 2026-10-17). The only exception is legal: Economics' "APU dividend distribution" became "APU profit distribution", because "dividends" is a forbidden word. Strings are stored in natural case and CSS sets the capitals, so FAQ questions now read as sentences.
- **The land is the background.** RELIEF from `auth/src/components/vitrum`, taken as it is ("он идеален там"). It says Juvantia is a real place on the ground. The engineering grid, particles, glows and the full-screen photo background of the old site are gone.
- **Weight: as Auth.** Calm at rest, light where something is pressed. The Deck's hover on glass keys appears only under a mouse; CONTACT appears under a finger or pen.

## 2. Process

- Round 1 was an HTML prototype of the shell and Home: https://claude.ai/artifact/RopR9Lpd5BJgwKnQL8yW63 (versions 1–5, rounds 1 to 1e).
- The other pages were built directly in code. The lead said either way was fine, so they are reviewed on a local server.
- All work stayed on the branch `design/site-vitrum`, because `deploy.yml` runs on `main` only. The lead approved the whole site on 2026-10-17, and the branch merged to `main` in one deploy.

## 3. The language on the site

### World

- **Built once.** `MainLayout` holds the land canvas, the two light carriers, the grain and the broadcast raster, with `transition:persist="vt-world"`. The land is drawn once per window size and stays the same across pages (ClientRouter).
- **One plain.** It lies flat under the header's emblem; the emblem carries `data-plain`.
- **Motion.** The land drifts slower than the page.
- **Home's first screen** is the night scene, `public/images/hero-night.jpg` (a compressed `hero.png`). It fades into the land at its foot.

### Plates

- **Auth's plate, unchanged.** Smoked glass in the Civitas silhouette: radius 14, the title in a raised tab (step 9 px, ending 22 px after the title), the foot at 42 % of the width. A hairline frame (gain 0.55) draws in, with a rim glow at gain 1. Plates are never pressed.
- **Long titles.** A title keeps one line while its head has room. A title wider than the whole head wraps, balanced, and the tab follows it (measured with a Range).
- **One plate per row.** The lead does not want plates side by side. Short statements may stand side by side inside one plate, parted by hairlines.
- **Photos** fill a plate's right side and take its step and foot. On a phone they move under the head.
- **A plate whose sections are its whole content** (Robulus's two ways, R&D tracks) raises them as its own tabs. The open tab stands in the raised part. A change is SINK & RISE: the open tab sinks for 180 ms (ease-in), the chosen one rises for 280 ms (ease-out), and the panel fades in over 260 ms. Nothing inside a panel replays its own entrance. On a phone a tab may drop its tail.
- **Entrance.** Plates below the fold rise as they come into view, 120 ms apart. With reduced motion they are simply there.

### Keys

- **Every glass key is the Deck's `GlassButton`:** chamfered (facet 0.18 × height, between 12 and 20; radius 6), its rim glowing at rest (0.4), the raster at 0.045, and the sheen and spark under a mouse. Touch and pen get CONTACT instead.
- **Download keys** carry a platform's mark and two lines of words, as the old badges did (DOWNLOAD ON THE / APP STORE). A key with nothing to open yet (the Citizen stores) keeps its glass and loses its light: no glow, a faint rim, the words dimmed. A key that leaves the site shows a cyan ↗.
- **Small actions are flat keys:** a 1 px rim at white 0.12, radius 4, fill 0.03. These are the photo switch ‹ ›, the social marks and FAQ's # (copy link).

### Type

| Role | Face | On the site |
| --- | --- | --- |
| Wordmark | The SVG master | `public/images/wordmark.svg`, from `style/brand/juvantia-wordmark` (Cinzel 400's outlines, its kerning, 0.12em, two colours, a 0.15 px hairline). In the footer at clamp 22–31 px alone (without the round mark); Home's big JUVANTIA is the same file at the old letters' height. The site loads no Cinzel. |
| Main menu | Barlow 600 | 20 px / 0.1em in the header, the top dock and the phone dock (rule 8 of the guide). |
| Titles | Barlow 700 | Page title clamp 44–86 px (phone 38–56 px); section title 32–48 px; plate title 24 px (phone 20 px); a panel's title 30 px. |
| Values and readouts | Barlow 600 | Readout values 30 px with labels 12 px / 0.18em above them; the timeline's durations; the € sign. |
| Keys, labels, reading | Space Grotesk | Keys 14–15 px / 0.14em; small labels 11 px / 0.16–0.2em; sentences 15–17 px, natural case. FAQ and LEGAL in the footer stay Grotesk. |

### Colour

- **Neon is light only:** rims, glows, icons, live marks. Titles and values are white, and text uses the white tiers.
- **Cyan is the way:** links (never underlined), chevrons, ↗.
- **Green is life, and it is leave to act:** on the Domus timeline the installation and service windows are green, what is done on PROJECT STATUS is green.
- **Red only for alarm and for "not now".** The one place is OPERATIONS LIVE on the Domus timeline: nobody may come in and install a Domus then. It used to be green, which read as the time to install (the lead, 2026-12-13). The old yellow and red paths, the red Colosseum, the red passkey card and the red 404 are gone: a path is named by its words.

## 4. The shell

- **Header on the land:** the emblem (Home) on the left, the sections in the middle, DOWNLOADS (the Deck's access key) on the right.
  - On `/downloads` the key steps aside but keeps its room, so the sections stand where they stand on every page.
  - Going back up, the header returns as a floating dock at the top.
- **The mark glows under the pointer:** green close to it, cyan wide.
- **Below 900 px:**
  - The sections move to a floating dock at the bottom. Its first item is the emblem (Home), fixed behind a hairline.
  - The sections keep 20 px and scroll sideways; the edge where more waits fades, and the open section comes into view.
  - The header then shows only DOWNLOADS.
- **The footer is black.** The land sinks into the night.
  - Canonical wordmark alone (no round mark), and the social marks as flat keys (YouTube, Reddit `r/juvantia_org`, GitHub, Spotify, contact email; no X).
  - Tabularium and Forum as lines of words: an emblem-ink icon, the name, a cyan ↗ and the sentence.
  - The base row: © on the left, FAQ and LEGAL on the right.

## 5. Pages

| Page | First screen | What follows |
| --- | --- | --- |
| Home | Night scene, JUVANTIA, two paragraphs (bottom line shared with the video; under the video on phones), hero.mp4 video loop, the readout 8 HECTARES · 24/7 · 48V GRID · BIOMETRIC | PROJECT STATUS (one rail, four steps: DONE, IN PROGRESS, NEXT, THEN); PROVING GROUND FACILITY: four plates, one per row (LOCATION, 8 HECTARES, ONE DOCK FOR ALL, EARN IN EUROS); WAITLIST, the last plate |
| Robulus | Title, the sentence, the LS-03 itself turning on the land in 3D; pressed, it opens the viewer LOOK INSIDE | OWN YOUR ROBULUS: a plate whose tabs are BUY & DRIVE (the line-up: nine square bays, the last row fading away) and BUILD & SHIP (three steps beside the board, which lies on the glass without a frame) |
| Domus | Title, the sentence, VG DOMUS itself turning on the land in 3D with the rover at home; pressed, it opens the viewer LOOK INSIDE | WHAT IS A DOMUS? (three points); SECTOR REQUIREMENTS (photo); the installation timeline (one rail, five steps; upright below 900 px); DESIGN EXPECTATIONS (photo); ELECTRICAL CONNECTION: two photo plates, the twisted pair plugging into the board inside and the Juvantia dock |
| R&D | PROVING GROUND, the paragraph, TP.png | THE HARDWARE FOUNDATION (standalone horizontal schematic `hardware-foundation.svg` with tap-to-pan viewer, four points, readout); INDUSTRY & ACADEMIA: a plate whose tabs are the two tracks, four points in a row (rows below 1000 px, never 2 × 2), plus the free non-transferable Sector grant on Academia |
| Entertainment | Title and the sentence, no photo (the old page had none) | STONECRACY, then THE COLOSSEUM (swapped by the lead, 2026-12-25): a section title on the land and a photo plate each; Terra Nullius is the plate's note |
| Economics | Title, the paragraph, CITY ASSETS | TWO VALUE ENGINES (two plates, four points each); E-MONEY ONLY (€, Monerium, the wallet); PROGRAMMABLE SETTLEMENTS; ABSOLUTE ASSET PROTECTION (the fingerprint for the funds and the shield for the ground, in emblem ink, not red; Custodia's patrol on the right). The page is static HTML now (it was `client:only`). |
| FAQ | One plate whose tab carries FAQ | Questions as rows parted by hairlines (`details`), every answer in the HTML. `#id` opens its answer; the # beside each question copies its link (with a mouse it waits until the row is pointed at, focused or open). |
| Legal | LEGAL INFORMATION | Two plates in a narrow column (880 px); "Last updated" stands at the plate's head |
| Downloads | DOWNLOADS | JUVANTIA CITIZEN: three unlit keys and the QR placeholder (desktop only); JUVANTIA OPERATOR DECK: macOS, Windows and one Linux key (Linux opens AppImage and Arch/Omarchy as rows on floating glass beneath the key, following Forum's account menu); JUVANTIA CLI: the visible one-line install command (`curl -fsSL https://releases.juvantia.org/install.sh \| sh`) in a recessed glass field beside a glass Copy key, with `macOS · Linux · WSL` beneath. No installation paragraph beneath the keys (the product lead, 2026-10-22). |
| 404 | 404, SECTOR NOT FOUND, the sentence, RETURN TO BASE | — |

## 6. Decisions by round (the product lead, 2026-10-17)

- **Round 1.** The header lies on the land and comes back as a dock on the way up (option A, not a fixed bar). The land has one plain.
- **Round 1b:**
  - Home's first screen must show `hero.png` ("это 100%"), and the big JUVANTIA stays as it was.
  - The hero's three paragraphs use one small size; the hero video pane is 600 px (1.3× format on desktop).
  - DOWNLOADS is the Deck's AUTHENTICATE key, and so is every glass key on the site.
  - JUNCTUM NETWORK and ASSET PROTECTION never stand side by side.
- **Round 1c:**
  - The main menu is Barlow ("Nav конечно же Barlow"), recorded as rule 8 of the guide.
  - The emblem glows under the pointer.
  - The footer turns black and the gateways become lines of words.
  - The "Terrain & infrastructure" label is removed.
- **Round 1d:**
  - The phone dock never shrinks the sections ("пункты могут меняться… на разных языках"); they scroll.
  - The emblem is the dock's first item ("это тоже пункт").
  - Junctum has no figures.
- **Round 1e.** The phone hero is left-aligned ("слева классно").
- **The hero's words (2026-11-18).** Three paragraphs were too much to read: the economy paragraph went. On desktop JUVANTIA stands on the video's top line and the two paragraphs end on its bottom line; on phones they stand under the video.
- **Static files are cached for a year** (`nginx.conf`: `immutable` on images, icons and fonts; Cloudflare keeps them too). A changed file takes a new name or a version in its address: the mark is served as `/images/mark.svg?v=20261020` (the old `/images/logo.svg` kept the shield in caches), and the icons carry the same version. Never request a new file's address before its deploy finishes: Cloudflare keeps a 404 for four hours.
- **The mark and the wordmark (2026-10-20).** The J on the land (`style/brand/juvantia-mark`) replaces the shield in the header, the docks and the footer, and in the favicons and home-screen icons. The wordmark is one SVG everywhere, and the lead asked for one wordmark style, so Home's old 0.18em JUVANTIA with its grey middle went; the hero keeps its stronger glow over the photo. The footer is the horizontal lockup: the word's capitals as tall as the mark's J, on its line.
- **The mark on the land (2026-10-26).** The lead saw relief over relief: the mark's own contours, about eight times denser, on the page's land. Their rule: the mark is the J inside the land, so on the land only the second land goes and the J stands inside the bigger one. The header on every page but Home, the top dock and the phone dock show `public/images/mark-on-land.svg` (the J alone, exactly the whole mark's J: size, place and rows); the land still lies flat under it (`data-plain`). A larger J (820 of 1024) went live first (13e8816) and jumped when a page changed between Home and the others, so the lead took the same-size J. Home's header stands on the night photo, with no land, so it keeps the whole mark, as does the black footer. A night disc and a ring around the J were shown (board https://claude.ai/artifact/YFg6nwtkzCUbHaoGFmmEBu) and declined: no new elements.
- **The service signs (2026-10-26).** The tab's J in its black disc read weakly, the services' favicons were flat Cinzel initials, and the footer gateways showed stock Lucide icons (library, messages). The lead chose one family (`style/brand/service-signs`, board https://claude.ai/artifact/DshCoS5tiQRxo7aha2E5Sn, variant IV): each service's initial alone, in the wordmark's two colours, through the mark's raster, sized by the eye (the whole letters one height, the J 4% more; at one cap height Cinzel's J with its tail looked a quarter bigger). The tab shows the J sign (`favicon.ico`, `favicon-16x16.png`, `favicon-32x32.png`, `?v=20261026`); the home-screen icons keep the whole mark. The gateways show Tabularium's T and the forum's F (`public/images/sign-tabularium.svg`, `sign-forum.svg`, solid at 20 px): a link to a service shows the service's own sign. A night disc around the letter and the mark's land inside it were shown and not taken.
- **Code.** The lead's instruction: "сделай просто все остальные страницы по этому же принципу". The remaining pages follow the patterns above.
- **Review of all pages** ("Уау! Просто топ"). The lead approved the site as built, with the choices put to them for review: FAQ as one plate, the engines as four points, the unlit Citizen keys, the menu's kept room on `/downloads`, the quieter Domus notes, the left-aligned 404. One change: Reddit moved to the new subreddit r/juvantia_org, so the note about the banned r/juvantia is gone.
- **Robulus: two ways instead of three (2026-12-12, in review).** The lead dropped MEDIUM PATH (the Mercatus order) and the car-configurator content of BUY IN PARK (chassis, body shell, hardware suite).
  - BUY & DRIVE: you buy from home, in the app, a rover that already stands in the park. Independent teams and professional makers build and sell them. The line-up is four rovers marked PROTOTYPE, two IN DEVELOPMENT and a last row that fades into the plate, so the choice reads as endless. They are examples, not a catalogue: no names (tried, and the lead found they made the examples concrete), makers or prices, and the text says they are prototypes.
  - BUILD & SHIP: any rover for any lawful purpose, to Tabularium's specifications, on the Juvantia PCB (no longer "or your own board"), shipped to the park.
  - The pictures are WebP copies; `PCB.png` and `ROBULUS.png` stay as their sources.
- **Home: status and waitlist instead of Wi-Fi and Junctum (2026-12-12, in review).** The lead cut WI-FI TELEMETRY GRID and JUNCTUM NETWORK: they cost attention and give a first-time visitor nothing ("of course there is Wi-Fi"). Junctum is now one sentence at the Juvantia PCB step on Robulus.
  - PROJECT STATUS stands right under the first screen, on the Domus timeline's rail: what is done is a filled green mark with the lit way ahead of it, what is being built an open green ring, what is ahead a dim ring. No dates. It says plainly that the park described below is the goal.
  - The steps in the lead's words (2026-12-13): DONE field-tested prototypes, with a link to the live page (it said NOW, which read the same as IN PROGRESS); IN PROGRESS partners and institutional grant funders; NEXT Old Town; THEN the whole territory and private 5G. Since 2026-12-25 NEXT links to presentation.juvantia.org, and its text keeps only the size and the place: the rovers and Domuses are told there.
  - WAITLIST closes the page: one sentence, one field, one glass key. Only an email is asked; no tick box (the form has one purpose, so sending it is the consent), no captcha (it would bring cookies and a third party), a confirmation letter (double opt-in). The block, the link to it and its part of the privacy policy show only when the build has `PUBLIC_WAITLIST_URL` (always on a local server).
  - The place is **Northern Greece** (the lead, 2026-12-12; "Southern Europe" before). In 8 HECTARES the third value is WI-FI COVERAGE 100% instead of DOMUSES 800+: one value is all Wi-Fi deserves.
  - Round of 2026-12-13: PAVED ROADS 8 KM instead of RUBBER ROADS 32 KM (the surface is open, plastic is possible); 8 HECTARES opens with the night scene; LOCATION no longer promises "frost-free" and FROST RISK ZERO, untrue for Northern Greece: WINTERS SHORT, an occasional frost is not critical. Do not write that it never snows.
  - Words (2026-12-13): no "yield" for money, on any page: say revenue or earnings. Gas is sponsored by the Juvantia Operator, not the Foundation. The waitlist promises the major updates from JUVANTIA, big events only, not a first drive: some people come to put up a Domus and earn there. The block, the letters and the Privacy Policy state the same purpose; change them together.
  - EARN IN EUROS (2026-12-13), after ONE DOCK FOR ALL: build and sell, rent out, take jobs, in the lead's words; the readout answers one question in three steps: PAID IN EUR, PAID BY SMART CONTRACT, PAID OUT TO YOUR BANK. Never "0% commission" here: the contracts take a tax to the Aerarium. The photo's place stands empty until the lead gives the picture. The line between words and photo stands at one place in every plate of a page (Home, Domus, Entertainment): no `--media` of a plate's own where a page has several.
  - UNIFIED NETWORK became **ONE DOCK FOR ALL**: not a grid but the promise that every charger is the same Juvantia dock and every rover is built to fit it. Its readout: JUVANTIA DOCK 4-PIN MAGNETIC, VOLTAGE 12.6V DC, FITS EVERY ROVER. NIGHT LIGHTING 160+ went with the grid.
  - ASSET PROTECTION left Home for Economics, where ABSOLUTE ASSET PROTECTION already stood: one plate now, with the physical perimeter and Custodia in it. The Custodia clip is a How To Mechatronics video: its credit and link stay with it (the link was lost once, in April 2026).
  - The letter's links open `/waitlist` (`#confirm=` or `#leave=`), a **moment** taken from Juvantia Auth's ACCESS GRANTED at the lead's word: the JUVANTIA wordmark, one plate a little above the centre, "Juvantia Proving Ground" at the foot; no menu, docks or keys. WAITLIST waits with CONFIRMING or UNSUBSCRIBING and the white beam on its rim, the beam closes its circle, the rim flashes green, the word becomes CONFIRMED or UNSUBSCRIBED. Success is the word alone. EXPIRED and FAILED flash red and say in a sentence what to do. A first version, the 404 page's form with a title and a sentence, was rejected. On a local server `/waitlist?show=confirm|leave|unknown|failed` plays each answer.
  - The letter itself is dark, loads nothing from outside, and is written in `auth/src/lib/waitlist/letter.ts`.
  - The fonts are served by us (`public/fonts`, `fonts.css`): Google Fonts handed every visitor's address to Google.
- **Domus: the new electrical standard (2026-12-12, in review).** The 12 V Superseal plug and the choice of chargers are gone.
  - External: one twisted-pair cable brings 48 V and the network (Ethernet PoE). It goes through the wall and plugs straight into the Juvantia Domus board inside. A socket on the facade was drawn first and rejected: the board could not be mounted that way.
  - Voltages, everywhere on the site: the grid and what enters a house are 48 V; what charges a rover is 12.6 V. Never a plain "12V".
  - Internal: every Domus has the Juvantia dock at one set height. The page gives no number; it belongs to Tabularium.
  - Both pictures are renders in one light: the dock from its CAD (dock v2); the board is a stand-in made from the Robulus P4 board with an RJ45, until the Domus board is drawn. The connector recess (`is-product`) left with the old photos.
- **R&D: hardware foundation and academic land grant (2026-12-13).**
  - THE HARDWARE FOUNDATION now opens with one self-contained horizontal schematic (`/images/hardware-foundation.svg`, Barlow and Space Grotesk embedded; no corner HUD ticks), shown on desktop and phone alike; tapping opens a horizontal pan/swipe `<dialog>` dismissed on the scrim or Esc (no close button).
  - The diagram shows the Ethernet-fed Juvantia dock bridging four magnetic pins (two 12.6V CC/CV power lines, two USB internet data lines) into the always-online ESP32 park MCU (vehicle control, identity, telemetry, safety, watchdog; ESP32-P4 standard board for MCU video, or any ESP32 with USB passthrough when video runs on Linux), then gated DC and USB passthrough to an optional ROS 2 / Jetson / Raspberry Pi stack inside the ≤ ~6 kg rover envelope; four ruled points and a four-item readout stand beneath it.
  - ACADEMIA & RESEARCH carries a hairline-separated grant statement: JUVANTIA grants Sectors (the park's most valuable market asset) free of charge to universities and research labs; granted sectors cannot be sold, only returned to JUVANTIA.
- **Robulus: the rover itself instead of a picture (2026-12-25, in review).** The lead found the blueprint primitive: a visitor must see at once what a Robulus is, how it is built and what it can do.
  - On the page the LS-03 Vanguard (R14, on the chassis drawn for 3dpark) stands on the land without a pane or a frame, turns once in 46 s and is one button with the flat label LOOK INSIDE. A still of the same first frame stands there until the model comes.
  - Pressed, the page steps aside and leaves its land, and the rover comes forward from the place it stood. Seven parts, each with a name and a sentence or two: CAMERA, HEADLIGHTS, LIGHTS, DOCK NOSE, PHALERA, TRACKS, INSIDE. They are marks on the body and tabs lit from below at the foot. The part answers: the headlights light up, the tracks run, the lid rises over the Juvantia PCB. Out by the flat key ‹, Esc or the system's back (`#look` in the address).
  - CAMERA plays the lead's YouTube film of a drive (DIofkfo2aco). Nothing is asked of YouTube before that press; the player is the one without cookies.
  - It promises only driving: "A basic Robulus does one thing: you drive it and see what it sees." No arms, cargo or autonomy, no sizes, no model name in the words.
  - LIGHTS is the lead's idea: JUVANTIA drives at night too, light is everywhere in it and the dark is no reason to stop. The scene and the land go dark, then the rover's own lights come up one after another: the beacon, the tube on the bonnet, the diodes behind the right grille, the tail lamps, the headlights. The eye goes along the right side from the nose to the tail and back. The beacon and the grille are addressable, so their colours run: green, cyan, violet and back, no full rainbow. They light the body and the ground; the marks are hidden meanwhile.
  - DOCK NOSE shows the other half on the left, so one sees why the nose is a wedge: the lead's dock v2, cut open at the height of the contacts, its upper half left out. The nose comes in 9 mm off the middle, the funnel gives way on its springs, the contacts meet, the rover backs out, over and over. A whole dock was tried first: its housing hid the funnel, and the lamp hid the nose.
  - The phalera is JUVANTIA's, the lead's choice. As Fabrica prints it, it is a flat plate of 6 mm (4 mm of black and 2 mm of the picture); the socket of the cowl is 4 mm deep, so 2 mm stand out.
  - INSIDE: nine 18650 cells stand in the bay of the platform (78 × 65 mm), three in series by three, with two wires to the board. The place of the board in the hull, the arrangement of the cells and the wires are ours, not the drawing's.
- **Domus: the house itself instead of a picture (2026-12-25, in review).** The lead asked for the same as on Robulus: a visitor must see at once what a Domus is, how it is built and what it does. The model is the lead's VG DOMUS v3 (14 SARAH CONNOR); window, viewer and behaviour are those of the Robulus page.
  - Seven parts: ENTRANCE, DOCK, POWER, WINDOW, LIGHTS, ADDRESS, BUILD. ENTRANCE: the LS-03 drives out and comes home, and the light round the opening goes from green (at home) to cyan (out). DOCK: the shell goes away grain by grain, the rover meets the dock again and again. POWER: the cover of the tower comes off the Juvantia Domus board. BUILD: the house flies apart and goes together in the order of the drawing's README.
  - LIGHTS follows the rover's: the studio goes dark, then the room, the status light, the lines, the address and the rover come up one after another. The address is lit green from its foot (the lead, 2026-12-25: not white): the edges and the engraving glow, the engraving a little lighter. The drawing of the house still says white for that strip.
  - The film is white with black frames, the rover's livery, and not the black carbon of the drawing's renders: a black house would be lost on the dark land. The colours are `looks.film` and `looks.frame` in `house.ts`.
  - The Domus board is not drawn yet: `board.ts` follows its plan (one jack for 48 V and the network, four chargers), as in 3dpark. The lead's corrections of 2026-12-25: a plain Bluetooth module and no C6, four wires to the dock (power and data), and wires to the lights. Those go in threes from five plugs (TOWER, ENTRANCE, ROOM, WINDOW, ADDRESS) through the holes that the drawing of the house has for them. The board carries no promise in the words beyond "charges the rover and runs the lights". When the real board exists, it replaces this one.
  - The words say "the house of your Robulus", never a door, a gate or a person inside; no sizes and no height of the dock.

## 7. Tried and rejected — do not reintroduce

- Tabularium and Forum as glass keys ("большие и несуразные").
- Shrinking the phone dock's words to fit the width.
- The main menu in Space Grotesk.
- A fixed header bar (option B).
- Junctum figures (proximity window, beacon payload, scan capacity).
- A canonical wordmark alone as the hero. The lead brought back the night scene (the old 0.18em JUVANTIA later gave way to the SVG master, 2026-10-20).
- Plates side by side.
- A centred phone hero.
- A thin accent line under the hero's JUVANTIA was left out on purpose: the Deck rejected a partial accent under a title. Offer it back only if the lead misses it.
- The Design-canvas artifact type for the prototype. An empty canvas exists (https://claude.ai/artifact/PHrW4WwJtC5YWNViFTZqwh); delete it only if the lead asks.

## 8. Performance

- **Live backdrop blur.** Plates use a live `backdrop-filter` over the fixed land.
- **Headless measurement (2026-10-17).** Headless Chromium has no GPU, so it composites in software.
  - At 1366 px every page scrolls at about 23 fps, Home included. The figure is the same with and without a ×4 CPU slowdown, so the limit is software compositing, not the page's scripts.
  - At 390 px with a ×4 CPU slowdown, Domus scrolls at 56 fps, Economics at 57 and Robulus at 60.
- **The rover of the Robulus page (2026-12-25)**, in Windows' Chrome on a Radeon 780M, 1708 × 969 at 150 %: 60 fps on the page and at every part of the viewer, with a hitch of about 0.1 s as it opens and closes. three.js and the model are 280 KB, asked for when the picture is on the screen and the page has run evenly for a quarter of a second; the board is 300 KB more, only for INSIDE, and the dock comes only for DOCK NOSE. The point lights of the night exist only in LIGHTS; their programs are prepared when the viewer has opened. What made it light: the studio's reflections are worked out offline (`air.json`), the materials compile aside (`compileAsync`), and a WebGL context is not requested while the browser is still drawing the page, because the request waits for all of it. A card that cannot keep up gets fewer pixels. Hiding the page behind the open viewer (`visibility`) was tried: drawing its glass anew on the way out took 0.3–0.8 s, so it stays drawn. With reduced motion or data saving the model comes only when the viewer opens; without WebGL the still stays and is no button.
- **Next.** Check on real hardware. If the desktop drops, use the Deck's approach: a frosted copy of the world instead of a live blur.

- **The house of the Domus page (2026-12-25)**, same card and window: 60 fps on the page and at every part, the same hitch of 0.1–0.25 s as it opens and closes. Its light is not computed in the browser: `house.mjs` works out where the sky, the warm lamps, the status light and the lines fall, with five bounces, and stores them as one grey picture of 50 KB; the page only mixes them. The board is asked for only by POWER and BUILD.

## 9. File map

- `src/layouts/MainLayout.astro`: meta, fonts, the world, the shell.
- `src/components/site/`: header, top dock, phone dock, footer, the menu's sections (`nav.ts`).
- `src/components/vitrum/`: Plate, TabsPlate and TabPanel, DeckKey, Readout, PhotoPane, ImageSwitch, PageHead, SectionHead, Icon.
- `src/scripts/site.ts`: the lifecycle (mount on `astro:page-load`, let go on `astro:before-swap`).
- `src/scripts/vitrum/`: relief and world, plate geometry and edges, SINK & RISE, keys and CONTACT, docks, photos, entrances, FAQ.
- `src/scripts/look/`: the viewer both pages share: `view.ts` (the window, the viewer, the history), `stage.ts` (camera, light, hand), `subject.ts` (what a page's thing has to bring), `parts.ts`, `paint.ts`, `spring.ts`, `unpack.ts`. Markup: `src/components/site/LookView.astro`; the words of each thing: `RobulusView.astro`, `DomusView.astro`; styles: `src/styles/pages/look-view.css`.
- `src/scripts/robulus/`: the rover: `subject.ts`, `rover.ts`, `tracks.ts`, `poses.ts` (where one stands at each part), `night.ts` (LIGHTS), `dock.ts`, `battery.ts`, `model/`.
- `src/scripts/domus/`: the house: `subject.ts`, `house.ts` (the drawing and its light), `build.ts` (the assembly), `board.ts` (POWER), `poses.ts`, `model/`.
- `scripts/look/`, `scripts/robulus/`, `scripts/domus/`: offline, results are in the repository. `air.mjs` (the reflections) and `still.mjs` (the first picture) serve both; `body.mjs` and `board.mjs` make the rover; `parts.py` (the STEP files) and then `house.mjs` (the light) make the house. Each file's head says how to run it.
- `src/styles/vitrum/`: the shared language.
- `src/styles/pages/`: what one page alone needs.

## 10. Open items

- **Real-device scroll check** (section 8).
- **The Citizen keys** stay unlit until the app has store links.
- **The QR on Downloads** is the old site's placeholder. It encodes nothing and was kept as content.
- **Entertainment as a game zone.** The guide's idea is that Terra Nullius may carry the Deck's weight. It is not designed yet.
