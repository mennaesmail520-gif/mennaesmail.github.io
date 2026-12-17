/* ============================================================
   Phonetics: the content the page renders, kept in one place.
   The words are Menna's, from the live Phonetics tab; the sound
   settings are the page's own (everything is synthesised here).
   ============================================================ */
window.PH = (function () {
    'use strict';

    /* ---------- the eight places ---------- */
    /* tip: where the tongue tip / active articulator sits in the side view (SVG units) */
    var places = [
        { id: 'bilabial', en: 'Bilabial', ar: 'شفوي', sounds: '/p/ /b/ /m/', demo: 'p', demoIpa: '/p/', word: 'pin',
          active: 'Both lips', where: 'Both lips together, and the air stops behind them.',
          tip: [292, 192], contact: [318, 182], part: 'lips', manner: 'stop', voiced: false },
        { id: 'labiodental', en: 'Labiodental', ar: 'شفوي سنّي', sounds: '/f/ /v/', demo: 'v', demoIpa: '/v/', word: 'van',
          active: 'Lower lip and the upper front teeth', where: 'The lower lip presses the edge of the top teeth and the air rubs past.',
          tip: [292, 192], contact: [312, 188], part: 'lips', manner: 'fricative', voiced: true },
        { id: 'dental', en: 'Dental', ar: 'أسناني', sounds: '/θ/ /ð/', demo: 'th', demoIpa: '/θ/', word: 'think',
          active: 'Tongue tip between the teeth', where: 'The tip comes out between the front teeth, where Arabic never puts it.',
          tip: [292, 192], contact: [300, 180], part: 'tip', manner: 'fricative', voiced: false },
        { id: 'alveolar', en: 'Alveolar', ar: 'لثوي', sounds: '/t/ /d/ /n/ /l/ /s/ /z/', demo: 't', demoIpa: '/t/', word: 'ten',
          active: 'Tongue tip and the alveolar ridge', where: 'The tip touches the ridge just behind the top teeth.',
          tip: [292, 192], contact: [292, 180], part: 'tip', manner: 'stop', voiced: false },
        { id: 'postalveolar', en: 'Post-alveolar', ar: 'خلف لثوي', sounds: '/ʃ/ /ʒ/ /tʃ/ /dʒ/', demo: 'sh', demoIpa: '/ʃ/', word: 'ship',
          active: 'Blade of the tongue, just behind the ridge', where: 'A little further back than /s/, with the lips a little forward.',
          tip: [292, 192], contact: [266, 181], part: 'blade', manner: 'fricative', voiced: false },
        { id: 'palatal', en: 'Palatal', ar: 'حنكي', sounds: '/j/', demo: 'j', demoIpa: '/j/', word: 'yes',
          active: 'Body of the tongue at the hard palate', where: 'The body of the tongue comes up close to the hard palate, not the tip.',
          tip: [292, 192], contact: [236, 180], part: 'front', manner: 'approximant', voiced: true },
        { id: 'velar', en: 'Velar', ar: 'طبقي', sounds: '/k/ /g/ /ŋ/', demo: 'k', demoIpa: '/k/', word: 'cat',
          active: 'Back of the tongue at the soft palate', where: 'The back of the tongue closes against the soft palate.',
          tip: [292, 192], contact: [206, 170], part: 'back', manner: 'stop', voiced: false },
        { id: 'glottal', en: 'Glottal', ar: 'حنجري', sounds: '/h/', demo: 'h', demoIpa: '/h/', word: 'hat',
          active: 'The vocal folds, with the mouth open', where: 'Nothing in the mouth stops the air: the folds do the work.',
          tip: [292, 192], contact: [186, 299], part: 'folds', manner: 'fricative', voiced: false }
    ];

    /* ---------- the seven habits ---------- */
    var arabic = [
        { id: 'p-b', title: '/p/ against /b/', short: '/p/ and /b/',
          why: 'Arabic has no /p/. The lips are in the right place for both sounds, so the ear hears the nearest sound Arabic does have, /b/, and the voice switches on too early.',
          wrong: '/bɪn/ bin', right: '/pɪn/ pin', sounds: ['/p/', '/b/'], place: 'bilabial',
          cue: 'Hold a hand or a sheet of paper in front of your mouth. /p/ sends a puff that moves it; /b/ does not. The puff is the only thing telling the two apart at the start of a word.',
          drills: [['pin', 'bin'], ['pack', 'back'], ['cap', 'cab'], ['pear', 'bear']] },

        { id: 'v-f', title: '/v/ against /f/', short: '/v/ and /f/',
          why: 'Arabic has /f/ and no /v/ at all. The lower lip and the upper teeth are already in the right place, so the sound comes out right except for the voice: /v/ buzzes, /f/ does not.',
          wrong: '/fæn/ fan', right: '/væn/ van', sounds: ['/v/', '/f/'], place: 'labiodental',
          cue: 'Two fingers on the throat: /v/ buzzes under them, /f/ is silent. Hold the buzz for three seconds before you say the word.',
          drills: [['van', 'fan'], ['vine', 'fine'], ['save', 'safe'], ['very', 'ferry']] },

        { id: 'th', title: '/θ/ and /ð/', short: '/θ/ and /ð/',
          why: 'Arabic /t/, /d/, /s/ and /z/ are all made with the tongue behind the teeth or at the ridge. The English th sounds need the tip further forward, between the teeth, where Arabic never puts it. So the tip stays back and /θ/ turns into /s/ or /t/, /ð/ into /z/ or /d/.',
          wrong: '/sɪŋk/ sink, /deɪ/ day', right: '/θɪŋk/ think, /ðeɪ/ they', sounds: ['/θ/', '/ð/'], place: 'dental',
          cue: 'Let the tip of the tongue show between the teeth, just for a second. If someone facing you cannot see it, the tongue is too far back.',
          drills: [['think', 'sink'], ['three', 'tree'], ['they', 'day'], ['breathe', 'bread']] },

        { id: 'ng', title: '/ŋ/ at the end of -ing', short: '/ŋ/ in -ing',
          why: 'Arabic has no /ŋ/, so the back of the tongue never rests on the soft palate without a /g/ or /k/ after it. Singing comes out sing-ging, and thing can slide all the way to think or thin.',
          wrong: '/ˈsɪŋɡɪŋ/ sing-ging', right: '/ˈsɪŋɪŋ/ singing', sounds: ['/ŋ/'], place: 'velar',
          cue: 'Say sing and hold the last sound with your mouth open. If the back of the tongue lets go, a /g/ pops out; keep it there and only the nose vibrates.',
          drills: [['sing', 'sin'], ['thing', 'thin'], ['singer', 'finger'], ['going', 'goin’']],
          extra: 'The -er words are the trap: singer has no /g/, finger does. Going keeps the /ŋ/; the casual goin’ drops it for /n/, never for /ŋg/.' },

        { id: 'affricates', title: '/tʃ/ against /ʃ/, and /dʒ/ against /ʒ/', short: '/tʃ/, /ʃ/, /dʒ/, /ʒ/',
          why: 'Arabic has /ʃ/, so the hiss is there; what is missing is the stop in front of it that makes /tʃ/. Egyptian Arabic uses /g/ where other dialects use /dʒ/, so joke can come out goke, and the rare English /ʒ/ has no Arabic equivalent at all.',
          wrong: '/ʃeə/ share, /ɡəʊk/ goke', right: '/tʃeə/ chair, /dʒəʊk/ joke', sounds: ['/tʃ/', '/ʃ/', '/dʒ/', '/ʒ/'], place: 'postalveolar',
          cue: 'Start with the tongue in the /t/ position behind the ridge, hold it there for a beat, then release into /ʃ/. That stop plus the hiss is /tʃ/.',
          drills: [['chair', 'share'], ['cheap', 'sheep'], ['joke', 'yoke'], ['choke', 'joke']],
          extra: 'The rare /ʒ/ lives in vision, measure and beige. It is the buzz of /ʃ/, the way /v/ is the buzz of /f/.' },

        { id: 'clusters', title: 'A vowel that should not be there', short: 'Clusters and -ed',
          why: 'Arabic syllables almost never begin with two consonants or end with two, so the mouth breaks the cluster with a short vowel. Spring becomes sipring, school becomes ischool, and walked becomes walk-ed.',
          wrong: '/sɪˈprɪŋ/, /ɪˈskuːl/, /ˈwɔːkɛd/', right: '/sprɪŋ/, /skuːl/, /wɔːkt/', sounds: [], place: null,
          cue: 'Put the two consonants together first with no vowel at all: ss-p, ss-k, ss-t. Then add the rest of the word in front of that block.',
          clusters: [
              { cluster: 'spr', vowel: '/ɪ/', target: 'spring', note: 'sipring becomes spring. The hiss goes straight into the /p/.' },
              { cluster: 'sk', vowel: '/ɪ/', target: 'school', note: 'ischool becomes school. No vowel before the /s/ at the start.' },
              { cluster: 'kt', vowel: '/e/', target: 'walked', note: 'walk-ed becomes walked. The -ed is a /t/ on the end, not a syllable of its own.' }
          ],
          drills: [['spring', 'sipring'], ['school', 'ischool'], ['walked', 'walk-ed']] },

        { id: 'stress', title: 'Stress, and the vowel it swallows', short: 'Stress and /ə/',
          why: 'English stress moves with the word and with the meaning, and the vowels in the unstressed syllables shrink to /ə/. Arabic stress is regular and light, so an English word can come out with every syllable given the same weight, or with the stress on the wrong one.',
          wrong: '/ˈrekɔːd/ (the verb)', right: '/rɪˈkɔːd/ (the verb)', sounds: [], place: null,
          cue: 'Clap on the strong syllable and keep the other syllables quiet and short. The quiet one is not a smaller version of the vowel; it is /ə/, a sound Arabic does not have.',
          stressPairs: [
              { a: 'REcord', b: 'reCORD', note: 'The noun is a RE-cord; the verb is to re-CORD.' },
              { a: 'PREsent', b: 'preSENT', note: 'A PRE-sent is a gift; to pre-SENT is to give it.' },
              { a: 'OBject', b: 'obJECT', note: 'An OB-ject is a thing; to ob-JECT is to disagree.' }
          ],
          schwaWords: ['bənana', 'əbout', 'teachər', 'əgain'] }
    ];

    /* ---------- the clips ---------- */
    var clips = [
        { n: 1, title: '/p/ against /b/: the puff of air', dur: '2:19',
          watch: 'Her lips in the side view: they press together, hold the air, then let it go in one puff. The /p/ and /b/ comparison starts at 0:48.',
          usually: '/bɪn/ bin', inClip: '/pɪn/ pin', badge: '/p/',
          url: 'https://www.youtube.com/watch?v=AZRREr7DqqM',
          credit: 'BBC Learning English, "Voiceless consonant /p/ in \'pack\', \'pan\' & \'pop\'". YouTube, Standard YouTube licence. Nothing is copied into this page.' },
        { n: 2, title: '/v/ against /f/: the buzz, not the hiss', dur: '3:12',
          watch: 'The lower lip tucked under the top teeth, and the buzz in her throat. The /v/ and /f/ comparison starts at 0:51.',
          usually: '/fæn/ fan', inClip: '/væn/ van', badge: '/v/',
          url: 'https://www.youtube.com/watch?v=mO04G0v5a_c',
          credit: 'BBC Learning English, "Voiced consonant /v/ in \'view\', \'heavy\' and \'move\'". YouTube, Standard YouTube licence. Nothing is copied into this page.' },
        { n: 3, title: '/θ/: the tip comes out between the teeth', dur: '1:23',
          watch: 'The first 36 seconds are the position alone: the tongue tip shows between her teeth, first from the side, then from the front.',
          usually: '/sɪŋk/ sink', inClip: '/θɪŋk/ think', badge: '/θ/',
          url: 'https://www.youtube.com/watch?v=b4Aj3k65HSo',
          credit: 'BBC Learning English, "Voiceless consonant /θ/ in \'thin\', \'think\' & \'path\'". YouTube, Standard YouTube licence. Nothing is copied into this page.' },
        { n: 4, title: '/ð/: the same place, with the voice on', dur: '1:15',
          watch: 'The tongue stays where it was for /θ/, and the voice runs underneath. Watch her throat and her tongue tip at the same time.',
          usually: '/deɪ/ day', inClip: '/ðeɪ/ they', badge: '/ð/',
          url: 'https://www.youtube.com/watch?v=tu1t3Fn5Lw8',
          credit: 'BBC Learning English, "Voiced consonant /ð/ in \'this\', \'other\' and \'smooth\'". YouTube, Standard YouTube licence. Nothing is copied into this page.' },
        { n: 5, title: '/ŋ/: the back of the tongue, mouth open', dur: '2:13',
          watch: 'Her mouth stays open while the back of the tongue does the work, and she touches her nose to show where the air leaves. The /ŋ/ and /n/ comparison starts at 1:00.',
          usually: '/sɪn/ sin, or sing with a /g/', inClip: '/sɪŋ/ sing', badge: '/ŋ/',
          url: 'https://www.youtube.com/watch?v=rgWse3tloTw',
          credit: 'BBC Learning English, "Consonant /ŋ/ in \'rung\', \'anger\' and \'thanks\'". YouTube, Standard YouTube licence. Nothing is copied into this page.' },
        { n: 6, title: 'Fast speech: /n/ turns into /m/ before /p/', dur: '3:40',
          watch: 'Tim puts a word that ends in /n/ in front of a word that starts with /p/. Listen at the join: the /n/ moves its place to meet the next sound.',
          usually: 'green park, both words whole', inClip: '/griːm pɑːk/', badge: 'n → m',
          url: 'https://www.youtube.com/watch?v=Yrzg7DDo0ao',
          credit: 'BBC Learning English, "Pronunciation: Assimilation of /n/ followed by /p/". YouTube, Standard YouTube licence. Nothing is copied into this page.' },
        { n: 7, title: 'Fast speech: what happens to \'and\'', dur: '3:48',
          watch: 'Londoners answer Tim\'s questions and the word \'and\' almost disappears: fish \'n\' chips. Listen for a short /ən/ or a single /n/ instead of /ænd/.',
          usually: '/ænd/, fully said every time', inClip: '/ən/, as in fish \'n\' chips', badge: '/ən/',
          url: 'https://www.youtube.com/watch?v=m-lWwRomisk',
          credit: 'BBC Learning English, "Pronunciation: How do fluent speakers pronounce \'and\'?". YouTube, Standard YouTube licence. Nothing is copied into this page.' },
        { n: 8, title: 'The folds that make the voice', dur: '1:02',
          watch: 'A stroboscope films the two folds meeting and opening hundreds of times a second. Watch the small gap that stays open at the back when they close.',
          usually: '/p/ and /b/ sounding the same', inClip: 'folds apart for /p/, together and buzzing for /b/', badge: 'folds',
          local: '/library/assets/stroboscopy-gl8LgSWw.mp4',
          credit: 'James P. Thomas, "Stroboscopy: Normal Female Vocal Cords", published on the VOXDOC - the voicedoctor channel. Licence CC BY 3.0, file at Wikimedia Commons. Resized and re-encoded for this page.',
          creditUrl: 'https://creativecommons.org/licenses/by/3.0/' }
    ];

    /* ---------- intonation ---------- */
    var tunes = [
        { id: 'falling', label: 'Falling', meaning: 'A finished statement.',
          long: 'You are telling me something and closing it. The listener knows there is nothing to answer.',
          points: [[0.06, 0.14], [0.42, 0.3], [0.74, 0.66], [0.96, 0.9]] },
        { id: 'rising', label: 'Rising', meaning: 'A yes-no question.',
          long: 'Open. A real question, and you need an answer from me.',
          points: [[0.06, 0.82], [0.42, 0.62], [0.74, 0.34], [0.96, 0.1]] },
        { id: 'fallrise', label: 'Fall-rise', meaning: 'Not finished, or doubtful.',
          long: 'Not finished. Something is coming after it, or you want me to agree without asking me a question.',
          points: [[0.06, 0.2], [0.34, 0.62], [0.62, 0.7], [0.96, 0.24]] },
        { id: 'risefall', label: 'Rise-fall', meaning: 'A strong reaction.',
          long: 'Surprise, admiration, or disbelief. The voice climbs and then drops hard.',
          points: [[0.06, 0.7], [0.4, 0.12], [0.66, 0.24], [0.96, 0.86]] },
        { id: 'level', label: 'Level', meaning: 'No movement at all.',
          long: 'The voice stays where it is. English reads that as flat, tired or uninterested, or as one item in a list that has not finished.',
          points: [[0.06, 0.5], [0.4, 0.48], [0.72, 0.52], [0.96, 0.5]] }
    ];

    var fourMeanings = [
        { id: 'falling', label: 'Falling', kicker: 'A finished statement',
          says: 'Finished. You are telling me, not asking, and there is nothing for me to answer.',
          when: 'You have booked a table for two and you are telling her the seat is hers.' },
        { id: 'rising', label: 'Rising', kicker: 'A yes-no question',
          says: 'Open. A real question, and you need an answer from me.',
          when: 'You have not heard from her all week and you need to know whether she is coming.' },
        { id: 'fallrise', label: 'Fall-rise', kicker: 'Not finished, or doubtful',
          says: 'Not finished. Something is coming after it, or you want me to agree without asking me a question.',
          when: 'You are about to add a condition: you are coming, but not before eight.' },
        { id: 'risefall', label: 'Rise-fall', kicker: 'A strong reaction',
          says: 'A strong reaction: surprise, admiration, or disbelief.',
          when: 'She tells you she is flying in from Cairo for one night, and you are impressed.' }
    ];

    var stressWords = [
        { w: 'I', meaning: 'Not me. Somebody else said it, and you are pushing the blame off yourself.' },
        { w: "didn't", meaning: 'You are denying that you said it at all, whoever heard it.' },
        { w: 'say', meaning: 'You did not say it, though you may have hinted at it.' },
        { w: 'he', meaning: 'Not him. You are pointing at somebody else.' },
        { w: 'stole', meaning: 'He did not steal it. He borrowed it, or found it, or picked it up by mistake.' },
        { w: 'the', meaning: 'Not that money. Some other money.' },
        { w: 'money', meaning: 'Not the money. Something else of his.' }
    ];

    var sarcasm = [
        { id: 'sincere', label: 'Sincere', kicker: 'The tune agrees with the words',
          line: 'Oh, brilliant',
          says: 'High start, wide fall, quick finish. She is pleased, and she means it.',
          detail: 'The tune starts high on "Oh", peaks on "bril", then drops fast to the floor. A wide range and a quick ending are what a real reaction sounds like.',
          points: [[0.04, 0.1], [0.3, 0.24], [0.58, 0.46], [0.98, 0.94]] },
        { id: 'sarcastic', label: 'Sarcastic', kicker: 'The tune says the opposite',
          line: 'Oh, brilliant',
          says: 'Low, flat and slow. The words say pleased; the melody says nothing here is fine.',
          detail: 'The tune stays low and narrow across "Oh, bril", then the fall on the last syllable drops the whole way in one movement. No lift, no sparkle, nowhere to go.',
          points: [[0.04, 0.56], [0.3, 0.54], [0.58, 0.58], [0.98, 0.96]] }
    ];

    var sarcasmFive = [
        { phrase: 'Oh, brilliant.', sincere: 'High, bright and quick, with a wide fall that lands soft. A real reaction to good news.',
          sarcastic: 'Low and flat, or a wide rise-fall that lands too hard. The words cheer; the tune does not.',
          when: 'The printer jams for the third time, or the plan you were counting on falls apart in front of you.' },
        { phrase: 'Yeah, right.', sincere: 'A short, even fall. "Yes, that is correct": you are agreeing with a fact, not doubting it.',
          sarcastic: 'Level and low, often drawn out on "yeah". The words agree and the tune refuses: "I do not believe you."',
          when: 'Someone offers you an excuse you have heard before.' },
        { phrase: 'Good luck with that.', sincere: 'An ordinary fall with the peak on "luck". Real good wishes before something hard: an exam, a first day.',
          sarcastic: 'Bright and level, or a cheerful rise that stops short. The tune has already decided it will not work.',
          when: 'A friend says she will tidy the whole room in ten minutes.' },
        { phrase: "Well, that's just great.", sincere: 'Warm, peak on "great", a fall that lands softly. Rare, but real: something good has just happened.',
          sarcastic: 'A long, heavy fall on "great", the vowel stretched. Something bad has just happened and everyone knows it.',
          when: 'The bus pulls away from the stop as you reach it.' },
        { phrase: 'Sure it will.', sincere: 'A falling, settled tune on "will". You believe it, and you are reassuring me.',
          sarcastic: 'Level and low, or a rise-fall on "will" that lands hard. You do not believe a word of it.',
          when: 'Someone promises the website will be back up tonight.' }
    ];

    /* ---------- connected speech ---------- */
    var linking = [
        { phrase: 'turn it off', words: [['turn', '/tɜːn/'], ['it', '/ɪt/'], ['off', '/ɒf/']],
          joined: '/tɜː.nɪ.tɒf/', moved: 'The /n/ of turn starts the next word, and the /t/ of it starts the one after.' },
        { phrase: 'far away', words: [['far', '/fɑː/'], ['away', '/əˈweɪ/']],
          joined: '/fɑː.rəˈweɪ/', moved: 'An /r/ that is silent on its own comes back to join the vowel: far away.' },
        { phrase: 'I am', words: [['I', '/aɪ/'], ['am', '/æm/']],
          joined: '/aɪ.jæm/', moved: 'Nothing moves here: a /j/ appears, because the tongue finishes /aɪ/ high and front, which is the /j/ position.' },
        { phrase: 'go on', words: [['go', '/ɡəʊ/'], ['on', '/ɒn/']],
          joined: '/ɡəʊ.wɒn/', moved: 'A /w/ appears, because the lips finish /əʊ/ rounded, which is the /w/ position.' }
    ];

    var weakLine = [
        { w: 'I', strong: 'aɪ', weak: null },
        { w: 'can', strong: 'kæn', weak: 'kən', why: 'Not stressed, so the vowel flattens to /ə/ and the /n/ leans on the next word.' },
        { w: 'go', strong: 'ɡəʊ', weak: null },
        { w: 'to', strong: 'tuː', weak: 'tə', why: 'The vowel shortens to /ə/. Before a vowel it keeps /tʊ/: to ask.' },
        { w: 'the', strong: 'ðiː', weak: 'ðə', why: 'The long /iː/ is the strong form, for emphasis or before a vowel: the apple. Before a consonant it is /ðə/.' },
        { w: 'shop', strong: 'ʃɒp', weak: null },
        { w: 'for', strong: 'fɔː', weak: 'fə', why: 'The vowel drops to /ə/. The /r/ only comes back before a vowel: for it.' },
        { w: 'a', strong: 'eɪ', weak: 'ə', why: 'The name of the letter is never said in a sentence. It is one weak /ə/.' },
        { w: 'cup', strong: 'kʌp', weak: null },
        { w: 'of', strong: 'ɒv', weak: 'əv', why: 'The /v/ stays and the vowel flattens: /əv/.' },
        { w: 'tea', strong: 'tiː', weak: null }
    ];

    var coalescence = [
        { a: 'don\'t', b: 'you', from: '/t/ + /j/', to: '/tʃ/', fast: 'doncha', ipa: '/ˈdəʊntʃə/' },
        { a: 'did', b: 'you', from: '/d/ + /j/', to: '/dʒ/', fast: 'didja', ipa: '/ˈdɪdʒə/' },
        { a: 'got', b: 'you', from: '/t/ + /j/', to: '/tʃ/', fast: 'gotcha', ipa: '/ˈɡɒtʃə/' },
        { a: 'would', b: 'you', from: '/d/ + /j/', to: '/dʒ/', fast: 'wouldja', ipa: '/ˈwʊdʒə/' }
    ];

    var elision = [
        { phrase: 'next day', slow: '/nekst deɪ/', fast: '/neks deɪ/', note: 'The /t/ disappears.',
          why: 'Slowly there is /kst/ and then /d/: four consonants with no vowel between them. Fast speech drops the one in the middle, and nothing is lost, because the /s/ and the /d/ still carry the word. The same /t/ goes in next week, next month, next time.' },
        { phrase: 'big game', slow: '/bɪɡ ɡeɪm/', fast: '/bɪɡːeɪm/', note: 'Two /g/ sounds become one long /g/.',
          why: 'The first /g/ never releases: the tongue closes for it, and the second word closes in the same place before anything is let out. So the two stops are held once and heard as one longer /g/. Big game, good day, black cat all do this.' },
        { phrase: 'handbag', slow: '/hændbæɡ/', fast: '/hæmbæɡ/', note: 'The /d/ disappears between /n/ and /b/.',
          why: 'The /n/ is already made with the tongue in the same area as the /d/, and the /b/ closes both lips. The /d/ in the middle does no work, so it goes: handbag, grandmother, sandwich.' }
    ];

    var thoughtGroups = [
        { label: 'Pause after "said"', parts: ['The teacher said', 'the student is lazy.'],
          means: 'The teacher spoke, and what the teacher said is that the student is lazy.' },
        { label: 'Pause after "teacher" and after "student"', parts: ['The teacher', 'the student', 'is lazy.'],
          means: 'The teacher and the student are both lazy. The words are the same seven; the pause decides who is lazy.' }
    ];

    var twisters = [
        { line: 'She sells seashells by the seashore.', name: 'Seashells', trains: '/s/ against /ʃ/',
          a: ['/s/', '/s/ on the ridge'], b: ['/ʃ/', '/ʃ/ just behind it'], place: 'alveolar',
          cue: 'The tip touches the ridge for /s/ and moves a little back for /ʃ/. Say the pair alone first, see and she, then put it back in the line.' },
        { line: 'Red lorry, yellow lorry.', name: 'Red lorry', trains: '/l/ against /r/',
          a: ['/l/', 'tip on the ridge'], b: ['/r/', 'tip up, never touching'], place: 'alveolar',
          cue: 'For /l/ the tip touches; for /r/ it comes close and curls back without touching. Feel the difference before you speed up.' },
        { line: 'Thirty-three thieves thought they thrilled the throne throughout Thursday.', name: 'Thirty-three thieves', trains: '/θ/ against /s/ and /f/',
          a: ['/θ/', 'tip between the teeth'], b: ['/s/ · /f/', 'tip behind the teeth, or lip on teeth'], place: 'dental',
          cue: 'Let the tip show between the teeth for every th. If it hides, the line turns into sirty-three.' },
        { line: 'Very well, very well.', name: 'Very well', trains: '/v/ against /w/',
          a: ['/v/', 'lip on the top teeth, buzzing'], b: ['/w/', 'both lips round, no teeth'], place: 'labiodental',
          cue: 'Teeth on lip for /v/, lips alone and round for /w/. Two fingers on the throat for the buzz.' },
        { line: 'Unique New York.', name: 'Unique New York', trains: '/j/ against /n/',
          a: ['/j/', 'body of the tongue at the palate'], b: ['/n/', 'tip on the ridge, air through the nose'], place: 'palatal',
          cue: 'The two sounds are made in different places: the body of the tongue for /j/, the tip for /n/. Keep them apart and the line stays clean.' },
        { line: 'Peter Piper picked a peck of pickled pepper.', name: 'Peter Piper', trains: 'the /p/ release, again and again',
          a: ['/p/', 'lips shut, then a puff'], b: ['no voice', 'the folds stay still'], place: 'bilabial',
          cue: 'Every /p/ is a small explosion. If the puffs stop, the lips have gone soft and the line turns into a mumble.' },
        { line: "The sixth sheikh's sheep is sick.", name: "The sixth sheikh's sheep", trains: '/s/ against /ʃ/, inside a cluster',
          a: ['/s/', 'in sixth, sick'], b: ['/ʃ/', 'in sheikh, sheep'], place: 'postalveolar',
          cue: 'The hard part is /ksθs/ in sixth. Say it alone, then the whole line. The /ʃ/ in sheikh and sheep pulls the tip back.' }
    ];

    return {
        places: places, arabic: arabic, clips: clips, tunes: tunes, fourMeanings: fourMeanings,
        stressWords: stressWords, sarcasm: sarcasm, sarcasmFive: sarcasmFive, linking: linking,
        weakLine: weakLine, coalescence: coalescence, elision: elision,
        thoughtGroups: thoughtGroups, twisters: twisters,
        vowels: [ { "id": "i:", "ipa": "iː", "kind": "long", "chart": [ 0.05, 0.06 ], "height": "Close", "backness": "front", "rounded": false, "tongue": "Tongue high and forward, the body close under the hard palate. This is the highest front position English uses.", "lips": "Lips spread wide, close to a smile.", "examples": [ { "before": "s", "target": "ee", "after": "" }, { "before": "sh", "target": "ee", "after": "p" }, { "before": "mach", "target": "i", "after": "ne" } ] }, { "id": "i", "ipa": "ɪ", "kind": "short", "chart": [ 0.16, 0.24 ], "height": "Near-close", "backness": "near-front", "rounded": false, "tongue": "Tongue high and forward, but a little lower and a little further back than /iː/.", "lips": "Lips relaxed and slightly spread, not as wide as for /iː/.", "examples": [ { "before": "s", "target": "i", "after": "t" }, { "before": "f", "target": "i", "after": "sh" }, { "before": "b", "target": "u", "after": "sy" } ] }, { "id": "e", "ipa": "e", "kind": "short", "chart": [ 0.1, 0.44 ], "height": "Close-mid", "backness": "front", "rounded": false, "tongue": "Tongue at mid height, forward in the mouth, one step lower than /ɪ/.", "lips": "Lips relaxed and slightly spread.", "examples": [ { "before": "b", "target": "e", "after": "d" }, { "before": "h", "target": "ea", "after": "d" }, { "before": "s", "target": "ai", "after": "d" } ] }, { "id": "ae", "ipa": "æ", "kind": "short", "chart": [ 0.12, 0.7 ], "height": "Near-open", "backness": "front", "rounded": false, "tongue": "Tongue low and forward, with the jaw dropped well open.", "lips": "Lips spread and flat, never rounded.", "examples": [ { "before": "c", "target": "a", "after": "t" }, { "before": "h", "target": "a", "after": "nd" }, { "before": "bl", "target": "a", "after": "ck" } ] }, { "id": "v", "ipa": "ʌ", "kind": "short", "chart": [ 0.56, 0.74 ], "height": "Open-mid", "backness": "central", "rounded": false, "tongue": "Tongue low in the middle of the mouth, neither forward nor back.", "lips": "Lips relaxed and a little apart.", "examples": [ { "before": "c", "target": "u", "after": "p" }, { "before": "l", "target": "o", "after": "ve" }, { "before": "m", "target": "o", "after": "ney" } ] }, { "id": "o", "ipa": "ɒ", "kind": "short", "chart": [ 0.9, 0.8 ], "height": "Open", "backness": "back", "rounded": true, "tongue": "Tongue low and back, with the jaw wide open.", "lips": "Lips lightly rounded.", "examples": [ { "before": "h", "target": "o", "after": "t" }, { "before": "cl", "target": "o", "after": "ck" }, { "before": "w", "target": "a", "after": "sh" } ] }, { "id": "u", "ipa": "ʊ", "kind": "short", "chart": [ 0.82, 0.24 ], "height": "Near-close", "backness": "near-back", "rounded": true, "tongue": "Tongue high, but a little forward of /uː/ and not as far back.", "lips": "Lips loosely rounded, less tight than for /uː/.", "examples": [ { "before": "b", "target": "oo", "after": "k" }, { "before": "p", "target": "u", "after": "t" }, { "before": "c", "target": "oul", "after": "d" } ] }, { "id": "schwa", "ipa": "ə", "kind": "short", "chart": [ 0.62, 0.58 ], "height": "Mid", "backness": "central", "rounded": false, "tongue": "Tongue relaxed in the middle of the mouth, neither high nor low. It is the sound of an unstressed syllable.", "lips": "Lips neutral, doing nothing at all.", "examples": [ { "before": "", "target": "a", "after": "bout" }, { "before": "teach", "target": "er", "after": "" }, { "before": "sof", "target": "a", "after": "" } ] }, { "id": "a:", "ipa": "ɑː", "kind": "long", "chart": [ 0.8, 0.94 ], "height": "Open", "backness": "back", "rounded": false, "tongue": "Tongue low and pulled back, with the jaw wide.", "lips": "Lips open and unrounded.", "examples": [ { "before": "c", "target": "ar", "after": "" }, { "before": "f", "target": "ather", "after": "" }, { "before": "c", "target": "alm", "after": "" } ] }, { "id": "o:", "ipa": "ɔː", "kind": "long", "chart": [ 0.84, 0.62 ], "height": "Open-mid", "backness": "back", "rounded": true, "tongue": "Tongue at mid-low height, back in the mouth.", "lips": "Lips firmly rounded and pushed forward.", "examples": [ { "before": "d", "target": "oor", "after": "" }, { "before": "t", "target": "alk", "after": "" }, { "before": "f", "target": "our", "after": "" } ] }, { "id": "u:", "ipa": "uː", "kind": "long", "chart": [ 0.95, 0.06 ], "height": "Close", "backness": "back", "rounded": true, "tongue": "Tongue high and back, the body close under the soft palate.", "lips": "Lips tightly rounded and pushed well forward.", "examples": [ { "before": "f", "target": "oo", "after": "d" }, { "before": "bl", "target": "ue", "after": "" }, { "before": "J", "target": "u", "after": "ne" } ] }, { "id": "er:", "ipa": "ɜː", "kind": "long", "chart": [ 0.44, 0.5 ], "height": "Mid", "backness": "central", "rounded": false, "tongue": "Tongue in the middle of the mouth at mid height, held there longer than /ə/.", "lips": "Lips neutral and slightly spread.", "examples": [ { "before": "b", "target": "ir", "after": "d" }, { "before": "n", "target": "ur", "after": "se" }, { "before": "w", "target": "or", "after": "k" } ] }, { "id": "ei", "ipa": "eɪ", "kind": "diphthong", "chart": [ 0.1, 0.44 ], "chartTo": [ 0.16, 0.24 ], "height": "Close-mid", "backness": "front", "rounded": false, "tongue": "Starts at /e/ and glides up to /ɪ/. The tongue rises and moves a little further back.", "lips": "Lips stay relaxed and spread through the whole glide.", "glide": "e → ɪ", "examples": [ { "before": "d", "target": "ay", "after": "" }, { "before": "n", "target": "a", "after": "me" }, { "before": "", "target": "e", "after": "ight" } ] }, { "id": "ai", "ipa": "aɪ", "kind": "diphthong", "chart": [ 0.08, 0.92 ], "chartTo": [ 0.16, 0.24 ], "height": "Open", "backness": "front", "rounded": false, "tongue": "Starts low and front at /a/ and glides up to /ɪ/. The jaw closes as the tongue rises.", "lips": "Lips start wide and spread, and stay unrounded.", "glide": "a → ɪ", "examples": [ { "before": "m", "target": "y", "after": "" }, { "before": "t", "target": "i", "after": "me" }, { "before": "l", "target": "ight", "after": "" } ] }, { "id": "oi", "ipa": "ɔɪ", "kind": "diphthong", "chart": [ 0.84, 0.62 ], "chartTo": [ 0.16, 0.24 ], "height": "Open-mid", "backness": "back", "rounded": true, "tongue": "Starts at /ɔː/ at the back, then glides forward and up to /ɪ/.", "lips": "Lips start rounded, then spread as the glide reaches /ɪ/.", "glide": "ɔ → ɪ", "examples": [ { "before": "b", "target": "oy", "after": "" }, { "before": "c", "target": "oi", "after": "n" }, { "before": "n", "target": "oi", "after": "se" } ] }, { "id": "au", "ipa": "aʊ", "kind": "diphthong", "chart": [ 0.08, 0.92 ], "chartTo": [ 0.82, 0.24 ], "height": "Open", "backness": "front", "rounded": false, "tongue": "Starts low and front at /a/, then glides back and up to /ʊ/.", "lips": "Lips start unrounded, then round as the glide reaches /ʊ/.", "glide": "a → ʊ", "examples": [ { "before": "n", "target": "ow", "after": "" }, { "before": "h", "target": "ou", "after": "se" }, { "before": "t", "target": "ow", "after": "n" } ] }, { "id": "eu", "ipa": "əʊ", "kind": "diphthong", "chart": [ 0.62, 0.58 ], "chartTo": [ 0.82, 0.24 ], "height": "Mid", "backness": "central", "rounded": false, "tongue": "Starts in the middle at /ə/, then glides back and up to /ʊ/.", "lips": "Lips start neutral, then round at the end.", "glide": "ə → ʊ", "examples": [ { "before": "g", "target": "o", "after": "" }, { "before": "h", "target": "o", "after": "me" }, { "before": "b", "target": "oa", "after": "t" } ] }, { "id": "ie", "ipa": "ɪə", "kind": "diphthong", "chart": [ 0.16, 0.24 ], "chartTo": [ 0.62, 0.58 ], "height": "Near-close", "backness": "near-front", "rounded": false, "tongue": "Starts at /ɪ/ high at the front, then glides down and back to /ə/.", "lips": "Lips start spread, then relax to neutral.", "glide": "ɪ → ə", "examples": [ { "before": "h", "target": "ere", "after": "" }, { "before": "n", "target": "ear", "after": "" }, { "before": "b", "target": "eard", "after": "" } ] }, { "id": "ee", "ipa": "eə", "kind": "diphthong", "chart": [ 0.1, 0.44 ], "chartTo": [ 0.62, 0.58 ], "height": "Close-mid", "backness": "front", "rounded": false, "tongue": "Starts at /e/ at the front, then glides down and back to /ə/.", "lips": "Lips start slightly spread, then relax.", "glide": "e → ə", "examples": [ { "before": "h", "target": "air", "after": "" }, { "before": "c", "target": "are", "after": "" }, { "before": "th", "target": "ere", "after": "" } ] }, { "id": "ue", "ipa": "ʊə", "kind": "diphthong", "chart": [ 0.82, 0.24 ], "chartTo": [ 0.62, 0.58 ], "height": "Near-close", "backness": "near-back", "rounded": true, "tongue": "Starts at /ʊ/ with the tongue high at the back, then glides forward and down to /ə/.", "lips": "Lips start rounded, then unround.", "glide": "ʊ → ə", "examples": [ { "before": "t", "target": "our", "after": "" }, { "before": "p", "target": "ure", "after": "" }, { "before": "c", "target": "ure", "after": "" } ] } ]
    };
})();
