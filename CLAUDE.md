# New Scolos Manager (Owlbear Rodeo extension)

Static site on GitHub Pages: plain HTML + ES modules, no build step. `index.html` is the main panel, the GM screen and the
Party pop-out; the other `.html` files are Owlbear pop-ups and the background page.

## Code layout
- `logic/*.js`: pure game logic. No page (`document`, `$`), no Owlbear (`OBR`), no storage, no clock unless passed in.
  - `util.js`: `num`, `sgn`, `nm`, `tc`, `pCell`
  - `wounds.js`: Vitality Track boxes, which box a wound marks, healing, mook / dead monster rows
  - `spells.js`: spell sizes, cast odds, reading spell text, spells that do something by themselves
  - `combat.js`: Combat Options, attack skills, monster attack text, who can defend
  - `ammo.js`: Orb Psalm only: arrows, bolts, stones and shot. "Ammo." in an item's notes means it's counted; a ranged attack
    takes one for the weapon in hand (`ammoSpend` in index.html saves it)
  - `hands.js`: Orb Psalm only: one / two-handed weapons, shields, bows. The gear in hand sets Melee / Ranged Damage and Armor
    (`handNumbers`); shared as room key `com.newscolos.hands/<sheet id>`; the bridge (2026-12-25a) copies them to H23:H25 and lists worn / held gear under Equipped on every gear save (`frontGear`)
  - `dungeon.js`: Orb Psalm only: the DUNGEON CLOCK at the top of SESSION (`dunSect`, `dunDo` in index.html; room key
    `com.newscolos/dungeon`): hours, light, hunger, thirst. Takes torches, oil and rations off the sheets. Penalties are told, not added to rolls.
    Counts come only from people at the table and refresh when a player's gear saves (broadcast `com.newscolos.gear`). Put out = keeps what's left (`kept`). `v` on the state drops old echoes. `DUN_RULES` = the "Dungeon rules" button at the bottom; change it with the rules
  - `kit.js`: the basic weapons and armor players pick from in the Creator (both games), and renaming. A renamed item keeps
    "Basic type: Rapier." in its notes; rules that go by an item's name use `baseName(it)` (`basetype.js`), not `it.n`
  - `deal.js`: Orb Psalm only: dice as dealt cards (`ns.dice`, the "dice:" switch beside "screen:" under the sheet). A card must
    take exactly the space of a `.die`, so no window changes size. Player look-and-feel switches go in that same grey row
  - `effects.js`: the shared effects list: is an effect still on, and what it does to a roll (`fxPlan`, `fxAct`)
  - `sheet.js`: reading a character sheet's values (skills, New Day, COP, points)
  - `chargen.js`: Character Creator rules
  - `sim.js`: fight simulator (party vs an encounter, many runs, difficulty rating)
  - `confirm.js`: tap-twice buttons; `turns.js`: moving the initiative turn; `tokens.js`: monster tokens and HIDE
  - `pogring.js`: pog ring colors, picked at the top of the right-click Mark panel (`marks.html`). It must be the SAME ring as every pog, only recolored:
    `setRing` (shared.js) puts `rings/<key>.png` (the ring alone, made from drawPog by `test/make-rings.mjs`) over the printed one, for everyone. A player without attachment rights asks the GM's background page (`RING_REQ`)
  - `ironring.js` / `ringlook.js`: Orb Psalm's ring is JEWELED IRON (Jake picked it Dec 31), New Scolos's is neon; same colors. `drawPog` prints the room's look into new pogs.
    A pog printed in the other look gets a ring picture on top (`rings/orb-<key>.png` or `rings/<key>.png`), marked `auto`: the look only, never counted as a picked ring.
    The GM's background page does it (`lookSync`: reads each pog's printed ring once, runs again when the game flips). New ring look: change the drawing, then run `test/make-rings.mjs`
  - `ringname.js`: a ring picture is drawn over its token's name label, so every ring wears the same name, same fit (`ringWear`, `nameSync`)
  - `thaw.js`: BRING BACK in the Stasis Chamber / Crypt (Sheet Bridge 2026-12-31a, `moveFromStasis`; the campaign it came from is noted in the file's description)
  - `fightonly.js` / `hostile.js`: the strip at the very top of FIGHT (`foBar`): "Turn hostiles red" (`hosTap`: red ring on every token of the picked encounter, tap again to undo) and
    "Targets: Anyone / Fight only" (`inFight`; room key `com.newscolos/fightonly`). Friendly = anyone with a character sheet + tokens wearing the Party ring. Only characters' picks are limited, never monsters'
  - `views.js`: computer / tablet / phone modes (`screens.js` applies them to a page)
  - `pdfdata.js` / `pdfsheet.js`: the printed character sheet, gathered and drawn in the browser (`vendor/` = pdf-lib and
    fontkit, `fonts/` = headings). Only Mages and Priests get page 2. The Sheet Bridge's old exportPdf is no longer used.
- GM tab: FIGHT, PARTY, SESSION, SETTINGS (`logic/gmview.js`, `gmLayout`). New GM switches go in SETTINGS with `setRow` (name, what it does, ON / OFF).
- **GM controls stay quiet** (Jake, more than once): new buttons and switches look like Test mode / Reset for Battle: small, grey-purple text, thin dark border, deep purple when on. No red, no bright fills, even for "Turn hostiles red".
- Quick game switch (`gameBtn`, `gameDraw`, `flipGame`): "Game: …" right beside the first heading of every GM tab, same as GAME in Settings; `ns.gameSw` hides it.
- Combat skills glow on the sheet on your own turn (edge only, no fill: a fill looked like a spent power) (`fightSkills` in `combat.js`, `skillGlow` in index.html, `ns.skillGlow`; its switch is in the grey row under the sheet, left of "screen:"). There is no separate
  combat layout on purpose: Jake removed one on Dec 25 because it steered players away from their other skills. Don't bring it back.
- `shared.js`, `rules.js`: shared by several pages (roll storage, Success Delta, initiative order, rules text).
- Loading: `index.html` lists every module in `<link rel="modulepreload">` (a test fails if an import is added without it).
  Gear saves go one at a time per sheet (`saveLine` in `queue.js`): each writes the whole list. `bridgeGet` shares identical reads that overlap (`sharer` in `queue.js`); any save cancels the sharing.
- Initiative bar and ☰ list: `logic/initview.js` decides now / next / done, sides and tags: `barQueue` for the bar (one behind, the rest ahead into the next round; keyed, so `slide` in initbar.html can glide), `barView` for the list. Pictures = the tokens on the map (`artOf`), else the last picture seen for that name (`ns.barArt`), else the party's pog (`ns.pogLive`, written by the GM's panel). Only the current turn is bright.
  NEXT shows on the bar before the room answers (`holdTurn` in `turns.js`). The background page opens the bar once per fight (`barKey`); the bar updates itself.
- **Game and campaign go together** (`gamecamp.js`, Jan 1): Orb Psalm rooms use Orb Psalm campaigns, New Scolos rooms New Scolos ones. Flipping the game brings its last campaign along; picking a
  campaign of the other game flips the game. A NEW campaign goes in the list at the top of that file.
- **The game is per browser TAB** (`sessionStorage` "ns.game", with localStorage only as the first guess: read it exactly as the other pages do, a test checks). Browser-wide, two rooms of different games
  open side by side reloaded each other forever: no initiative bar. The same trap waits for any other room setting kept in localStorage.
- **Two rooms, one browser** (`roomkeys.js`, Jan 1): the first script on every page. Signals between pages and "what this room is doing now" (`ns.…Req`, `…Live`, `…View`, open windows,
  the hidden-monster list) are kept once per room without the page knowing. A NEW key of that kind goes in its list; look-and-feel settings don't. Before it, a roll in one room also landed in the other.
- Changing campaign: `pickCamp` (remembers the one left) + `campLeft` (ends its fight, shuts its shop, Targets back to Anyone), then the panel reloads. Mid-fight the Game button needs a second tap.
- The initiative bar opens as soon as initiative is called ("WAITING FOR INITIATIVE ROLLS"), even with nobody in it.
- SESSION shows one tool at a time (`sesBar`, `sesSet`, `ns.sesTab`). The notes have no scroll box of their own; `--gmTop` is where their bar sticks.
- Room settings: clear with `null`. `undefined` is dropped and does nothing (Targets: Anyone never switched off).
- Session Notes: ONE section at a time with a list and ◀ / NEXT (`notesHtml`, `notesShow` in shared.js, `ns.notesSec`). Never go back to a
  button per section: 36 of them left Jake no room to read (Dec 28). The campaign / sheet pickers open from "Sheet ▾" in the heading. The big name button opens the full list of sections (`.ntoc`, `.nlist`); the hidden `.npick` holds the choice. `data-noterms`: Jake's own words are never swapped.
- Clocks inside a section (Dec 30): a section whose text has a line `CLOCK: <name>`, or names a clock, shows it at its top, sticky (`clocksIn` in notes.js). Jake never leaves a section to tick a clock.
- **Messages panel is like texting** (`logic/msgchat.js`, `msgDraw`; Jake picked it Jan 1, the old form was "small and clunky"): name buttons, the conversation, a big box to write in; "Big page" for read-aloud
  text. Nothing under 13 px, nothing to tap under 36 px; rare settings sit behind the sliders button. Each conversation keeps its OWN draft and picture, so a private one can't go to the table by mistake.
  A redraw must keep the keyboard, the cursor and the scroll place.
  The screen is `msgpane.js` (root), drawn by BOTH the panel and the pop-out (`popout.html`, 420 px wide, all the height): change it there once. The pop-out used to have its own copy, and it was forgotten.
- Bottom of the map (`logic/cardspot.js`): roll cards, Success Delta card, END TURN. Roll cards stack ABOVE END TURN while it's up. Anything new down there goes in that file with a no-overlap test.
- Messages on the map grow to fit their text (`msgsize.js`, `grow` in msg.html); Player Session Notes go to open panels by broadcast before Google has them (`pnsync.js`, `pnSend`); one pick lights ONE pog when several share a name (`glow.js`).
- Clocks window (`clocks.html`, `clocksToggle` / `clocksOpen` in shared.js): slim, every clock at once, own spot left of the upper-right corner. In Orb
  Psalm it also shows the dungeon (`ns.dunView`) with an HOUR button (`ns.dunReq`, done by the GM's panel).
- Remembered in the browser: `drawOpen` (open / shut sections, `ns.folds`), `ns.lastTab`. Room storage is ~16 kB for
  everything: `room.js` trims it, rolls older than 10 minutes leave the room (`rollsPatch`).
- Two copies of a module: go.html loads the page's imports as `file.js?t=…`, while modules import each other plain. A setting kept in a
  plain top-level `let` only reaches one copy, so shared modes live on `globalThis` (`handsMode`, `ammoMode`). Test with a `?t=1` import.
- **Old copies in the browser (Dec 30, the whole panel stuck on "Loading…"):** go.html only refreshes the page's own imports. A file imported by another
  module (shared.js → logic/pogring.js) can be up to 10 minutes old. If shared.js or a logic file needs a NEW export from an existing file, one missing
  name stops every page. Put it in a new file (or rename the file), and never remove or rename an export that a cached file may still ask for.
- Pages import from these. Put new rules math in `logic/` as a plain function and call it from the page.

## Tests
- `/test` runs pure logic. The big one is a pretend table (a shared room, GM + 5 players in their own browsers, every pop-up live, slow Google). It lives outside the repo; what it finds gets a test in `test/table.test.js`.
- `npm test` (Node's built-in runner, nothing to install). Tests live in `test/*.test.js`.
- New logic in `logic/` gets tests in the same change.
- **Bug fixes: red, then green.** Write a test that shows the bug and run it: it must fail (red). Then fix, and run the
  whole suite: everything passes (green). Report both runs. If the bug lives in page / Owlbear code that can't be tested,
  first move the deciding logic into `logic/` so it can be, or say plainly why not.

## Fight simulator
- `node sim/run.js <fight.json> [runs] [seed]`. fight.json holds `party` (each character sheet's values, A1:H50 of
  Main Sheet) and `tracker` (the encounter sheet's Extension Tracker tab values), plus optional `partyTactics`,
  `foeTactics` ("focus" | "boss" | "random"), `maxRounds`, `currentWounds`.
- Get the values with the Google Sheets connector. Main party sheets: Drive folder 1Xo4W8wxNKuMgYYFbIc0K98WTZHIQTbQa.
- Plays weapon attacks, Adroitness defense, armor, wounds, wound penalty, KO and Dead, mooks, "any hit kills".
  Does not play Combat Options, Extraordinary Powers, spells, Smite, healing, movement or monster specials: say so in
  every report, and run each party tactic so Jake sees the spread.

- `node sim/deep.js [runs]` plays the main party's powers too (Kill Shot, Combat Options, heals, spells). `node sim/library.js <lib.json>
  [runs]` rates the ready-made fights kept in Drive: Game Assets > Misc Encounters (FIGHT lists them in every room as "Misc").

## Other checks before pushing
- ESLint (`no-undef`, `no-redeclare`) over every page's module script.
- Playwright screenshots in standalone mode for anything visible.
- Real-room behavior (initiative, Success Delta, pop-ups, room metadata) can only be tested by Jake in Owlbear.
- Pull before editing: other sessions push to this repo too.
- After pushing: tell Jake to hit F5 (he asked not to be told Ctrl+Shift+R), and say whether the Sheet Bridge (Apps Script) needs a new
  deployment (with the link) or not.
