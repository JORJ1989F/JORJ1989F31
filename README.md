# JORJ1989F31: PlaySomething! Beta

## December 30, 2026: one copy of each game

PlaySomething! Beta was removed from this repo so there is one copy of it. Its newest build, the one that was here, is now in [JORJ1989F10](https://github.com/JORJ1989F/JORJ1989F10) (`games/play-something-beta/`), together with the 17 pictures only the F10 copy had. The library opens it from there, and new work on it goes there too.

The working copy of **PlaySomething! Beta**, version 0.9: a cupboard of 263 card, casino, puzzle, board and arcade games, with 15 arcade games rebuilt in 3D. New work on the Beta happens here.

**Play:** https://jorj1989f.github.io/JORJ1989F31/games/play-something-beta/

- Moved on December 28, 2026 from `games/play-something-beta/` in [JORJ1989F19](https://github.com/JORJ1989F/JORJ1989F19), commit `8a54321`.
- Since the move: a bug and memory check of all 263 games with fixes, and a new look for the menus and controls (`games/play-something-beta/ui/`).
- The original, PlaySomething!, is unchanged in [JORJ1989F02](https://github.com/JORJ1989F/JORJ1989F02).
- Saved games carry over: both addresses are on the same site, so they share the same saves.

## Turn the site on

1. Open **Settings**, then **Pages** in this repository.
2. Under **Branch**, choose **main** and **/ (root)**, then **Save**.
3. After a few minutes it is at the address above.

Credits are in `games/play-something-beta/CREDITS.md` and `LICENSES.txt`.

Produced by Jack Orville Rose Jr

## The play box, 4K and the F10 menu

Every game page here loads `games/shared/screen.js` first. It starts the game in a box half as wide and half as high as the screen, sets the picture to 4K detail (full screen is 3840 x 2160, the box is its share of that), and lowers the detail by itself if a game runs slow. Phones and tablets fill the screen and keep the game's own detail.

**Big picture** (fills the window) and **Full screen** are buttons under the box, in the top right corner when there is no box, and Alt+Enter works everywhere. A game with its own box tells `screen.js` about it through `window.Box` (`set()` with either `third` or `mode`).

Press F10, or the button under the box, for the options menu (`games/shared/options.js`): more than 200 settings that work in every game. They cover game speed (slow motion to 8x, pause, frame by frame), shaders and filters (2x to 12x upscaling, SuperEagle, 2xSaI, xBR, CRT screens, palettes, art styles; `games/shared/shaders.js`), world mods for 3D games, sound, key and controller remapping, turbo, on-screen readouts, pictures, video recording and presets. Everything starts as the game was made.

Save states are in the same menu: they keep the game's saved progress in slots in your browser, and can be exported to a file and imported again, for one game or for all of them. Loading one restarts the game from that progress.

Adding a game: put `<script src="../shared/screen.js" data-game="folder-name"></script>` straight after `<head>`.
