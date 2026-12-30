# Decisions — tv/home-screen

Who decided what, and why. Acacia's choices are marked as hers; the rest are conventions Claude applied.

## Acacia's choices (2026-12-17)

- Apps-only mode is better than stock but not enough: the background still scrolls the streaming services' shows. She wants a full replacement, and is curious what Claude can do on the device.
- Developer options, USB debugging, and Wireless debugging are on. ADB may stay on permanently.
- ~~Working pace: step by step, since this changes a device the household shares. Claude may take a couple of steps at a time when it has laid them out and they seem good, and slows down at design-critical steps.~~ **Lifted 2026-12-19** (Acacia: "Lift the step by step restriction on windowsill, I trust that project by now"). Windowsill now works like `remote/`: build as much as makes sense, and pause for questions and input. Logging every TV change in ADB-LOG.md with its undo stays.
- Google Assistant and voice search aren't used. Nothing needs to keep them working.
- Casting from phones (e.g. YouTube) is used occasionally and must keep working.
- Settings should stay reachable from the TV's home screen. The only remotes are phone apps, so the kid can't wander in anyway.
- Removed unused apps and the text-to-speech voices to free storage: Sling, YouTube TV, Netflix, Fox One, Twitch, Instagram, Paramount+, ESPN, Apple TV, Fox Sports, Fubo, Crackle. The sports services were only for the MLB postseason, and reinstalling and signing in again later is fine. Kept: MLB, Disney+, Crunchyroll, Prime Video, Dropout, discovery+, Hulu, PBS Kids, Kanopy, Peacock, plus Plex, HBO Max, YouTube, Spotify. (Storage went from 404 MB free to 1.5 GB.)
- Mockups are viewed on her computer, at `https://hub.example.ts.net/mockups/`: a folder in the hub's `www/` with an index page. Any project can use it, and Claude may add to it whenever useful.
- Tubi removed too (2026-12-17).

### First-pass design (2026-12-17)

- Main row: the four regulars, **Plex, HBO Max, YouTube, Spotify**. Every other app goes under a **More** tile showing tiny app icons, which opens those apps as their own screen, like an app folder on a phone.
- Also on the page: **clock and date**, **weather**, **today on the family calendar** (blank until `cal` exists), and **one item from `town`**.
- **No "recently playing."**
- **Daughter selector**, not built in the first pass but designed in from the start: a button that opens a screen with Daughter's current rotation, as pictures in one row along the bottom so she can point at one. Each has the name she uses in big text. Acacia edits the rotation by asking Claude. Current rotation: Kiki's Delivery Service (KIKI), Spirited Away (CHIHIRO), Howl's Moving Castle (HOWL), My Neighbor Totoro (TOTORO). Sometimes also Blue's Clues (BLUE'S CLUES) and Mister Rogers' Neighborhood (ROGERS): all six if six fit comfortably.
- Where Daughter's shows play: Blue's Clues and Mister Rogers on **Plex**. The Ghibli films on **HBO Max**; if deep links don't work there, they can go onto Plex instead.
- The Daughter button gets **its own spot** on the main page, not a tile in the app row.
- Katie's references are in `home-screen/references/` (found by searching "stream overlay"): a cozy, cutesy, digital-but-nature look. Katie wants it to **change with the seasons**, and she loves holidays, Christmas most of all. Acacia would like it to **follow the weather outside**.

### Art direction (2026-12-17)

- **Pixel art, drawn in code by Claude.** Simple assets are fine. If Katie dislikes one, she may draw her own replacement, so keep drawn assets swappable.
- The home screen is a **windowsill**: a window onto the real weather and time of day, seasonal objects on the sill, holiday decorations on top, and the clock, weather, calendar, town, and app tiles as cozy overlay panels.
- **Idle mode doubles as the screensaver:** after a while the panels fade, leaving just the window. Acacia loves this.
- The Ghibli references were about the vibe. ~~No Ghibli characters get drawn.~~ **Corrected 2026-12-18:** that second sentence was Claude's call, not Acacia's. She doesn't mind Claude drawing Ghibli characters, working from a reference the household provides (see "Totoro in the rain" below).
- Next: a visual mockup on the hub's mockups page. Code for the TV comes after she has seen it.

### Mockup 1 feedback (2026-12-17)

Acacia and Katie both love it. Kept as is: the simple drawn app logos, the scene outside matching the real weather, today and tomorrow in the weather panel, and the Daughter screen ("I LOVE the daughter screen").

Changes Acacia asked for, all built in mockup 2:
- No minimize/maximize/close on the panels, since they don't do anything.
- **Plain white linen curtains**, like the household's real ones.
- **The four panels live in the four window panes**, as if etched into frosted glass. At screensaver time **the frost clears**, leaving just the outside.
- The apps and the Daughter screen should feel more **physically part of the room**. Claude's take: apps as wooden-framed pictures hung on nails (the plain tiles stay as a toggle), Daughter's greeting written in frost, and the poster string tied to hooks on the window frame. Awaiting her reaction.
- Wall color: open. Mockup 2 has sage, cream, blue, clay and plum to compare; Claude leans sage.

### Mockup 2 feedback (2026-12-17)

- **Wall: clay.**
- **Apps: hung frames** ("super cute").
- The frost patches looked busy. Wanted: somewhere between mockup 1's paper panels and the frost. **Plain white, slightly see-through panels with clearly defined edges**, still clearly panels but more part of the window. They still clear away for the screensaver.
- **Layout flipped:** the calendar ("today") and "in town" go in the smaller top panes; the clock goes bottom left and the weather bottom right. The four are **grouped around the point where the panes meet**, not anchored to each pane's outer top corner, where they ran into the window.
- Acacia wants the visual design settled first, before code; she finds it the harder part.

### Mockup 3 feedback (2026-12-17)

- Both love it. Katie misses patterned curtains: Claude added five patterns to compare (gingham, ticking stripe, sprig calico, sage plaid, mustard check), alongside plain linen. Awaiting their pick.
- The cloudy-weather icon got an outlined cloud (Claude's fix, with Acacia's OK).

### Visual design settled (2026-12-17)

- **Curtains: sage gingham** (Katie's pick; Acacia agrees).
- **No radiator, baseboard or floor**: they didn't add to the design.
- With that, Acacia called the visual design phase done. The final design is the mockup at `https://hub.example.ts.net/mockups/tv-home/` with its defaults: clay walls, gingham curtains, hung-frame apps, white glass panels grouped around the window's center (today and in town on top, clock and weather below), Daughter's screen with posters on a string, the More note, and idle = the panels clear off the glass.

### Build phase (2026-12-17)

- **No Gradle.** The launcher app is plain Java, built by a short `build.sh` that runs the SDK tools directly (`aapt2` → `javac` → `d8` → `apksigner`). This replaces "Kotlin + Gradle" from the first build plan; Acacia: simpler for everyone.
- Missing system tools get installed with pacman (Acacia runs it) rather than worked around.
- CPU pass on the scene before making it Home: approved (Acacia).
- **Clearing the glass on demand** (Acacia's idea: idle without the swinging frame, TV still on, e.g. between tasks). Her pick of Claude's options: **both** a **sage gingham dish towel** hung at the end of the dock row ("wipe the window") and **Back on the home view**. The 5-minute idle timer stays.
- **In town panel** (Acacia, 2026-12-17): one event a day from `town`, starting two to four weeks out, picked at random from picks and maybes weighted by score; no standing series ("that's for the calendar, which would be on the home screen beside it"); repeats across days are fine ("like a town bulletin"). The title, then one small line, "Mon Jan 11 · Valentine Public Library", was fine with her. With nothing in the window she suggested "something like 'nothing coming up in town'"; Claude used "nothing coming up", since it sits under the "in town" label. No file leaves the placeholder. The full rules live in town's DECISIONS.md.
- Long titles wrap to two lines and end in "…" (Claude); the pane is exactly full at that size.
- **Panel tweaks** (Acacia, after seeing it live): both top panes taller, starting "about halfway down the moon" (row 40, was 50; the moon sits at row 40), for breathing room. The label becomes "coming up in town..." "so that it is clear it's not _today_". With nothing in the window, the message is "not much." (replacing Claude's "nothing coming up").

## Conventions (Claude)

- Every command that changes the TV is logged in `ADB-LOG.md` with its undo, so nothing needs a factory reset to back out.
- `adb` is Google's platform-tools, unpacked in `~/.local/opt/platform-tools` and linked as `~/.local/bin/adb`. No root needed.
- Toolchain: JDK 17 from pacman (`jdk17-openjdk`). Android SDK in `~/.local/opt/android-sdk` (`platforms;android-34` to match the TV, `build-tools;35.0.1`, the newest non-RC version that's certain to work on JDK 17), managed by its own `sdkmanager`.
- App identity: package `com.alackles.windowsill`, label "Windowsill" (the design's name for the scene).
- The HOME intent filter is on a disabled `activity-alias`, enabled only in step 5: installing the app can't change what the Home button does.
- The page is served from the app's external files dir under `https://appassets.androidplatform.net/` (intercepted, never hits the network): WebView blocks ES modules and `fetch()` on `file://`, and pushing over ADB means page edits need no reinstall.
- Package visibility via `<queries>` for MAIN intents rather than `QUERY_ALL_PACKAGES`: it's all the launcher needs.
- The Home alias ships enabled from v3: Android 14 blocks `pm enable` from adb on manifest-disabled components, so the v1 safety latch couldn't be opened. The HOME role (not the manifest) decides what Home is.
- Screensaver: Acacia OK'd replacing Ambient with Windowsill's idle view alongside step 5; she's fine with it running warm ("mostly just in case we forget to turn the TV off"; the TV sleeps after 4 h anyway, `sleep_timeout` 14400000). Done.
- **Home via an accessibility service** (Acacia, 2026-12-17), not by disabling Google's apps. launcherx's HOME priority beats the role; disabling it hands Home to setupwraith, and disabling setupwraith risks system updates (it holds `SystemUpdateService`). Her terms: "if it's too annoying or bad we'll try the update-service option or explore other ideas."
- Near-boot only: the watcher opens Windowsill on start only within 5 min of boot, so app updates don't pop it over a show. deploy.sh brings it back after an install if Google's home is showing.

### New York Timeless tape (2026-12-17)

- Katie's feature request, built as its own project (`~/apps/nytl`, private `alackles/nytl`); its decisions live there. Here: a ticker tape across the wall under the sill, **only on the screensaver/idle**, coming out of a little ticker machine on a wall shelf at the lower right. Thin tape, a letter at a time (Acacia's picks from the mockup at `mockups/nytl-tape/`).
- Acacia: push the visuals to the TV with one of the demo dates; a fresh session builds the backend. Pinned to 12-26 (`config.json` `nytl.date`).
- Claude: the tape has no timer of its own; it moves on the scene's 12 fps frames (`scene.onFrame`), every second frame. Its own 6/s timer added ~17 points of a core (extra composited frames); sharing the scene's costs ~5.
- **Real data, 2026-12-17 (Acacia's go-ahead):** the demo date is gone and `nytl` pushes `nytl.json` twice a day (5 AM and 1 PM editions of today's news). The page rereads the file once a minute and restarts the tape only when today's headlines changed; a failed read mid-day keeps the running tape. `web/nytl.json` is gitignored here: `nytl` owns it and copies it in, so `deploy.sh` always carries the latest.

### A lake and a lighthouse (2026-12-17)

- **Katie's request:** a little lighthouse on a hill behind the treeline, with a Great Lake in the distance, on the left (balancing the moon and the ticker machine on the right). This adds to the settled design; the mockup at `mockups/tv-home/` stays as it was.
- Claude's drawing, approved by Acacia from a preview ("It is delightful"): the lake fills the left half of the distance with a flat horizon, and the far hills slope down into it. A lopsided headland, steep on the left with a point running out into the water, sits in the bottom-left pane. On it is a white tower with red bands, a gallery, a lantern and a red cap. The trees along that shore are shorter so the water shows. At night the lantern is lit and flashes every five seconds (about 30 pixels for half a second, riding the scene's frames).
- Settled (Acacia, 2026-12-18): the lake stays open water in winter (the freighter sails on it now), and the lighthouse stays as drawn, with no matching to a real one and no sweeping beam.

### Daughter's posters (2026-12-18)

- Katie supplied new posters for Howl's Moving Castle and My Neighbor Totoro (Acacia: "replace the existing ones with (crops of) these"). Claude cropped each to its artwork, without the title or credits, since a poster is about 216 px wide on the TV and the name card already says HOWL and TOTORO: Howl and Sophie in the feathers, and Mei with her umbrella beside Totoro at the bus stop (the crop starts below "Hayao Miyazaki", which clips the tips of Totoro's ears). Saved at 324×480, the frame's shape. The full-size originals are in `references/posters/` (gitignored, so on church only).
- Same day, Katie's images for **Kiki** and **Chihiro**, so all four Ghibli posters now match: art only, no titles. Kiki is cropped below the title, to Kiki and Jiji at the bakery counter. Chihiro's image was square, and a poster-shaped crop that kept No-Face also caught the red Japanese title, so Claude painted the title out with the flat black background (one solid color, so it leaves no trace). The originals are in `references/posters/`.

### Totoro in the rain (2026-12-18)

- **Katie's request**, from a pixel-art picture she found: Totoro (just him, not the whole picture) out the window **only when it's raining** (the live weather's rain, drizzle, showers and thunderstorms; not snow). Approved by Acacia from a preview.
- Claude's drawing: a hand-drawn 25×37 sprite (`TOTORO` in scene.js) following the picture. The picture itself was too dark and too large to shrink in (it's 128×128 pixel art, Totoro about 62×100). He holds his black umbrella, stands just right of the street lamp (which plays the picture's bus-stop sign), is drawn before the lamp so its light falls on him, and is tinted for the time of day. His eyes keep more of their brightness after dark.
- Rain only: no Totoro in snow or fog (Acacia, 2026-12-18), even though December rain is rare in Valentine.

### A freighter on the lake (2026-12-18)

- **Katie's request, verbatim:** "Once a day during the hours of 7am to 11pm I would like a freighter to go by on the lake." **Acacia's reading:** a Great Lakes freighter (perhaps modeled on the Edmund Fitzgerald), on a schedule rather than whenever the screen is on ("if we miss it we miss it"), on the screensaver only, taking about an hour to go by.
- **When:** Acacia suggested picking the time at the morning data pull. Claude used something simpler, which she approved: `ui.js` hashes today's date into a start time between 7:00 and 22:00 (so the crossing ends by 23:00) and a direction. The same date always gives the same answer, so reloads don't pick a new time. There's no file and no timer, and waking mid-crossing finds the ship partway across. A finalizer mixes the hash: plain FNV moved each day's time about 98 minutes earlier than the day before, a pattern you'd notice within a week.
- **The ship:** a generic laker, 34×8 (`SHIP` in scene.js): pilothouse at the bow, a long deck of hatches, the engine house and stack at the stern. Rust-red hull, white cabins, a red stack with a black top. Lit windows and running lights after dark, and a small wake. Its waterline is at row 129. It sails between the far shore and the headland: a mask built in `drawOutside` (whatever was drawn after the lake) hides it behind the shore, the headland, the trees and fog. It moves about one pixel every 12 seconds.
- Settled (Acacia, 2026-12-18): the generic laker's colors stay ("this is perfect"); no need to match the Fitzgerald. The ship sails all year, winter included.
- **Every view, not just the screensaver** (Acacia, same day): on home you get a hazy peek of it behind the clock pane's glass, and a clear look in the gap by the curtain. On Daughter's screen it shows above the posters.

### Today on the calendar (2026-12-19)

- **Acacia's request:** push `cal` into the "today" pane, "feed from own calendar for now, and just show the current days events". Free rein on how. Claude read "own calendar" as hers, not the whole household's (to confirm with her).
- Claude: cal pushes `cal.json` over adb, the route town and nytl use (the TV can't reach cal). The page keeps it current between pushes: finished events drop off, and midnight rolls over from each entry's own `day`. 12-hour labels like "2pm" and "9:30am", matching the clock pane. Three rows at most, or two and "+N more"; maybes faded like cal's; "now" in place of the time for anything under way. Empty states: "a free day.", "all done for today.", and "can't reach the calendar." when the file is two days old.
- **All three calendars** (Acacia, same day: "Yes, both their events should also show!"). Katie's and Daughter's events join hers, which also confirms that "own calendar" meant hers. Claude: with no viewer, every event shows in full, with no FYI fading or "who's taking Daughter" marks.
- **Whose each event is** (Acacia, same day): a small letter before each time, a sage **A** (`#5f8a5f`), a blush **K** (`#c46f7e`), and an ochre **D** (`#b38b2a`) for Daughter. Claude first drew Daughter a little pixel star, as Acacia had pictured it; she switched it to a D for consistency ("super cute but maybe we'll just change it to a little [D]"). The colors are darkened from the pastels so they read on the white glass.

### A whiteboard on the sill (2026-12-19)

- **Acacia's idea:** a tiny whiteboard sitting on the windowsill that she or Katie can draw on, by opening a freeform drawing pad on their phones from the remote. Plain text entry and drawing, with about four colors.
- "Fingerpainting" meant **drawing the way you do in Jackbox's Drawful**: smooth finger-drawn lines, one brush, a few colors. Not paint texture.
- Her calls, from Claude's list: **dry-erase colors** (black, red, blue, green); **text is typed, then tapped into place**, in a handwriting font; **sent on Done**, not live (the TV then draws the new board in, stroke by stroke); **on every view where the sill shows** (home, the screensaver, Daughter's screen).
- **Scrapbook** (Acacia: "so cute"): wiping a board saves the old one somewhere on church. No links to it from the remote or the TV.
- Size, spot, and how the ink is drawn: to be picked from the mockup at `mockups/whiteboard/` (tiny/small/big; left/right; chunky/fine/smooth).
- Claude: the board is kept as strokes, not a picture (shared renderer `ink.js`), so the TV draws it at its own resolution and in the room's light. On Daughter's screen the board stands behind the posters, which hang in front of the sill. Font: Patrick Hand (OFL).
- **Mockup 2 and 3 feedback (Acacia, same day).** She liked the colors, small's size, the placement, and how drawing feels. Changes, all in the final mockup:
  - **Portrait**, "a small, handheld whiteboard in portrait orientation, leaned up against the window sill", closer to a phone's shape. About small's area: a 34×51 surface. **No markers or legs drawn.** Claude shows the lean with sides that step in by a pixel halfway up and a row of shadow.
  - **Phone pad: four colors and an eraser, picked the same way.** The eraser is a fifth circle that acts like a color (a thick white line, 0.15 of the board's width), marked with a black line-art eraser icon on white. Picking a color leaves it. **No undo and no whole-board erase** (Acacia: "I actually like the 'wipe' as feature instead of whole-board erase or undo"; mockup 1's two-tap wipe button was the part she didn't like). Text stays (Aa in the header). No line widths.
  - With that, she called the mockup done (2026-12-19). The final design is `mockups/whiteboard/` (files in `~/apps/www/mockups/whiteboard/`, hub repo).
- **Before building (Acacia, same day):** placement "right, but with the left edge of the whiteboard just to the right of the middle dividing bar on the window" (left edge at x 244; the bar ends at 242). **Fine ink** (2 ink pixels per scene pixel, snapped solid). **Scrapbook:** "save every board that's sent except exact repeats and completely blank boards (all white pixels)".
- Claude, building it: a repeat means the same strokes or the same picture as the **last board kept**, so sending the same board again after a blank one still doesn't add a copy. "Blank" is judged by the phone from its own rendering (no ink pixel at all); a board of only eraser lines is blank too. The scrapbook keeps each board's strokes (`.json`) and a 400×600 picture (`.png`) in `~/.local/share/tv-remote/whiteboard/scrapbook/`, named by date and time; the current board is `current.json` beside it. Sending a blank board still puts it on the TV (it's how you clear it). With the board at 244, a long forecast line ("tomorrow 30° · snow showers") loses its first letter behind it; a short one clears it.
- **Thinner lines** (Acacia, after using it on her phone and the TV: "SO cute. It works!!"): pen lines at about 75% of their width, 0.0375 of the board's width (was 0.05). The eraser stays as it was. Boards are strokes, so the current board redrew thinner too; scrapbook pictures keep the width they were sent with.
- **Katie's layout (2026-12-19, from her mockup over a screenshot):** the board moves to the sill's right end, beside the little tree, where the stack of books stood (left edge x 393; it overlaps the weather pane's bottom-right corner, as in her mockup). The books move to the left end, and the candle stands on them, with no brass holder, as she drew it. The gift and the tree stay put, and the middle of the sill is open view again. The forecast line no longer loses a letter behind the board.
  - Then (Katie, after seeing it): the far-left house moves right so its windows and the candle flame don't look busy together. Claude put it at x 116, past the mug's steam, beside the next house; it's behind the clock pane on home and part of a little row on the screensaver.

### Daughter's deep links, HBO Max (2026-12-20)

- HBO first, then Plex (Acacia): the design says the Ghibli films move to Plex if Max's links don't work, so Max's answer came first. They work.
- Max's Android TV app opens any `https://play.max.com/…` or `https://play.hbomax.com/…` link (its only VIEW filter). `https://play.hbomax.com/movie/<id>` opens the film's page with Play (or Resume) focused: one more OK and it plays. Claude left it there rather than hunting for a link that starts playback at once; a page with one button is a gentler landing if the wrong poster was picked.
- **The English dub** of each, Claude's pick for a kid, not yet confirmed by Acacia: every film also has a separate "(Japanese Audio)" entry with its own ID. IDs found by web search and confirmed from each hbomax.com page's title: Kiki `b7788922-e4c4-42f8-918b-304a7a187f38`, Spirited Away `3deab668-d0a4-4a8d-9bc8-0952a0ad836e`, Howl `7a7a03ca-dd3a-4e62-9e43-e845f338f85e`, Totoro `5e1eb7b5-c256-402d-b63a-4ce7676a3c8e`.
- Max opens on whichever profile is active; the link can't pick one.

### Daughter's Plex posters stay plain app launchers (2026-12-21)

- **BLUE'S CLUES and ROGERS just open Plex** (Acacia: "Just use the fallback"). Both shows are in Plex's Continue Watching, a press or two from its home. No `uri` in `config.json`.
- Why: play links didn't open cleanly, catalog links open Plex's own listing, and no link from outside that opens a library's show page was found. Worth another look if Plex updates its app.
- **English dub confirmed** (Acacia, 2026-12-21): "the English version was the right call for our [kid]." The Japanese-audio IDs, if ever wanted: Kiki `24568aaa-6cbd-4d57-8980-c1a709eac673`, Spirited Away `00ad6746-f3f0-4f6b-b8ea-0997f5880aa5`, Howl `a95fecb0-ad4f-4849-a5cb-5e192ca92f03` (Totoro's not looked up).

### Ready to be public (2026-12-23)

- Acacia: keep Katie's name; the kid becomes "Daughter"; a random Nebraska town (Claude picked Valentine) stands in for ours; Plex server info and network details come out; placeholder posters. All of it in the history too, in a new repo.
- Claude: earlier entries here were edited to match, which this log otherwise never does. All six posters are placeholders, not only the Ghibli ones: the show logos are other people's artwork too. Real values moved to a gitignored `web/config.local.json`, so the TV looks the same.

### The hearth, for Christmas Day (2026-12-25)

- Acacia's request: on Christmas Day, a hearth with a flickering fire character instead of the window and curtains, in dithered pixels.
- **The picture is a still Acacia supplied, processed, not redrawn**: `tools/hearth.py` crops it, shrinks it to the scene's grid, varies the light and dithers it. The picture and the sheet made from it stay out of the repo, like the posters. The fireplace, embers and room light are drawn in `scene.js`.
- Claude: 24 frames baked ahead of time rather than dithered live, to spare the TV's CPU. December 25 every year; the window returns at midnight. The sill, lights, whiteboard, dock and panels stay as they are.

### The new year window (2026-12-30)

- **Katie's idea:** gold twinkle lights, a 2027 banner, northern lights at night, champagne glasses instead of the cocoa, confetti on the sill, and a cat on a quilt where the tree was. She sent reference pictures for the banner, the northern lights and the cat's pose; the cat's coloring is from a photo of Acacia's own late cat.
- **Dates (Acacia):** all of January, "besides the new year banner which comes down on Jan 6". Claude read that as January 5 being the banner's last day, and started the range on December 30, so Christmas now ends on the 29th. The banner's year works itself out, so this comes back every year.
- Claude, from the references: the banner says HAPPY on one side of the window's bar and the year on the other (her "2027 banner" and the picture's words, in the strip above the panels). The northern lights show **every night, dimmer under cloud**, though the sky otherwise follows the real weather: a cloudy week would have hidden them. The cat breathes, flicks an ear or its tail, and opens its eyes now and then while the freighter crosses. The clock pane counts the sleeps until the new year.
- **After the first preview (Acacia):** a tiny cup for Daughter beside the flutes; flutes less full, or taller and thinner (Claude did both); and the things at the sill's left end, which "sort of float off the sill", now stand on it, in every season. Claude gave them and the pots a small shadow.
- **Then (Acacia):** Daughter's cup is "just a very small child-hand-sized regular cup" (she's done with sippy cups): a little glass tumbler. The fairy lights' ends tuck behind the curtains; Claude did the same for the Christmas lights. No midnight fireworks (they'll be asleep).
- **The cat stays for good** (Katie and Acacia), quilt and all, in every season. It lies where the plant pot stood, so Claude moved the pot (the sprout, and December's tree and gift) to the quilt's left, just right of the window's center bar. On Christmas Day it sleeps in front of the hearth.
