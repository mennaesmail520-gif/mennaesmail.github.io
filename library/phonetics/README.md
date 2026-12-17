# Phonetics

One page at `/library/phonetics/` that carries the whole Phonetics tab: the eight lessons in her order, every sound made on the page, and the front view of the lips with the puff of air for /p/ against /b/.

Plain HTML, CSS and JavaScript. No build step, no framework, no network request at all: every sound is synthesised in the browser with Web Audio, and the words in the drills use the browser's own English voice.

## Files

```
library/phonetics/index.html      the page and its prose
library/phonetics/phonetics.css   its styles
library/phonetics/data.js         the content the interactive parts render
library/phonetics/quizzes.js      the eight question sets, as they are on the live tab
library/phonetics/phonetics.js    the drawings, the sound engine, the quizzes
library/index.html                your live Library page, with one row added
library-index.diff                the exact difference against the live file
```

## To add it

Unzip at the root of the repo so the files land as `library/phonetics/...`, then commit and push. Nothing else changes, and the app bundle is not touched.
