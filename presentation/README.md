# Presentation: Invariant, property-based testing

By Muhammad Hasan Alam (CSC-23F-012), submitted to Sir Fayaz.

## PowerPoint file (main copy)
**`Invariant-STQA-Presentation.pptx`**: 11 short slides in the dark "Obsidian" design, plain explanations with no code. Every slide is native PowerPoint content, so all text can be edited.
- **Start:** press **F5** (Slide Show).
- **Next slide:** one click, or the right arrow key. The slide comes in with a fade or push transition.
- **Animations:** the slide's content then animates in by itself, using PowerPoint's own entrance effects (Float In, Zoom, Wipe, Fade). No extra clicks are needed.
- **Speaker notes:** a short script for each slide is in the notes. Use Presenter View to see them.
- **Live demo (optional):** start the app with `invariant\start-invariant.bat` before presenting. Slide 3 has a screenshot of the dashboard.
- **Fonts:** Segoe UI, Consolas and Georgia, which come with Windows. On a Mac, PowerPoint uses similar fonts instead.

## Explainer video (for you, not for the audience)
**`Invariant-Explainer-Video.mp4`** (8 min, voice + subtitles) is a tour of the website, then every slide explained in simple words with what to say. It is built by `_build/video/make_video.py`; the words are in `_build/video/script.py`.

## Online copy
https://claude.ai/artifact/CqTLkwsmrGyqmh6gEqGBZv: the earlier, longer 16-slide version as a web page. Open it and press **Present**.

## Files
- `deck-source/`: backup copy of the online deck's files (HTML slides and CSS).
- `_build/build-pptx.js`: builds the .pptx, plus `preview.html` for checking the layout.
  - Needs Node with the `pptxgenjs` and `jszip` packages; set `NODE_PATH` to their `node_modules` folder.
  - Then run `node build-pptx.js`.
- `_build/backgrounds.mjs` and `_build/assets/`: the background images (glows and grid floor).
