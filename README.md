# Dictare

An educational browser game about life under communism in Romania, for pupils aged 11 to 18.
Matei, 13 at the start and 14 at the end, is in lower secondary school and takes the rights written in the 1965 Constitution seriously. The player learns what that costs.

The game is in Romanian and English; the button on the first page changes the language, and `?lang=en` opens it in English. Matei, his family and the town are invented; the source of every historical fact shown to the player is in `tests/sources.json`.

**Status:** complete: an opening, seven chapters and the file, planned for about 50 minutes.

## Play locally

```
make serve      # then open http://localhost:8000
```

Plain HTML, CSS and JavaScript modules, no build step and no libraries. Progress stays in the browser.
Playable with the keyboard alone or with the mouse or touch alone.

## Layout

| Path | What it holds |
| --- | --- |
| `content/ro/`, `content/en/` | every line of text and every fact, with the same structure in both languages |
| `js/hand.js` | handwriting drawn from strokes; the shapes of a, r and t belong to the player |
| `js/street.js` | walking, writing on walls and hiding |
| `js/scenes/` | the scenes, in story order: `first`, `cold`, `flat`, `friend`, `home`, `night`, `class`, `taken`, `file`, `end`; `facts` holds the pages between chapters |
| `js/stir.js` | small motions in the drawings: curtains, heads, a shadow at the window, a tired bulb |
| `js/voice.js` | how a voice looks: the name in chalk, the line towards the speaker |
| `tools/render/` | the Blender scenes and the script that turns renders into charcoal drawings |
| `tools/audio/make.py` | the music and part of the effects |
| `tools/audio/cut.py` | the effects cut from real recordings |
| `tests/` | content checks and a play-through on every path |

## Test

```
make test                              # about 25 minutes, one browser at a time
make content                           # texts, facts, sources and files: a second
make play WAYS=careful PARTS="1 2"     # one way of playing, some parts
GAME_LANG=en make play WAYS=careful    # the same, in English
```

Needs Python with Playwright and Chromium in `bin/` (see the `tools` target).

Sound credits: `assets/audio/CREDITS.md`.
