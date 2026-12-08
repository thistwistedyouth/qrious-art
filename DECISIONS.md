# Decisions

One line per decision AJ or Clive makes: the date and their words where we have them (typos corrected). Read this before asking either of them anything.

## The idea (Clive, 7 Dec 2026)
- The name is qriousart.com. "A website that people can come to for inspiration and to share inspiration, with the foundation being an amazing painting studio."
- "A living art project": people draw in the studio and can replay their drawing. Fly By Words style visuals and art pads that can be mixed "to make a performance" come later.
- Start fresh, not from the Fly By Words or Qrious Bee code: "I think maybe fresh."
- For "young and older people", usable "without sign up and later with".
- A Qrious Coding podcast project, for AJ "to then pick up and grow".
- The name on the site is AJ.
- "One shot relay": build the first version in one go.
- The site uploads itself from GitHub (the four FTP settings were entered by Clive on 7 Dec 2026).
- "Yes, go live": the first version, the paper desk and the timeline went onto qriousart.com on 7 Dec 2026.
- "Yes, start it": the tiny-doodle tool (7 Dec 2026).
- "Yes, go live": the tiny-doodle tool went onto qriousart.com on 7 Dec 2026.
- "Yes, start it": step cards and the first lesson (7 Dec 2026).
- "Yes, go live": step cards and drawing along went onto qriousart.com on 7 Dec 2026.
- "Yes, start it": the pad stage (7 Dec 2026).
- "Yes, go live": the pad stage, first part, went onto qriousart.com on 8 Dec 2026.
- "More for the pads": the second part of the pad stage comes before the podcast player (8 Dec 2026).
- "Yes, go live": the pad stage, second part, went onto qriousart.com on 8 Dec 2026.
- "camera pad": Clive asked for the live camera pad (8 Dec 2026).
- "Yes, go live": the camera pad went onto qriousart.com on 8 Dec 2026.
- "plan an artist's door just for AJ please so she can edit timelines etc and post pics and do admin" (8 Dec 2026): a plan was asked for and written, `docs/DOOR.md`. Not a yes to build it: every leg waits for his word.
- The artist's door, his four answers (8 Dec 2026). Posts go straight up with no tick from him: "no is fine can trust" (he first pressed "Yes, my tick first", then wrote this; the later answer stands). "One login". AJ holds the switches: "aj". A door on the site: "ok site please but make as elegant as possible eg a passcode ?"
- "Yes, run leg 0" (8 Dec 2026): the harmless look at what the server can do. No test page was put up in the end: AJ's sign-in went live from another session first, and reading it answered the questions.
- "Yes, add it": `public/.htaccess` tells browsers to check pages and lists with the server on every visit, because a test browser showed the old front page from its own memory after the step cards save (7 Dec 2026).

- "Yes, go live": AJ's sign-in went onto qriousart.com on 8 Dec 2026. Asked whether to hold it for the artist's door instead, Clive chose "Go live now anyway".
- "Can we give AJ a really nice sign-in button?" and "I mean sign into the site", then "OK, go for it": AJ's own sign-in on qriousart.com, so she can look after her timeline (8 Dec 2026). The session offered hide or delete and suggested hide; Clive's "go for it" was read as hide.
- The sketchbook login (8 Dec 2026): "Build a login so a sketchbook can follow its owner between devices: a sketchbook name and a password, no email, by invite word only." "Just AJ at first, so nobody can make an account without the invite word, and there is no open sign-up." "I set the invite word myself." "Passwords stored scrambled, a limit on wrong guesses, nothing public, visitors without a login unchanged." Leg 1 of 3 is "sign up, sign in, sign out only". Built on a side line; not a yes to go live.
- "Yes, go live, this one first": leg 1 of the sketchbook login went onto qriousart.com on 8 Dec 2026, ahead of the two other side lines that change the sign-in's files (`wishes` and `door-leg1`).

## AJ's answers to the 40 questions (7 Dec 2026)
The questions are `docs/artist-questions.html`. What she chose:
- THE ARTIST. Loves drawing people and faces. Pencil first. Enjoys the tiny details at the end, and "showing how it's drawn". Wants to get better at drawing from imagination.
- THE FEEL. "Between magic sketchbook and gallery at night." The first thing a visitor sees is a picture drawing itself. "It should have settings, themes: light, dark, magical, neon." A creature she designs that grows as the site grows. Sound: the visitor chooses.
- THE STUDIO. Pencil, ink pen and watercolour first. People choose their canvas type. Helpers: a line steadier, a mirror, grids and shape guides, layers. Undo as much as you like. One impossible brush: it leaves a trail of her own tiny doodles.
- REPLAYS. A choice between real speed and timelapse. As long as the drawing took. "Yes, show everything", mistakes and rubbing out too. It ends by showing how long it took and how many strokes. Music: pick a mood from a library (later).
- ART PADS. "A DJ, but with drawings." A pad can hold a drawing replaying, a photo of paper art, a live camera on her desk, words or a poem, a sound or a beat. First effects: mirror and kaleidoscope, drawings that shatter and rebuild. The audience votes on what happens next. Seen on the website.
- PAPER ART. It gets onto the site by a camera above the desk filming a timelapse. Saved with each piece: the date and what she used, what she learned, what she would change next time, a voice note. Progress is shown as a timeline. Every year: redraw the same picture. Old drawings: "Keep them all on show, they prove I've grown."
- TEACHING. Draw along, with her lines as a ghost guide, "and step cards auto generated". Shading and light first. Lessons a mix of lengths. Only her hands and the paper are seen. Learners add their work to a class wall once it is approved.
- VISITORS. They react with stickers and stamps she designs. Idea-starters: a prompt every day, and "Finish this" from someone else's first few lines. One giant artwork: a story where each person draws the next scene. For young artists who are serious about it, "and everyone".
- THE DREAM. "A thousand people drew something because of me."

## The five follow-up answers (7 Dec 2026)
- She draws on a tablet with a pencil, and on paper.
- Besides the studio and the replay, the daily prompt must be there on day one.
- The creature starts as an egg.
- No music at first: drawing sounds only, with a setting to turn them off. "Maybe could add a radio or a podcast player?" (A podcast player of our own audio is in the plan; live radio is not.)

## Decided by a session, for Clive to overrule
- 7 Dec 2026: the site folder is `public/` and the notes follow the relay kit, the same as Qrious Fruity.
- 7 Dec 2026: the hand-upload script from the first build is retired (`retired/upload.ps1`) now that GitHub uploads the site.
- 7 Dec 2026: the mode is GO FAST for plain pages, SAFE for anything a visitor could send or share (`CLAUDE.md`).
- 7 Dec 2026: this public project never states AJ's age or anything else about her beyond "AJ".
- 7 Dec 2026: "continue" was read as the next step of the plan, the paper desk and the timeline, built in one go behind the switch `paper`.
- 7 Dec 2026: a paper piece is a timelapse of still pictures (up to 72, 960 pixels on the longest side), not the video itself, so one piece is a few megabytes, not hundreds.
- 7 Dec 2026: photos are a second way in, beside video, for when a video cannot be read or was never filmed.
- 7 Dec 2026: the voice note is at most a minute and a half.
- 7 Dec 2026: a piece dropped into `public/art/` or `public/paper/` is listed by itself, and a new studio drawing goes to the front of the gallery.
- 7 Dec 2026: the timeline shows newest first, with a button for oldest first.
- 7 Dec 2026 (the tiny-doodle tool): a doodle is line only and has no colour of its own; it takes the colour of the brush.
- 7 Dec 2026: the doodle trail turns each doodle a little and never overlaps them; it does not follow the direction of the line.
- 7 Dec 2026: a device keeps up to 24 doodles and a trail uses up to 12 at once.
- 7 Dec 2026: until AJ draws her own, the brush has five starter doodles made by code (star, heart, spiral, smile, leaf), labelled as such.
- 7 Dec 2026: the creature on the front page is AJ's published egg only. A visitor's own egg doodles do not replace it.
- 7 Dec 2026: sticker reactions are not built, because they need the server. They wait with the class wall.
- 7 Dec 2026: the tiny-doodle tool was built on the branch `tiny-doodle` and waited for Clive's yes before it went onto the live site.
- 7 Dec 2026 (step cards): a pause is five seconds with the pencil up. The site cuts at a pause or a change of tool, at most 12 steps by itself; AJ can have up to 24.
- 7 Dec 2026: a lesson is not a new kind of file. It is a studio drawing that carries step cards, published the same way as any drawing.
- 7 Dec 2026: any drawing can be seen as step cards, with the site's own cuts if it has none saved, and anyone can draw along with any drawing, their own included.
- 7 Dec 2026: the ghost is blue by default, like an artist's blue pencil, so it is never mistaken for the learner's own lines. The step being drawn shows strongly, earlier steps faintly.
- 7 Dec 2026: "Show me" covers the paper while it plays one step, in at most about 12 seconds, then gives the paper back. A tap on the paper stops it.
- 7 Dec 2026: the first lesson, shading and light, is the example egg with seven captions written by a session, labelled as an example made by code. AJ's own words replace it when her lesson is dropped in.
- 7 Dec 2026: there is no "Lessons" link in the header. The way in is the "Draw along" section on the front page and the "Step cards" button on a replay.
- 7 Dec 2026: step cards were built on the branch `step-cards` and waited for Clive's yes before they went onto the live site.
- 7 Dec 2026 (the pad stage): the first part is four pads that hold drawings only, with the mirror and the kaleidoscope. Paper pieces, words, sounds, a camera and shatter come in a second part; audience voting waits with the SAFE parts.
- 7 Dec 2026: the pads mix on one sheet of paper, with no paper of their own, so drawings lie over each other like sheets of tracing paper.
- 7 Dec 2026: a pad starts at 8 times real speed, skips the pauses, and starts again at the end unless that is switched off.
- 7 Dec 2026: on a first visit the pads hold AJ's newest published pieces (up to four), or the example egg if she has none up yet.
- 7 Dec 2026: there is a "Pads" link in the front page header only.
- 7 Dec 2026: the pad stage was built on the branch `pad-stage` and waited for Clive's yes before it went onto the live site.
- 8 Dec 2026 (the pad stage, second part): the "sound" on a pad is a beat made by code, with three patterns a session chose (Heartbeat, Walking beat, Rain taps). No sound file is used, the microphone is not touched, and a visitor cannot put their own sound on a pad yet.
- 8 Dec 2026: a beat follows "Drawing sounds" in Settings, and starts only when its pad is tapped.
- 8 Dec 2026: words on a pad are at most 140 letters and six lines, written out in the site's own lettering, dark on light paper and white on black card. They are kept on the device with the set-up.
- 8 Dec 2026: the order on the stage is paper pieces, then drawings, then beats, then words. A paper piece is not on the stage until its pad is set going.
- 8 Dec 2026: Shatter is one press for one go (apart, a pause, back together, about three seconds), with the button or the S key. It breaks the whole stage picture, not one pad.
- 8 Dec 2026: the live camera pad was left for later, and audience voting still waits with the SAFE parts.
- 8 Dec 2026: the second part was built on the branch `pads-two` and waited for Clive's yes before it went onto the live site.
- 8 Dec 2026 (the camera pad): it has its own switch, `camera`, so it can be taken away without touching the rest of the pad stage.
- 8 Dec 2026: the camera is asked for only by a tap on its pad, never by putting it on a pad or by a remembered set-up. No sound is taken, no frame is kept, and there is no button that records.
- 8 Dec 2026: it asks for the back camera, the one that points at paper. There is no front or back choice yet.
- 8 Dec 2026: the camera's picture fills the stage and is cut at the edges if its shape is different. It lies at the bottom, with the paper pieces.
- 8 Dec 2026: the camera pad was built on the branch `camera-pad` and waited for Clive's yes before it went onto the live site.
- 7 Dec 2026: the upload puts the save's number on the end of every script and style address (`tools/stamp.sh`), because the server's speed copy handed out old scripts after the tiny-doodle save. The server's own settings were left alone.
- 8 Dec 2026 (the artist's door, a plan only): the passcode is six numbers, and it is safe to be short because a device must first be given a long key by Clive, at a set-up page behind 20i's own lock. Five wrong tries rest the door for fifteen minutes, twenty shut it until Clive opens it.
- 8 Dec 2026: the key is kept in the tablet's browser and sent only by the door's own pages, so the door needs no cookie.
- 8 Dec 2026: the door asks for the passcode again after the page is closed or half an hour of nothing.
- 8 Dec 2026: a part Clive switches off in the project stays off whatever the door says.
- 8 Dec 2026: with no tick before a post is public, the door reminds AJ "hands and paper only" beside every photo. A waiting shelf can be added later.
- 8 Dec 2026 (AJ's sign-in): signing in lets AJ hide and show her published pieces. Hidden pieces stay in the project and on the server, are left out of the front page, the timeline and the pads for everyone else, and show faded with "Show again" on her own timeline. A direct link to a hidden piece still opens it.
- 8 Dec 2026: the sign-in button only shows in the header of a device that has signed in once, so visitors are not offered a sign-in that is not for them. The first time, open https://qriousart.com/signin.html on AJ's tablet.
- 8 Dec 2026: the password is chosen on the sign-in page the first time it is opened, at least 8 characters. Five wrong passwords pause the sign-in for 15 minutes. A sign-in lasts 30 days on a device, and up to five devices can be signed in at once.
- 8 Dec 2026: the server keeps its private files in a folder beside the site's own folder (`qriousart-private`), or in `api/private/` if the server does not allow that, shut to browsers either way. The public list of hidden pieces is `api/hidden.json`, written by the server and never in the project.
- 8 Dec 2026: "My timeline" got a Delete button on each piece (with "Really delete?"), the same as the sketchbook on the front page. It only touches the visitor's own device.
- 8 Dec 2026: AJ's sign-in was built on the branch `aj-signin` and went live with Clive's yes. The artist's door, when it is built, replaces its password with the passcode and the tablet's key (`docs/DOOR.md`), and its Hide becomes the door's hide.
- 8 Dec 2026 (the artist's door, still a plan): the door is built onto AJ's sign-in, not beside it. The password stays as the strong lock, used about once a month on a device; the passcode is the quick one, asked every time. 20i's own lock is not used.
- 8 Dec 2026: leg 0's test page was not put up once the live sign-in had answered its questions. It is kept, unsent, on a branch on Clive's computer only (`door-leg0-unsent`).
- 8 Dec 2026 (the sketchbook login, leg 1): it is a second sign-in beside AJ's, not a change to hers. AJ's sign-in looks after the site (hide and show); a sketchbook login only says whose sketchbook it is, and has no power over the site. Whether the two become one is for Clive, with the artist's door.
- 8 Dec 2026: the invite word is set on AJ's sign-in page by whoever is signed in as AJ, the same way the password was chosen: on the site, kept scrambled, never in the project or the chat. At least 6 letters or numbers; capitals and extra spaces do not matter.
- 8 Dec 2026: one invite word makes one login and is then used up, so a word that gets about cannot be used twice. With no word set, sign-up is shut. That is how "just AJ at first" is kept.
- 8 Dec 2026: a sketchbook name is 2 to 24 letters, numbers, spaces, dashes or underscores, and "AJ" and "aj" are the same name. The page asks for a made-up name, not a full name. A password is at least 8 characters and cannot be the invite word or the name.
- 8 Dec 2026: five wrong passwords rest that sketchbook name for 15 minutes; forty across all names rest every sketchbook sign-in; five wrong invite words rest sign-up. A name that does not exist gets the same answer as a wrong password, and a wrong invite word says nothing about names. Nothing about the person guessing is kept, not even where they came from.
- 8 Dec 2026: a sketchbook sign-in lasts 30 days on a device, on up to five devices, and there can be at most 50 logins. The same numbers as AJ's sign-in where there is one.
- 8 Dec 2026: the login page (`locker.html`) is linked only from AJ's sign-in page, and there is no button for it in the header. A visitor is never offered it. `tools/check.sh` fails if a link is added anywhere else.
- 8 Dec 2026: the code went into the two files the sign-in already has (`public/api/aj.php`, `public/js/aj.js`) and not into new ones, so the rule "one program on the server, one script that talks to it" was not loosened. It has a second cookie (`qa_locker`) with the same rules as the first.
- 8 Dec 2026: there is no "forgot my password", because there is no email. The README says how Clive resets it while AJ's is the only login.
- 8 Dec 2026: leg 1 was built on the branch `claude/qriousart-login-locker-926dd7` and waited for Clive's yes before it went onto the live site.
- 8 Dec 2026 (Edit on the timeline; Clive: "edit buttons on the timeline and when she goes to edit also save a snapshot of the old one"): Edit is on "My timeline" only, the pieces on the device. AJ's published pieces are files in the project and cannot be changed from the site.
- 8 Dec 2026: the old one is kept as a piece of its own, marked "Older version" and shown straight under its piece on "My timeline" only. It is left out of the front page, the pads and the desks. An older version has Delete but no Edit.
- 8 Dec 2026: pressing Edit twice with nothing changed in between keeps one old copy, not two. Edit keeps the old one for paper pieces too, though a paper piece is big.
- 8 Dec 2026: only Edit on the timeline keeps the old one. "Open" on the front page and "Keep drawing" after a replay open a drawing as before, with no copy kept.
- 8 Dec 2026 (the sketchbook login, leg 2; Clive: "and then build leg 2", after the plan): studio drawings only, by a tap, 3 MB a drawing, 40 drawings and 40 MB a locker, and "Take out" really deletes the server's copy. These were the plan's four choices and Clive did not change them.
- 8 Dec 2026: the server refuses anything that is not a studio drawing: a paper piece, an empty drawing, an id shaped like a path, and any drawing with a piece of text over 2000 characters in it (a photo or a sound tucked inside would be one).
- 8 Dec 2026: a locker's folder carries the day its login was made, so a login made again under an old name (after a forgotten password) starts with an empty locker and never inherits the old one. The old folder stays in the private drawer until Clive deletes it.
- 8 Dec 2026: an older version cannot be sent to the locker, and nothing is sent when a drawing changes. A drawing changed since it was sent says "In my locker: an older copy" and offers "Send the newer one".
- 8 Dec 2026: deleting a drawing from a device leaves its locker copy alone, and the page says so. The login page lists what is in the locker and can take a drawing out, so a copy can be removed from any signed-in device.
- 8 Dec 2026: leg 2 was built on the branch `claude/qriousart-login-leg-2-4a4f16` and waited for Clive's yes ("Yes, go live", 8 Dec 2026) before it went onto the live site. Two new switches: `edit` and `lockerkeep`.
