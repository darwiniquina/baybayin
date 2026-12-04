# Baybayin

A short, Duolingo-style intro to reading and writing Baybayin: 5 lessons, each a short study part (one card per new letter or word) then 7 questions, about 10 minutes.
Three animated hosts teach it: Ba (a living ᜊ), Tarsi the tarsier and Kalabaw the carabao.

Stack: Vite + React + TypeScript, animations with Motion (`motion/react`). No backend: progress (XP, completed lessons) lives in `localStorage`.
Glyphs are real Unicode (U+1700 block) rendered with the Noto Sans Tagalog web font.

## Run

```
npm install
npm run dev     # local dev server
npm test        # logic tests (Node's built-in test runner)
npm run build   # type check + production build into dist/
```

## Where things live

- `src/data/lessons.ts`: all units, lessons and words, plus each lesson's host, tip, demo and the memory hints on study cards. Add content here.
- `src/lib/quiz.ts`: builds the 7 questions for a lesson (pick sound, pick character, build word, draw).
- `src/lib/drawing.ts`: checks a finger or mouse drawing by shape. The drawing must be closest to the
  target among all characters the learner has seen. Virama characters are not drawn: the "+" is too
  close to the o/u dot for this check.
- `src/lib/name.ts`: turns a typed name into Baybayin for the "Write your name" page.
- `src/lib/progress.ts`: XP, unlocking, saving.
- `src/lib/nameCard.ts`: draws the 1080x1920 share picture: the learner's handwritten name, the printed form under it, and the site link. Runs on the device.
- `src/components/Mascot.tsx`: the three characters, each with idle, happy, sad and cheer moods.
- `src/components/Rewards.tsx`: win star, confetti, the combo flame, and the correct-answer and streak celebrations.
- `src/components/ShareName.tsx`: preview of that picture with Share, Copy image, Download and Copy link.
- `src/components/`: also the welcome menu, path, lesson and write-your-name screens.

## Adding a lesson

Add an entry to a unit in `UNITS` with a `host`, a one-line `tip` and a `demo` row that illustrates it. Single characters use
`char(roman, glyph, hint)`, words use `word('ku-bo', hint, ...syllables)`. Lessons unlock in the order they appear. `npm test` checks every lesson still builds valid questions.

## Not yet

Accounts and sync, audio, hearts, daily streaks, leaderboards, camera input, stroke-order checks.
