# Dictare

An educational browser game about life under communism in Romania, for pupils aged 11 to 18.
Matei, 14, in his last year of lower secondary school, takes the rights written in the 1965 Constitution seriously. The player learns what that costs.

The game is in Romanian. Matei, his family and the town are invented; the source of every historical fact shown to the player is in `tests/sources.json`.

**Status:** the trial chapter, "Creta" (about ten minutes).

## Play locally

```
make serve      # then open http://localhost:8000
```

Plain HTML, CSS and JavaScript modules, no build step and no libraries. Progress stays in the browser.
Playable with the keyboard alone or with the mouse or touch alone.

## Layout

| Path | What it holds |
| --- | --- |
| `content/` | every line of text and every fact |
| `js/hand.js` | handwriting drawn from strokes; the shapes of a, r and t belong to the player |
| `js/street.js`, `js/scenes/` | walking, writing on walls, hiding, and the scenes |
| `tools/render/` | the Blender scenes and the script that turns renders into charcoal drawings |
| `tools/audio/make.py` | the music and part of the effects |
| `tests/` | content checks and a play-through on every path |

## Test

```
make test
```

Needs Python with Playwright and Chromium in `bin/` (see the `tools` target).

Sound credits: `assets/audio/CREDITS.md`.
