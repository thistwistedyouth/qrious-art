# The plan

Purpose: what QriousArt is building and in what order | Read when: choosing the next piece of work | Written: 7 Dec 2026, from the chat that planned the first build

## The one idea everything hangs from
A drawing is saved as its strokes, not as a picture: every stroke keeps its tool, colour, size and each point's position, pressure, tilt and timing. The replay, the step cards, the ghost draw-along, the pads and the progress timeline all come from that one recording. AJ cares most about "showing how it's drawn", so the replay is the centre of the site.

## Built: the first version (7 Dec 2026)
- FRONT PAGE: a sketchbook in a night gallery that draws a picture by itself and turns its own page; today's prompt with "Draw this"; the egg; AJ's gallery; "My sketchbook" (this device).
- STUDIO: pencil, ink pen, watercolour and rubber; six papers and three shapes; layers; steady hand; mirror; guides, with a face guide; unlimited undo; drawing sounds with an off switch; a palette with a row of skin tones.
- REPLAY: speed from real time to 64 times faster; "skip the pauses"; shows every mistake and undo; ends on a card with the time taken and the stroke count.
- SETTINGS: four looks (night gallery, daylight, magical, neon) and the sound switch.
- NO SIGN-UP: drawings are saved on the device, and can be downloaded as a picture or as a drawing file that replays anywhere.

## Built: the paper desk and the timeline (7 Dec 2026, behind the switch `paper`)
- THE PAPER DESK: a video filmed from above, or photos taken as a drawing grows, become a timelapse of up to 72 pictures. With it: the title, the day, what she used, what she learned, what she would change, and a voice note of up to a minute and a half. The video is read on the device and never sent anywhere. A "Turn the picture" button for videos filmed sideways.
- A PAPER PIECE is one file (`.qriouspaper.json`) holding the pictures, the notes and the voice note. Saved on the device, downloaded to keep, dropped into `public/paper/` to publish.
- THE TIMELINE: every piece by date, studio and paper together, newest or oldest first. "AJ's timeline" is what is published; "My timeline" is what is on the visitor's own device.
- THE FRONT PAGE: links to both, and "From the paper desk" showing AJ's paper pieces.
- PUBLISHING IS A DROP: a file put in `public/art/` or `public/paper/` is listed by itself (`tools/build-index.js`).

## Built: the tiny-doodle tool (7 Dec 2026, behind the switch `doodles`)
- THE DOODLE DESK: draw a tiny doodle with a thin, medium or thick line; undo a line; name it; keep up to 24 on the device; download them as one file.
- THE DOODLE TRAIL, AJ's "impossible brush": a fifth tool in the studio that leaves her doodles one after another along the line, in the chosen colour. One tap leaves one doodle. It works with the mirror, layers, undo and the replay. "Choose doodles" picks which ones: my own, AJ's published ones, or five starter doodles made by code.
- THE DOODLES TRAVEL INSIDE THE DRAWING, so a drawing replays anywhere, even after a doodle is changed or deleted.
- THE CREATURE: a doodle can be marked as a stage of the egg. Once AJ's are published, her egg takes the place of the picture on the front page and draws itself.
- NOT BUILT, ON PURPOSE: stickers that visitors react with. A reaction that other people can see has to be kept on the server, which is the SAFE part and waits for Clive's yes (it belongs with the class wall, step 6, and the shared egg count). Any doodle can become a sticker then.

## Built: step cards and drawing along (7 Dec 2026, behind the switch `lessons`)
- STEP CARDS: the site cuts any drawing into steps, wherever the pencil paused for five seconds or the tool changed. Each card shows the picture at the end of its step. Any drawing can be seen this way (the "Step cards" button on a replay).
- THE STEP CARD MAKER: for a drawing on the device (front page, My sketchbook, "Step cards"). Join two steps, cut one in two, end a step a stroke sooner or later, and write a few words for each. The cards are kept inside the drawing, so the drawing file carries them.
- DRAWING ALONG: "Draw along" opens the studio on a new drawing with the lesson's paper and shape. The lines of the current step lie over the paper as a ghost (blue like an artist's blue pencil, or in their own colours, or hidden); the steps before it show only faintly. "Show me" plays that one step on the paper, then hands the paper back. The learner's drawing is an ordinary drawing: it saves, replays and reopens at the step it was left on.
- A LESSON IS A DROP: a drawing that carries step cards, put in `public/art/`, is listed on the front page under "Draw along".
- THE FIRST LESSON, SHADING AND LIGHT, is a stand-in: the example egg made by code, with seven steps and captions written for the example, labelled as such. AJ's own first lesson takes its place as soon as it is dropped in.

## Built: the pad stage, first part (7 Dec 2026, behind the switch `pads`)
- FOUR PADS, "a DJ, but with drawings". Each pad holds a drawing: one from the visitor's own sketchbook, one of AJ's published pieces, or the example egg. Tap a pad (or press 1 to 4) and its drawing starts drawing itself; tap again to pause.
- ONE STAGE. The four drawings are laid over one sheet of paper, each at its pad's strength, so they mix as they draw. Each pad has its own speed, "From the start" and "Empty the pad". "Start again at the end" keeps a pad going round.
- TWO EFFECTS: a mirror (the left half, and the left half again the other way round) and a kaleidoscope (6, 8, 12 or 16 pieces, which can turn slowly).
- The stage paper can be changed, and the stage can be downloaded as a picture. The set-up is remembered on the device. Nothing is recorded or sent.

## Built: the pad stage, second part (8 Dec 2026, behind the same switch `pads`)
- A PAD CAN NOW HOLD FOUR KINDS OF THING. A drawing, as before. A paper piece (the visitor's own or one of AJ's): its timelapse pictures, one melting into the next. Words typed by the visitor (up to 140 letters, six lines): written out letter by letter. A beat made by code (Heartbeat, Walking beat, Rain taps): heard through the speakers and shown as a ring that jumps.
- THE ORDER ON THE STAGE: paper pieces at the bottom, then drawings, then beats, then words. The mirror and the kaleidoscope work on all of it.
- SHATTER: a button (or the S key) cuts the picture on the stage into triangles that fly apart, hang for a moment and come back together, while the pads keep playing.
- The speed slider means what suits each kind: times real speed for a drawing, pictures a second for a paper piece, letters a second for words, beats a minute for a beat. Strength is the loudness of a beat.
- A beat follows "Drawing sounds" in Settings: switched off, the ring still keeps time and the page says the beat is silent. No sound file is used and nothing is recorded.
- The words are kept with the set-up on the device and go nowhere else.

## Built: the camera pad (8 Dec 2026, behind its own switch `camera`)
- A FIFTH KIND OF PAD: the camera. It shows what the device's camera sees, live, at the bottom of the stage with the paper pieces, so drawings, beats and words lie over it. The mirror, the kaleidoscope and Shatter work on it too.
- ON BY A TAP ONLY. Putting the camera on a pad does not switch it on, and a remembered set-up never switches it on. Only a tap on the pad does, and the browser asks the visitor first. A second tap, Stop all, Empty the pad, putting the tab away or leaving the page each switch it off.
- NOTHING IS KEPT. Each frame is drawn on the stage and forgotten. No sound is taken. The one way a camera picture leaves the stage is the visitor pressing Download picture, which saves a file to their own device.
- It asks for the camera at the back of a phone or tablet (for pointing at paper), and takes whichever camera there is on a computer.
- NOT BUILT YET, from AJ's list: the audience voting (that one needs the server, so it is a SAFE part and waits for Clive's yes).

## Built: AJ's sign-in (8 Dec 2026, behind the switch `signin`)
- A sign-in for AJ only, on `signin.html`: the first visit chooses her password, then she signs in with it. Her button ("Sign in", then "Hi AJ" with a glow) sits in the header of any device she has signed in on.
- Signed in, every piece on AJ's timeline has Hide, and hidden ones Show again. Hidden pieces are left out of the front page, the timeline and the pads for everyone else. Nothing is deleted.
- The first SAFE part, and the first server code: `public/api/aj.php`. It is a first stone for step 7 below, but only AJ's account exists.
- Also: Delete on each piece of "My timeline", for anyone, on their own device.

## Built: the sketchbook login, leg 1 of 3 (8 Dec 2026, behind the switch `locker`)
- A LOGIN IS A SKETCHBOOK NAME AND A PASSWORD, with no email. It is the start of step 7 below, cut down: by invite word only, and just AJ at first.
- THE INVITE WORD is set by Clive on AJ's sign-in page. With none set, nobody can sign up. One word makes one login.
- LEG 1 signs up, in and out on `locker.html`, and nothing more. No drawing leaves a device. Visitors are not offered it and nothing changes for them.
- LEGS 2 AND 3 (the sketchbook goes up to the locker, then comes down on another device) each need Clive's yes: they are the first time what a person draws is sent to the server.

## Built: the sketchbook login, leg 2 of 3 (live since 8 Dec 2026, behind the switch `lockerkeep`)
- WHAT GOES: a copy of a studio drawing (its strokes, title and step captions), and only when its owner presses "Keep a copy in my locker" on "My timeline". Never a paper piece, a photo or sound, and never by itself.
- HOW BIG: 3 MB a drawing, 40 drawings and 40 MB a locker (raised on 15 Dec 2026 to 10 MB, 5,000 drawings and 10 GB).
- WHO CAN READ IT: nobody through the site yet. Only that sketchbook's login is told what is in its locker, and can take a drawing out for good. Clive, who keeps the server, can open the files.
- LEG 3 (a drawing comes down on another device) needs Clive's yes.

## Built: the sketchbook login, leg 3 of 3 (live since 8 Dec 2026, behind the switch `lockerback`)
The plan in plain words, as Clive asked for it.
1. WHERE: the login page. On the second device AJ signs in to her sketchbook, and the page already lists what is in her locker. Each drawing gets one button, "Bring to this device".
2. WHAT A TAP DOES: the page asks the server for that one drawing. The server checks the device is signed in, looks only in that sketchbook's own folder, and hands the drawing back exactly as it was sent. The page puts it in the device's own sketchbook, with its small picture. From then on it is an ordinary drawing on that device: it shows on "My timeline", opens in the studio and replays.
3. NEVER BY ITSELF: nothing comes down when signing in or opening a page. One tap, one drawing.
4. NOTHING IS LOST: if the device already has that drawing, the page says which is newer. The same: no button. The device's is newer: no button (send the newer one up from "My timeline" instead). The locker's is newer: "Bring the newer one", and the device's one is kept first as an older version.
5. THE COPY STAYS in the locker until "Take out" is pressed, so a third device can bring it down too.
6. WHO CAN FETCH: only that sketchbook's login. Not a visitor, not AJ's own sign-in, not another sketchbook, not a link, not another website.
7. WHAT DOES NOT TRAVEL: paper pieces, photos, sound, doodles, the pad set-up and the egg's count. Studio drawings only, as in leg 2.
8. WHAT IT IS NOT: it does not keep two devices the same by itself. A change on one device reaches the other only by "Send the newer one" there and "Bring the newer one" here.

## Built: AJ chooses what is public (live since 8 Dec 2026, the relay `aj-public`, switches `shelf` and `post`)
- Signed in as AJ, each studio drawing on "My timeline" has two switches: On AJ's timeline, and On the main feed (the front page's gallery and the sketchbook that draws itself). A switch on puts a copy on the server for everyone to see; both off takes it down. A PUBLIC tag, "Show the newer one" after an edit, and a list "What is public" with Take down on her sign-in page.
- Studio drawings only, 3 MB each (10 MB since 15 Dec 2026), 200 at most, AJ's password sign-in only. The copies live on the server in `shelf/`, never in the project, so an upload cannot touch them.
- It is the artist's door's legs 1, 3 and part of 4 (`docs/DOOR.md`), with the password as the lock and no passcode.
- Built and walked on the side line `aj-public`, then live with Clive's "Yes, go live". The plan, what was found and the checklist are in `docs/ideas/aj-public.md`.

## Built: the tools on the picture and "Carry on drawing" (live since 8 Dec 2026, switches `tools` and `ribbon`)
- On "My timeline" each picture carries Edit, Replay, Save picture, Save file and Delete, and a tap on the picture opens it to carry on drawing.
- The front page starts with a ribbon of the latest drawings on the device. A tap opens one in the studio.

## Built: Edit on the timeline (live since 8 Dec 2026, behind the switch `edit`)
- Each piece on "My timeline" has Edit, which keeps the old version first and then opens the piece. Old versions show under their piece.

## Built: infinite zoom (live since 8 Dec 2026, the relay `zoom`, behind the switch `zoom`)
- In the studio, ZOOM INTO puts a box on the picture and GO IN opens a new page for what is inside it, with that piece lying over the page as a faint guide. Up to 8 levels, each with its own undo, shown on a strip above the paper.
- In a replay the view glides into the box and the next picture draws itself over the blurry piece, level after level, then comes all the way back out.
- A drawing carries its levels inside itself (`deeper`), so one file is still one drawing. The plan and what was decided are in `docs/ideas/infinite-zoom.md`.

## Built: the blend tools (live since 8 Dec 2026, behind the switch `blend`)
- The Blender rubs what is on the paper smooth. Smudge pushes it along. Neither lays colour of its own.

## Built on a side line, not live: studio drawings kept, packed sending, quick pictures, replay in the studio, a quicker studio (15 Dec 2026, switches `lockerauto`, `pack`, `pics`, `puton`, `rerun`, `quickopen`)
- A copy of each studio drawing follows it to the locker by itself; drawings are packed small before sending; "Put on my timeline" in the studio and on "My timeline" sends the drawing with a finished picture and a small one, which the timeline and the front page show without opening the drawing; Replay in the studio, with "Back to drawing"; Edit on the replay page; the studio opens from kept layer pictures instead of drawing every stroke again. Waiting for Clive's "Yes, go live" (`STATUS.md`).

## Next, in this order
1. (done, above)
2. (done, above, apart from sticker reactions)
3. (done, above. AJ's own lesson on shading and light is hers to draw.)
4. (done, above: both parts and the camera pad.) Audience voting waits with the SAFE parts.
5. THE PODCAST PLAYER. "Listen while you draw", our own audio only: the Qrious Coding episodes about building the site, and later AJ talking about her pieces.
6. THE CLASS WALL, "FINISH THIS" AND THE STORY RELAY. The first parts where a visitor's work is seen by others. Approval first. SAFE rules.
7. SIGN-UP. Sync across devices and a permanent portfolio. Anyone under 13 sits under a parent's account. (Started small on 8 Dec 2026 as the sketchbook login, above: by invite word only, just AJ at first. Opening it to visitors is still this step, and still a long way off.)

## Planned, not built: the artist's door (8 Dec 2026)
A page with a passcode where AJ posts her own work, puts her gallery and timeline in order and looks after the site, without GitHub in the middle. It is for AJ only: visitors still have no sign-up. The whole plan, its eight legs, what Clive decided and the questions for AJ are in `docs/DOOR.md`. It is a SAFE part: nothing is built until Clive says yes, and it can come before or after the podcast player.

## Waiting on something else
- THE SHARED EGG COUNT. The egg counts finished drawings on each visitor's own device. A count shared by every visitor (and the creature gaining a part at 10, 50, 100, 500 and 1,000) needs one small online service.
- A REAL TABLET. Pressure, tilt, palm rejection and two-finger zoom are written but have only been tried with a mouse.
- A REAL PHONE VIDEO AND A REAL MICROPHONE. The paper desk was tried with a video made by the test browser and a pretend microphone. A long video straight from a phone, and a real voice note, have not been tried.

## What AJ needs to make
- Her first lesson: a drawing about shading and light, with her own words on each step (the README says how).
- Three to five drawings in the studio for the front page.
- About 30 prompts of her own (`public/js/prompts.js`).
- The egg at each stage, and what hatches (`public/img/egg-0.svg` to `egg-5.svg`).
