# Taman Life – Kehidupan Jiran Cilik | Neighbourhood & Family review

## Changes
- Original 3D neighbourhood, moving yellow bus, economic tiers and existing events retained.
- Start a new life at age 0, carried by Ibu; toddler in stroller; independent movement from age 4. The clock begins paused: press +1 Thn or select 1× / 2×. Newborn care activities are on Hari Ini.
- Cars, a marked taxi and two cycling children move on offset routes.
- Community > Keluarga includes spouse cards with per-spouse childbirth and divorce controls. Married households follow the husband's house. After divorce and remarriage, adult residents walk to their new entrances; child's other-parent identity is retained.
- Babies are carried by their mother, toddlers ride in strollers, children walk to appropriate neighbourhood destinations. Route planning detours around building footprints, and house doors swing open at entry/exit.
- Hospital (new), classroom, library and home interiors. Select the location, enter through the front door, use WASD or click the floor inside. Click a library book (or Baca Buku), school books/desks (or Belajar), or the hospital registration counter (or Rawatan). Keluar walks through the door before returning to the neighbourhood.
- Rejection now preserves the current life, including age, money and home; happiness/stress change and another match is possible. Community > Kenalan Online creates fictional, local-only adult contacts, with chat, dating and proposal. An online profile enters the physical neighbourhood only when the proposal is accepted.
- Current game has no change to main/live deployment.
- The public reference game's life-stage and deliberate progression inspired the design; no reference assets or code were copied.

## Run / test
Use the repository's existing Bun lockfile with Bun if available; alternatively npm install --legacy-peer-deps --no-audit --no-fund. Run npm run dev, npm run lint, and node --import tsx --test src/game/lifeSim.test.ts src/game/household.test.ts. Build with npm run build.
 
## Cloudflare
The version includes a static-assets Wrangler configuration for the existing Worker name `taman-life`. Review the branch and existing Worker settings/build configuration before merging or deploying. `dist` is the build output. No worker database, paid binding, external AI key or paid plan is needed for this game. If configuring Workers Builds, use the existing source branch and build command, and verify the Worker names match and the deployment target is correct. Do not overwrite production until review is approved. Use Cloudflare's preview deployment option rather than creating a new domain.

## V2.1 economy play-test update
- Ten part-time jobs show estimated net monthly and yearly pay, gross and annual running costs where relevant, stress and reasons for locked jobs. Work is available from 16/18 depending on the role; income pays once on the next year advance and is available during studies or adult life.
- A real simulated kapcai costs RM4,200 and requires age 18. A bicycle, electric scooter or family car doesn't qualify for food delivery. Motor ownership survives switching transport. Rider net RM650/month, RM7,800/year after RM1,800 annual running costs.
- B40 starts with no motor or tuition support but can start with no-vehicle jobs, study, earn and buy a motor; merit-based B40 scholarship covers up to 100% of tuition. Family tuition support: M40 40%, T20/T1 100%. T20 and T1 receive a motorcycle and a cash gift at age 18 plus tutoring/allowance advantages. Unfunded college tuition is tracked as education debt rather than disappearing.
- All pay, fees, help and income are fictional game values.

## V2.2 community and relationship play-test update
- 26 starting residents, including 12 peers who grow from children into working adults. More adult neighbours move in every four years when the eligible local pool is small (bounded physical population for performance). The resident directory no longer silently hides everyone after the first ten; search by name and filter eligible singles.
- Fictional online matchmaking generates unique names and ages from renewable combinations. It no longer stops at eight candidates; adults can keep meeting new people. Profiles include jobs, household tier and distinct personalities; they remain virtual until marriage.
- Rejection and amicable breakup leave your life intact and allow new matches. Exes get a recovery cooldown; no restart warning. A spouse has independent trust, affection and personality; cheating is rare rather than a flat 9% annual event, with early-marriage protection and a cooldown. Player temptation events are rarer too. Spend quality time to improve trust and affection; every five years couples can celebrate with a free home-packed picnic or an affordable dinner.
- No real dating service, online account, external API, or paid resource is used. The existing 3D neighbourhood stays intact. Main/live deployment remains untouched.

## V2.3 illustrated matchmaking and flyover
- Exactly 100 curated fictional profiles per gender, opposite-sex catalogue shown based on player gender. Browse them at age 18+, eight per page, search name/job/personality, choose a portrait to get to know someone. Proposal opens at 26. Unselected profiles are data only and selected profiles are virtual contacts until marriage; no 200-person 3D crowd.
- After divorce the Cari Jodoh catalogue opens automatically, with fresh profiles available. Spouse portrait stays in the family panel. Childless online exes return to the virtual list; active co-parents remain in the neighbourhood for existing children. Prior match history and cooldown remain; random contact option remains for replayability.
- Pre-choice crime/drama spoilers (jail/death warnings) are removed, but actual arrest, trial and story consequences still happen. Existing monetary requirements remain visible.
- A lightweight passenger airplane crosses the upper outdoor view for ten seconds roughly every 38 seconds; it is not shown indoors or when paused. Existing bus, taxis and bikes remain.

## V2.4 family life and Taman Harmoni
- Residents, parents, spouses and grown children age. At 70+ their old-age passing becomes more likely; very elderly residents cannot survive indefinitely. Rare fictional accident/illness events also affect adults. Deceased residents leave the active 3D world; relationships and memorials remain. Widowed or divorced players can remarry as Duda/Janda.
- Try for a baby once per game year: pregnancy isn't guaranteed, lasts until the next year, and has a two-year recovery gap between pregnancies. Seven children maximum over a life, including those who move out or are adopted. Fictional, non-clinical chance outcomes include healthy delivery, miscarriage, mother-only and mother-and-baby loss; a female player may pass away in childbirth. Loss is described respectfully, without graphic visuals. A surviving caregiver cares for an infant.
- Infant adoption in-game is a confirmed choice, recorded permanently rather than deleting the child. At 21+, help grown children choose an adult partner; they leave the household while staying in the family record. Birth limits continue to apply.
- New Malaysian everyday stories and the Cerita Taman activity: Oyen's fish, kenduri, lost slippers, mamak, neighbourhood group-chat, family antics and more. Original funny choice events, no copied code or assets.
- Residential zone expanded to eight neighbouring lots plus the player's home; schools, hospital, library, shops, police and court are in the rear service district, with a separate road. A smaller surau, gerai, playground and farm remain near the residential area. Tanah Perkuburan Islam & Taman Kenangan at the eastern edge has memorial plots, including smaller infant markers; every loss has a lightweight instanced plot and a full record in the memorial register.
- Existing bus, taxis, bikes, flyover, 200-profile catalogue, interior interactions, free-hosting build and previous economy remain. Main/live deployment untouched.

## V2.4.1 cosy sound polish
- All procedural effects use short rounded low-register toy chimes, gentle envelope attacks/fades, a quiet master bus and low-pass filtering. No sharp high sparkle overtones, no repeated loud notes; rapid UI/chat clicks and footsteps are rate-limited. The mute toggle fades already scheduled effects as well.
- Nasi lemak stall description and interaction card are neutral, without revealing the B40-specific family story mechanic. A player can still discover a fictional mother's actual job through family interactions and life events.
- Previous gameplay unchanged; no live deployment.

## V2.5 school start, touch controls and whimsical sound design
- New player starts at age 7 (Tahun 1), walking independently, with school milestones and later teenage/adult stages unchanged. The player's future children still begin as newborns, then stroller, independent walking, adulthood and family progression.
- Touch-friendly game viewport with safe-area spacing, tap-to-walk, one-finger swipe orbit/tilt, two-finger pinch zoom, and clear 44px camera rotation, zoom and reset buttons on phone/tablet. Optional press-and-hold directional pad; touching a menu does not move the camera. Touch walking no longer opens every nearby interaction automatically. Desktop controls remain.
- Mobile menus and event dialogs are scrollable within the viewport, navigation wraps on narrow phones, and buttons have larger touch targets. Portrait and landscape are supported; desktop remains the same concept.
- Whimsical original wooden plucks, soft bell partials, gentle bubble pitch glides and a tiny room echo differentiate chatting, birthday, pet and money cues. Quiet master volume and rate-limiting remain. No external music/assets.
- Existing family, economy, matchmaking, cemetery and neighbourhood mechanics retained. Main/live unaffected.

## V2.5.1 childhood savings balance
- Family savings are granted once every two years while growing up: ages 9, 11, 13, 15 and 17. Each payment is B40 RM10,000; M40 RM25,000; T20 RM35,000; T1 RM50,000. Starting balances, age-18 gifts, existing smaller young-adult support, work pay, tuition and everything else stay unchanged. A living parent must be present.
- Boarding-school fast-track grants eligible skipped payments exactly once; there are no large childhood grants after adulthood. Each receipt is logged as a family savings contribution without revealing other brackets to the player.
- Fictional game amounts, not real household income. Main/live still unchanged.

## V2.6 cozy mobile refresh
- Original Taman Life title sticker, rose-and-sage palette, friendly welcome screen, large character selectors and clear start action. The neighbourhood retains its geometry and gameplay, with softer tropical grass, warm paving, sky and daylight.
- Phone and tablet play start with the world visible and six permanent, thumb-friendly navigation tabs. Tap a tab to open its scrollable sheet or tap it again to close; close using the arrow. Time controls remain accessible. Nearby interactions take priority over the open sheet rather than stacking competing panels. Travel cards use icons and larger bus targets.
- Readable mobile text, wrapping content, large camera controls and safe-area spacing; tap to walk, swipe orbit, pinch zoom and directional pad stay available. Touch devices cap renderer pixel ratio at 1.5 to reduce rendering load; no physical-device performance claim.
- The pause menu confirms restart or return to title, warning that the current life is not saved. No save/resume or cloud account added. Gameplay, family allowance values and schedules, bus, taxis, bikes, airplane, families, interiors, and sound effects are unchanged. Review build only; no production deployment.

## V2.6.1 popup typography and alignment
- Corrected the cramped layout that caused words to break into narrow columns: no blanket character-by-character wrapping or generic flex rules that force text into leftover space. Responsive cards keep portraits, names and body text together; action buttons wrap as whole controls.
- Family and spouse records, children, matchmaking, housing/transport, school/career, travel, proximity interactions, event headers, diary and ending statistics now use roomier rows and natural word wrapping. The mobile drawer is slightly taller when opened to make longer text easier to read.
- Existing simulation values, visuals, sound and gameplay remain unchanged. Layout audit uses fictional states, long names and large simulated balances. Review build only; no production deployment.

## V2.7 Cozy Cards
- Everyday activity cards now have individually colored illustrated icon stickers and raised tactile surfaces. Interaction, matchmaking and career cards have soft highlights, clear action indicators and more visual hierarchy; story decisions have a themed icon, numbered choices and a clear action chip.
- Sheets and card groups enter with short staggered motion; enabled cards respond to press and hover without delaying their normal actions. A single short ring-and-spark tap acknowledgement is visual only, not a promise that an action succeeded. Sensitive situations use a neutral ring; disabled buttons do not trigger feedback. Reduced-motion preferences suppress the spark effect and decorative motion.
- Existing V2.6.1 readable rows and mobile scrolling are retained. No additional media, sound, external assets, fees, gameplay rules or production deployment.

## V2.8 Life Story Deck
- Every life-story event uses the original choices in a swipeable card deck. Drag or swipe horizontally to browse, use previous/next arrows, or open the full list to compare several options. The active card animates into place, with a numbered sticker, progress dots and clear choice details. No option is committed by browsing.
- Select deliberately by tapping "Pilih kad ini" or swiping upward on that handle. Short, cancelled, diagonal and vertical browsing gestures cannot select choices. Confirmation animates once and invokes the original event resolver exactly once; normal phone scrolling remains possible. Keyboard arrows/Home/End and button controls are available, with reduced-motion support.
- All life-event effects, probabilities, wording and previous layout fixes remain. New text is only navigation and confirmation guidance. No new media, services, fees or live deployment.

## V2.9 Compact Phone HUD
- Phone portrait layout prioritizes the 3D neighbourhood, with a smaller status panel, 44px navigation buttons and a single compact time bar. Tap the active navigation tab or panel arrow to close; no duplicate open/close command. Tablet, landscape and desktop retain their existing layouts.
- Camera controls collapse into a compass button by default. Tap it to expand rotation, zoom, reset and walking-pad controls. Closing releases movement; tap-to-walk, swipe orbit and pinch zoom stay available.
- Hari Ini puts activity buttons first. Family, chapter, school and tuition information remain available in a compact expandable summary beneath them. The drawer is shorter and scrollable; interaction cards and prompts are more compact. Feedback notices automatically clear on phones after four seconds and repeat correctly when the same action issues another message.
- Preserves V2.8 swipeable life choices, original game mechanics, sound, world and data. Private review build only; no live deployment.

## V3.0 Pocket Panels
- Portrait phones use small animated shortcut grids instead of long scrolling dock panels. Hari Ini shows all six activities/info shortcuts at once; the active tab or the compact Tutup control closes the panel. Long destination and pet lists are paged; choosing a destination presents explicit Jalan/Bas actions.
- Nearby interaction menus use two-column paged action tiles with the original costs, hints, disabled states, and callbacks. The information button opens the original detailed cards if descriptions are needed. No accidental action when changing pages.
- Family, neighbourhood, matchmaking, diary, education and career details open in a separate focused view with a visible back button; resident, family, memorial and career lists are subdivided into smaller pages. Only exceptional long detailed content may scroll, not everyday shortcut panels. Matchmaking shows three profiles at a time on portrait phones.
- Cute sticker icons, staggered entrances, and press feedback remain responsive, with reduced-motion preferences honored. Original event swipe deck, 3D world, movement, life rules, and sounds retained. Tablet/desktop and landscape retain the familiar layout. Private review build only; no live deployment.

## V3.1 Friendly Conversations & Lively Taman
- Selecting an interaction card, tapping a visible character in the world, pressing E, or choosing a resident to walk toward now reserves that exact character. On arrival, the selected resident faces the player and stops walking; their normal route and timer are preserved. Other residents keep moving. Pets and farm animals also wait for interaction.
- A closer passing resident cannot replace an open interaction card. Talking, gifts and other actions no longer reset the nearby identity or dismiss the card after each action. Close the card, move away, select a different destination, enter a building, or start another life to release the character. A resident inside comes out via the real door rather than being teleported.
- Added eight interactive residents (34 initial local neighbours rather than 26): four additional school-age peers and four working-age residents. Some begin at outdoor routine destinations, children spread between school and park, and residents finishing a doorway exit actually continue toward their routine rather than immediately going back inside. Bounded community growth (48 ordinary local residents) and virtual online matchmaking remain.
- Original relationship rules, money, world layout, transit, swipe cards and Pocket Panels stay intact. Private review build only; no live deployment.
