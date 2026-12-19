Phonics: the section, how to publish it, and how to put your own voice in it
============================================================================

What this is
------------
A new section of the site, at /phonics/, for children of four to seven.
It teaches the sounds of English in the order the evidence supports, gives a
child fifteen lessons that only ever use sounds already met, and gives a
teacher the whole method on one page plus a five-minute check with a record
sheet that prints.

Three pages:

  /phonics/           the section itself: the chart of sounds, the order, the
                      five steps of a session, the evidence, and the sources
  /phonics/lessons/   the child's path: fifteen lessons
  /phonics/teach/     for the teacher and the school: the sequence, the
                      session, how to say the sounds, the check, the sources


How to publish it
-----------------
1. Download the zip and unzip it into  Documents\GitHub\MENNA-ISMAIL
   When Windows asks, choose "Replace the file in the destination".
2. GitHub Desktop: Summary (required) = the line below, then Commit to main,
   then Push origin.
3. Open https://mennaesmail520-gif.github.io/phonics/ and press Ctrl+Shift+R
   if you still see the old version.

COMMIT SUMMARY

    phonics section for children, with the check and the record sheet

Unzip order: if you still have the "keep site out of search" zip waiting, unzip
that one first and this one second. This zip also carries the noindex line on
every page it touches, so the site stays out of search either way.


What is in the zip
------------------
  phonics/index.html          the section's front page
  phonics/phonics.css         all its styling
  phonics/art.js              the drawings (the same cat and sun as the games)
  phonics/data.js             the sounds, the fifteen lessons, the check items
  phonics/core.js             the sound engine, the voice, progress, helpers
  phonics/front.js            the chart on the front page
  phonics/lessons/index.html  the child's path
  phonics/lessons/lessons.js  the lesson player
  phonics/teach/index.html    the teacher's page
  phonics/teach/teach.js      the sequence table, the check, the record
  phonics/README.txt          this file
  index.html                  the home page, with a Phonics card under Teaching
  cat/ cv/ dictionary/ games/ library/ subtitles/ terms/ writing/ index.html
                              one line added to the Index menu on each
  assets/search-index.js      three entries so the magnifier finds phonics


What this first version covers
------------------------------
- All the sounds of Phase 2 and Phase 3, in the Letters and Sounds order:
  19 letters, then the digraphs and the vowel sounds, 43 of the 44 sounds of
  English. The /zh/ of "vision" is not here because it has no spelling of its
  own and arrives with Phase 5.
- Fifteen lessons. Phase 2 is lessons 1 to 7, Phase 3 is 8 to 15, and lessons
  7 and 15 are revision with sentences.
- Every word in every lesson was checked by a script: it can only be read with
  the spellings taught up to that lesson. 284 words and every word of every
  sentence passed.
- Blending, segmenting, tricky words, sound buttons, a picture check, and
  sentences to read aloud.
- The check: 44 sound cards, 12 words (6 of them not real words, so they can
  only be read by decoding), 16 tricky words, a result that says where to
  start, and a record sheet that prints on its own.

What is deliberately left for later
-----------------------------------
- Phase 4 (two consonants together: tent, spot, hand) and Phase 5 (the other
  spellings of the same sounds: rain, day, gate). The order for them is on the
  teacher's page, so a school can see where it goes.
- Handwriting: the letter shapes, how to form them, the joins.
- A class list. The check keeps nothing between visits; it prints.
- Your own voice on the sounds. See below.


Your voice on the sounds
------------------------
There is a recording page built for exactly this: open

    https://mennaesmail520-gif.github.io/phonics/record/

It lists every sound with the guidance for saying it cleanly, records, plays
back, keeps or redoes, keeps everything in that browser across sittings, and
exports one zip with a folder inside called phonics/sounds/. Unzip that into
the site folder and push: the section plays your recordings instead of the
browser voice, and any sound you have not recorded falls back on its own.

A ready-made set works too: the same page takes uploaded files, named after the
sound (s.wav, sh.wav, ai.wav, oo-long.wav, th-voiced.wav).

If you would rather do it by hand, the old way still works:
The sounds are made in the browser, the same way the Library's phonetics page
makes them: filtered noise for the sounds that hiss, a buzz for the voice, and
three moving resonances for the vowels. Real words and sentences are spoken by
the device's own English voice.

If you record the sounds yourself, nothing else has to change:
  1. Put the files in  phonics/sounds/  (for example  phonics/sounds/s.mp3).
  2. Open  phonics/core.js  and find the line that begins  var RECORDED = {};
  3. Fill it in, one entry per sound, using the spelling as the key:
         var RECORDED = { s: 'sounds/s.mp3', a: 'sounds/a.mp3', sh: 'sounds/sh.mp3' };
  4. Push. Every button for that sound now plays your recording.

Forty-four short files, one sound each, said on its own with no vowel after
it: sss, not suh.


When the site is ready to be found
----------------------------------
Every page in this zip still carries  <meta name="robots" content="noindex, nofollow">
because the site is under construction. When you want people to find it,
remove that line from these pages too, along with the others.


Where the method comes from
---------------------------
The order of the sounds follows Letters and Sounds (DfES, 2007), Crown
copyright under the Open Government Licence. The argument for systematic
synthetic phonics is from the Rose review (2006), the National Reading Panel
(2000) and the EEF. Nothing is copied from a published scheme: the sounds are
English sounds, the words are ordinary English words, and the drawings were
made for this page. All of it is credited on both pages.
