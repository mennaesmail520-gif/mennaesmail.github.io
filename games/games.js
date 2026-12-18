/* ============================================================
   Beat the robot — three games for English lessons.
   Same rules as the standalone version: 8 rounds, two levels,
   a robot on the same clock, three speeds.
   ============================================================ */
(function () {
  'use strict';

  var ART = {
    sun: "<svg class=\"gm-art\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\"> <g stroke=\"#F0B33C\" stroke-width=\"7\" stroke-linecap=\"round\"> <path d=\"M60 6 V18\"/><path d=\"M60 102 V114\"/><path d=\"M6 60 H18\"/><path d=\"M102 60 H114\"/> <path d=\"M22 22 L31 31\"/><path d=\"M89 89 L98 98\"/><path d=\"M98 22 L89 31\"/><path d=\"M31 89 L22 98\"/> </g> <circle cx=\"60\" cy=\"60\" r=\"28\" fill=\"#F0B33C\"/></svg>",
    apple: "<svg class=\"gm-art\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\"> <path d=\"M60 36 C42 26 26 42 26 62 C26 84 44 100 60 100 C76 100 94 84 94 62 C94 42 78 26 60 36 Z\" fill=\"#E0604C\"/> <rect x=\"57\" y=\"18\" width=\"6\" height=\"20\" rx=\"3\" fill=\"#7A5A3A\"/> <ellipse cx=\"75\" cy=\"27\" rx=\"13\" ry=\"7\" fill=\"#5AA469\" transform=\"rotate(-20 75 27)\"/></svg>",
    tap: "<svg class=\"gm-art\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\"> <rect x=\"26\" y=\"44\" width=\"50\" height=\"16\" rx=\"8\" fill=\"#9AA7B4\"/> <rect x=\"58\" y=\"52\" width=\"16\" height=\"26\" rx=\"8\" fill=\"#9AA7B4\"/> <rect x=\"34\" y=\"28\" width=\"10\" height=\"20\" rx=\"5\" fill=\"#7C8895\"/> <rect x=\"24\" y=\"22\" width=\"30\" height=\"9\" rx=\"4.5\" fill=\"#7C8895\"/> <path d=\"M66 84 c0 0 -9 11 -9 16 a9 9 0 0 0 18 0 c0 -5 -9 -16 -9 -16 z\" fill=\"#4FA3D1\"/></svg>",
    igloo: "<svg class=\"gm-art\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\"> <path d=\"M16 96 A44 44 0 0 1 104 96 Z\" fill=\"#EDF3F8\" stroke=\"#C3D3DF\" stroke-width=\"3\"/> <path d=\"M24 78 H96 M30 66 H90 M40 54 H80\" stroke=\"#C3D3DF\" stroke-width=\"3\"/> <path d=\"M44 96 v-14 a16 16 0 0 1 32 0 v14 z\" fill=\"#A9BFCF\"/></svg>",
    pig: "<svg class=\"gm-art\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\"> <path d=\"M36 36 L28 16 L52 28 Z\" fill=\"#E88AA4\"/> <path d=\"M84 36 L92 16 L68 28 Z\" fill=\"#E88AA4\"/> <circle cx=\"60\" cy=\"58\" r=\"32\" fill=\"#F2A0B5\"/> <ellipse cx=\"60\" cy=\"72\" rx=\"15\" ry=\"11\" fill=\"#E88AA4\"/> <ellipse cx=\"55\" cy=\"72\" rx=\"2.6\" ry=\"3.4\" fill=\"#B4647F\"/> <ellipse cx=\"65\" cy=\"72\" rx=\"2.6\" ry=\"3.4\" fill=\"#B4647F\"/> <circle cx=\"48\" cy=\"50\" r=\"4\" fill=\"#4A3B3B\"/> <circle cx=\"72\" cy=\"50\" r=\"4\" fill=\"#4A3B3B\"/></svg>",
    net: "<svg class=\"gm-art\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\"> <rect x=\"22\" y=\"22\" width=\"76\" height=\"76\" rx=\"10\" fill=\"#EAF2F8\" stroke=\"#3E7FC1\" stroke-width=\"7\"/> <path d=\"M47 25 V95 M73 25 V95 M25 47 H95 M25 73 H95\" stroke=\"#7FB2DE\" stroke-width=\"4\"/></svg>",
    cat: "<svg class=\"gm-art\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\"> <path d=\"M36 42 L28 18 L54 30 Z\" fill=\"#E8A05A\"/> <path d=\"M84 42 L92 18 L66 30 Z\" fill=\"#E8A05A\"/> <circle cx=\"60\" cy=\"62\" r=\"30\" fill=\"#E8A05A\"/> <circle cx=\"48\" cy=\"56\" r=\"4\" fill=\"#3E2B22\"/> <circle cx=\"72\" cy=\"56\" r=\"4\" fill=\"#3E2B22\"/> <path d=\"M55 68 h10 l-5 7 z\" fill=\"#C9705A\"/> <path d=\"M40 68 H24 M40 74 H26 M80 68 H96 M80 74 H94\" stroke=\"#C9705A\" stroke-width=\"2.6\" stroke-linecap=\"round\"/></svg>",
    kite: "<svg class=\"gm-art\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\"> <path d=\"M60 12 L92 50 L60 92 L28 50 Z\" fill=\"#E0604C\"/> <path d=\"M60 12 V92 M28 50 H92\" stroke=\"#FFF6EA\" stroke-width=\"4\"/> <path d=\"M60 92 q14 12 2 22\" stroke=\"#F0B33C\" stroke-width=\"5\" fill=\"none\" stroke-linecap=\"round\"/></svg>",
    egg: "<svg class=\"gm-art\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\"> <ellipse cx=\"60\" cy=\"62\" rx=\"31\" ry=\"39\" fill=\"#FBF3E2\" stroke=\"#E2D6BE\" stroke-width=\"4\"/></svg>",
    hat: "<svg class=\"gm-art\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\"> <rect x=\"34\" y=\"28\" width=\"52\" height=\"42\" rx=\"7\" fill=\"#3E7FC1\"/> <rect x=\"34\" y=\"56\" width=\"52\" height=\"10\" fill=\"#F0B33C\"/> <rect x=\"14\" y=\"66\" width=\"92\" height=\"13\" rx=\"6.5\" fill=\"#3570AE\"/></svg>",
    rocket: "<svg class=\"gm-art\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\"> <path d=\"M42 62 L24 88 L42 82 Z\" fill=\"#E0604C\"/> <path d=\"M78 62 L96 88 L78 82 Z\" fill=\"#E0604C\"/> <path d=\"M60 10 C76 32 80 54 80 72 H40 C40 54 44 32 60 10 Z\" fill=\"#EDF3F8\" stroke=\"#C3D3DF\" stroke-width=\"3\"/> <circle cx=\"60\" cy=\"42\" r=\"10\" fill=\"#4FA3D1\"/> <path d=\"M52 80 q8 28 8 28 q0 0 8 -28 z\" fill=\"#F0B33C\"/></svg>",
    map: "<svg class=\"gm-art\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\"> <rect x=\"16\" y=\"24\" width=\"88\" height=\"72\" rx=\"4\" fill=\"#F5E7C8\" stroke=\"#D9C49A\" stroke-width=\"3\"/> <path d=\"M45 24 V96 M75 24 V96\" stroke=\"#D9C49A\" stroke-width=\"2\"/> <path d=\"M26 82 q18 -28 38 -16 q18 12 26 -24\" stroke=\"#E0604C\" stroke-width=\"3.5\" fill=\"none\" stroke-dasharray=\"7 6\"/> <path d=\"M80 32 l12 12 M92 32 l-12 12\" stroke=\"#E0604C\" stroke-width=\"4\" stroke-linecap=\"round\"/></svg>",
    dog: "<svg class=\"gm-art\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\"> <ellipse cx=\"30\" cy=\"62\" rx=\"11\" ry=\"21\" fill=\"#8B5E3C\"/> <ellipse cx=\"90\" cy=\"62\" rx=\"11\" ry=\"21\" fill=\"#8B5E3C\"/> <circle cx=\"60\" cy=\"58\" r=\"30\" fill=\"#C98B5A\"/> <ellipse cx=\"60\" cy=\"74\" rx=\"17\" ry=\"12\" fill=\"#E8CBA8\"/> <ellipse cx=\"60\" cy=\"68\" rx=\"6.5\" ry=\"5\" fill=\"#3A2E28\"/> <circle cx=\"48\" cy=\"48\" r=\"4\" fill=\"#3A2E28\"/> <circle cx=\"72\" cy=\"48\" r=\"4\" fill=\"#3A2E28\"/></svg>",
    goat: "<svg class=\"gm-art\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\"> <path d=\"M46 40 q-10 -20 2 -24\" stroke=\"#B9A88A\" stroke-width=\"7\" fill=\"none\" stroke-linecap=\"round\"/> <path d=\"M74 40 q10 -20 -2 -24\" stroke=\"#B9A88A\" stroke-width=\"7\" fill=\"none\" stroke-linecap=\"round\"/> <ellipse cx=\"30\" cy=\"58\" rx=\"11\" ry=\"7\" fill=\"#E4DAC6\"/> <ellipse cx=\"90\" cy=\"58\" rx=\"11\" ry=\"7\" fill=\"#E4DAC6\"/> <ellipse cx=\"60\" cy=\"64\" rx=\"25\" ry=\"29\" fill=\"#F4EFE4\" stroke=\"#D9D0BE\" stroke-width=\"3\"/> <circle cx=\"50\" cy=\"58\" r=\"4\" fill=\"#4A443A\"/> <circle cx=\"70\" cy=\"58\" r=\"4\" fill=\"#4A443A\"/> <ellipse cx=\"60\" cy=\"76\" rx=\"7\" ry=\"5\" fill=\"#D9D0BE\"/> <path d=\"M55 90 l5 16 l5 -16 z\" fill=\"#E4DAC6\"/></svg>",
    orange: "<svg class=\"gm-art\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\"> <circle cx=\"60\" cy=\"66\" r=\"34\" fill=\"#F08A24\"/> <rect x=\"57\" y=\"22\" width=\"6\" height=\"14\" rx=\"3\" fill=\"#7A5A3A\"/> <ellipse cx=\"76\" cy=\"28\" rx=\"13\" ry=\"7\" fill=\"#5AA469\" transform=\"rotate(-18 76 28)\"/> <path d=\"M40 54 a24 24 0 0 1 16 -12\" stroke=\"#F9B45E\" stroke-width=\"5\" fill=\"none\" stroke-linecap=\"round\"/></svg>",
    umbrella: "<svg class=\"gm-art\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\"> <path d=\"M60 66 V92 a11 11 0 0 0 22 0\" stroke=\"#7A5A3A\" stroke-width=\"6\" fill=\"none\" stroke-linecap=\"round\"/> <path d=\"M16 64 A44 44 0 0 1 104 64 Z\" fill=\"#E0604C\"/> <path d=\"M16 64 q11 13 22 0 q11 13 22 0 q11 13 22 0 q11 13 22 0\" fill=\"#E0604C\"/> <rect x=\"57\" y=\"14\" width=\"6\" height=\"12\" rx=\"3\" fill=\"#7A5A3A\"/></svg>",
    leaf: "<svg class=\"gm-art\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\"> <path d=\"M60 14 C88 30 98 62 60 100 C22 62 32 30 60 14 Z\" fill=\"#5AA469\"/> <path d=\"M60 22 V96\" stroke=\"#3F7F52\" stroke-width=\"3.5\"/> <path d=\"M60 44 L44 34 M60 44 L76 34 M60 62 L42 52 M60 62 L78 52 M60 78 L48 70 M60 78 L72 70\" stroke=\"#3F7F52\" stroke-width=\"2.4\"/> <rect x=\"57\" y=\"98\" width=\"6\" height=\"12\" rx=\"3\" fill=\"#7A5A3A\"/></svg>",
    fish: "<svg class=\"gm-art\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\"> <path d=\"M92 60 l24 -20 v40 z\" fill=\"#3E8FC0\"/> <ellipse cx=\"56\" cy=\"60\" rx=\"36\" ry=\"25\" fill=\"#4FA3D1\"/> <path d=\"M50 36 q10 -14 20 -3\" stroke=\"#3E8FC0\" stroke-width=\"6\" fill=\"none\" stroke-linecap=\"round\"/> <circle cx=\"38\" cy=\"54\" r=\"5.5\" fill=\"#FFF6EA\"/> <circle cx=\"38\" cy=\"54\" r=\"2.8\" fill=\"#2B3A44\"/></svg>",
    ball: "<svg class=\"gm-art\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\"> <circle cx=\"60\" cy=\"62\" r=\"36\" fill=\"#F0B33C\"/> <path d=\"M28 48 q32 20 64 0 M28 78 q32 -20 64 0\" stroke=\"#E0604C\" stroke-width=\"7\" fill=\"none\"/></svg>",
    rain: "<svg class=\"gm-art\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\"> <path d=\"M32 66 a17 17 0 0 1 3 -34 a23 23 0 0 1 44 -6 a17 17 0 0 1 8 40 z\" fill=\"#B9CBD8\"/> <path d=\"M40 80 c0 0 -6 8 -6 11 a6 6 0 0 0 12 0 c0 -3 -6 -11 -6 -11 z\" fill=\"#4FA3D1\"/> <path d=\"M62 86 c0 0 -6 8 -6 11 a6 6 0 0 0 12 0 c0 -3 -6 -11 -6 -11 z\" fill=\"#4FA3D1\"/> <path d=\"M84 80 c0 0 -6 8 -6 11 a6 6 0 0 0 12 0 c0 -3 -6 -11 -6 -11 z\" fill=\"#4FA3D1\"/></svg>",
    jam: "<svg class=\"gm-art\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\"> <rect x=\"30\" y=\"24\" width=\"60\" height=\"15\" rx=\"6\" fill=\"#9AA7B4\"/> <rect x=\"34\" y=\"36\" width=\"52\" height=\"68\" rx=\"9\" fill=\"#C0453A\"/> <rect x=\"42\" y=\"58\" width=\"36\" height=\"28\" rx=\"4\" fill=\"#FBF3E2\"/></svg>",
    boat: "<svg class=\"gm-art\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\"> <rect x=\"58\" y=\"22\" width=\"5\" height=\"56\" fill=\"#7A5A3A\"/> <path d=\"M63 26 L94 74 H63 Z\" fill=\"#FBF3E2\" stroke=\"#D9D0BE\" stroke-width=\"3\"/> <path d=\"M18 76 h84 l-13 24 h-58 z\" fill=\"#3E7FC1\"/></svg>",
    pie: "<svg class=\"gm-art\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\"> <path d=\"M20 80 h80 l-11 24 h-58 z\" fill=\"#C9A87A\"/> <ellipse cx=\"60\" cy=\"80\" rx=\"40\" ry=\"13\" fill=\"#C0453A\"/> <path d=\"M30 76 L44 84 M46 75 L60 84 M62 75 L76 84\" stroke=\"#E8C07A\" stroke-width=\"4.5\" stroke-linecap=\"round\"/></svg>",
    tree: "<svg class=\"gm-art\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\"> <rect x=\"53\" y=\"60\" width=\"14\" height=\"50\" rx=\"5\" fill=\"#8B5E3C\"/> <circle cx=\"40\" cy=\"58\" r=\"19\" fill=\"#4F9560\"/> <circle cx=\"80\" cy=\"58\" r=\"19\" fill=\"#4F9560\"/> <circle cx=\"60\" cy=\"44\" r=\"30\" fill=\"#5AA469\"/></svg>",
    fork: "<svg class=\"gm-art\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\"> <rect x=\"44\" y=\"10\" width=\"7\" height=\"26\" rx=\"3.5\" fill=\"#9AA7B4\"/> <rect x=\"56.5\" y=\"10\" width=\"7\" height=\"26\" rx=\"3.5\" fill=\"#9AA7B4\"/> <rect x=\"69\" y=\"10\" width=\"7\" height=\"26\" rx=\"3.5\" fill=\"#9AA7B4\"/> <rect x=\"41\" y=\"32\" width=\"38\" height=\"16\" rx=\"7\" fill=\"#9AA7B4\"/> <rect x=\"54\" y=\"46\" width=\"12\" height=\"66\" rx=\"6\" fill=\"#9AA7B4\"/></svg>",
    zebra: "<svg class=\"gm-art\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\"> <path d=\"M38 36 q-12 12 -5 26\" stroke=\"#3A3A3A\" stroke-width=\"9\" fill=\"none\" stroke-linecap=\"round\"/> <path d=\"M82 36 q12 12 5 26\" stroke=\"#3A3A3A\" stroke-width=\"9\" fill=\"none\" stroke-linecap=\"round\"/> <ellipse cx=\"60\" cy=\"62\" rx=\"26\" ry=\"31\" fill=\"#FBF7F0\" stroke=\"#D9D0BE\" stroke-width=\"3\"/> <path d=\"M46 44 q10 6 0 14 M74 44 q-10 6 0 14 M44 66 q12 5 2 12 M76 66 q-12 5 -2 12\" stroke=\"#3A3A3A\" stroke-width=\"5\" fill=\"none\" stroke-linecap=\"round\"/> <circle cx=\"50\" cy=\"58\" r=\"4\" fill=\"#3A3A3A\"/> <circle cx=\"70\" cy=\"58\" r=\"4\" fill=\"#3A3A3A\"/> <ellipse cx=\"60\" cy=\"82\" rx=\"11\" ry=\"7\" fill=\"#E4DAC6\"/></svg>",
    web: "<svg class=\"gm-art\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\"> <g stroke=\"#8A97A5\" stroke-width=\"3.5\" fill=\"none\"> <path d=\"M60 16 L96 40 L96 82 L60 106 L24 82 L24 40 Z\"/> <path d=\"M60 34 L82 50 L82 74 L60 90 L38 74 L38 50 Z\"/> <path d=\"M60 50 L70 58 L70 70 L60 78 L50 70 L50 58 Z\"/> <path d=\"M60 16 V106 M24 40 L96 82 M96 40 L24 82\"/> </g> <circle cx=\"60\" cy=\"62\" r=\"7\" fill=\"#3A3A3A\"/> <path d=\"M53 58 L44 52 M53 66 L44 72 M67 58 L76 52 M67 66 L76 72\" stroke=\"#3A3A3A\" stroke-width=\"2.6\"/></svg>",
    ring: "<svg class=\"gm-art\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\"> <circle cx=\"60\" cy=\"76\" r=\"25\" fill=\"none\" stroke=\"#F0B33C\" stroke-width=\"10\"/> <path d=\"M60 26 l15 13 l-15 15 l-15 -15 z\" fill=\"#7FC7E8\"/> <path d=\"M45 39 h30\" stroke=\"#5FAFD4\" stroke-width=\"3\"/></svg>",
    van: "<svg class=\"gm-art\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\"> <rect x=\"14\" y=\"38\" width=\"80\" height=\"44\" rx=\"9\" fill=\"#E0604C\"/> <rect x=\"62\" y=\"44\" width=\"26\" height=\"20\" rx=\"4\" fill=\"#BEE3F2\"/> <circle cx=\"36\" cy=\"88\" r=\"11\" fill=\"#3A3A3A\"/><circle cx=\"36\" cy=\"88\" r=\"4.5\" fill=\"#B9CBD8\"/> <circle cx=\"80\" cy=\"88\" r=\"11\" fill=\"#3A3A3A\"/><circle cx=\"80\" cy=\"88\" r=\"4.5\" fill=\"#B9CBD8\"/></svg>",
    moon: "<svg class=\"gm-art\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\"> <path fill-rule=\"evenodd\" d=\"M60 14 a46 46 0 1 0 0.01 0 Z M72 18 a34 34 0 1 0 0.01 0 Z\" fill=\"#F0C64B\"/></svg>",
    book: "<svg class=\"gm-art\" viewBox=\"0 0 120 120\" xmlns=\"http://www.w3.org/2000/svg\"> <rect x=\"24\" y=\"22\" width=\"66\" height=\"78\" rx=\"7\" fill=\"#3E7FC1\"/> <rect x=\"24\" y=\"22\" width=\"14\" height=\"78\" rx=\"7\" fill=\"#3570AE\"/> <rect x=\"40\" y=\"32\" width=\"44\" height=\"58\" rx=\"4\" fill=\"#FBF3E2\"/></svg>"
  };

  var TOTAL_ROUNDS = 8;

  var GAMES = [
    { kind: 'words', name: 'Words', line: 'A picture, pick the word' },
    { kind: 'spell', name: 'Spelling', line: 'Build it before the robot' },
    { kind: 'sent', name: 'Sentences', line: 'Pick the word that fits' }
  ];

  var LEVELS = [
    { level: 1, label: '4–6' },
    { level: 2, label: '7–11' }
  ];

  var PACE = {
    words: [{ think: 6500, acc: 0.55 }, { think: 7000, acc: 0.6 }],
    spell: [{ think: 9000, acc: 0.5 }, { think: 12000, acc: 0.6 }],
    sent: [{ think: 7500, acc: 0.55 }, { think: 8000, acc: 0.6 }]
  };

  var SPEEDS = [
    { name: 'Gentle', line: 'robot is slow', time: 1.55, acc: 0.42 },
    { name: 'Steady', line: 'robot is fair', time: 1, acc: 0.6 },
    { name: 'Fast', line: 'robot is quick', time: 0.65, acc: 0.78 }
  ];

  var WORDS_YOUNG = [
    { word: 'cat', pic: 'cat', wrong: ['hat', 'map'] },
    { word: 'dog', pic: 'dog', wrong: ['dig', 'dot'] },
    { word: 'sun', pic: 'sun', wrong: ['son', 'sit'] },
    { word: 'pig', pic: 'pig', wrong: ['big', 'peg'] },
    { word: 'hat', pic: 'hat', wrong: ['hot', 'hit'] },
    { word: 'map', pic: 'map', wrong: ['mop', 'cap'] },
    { word: 'net', pic: 'net', wrong: ['nut', 'not'] },
    { word: 'jam', pic: 'jam', wrong: ['jet', 'gem'] },
    { word: 'van', pic: 'van', wrong: ['fan', 'vine'] },
    { word: 'web', pic: 'web', wrong: ['wet', 'wig'] },
    { word: 'egg', pic: 'egg', wrong: ['leg', 'bag'] },
    { word: 'fish', pic: 'fish', wrong: ['fist', 'dish'] },
    { word: 'ball', pic: 'ball', wrong: ['bell', 'bill'] },
    { word: 'moon', pic: 'moon', wrong: ['moan', 'man'] },
    { word: 'book', pic: 'book', wrong: ['look', 'back'] },
    { word: 'tree', pic: 'tree', wrong: ['three', 'free'] }
  ];

  var WORDS_OLDER = [
    { word: 'moon', pic: 'moon', wrong: ['moan', 'mean', 'man'] },
    { word: 'boat', pic: 'boat', wrong: ['boot', 'bat', 'beet'] },
    { word: 'tree', pic: 'tree', wrong: ['tray', 'try', 'three'] },
    { word: 'rain', pic: 'rain', wrong: ['ran', 'ring', 'rein'] },
    { word: 'fork', pic: 'fork', wrong: ['folk', 'fort', 'frock'] },
    { word: 'ring', pic: 'ring', wrong: ['rink', 'rang', 'wring'] },
    { word: 'goat', pic: 'goat', wrong: ['got', 'gate', 'gold'] },
    { word: 'leaf', pic: 'leaf', wrong: ['loaf', 'life', 'lift'] },
    { word: 'pie', pic: 'pie', wrong: ['pea', 'pin', 'pine'] },
    { word: 'kite', pic: 'kite', wrong: ['kit', 'cut', 'coat'] },
    { word: 'zebra', pic: 'zebra', wrong: ['zero', 'zip', 'zest'] },
    { word: 'rocket', pic: 'rocket', wrong: ['pocket', 'racket', 'record'] },
    { word: 'book', pic: 'book', wrong: ['buck', 'back', 'bake'] },
    { word: 'fish', pic: 'fish', wrong: ['fist', 'dish', 'fresh'] },
    { word: 'ball', pic: 'ball', wrong: ['bell', 'bill', 'bull'] },
    { word: 'map', pic: 'map', wrong: ['mop', 'cap', 'nap'] }
  ];

  var SPELL_YOUNG = [
    { word: 'cat', pic: 'cat' }, { word: 'dog', pic: 'dog' }, { word: 'sun', pic: 'sun' },
    { word: 'pig', pic: 'pig' }, { word: 'hat', pic: 'hat' }, { word: 'map', pic: 'map' },
    { word: 'net', pic: 'net' }, { word: 'jam', pic: 'jam' }, { word: 'van', pic: 'van' },
    { word: 'web', pic: 'web' }, { word: 'egg', pic: 'egg' }, { word: 'tap', pic: 'tap' }
  ];

  var SPELL_OLDER = [
    { word: 'book', pic: 'book' }, { word: 'fish', pic: 'fish' }, { word: 'ball', pic: 'ball' },
    { word: 'tree', pic: 'tree' }, { word: 'moon', pic: 'moon' }, { word: 'fork', pic: 'fork' },
    { word: 'ring', pic: 'ring' }, { word: 'goat', pic: 'goat' }, { word: 'leaf', pic: 'leaf' },
    { word: 'boat', pic: 'boat' }, { word: 'kite', pic: 'kite' }, { word: 'rain', pic: 'rain' }
  ];

  var SENT_YOUNG = [
    { before: 'The', after: 'says meow.', answer: 'cat', wrong: ['dog', 'sun'], pic: 'cat' },
    { before: 'The', after: 'is hot.', answer: 'sun', wrong: ['hat', 'net'], pic: 'sun' },
    { before: 'I can see the', after: 'in the sky.', answer: 'moon', wrong: ['fish', 'map'], pic: 'moon' },
    { before: 'We read a', after: '.', answer: 'book', wrong: ['ball', 'egg'], pic: 'book' },
    { before: 'The', after: 'can swim.', answer: 'fish', wrong: ['cat', 'tree'], pic: 'fish' },
    { before: 'The', after: 'is red.', answer: 'apple', wrong: ['leaf', 'moon'], pic: 'apple' },
    { before: 'I put on my', after: '.', answer: 'hat', wrong: ['map', 'jam'], pic: 'hat' },
    { before: 'The', after: 'says woof.', answer: 'dog', wrong: ['pig', 'hat'], pic: 'dog' },
    { before: 'The', after: 'is on the water.', answer: 'boat', wrong: ['hat', 'jam'], pic: 'boat' },
    { before: 'I eat', after: 'with bread.', answer: 'jam', wrong: ['net', 'map'], pic: 'jam' },
    { before: 'We go up the', after: '.', answer: 'tree', wrong: ['boat', 'egg'], pic: 'tree' },
    { before: 'I drink', after: 'every morning.', answer: 'milk', wrong: ['bread', 'shoes'] }
  ];

  var SENT_OLDER = [
    { before: 'She', after: 'to school every day.', answer: 'goes', wrong: ['go', 'going'] },
    { before: 'There', after: 'three apples on the table.', answer: 'are', wrong: ['is', 'am'] },
    { before: 'He is taller', after: 'his brother.', answer: 'than', wrong: ['then', 'that'] },
    { before: 'We', after: 'to the park yesterday.', answer: 'went', wrong: ['go', 'going'] },
    { before: 'I have lived here', after: '2019.', answer: 'since', wrong: ['for', 'from'] },
    { before: 'This book is', after: 'than that one.', answer: 'better', wrong: ['good', 'best'] },
    { before: 'She is good', after: 'maths.', answer: 'at', wrong: ['in', 'on'] },
    { before: 'I look forward', after: 'seeing you.', answer: 'to', wrong: ['for', 'at'] },
    { before: 'If it rains, we', after: 'stay at home.', answer: 'will', wrong: ['would', 'are'] },
    { before: 'He', after: 'his homework before dinner.', answer: 'finished', wrong: ['finish', 'finishing'] },
    { before: 'The cat is sleeping', after: 'the sofa.', answer: 'on', wrong: ['at', 'of'] },
    { before: 'They', after: 'playing football now.', answer: 'are', wrong: ['is', 'am'] },
    { before: 'I would like', after: 'water, please.', answer: 'some', wrong: ['any', 'many'] },
    { before: 'She has', after: 'her keys.', answer: 'lost', wrong: ['lose', 'losing'] },
    { before: '', after: 'you like some tea?', answer: 'Would', wrong: ['Are', 'Is'] }
  ];

  /* ---------------------------------------------------------- helpers */

  function shuffle(list) {
    var out = list.slice();
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = out[i]; out[i] = out[j]; out[j] = t;
    }
    return out;
  }

  function pickOne(list, avoid) {
    var fresh = list.filter(function (x) {
      return (x.word || x.answer) !== avoid;
    });
    var pool = fresh.length ? fresh : list;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function wrongLetter(correct) {
    var pool = 'abcdefghijklmnopqrstuvwxyz';
    var ch = pool[Math.floor(Math.random() * pool.length)];
    var guard = 0;
    while (ch === correct && guard++ < 20) ch = pool[Math.floor(Math.random() * pool.length)];
    return ch;
  }

  function makeRound(n, kind, level, avoid, speed) {
    var pace = PACE[kind][level - 1];
    var acc = Math.min(0.95, SPEEDS[speed].acc * (pace.acc / 0.6));
    var base = {
      n: n, kind: kind, word: '', pic: '', before: '', after: '',
      choices: [], bank: [], robotPick: 0,
      robotRight: Math.random() < acc,
      robotWrongAt: -1
    };

    if (kind === 'words') {
      var item = pickOne(level === 1 ? WORDS_YOUNG : WORDS_OLDER, avoid);
      var choices = shuffle([{ label: item.word, pic: item.pic, correct: true }].concat(
        item.wrong.map(function (w) { return { label: w, correct: false }; })
      ));
      var ci = choices.findIndex(function (c) { return c.correct; });
      base.word = item.word;
      base.pic = item.pic;
      base.choices = choices;
      base.robotPick = base.robotRight ? ci : shuffle(choices.map(function (_, i) { return i; })
        .filter(function (i) { return i !== ci; }))[0];
      return base;
    }

    if (kind === 'sent') {
      var s = pickOne(level === 1 ? SENT_YOUNG : SENT_OLDER, avoid);
      var cs = shuffle([{ label: s.answer, correct: true }].concat(
        s.wrong.map(function (w) { return { label: w, correct: false }; })
      ));
      var si = cs.findIndex(function (c) { return c.correct; });
      base.word = s.answer;
      base.pic = s.pic || '';
      base.before = s.before;
      base.after = s.after;
      base.choices = cs;
      base.robotPick = base.robotRight ? si : shuffle(cs.map(function (_, i) { return i; })
        .filter(function (i) { return i !== si; }))[0];
      return base;
    }

    var sp = pickOne(level === 1 ? SPELL_YOUNG : SPELL_OLDER, avoid);
    base.word = sp.word;
    base.pic = sp.pic;
    base.bank = shuffle(sp.word.split(''));
    base.robotWrongAt = base.robotRight ? -1 : Math.floor(Math.random() * sp.word.length);
    return base;
  }

  /* ------------------------------------------------------------ audio */

  var actx = null;
  function tone(freq, ms, type, gain) {
    try {
      if (!actx) {
        var Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return;
        actx = new Ctor();
      }
      if (actx.state === 'suspended') actx.resume();
      var osc = actx.createOscillator();
      var vol = actx.createGain();
      osc.type = type || 'sine';
      osc.frequency.value = freq;
      vol.gain.value = gain || 0.06;
      osc.connect(vol);
      vol.connect(actx.destination);
      osc.start();
      vol.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + ms / 1000);
      osc.stop(actx.currentTime + ms / 1000);
    } catch (e) { /* silence is fine */ }
  }

  function speak(text) {
    try {
      var synth = window.speechSynthesis;
      if (!synth) return;
      synth.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-GB';
      u.rate = 0.78;
      u.pitch = 1.05;
      synth.speak(u);
    } catch (e) { /* silence is fine */ }
  }

  /* ------------------------------------------------------------ state */

  var STORE_KEY = 'menna.games.speed.v1';

  function readSpeed() {
    try {
      var v = parseInt(window.localStorage.getItem(STORE_KEY), 10);
      return (v === 0 || v === 1 || v === 2) ? v : 1;
    } catch (e) { return 1; }
  }

  function writeSpeed(v) {
    try { window.localStorage.setItem(STORE_KEY, String(v)); } catch (e) { /* private mode */ }
  }

  var S = {
    phase: 'start',
    game: 'words',
    level: 1,
    speed: readSpeed(),
    round: null,
    stage: 'asking',
    you: 0,
    robot: 0,
    yourPick: null,
    robotAnswered: false,
    message: '',
    typed: [],
    used: [],
    robotLetters: [],
    robotStuck: false,
    muted: false
  };

  var lastKey = '';
  var laterTimers = [];
  var advanceTimer = null;
  var graceTimer = null;
  var robotTimer = null;
  var done = false;

  var board = document.getElementById('gm-board');
  var foot = document.getElementById('gm-foot');

  function thinkTime() {
    return Math.round(PACE[S.game][S.level - 1].think * SPEEDS[S.speed].time);
  }

  function later(fn, ms) {
    var id = setTimeout(function () {
      if (done) return;
      fn();
    }, ms);
    laterTimers.push(id);
    return id;
  }

  function clearTimers() {
    laterTimers.forEach(function (id) { clearTimeout(id); });
    laterTimers = [];
    clearTimeout(advanceTimer);
    clearTimeout(graceTimer);
    clearTimeout(robotTimer);
    clearInterval(robotTimer);
    advanceTimer = null;
    graceTimer = null;
    robotTimer = null;
  }

  /* ----------------------------------------------------------- render */

  function svg(name, cls) {
    return '<span class="' + (cls || 'gm-pic') + '">' + (ART[name] || '') + '</span>';
  }

  var ROBOT = '<svg viewBox="0 0 64 64" class="gm-robot" aria-hidden="true" focusable="false">' +
    '<rect x="14" y="18" width="36" height="30" rx="9" fill="currentColor"/>' +
    '<rect x="20" y="26" width="24" height="14" rx="7" fill="var(--gm-robot-face)"/>' +
    '<circle cx="27" cy="33" r="3.4" fill="var(--gm-robot-eye)"/><circle cx="37" cy="33" r="3.4" fill="var(--gm-robot-eye)"/>' +
    '<rect x="30" y="8" width="4" height="8" rx="2" fill="currentColor"/>' +
    '<circle cx="32" cy="7" r="4" fill="#e0604c"/>' +
    '<rect x="8" y="30" width="5" height="12" rx="2.5" fill="currentColor"/>' +
    '<rect x="51" y="30" width="5" height="12" rx="2.5" fill="currentColor"/>' +
    '<rect x="22" y="50" width="20" height="4" rx="2" fill="currentColor"/></svg>';

  var KID = '<svg viewBox="0 0 64 64" class="gm-robot gm-star" aria-hidden="true" focusable="false">' +
    '<path d="M32 6 l7.4 15.2 16.6 2.4 -12 11.8 2.9 16.6 -14.9 -7.9 -14.9 7.9 2.9 -16.6 -12 -11.8 16.6 -2.4z" fill="#e8c37a" stroke="#c9a25a" stroke-width="2" stroke-linejoin="round"/>' +
    '<circle cx="26" cy="30" r="2.6" fill="#6b5220"/><circle cx="38" cy="30" r="2.6" fill="#6b5220"/>' +
    '<path d="M26 37 q6 5 12 0" stroke="#6b5220" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>';

  function startScreen() {
    var games = GAMES.map(function (g) {
      return '<button type="button" class="gm-card' + (S.game === g.kind ? ' is-on' : '') + '"' +
        ' data-act="game" data-kind="' + g.kind + '" aria-pressed="' + (S.game === g.kind) + '">' +
        '<b>' + g.name + '</b><span>' + g.line + '</span></button>';
    }).join('');

    var levels = LEVELS.map(function (l) {
      return '<button type="button" class="gm-card gm-card--level' + (S.level === l.level ? ' is-on' : '') + '"' +
        ' data-act="level" data-level="' + l.level + '" aria-pressed="' + (S.level === l.level) + '">' +
        '<b>' + l.label + '</b><span>years</span></button>';
    }).join('');

    var speeds = SPEEDS.map(function (s, i) {
      return '<button type="button" class="gm-card gm-card--speed' + (S.speed === i ? ' is-on' : '') + '"' +
        ' data-act="speed" data-speed="' + i + '" aria-pressed="' + (S.speed === i) + '">' +
        '<b>' + s.name + '</b><span>' + s.line + '</span></button>';
    }).join('');

    return '<div class="gm-panel gm-panel--start">' +
      '<div class="gm-versus">' + KID + '<span class="gm-vs">vs</span>' + ROBOT + '</div>' +
      '<div class="gm-row gm-row--games">' + games + '</div>' +
      '<div class="gm-row gm-row--levels">' + levels + '</div>' +
      '<p class="gm-label">Robot speed</p>' +
      '<div class="gm-row gm-row--speeds">' + speeds + '</div>' +
      '<button type="button" class="gm-play" data-act="play"><span class="gm-tri" aria-hidden="true"></span>Play</button>' +
      '<p class="gm-msg">8 rounds. Tap first, tap right, win the point.</p>' +
      '</div>';
  }

  function choiceButtons(round) {
    return round.choices.map(function (c, i) {
      return '<button type="button" class="gm-choice" data-act="choice" data-i="' + i + '">' +
        '<span class="gm-choice-t">' + c.label + '</span></button>';
    }).join('');
  }

  function roundScreen(round) {
    var head = '<div class="gm-think" id="gm-think"><span style="animation-duration:' + thinkTime() + 'ms"></span></div>' +
      '<div class="gm-score">' +
      '<span class="gm-side">' + KID + '<b id="gm-you">' + S.you + '</b><i>you</i></span>' +
      '<span class="gm-round" id="gm-round">' + round.n + ' / ' + TOTAL_ROUNDS + '</span>' +
      '<span class="gm-side gm-side--robot">' + ROBOT + '<b id="gm-robot">' + S.robot + '</b><i>robot</i></span>' +
      '</div>';

    var body = '';

    if (round.kind === 'words') {
      body = '<div class="gm-prompt">' + svg(round.pic, 'gm-bigpic') +
        '<button type="button" class="gm-say" data-act="say">Say it</button></div>' +
        '<p class="gm-ask">Which word is this?</p>' +
        '<div class="gm-choices" id="gm-choices">' + choiceButtons(round) + '</div>';
    }

    if (round.kind === 'sent') {
      body = '<div class="gm-prompt gm-prompt--sent">' +
        (round.pic ? svg(round.pic, 'gm-sentpic') : '') +
        '<p class="gm-sent">' + (round.before ? '<span>' + round.before + ' </span>' : '') +
        '<span class="gm-blank" id="gm-blank"></span>' +
        (round.after ? '<span> ' + round.after + '</span>' : '') + '</p>' +
        '<button type="button" class="gm-say" data-act="say">Read it</button></div>' +
        '<p class="gm-ask">Which word fits?</p>' +
        '<div class="gm-choices" id="gm-choices">' + choiceButtons(round) + '</div>';
    }

    if (round.kind === 'spell') {
      var botSlots = round.word.split('').map(function (_, i) {
        return '<span class="gm-botslot" data-b="' + i + '"></span>';
      }).join('');
      body = '<div class="gm-prompt gm-prompt--spell">' + svg(round.pic, 'gm-sentpic') +
        '<div class="gm-inline">' +
        '<button type="button" class="gm-say" data-act="say">Say it</button>' +
        '<span class="gm-botrow" aria-hidden="true">' + ROBOT +
        '<span class="gm-botslots">' + botSlots + '</span></span>' +
        '</div>' +
        '<p class="gm-ask gm-ask--tight">Spell it before the robot</p></div>' +
        '<div class="gm-slots" id="gm-slots">' +
        round.word.split('').map(function (_, i) {
          return '<span class="gm-slot" data-s="' + i + '"></span>';
        }).join('') + '</div>' +
        '<div class="gm-bank" id="gm-bank">' +
        round.bank.map(function (ch, i) {
          return '<button type="button" class="gm-letter" data-act="letter" data-i="' + i + '">' + ch + '</button>';
        }).join('') +
        '<button type="button" class="gm-undo" data-act="undo" aria-label="Take back a letter">↩</button>' +
        '</div>';
    }

    return '<div class="gm-panel">' + head + body +
      '<p class="gm-msg" id="gm-msg" aria-live="polite">' + S.message + '</p></div>';
  }

  function resultScreen() {
    var win = S.you > S.robot;
    var draw = S.you === S.robot;
    var confetti = '';
    if (win) {
      var bits = '';
      for (var i = 0; i < 18; i++) {
        bits += '<span style="left:' + ((i * 37) % 100) + '%;animation-delay:' + ((i % 9) * 0.18) +
          's;background:' + ['#e8c37a', '#e0604c', '#8b74f0', '#6e55db'][i % 4] + '"></span>';
      }
      confetti = '<div class="gm-confetti" aria-hidden="true">' + bits + '</div>';
    }
    var line = win ? 'Beat it by ' + (S.you - S.robot) + '. Play again?'
      : draw ? 'One more game to settle it?'
        : 'Close one. Turn the robot down a step and try again.';

    return '<div class="gm-panel gm-panel--result">' + confetti +
      '<p class="gm-trophy" aria-hidden="true">' + (win ? '🏆' : draw ? '🤝' : '🤖') + '</p>' +
      '<h2 class="gm-verdict">' + (win ? 'You win!' : draw ? 'A draw!' : 'The robot wins') + '</h2>' +
      '<p class="gm-final">You <b>' + S.you + '</b> · Robot <b>' + S.robot + '</b></p>' +
      '<p class="gm-msg">' + line + '</p>' +
      '<div class="gm-again">' +
      '<button type="button" class="gm-btn gm-btn--go" data-act="again">Play again</button>' +
      (S.level === 1 ? '<button type="button" class="gm-btn" data-act="level2">Try the 7–11 level</button>' : '') +
      '<button type="button" class="gm-btn gm-btn--ghost" data-act="menu">Pick another game</button>' +
      '</div></div>';
  }

  function render() {
    if (S.phase === 'start') board.innerHTML = startScreen();
    else if (S.phase === 'play') board.innerHTML = roundScreen(S.round);
    else board.innerHTML = resultScreen();
    syncFoot();
  }

  function syncFoot() {
    var g = GAMES.filter(function (x) { return x.kind === S.game; })[0];
    foot.innerHTML = '<p class="gm-note">' + g.name + ': ' + g.line.toLowerCase() +
      '. 4–6 uses short three-letter words and easy sentences; 7–11 uses longer words, near-miss spellings and grammar. ' +
      'If a child loses, set the robot to Gentle. ' +
      '<button type="button" class="gm-sound" data-act="sound">' + (S.muted ? 'Sound off' : 'Sound on') + '</button></p>';
  }

  /* ------------------------------------------------- targeted updates */

  function setMsg(text) {
    S.message = text;
    var el = document.getElementById('gm-msg');
    if (el) el.textContent = text;
  }

  function setScore() {
    var y = document.getElementById('gm-you');
    var r = document.getElementById('gm-robot');
    if (y) y.textContent = S.you;
    if (r) r.textContent = S.robot;
  }

  function stopBar() {
    var bar = document.getElementById('gm-think');
    if (bar) bar.classList.add('is-off');
  }

  function paintTyped() {
    var slots = document.querySelectorAll('#gm-slots .gm-slot');
    for (var i = 0; i < slots.length; i++) {
      slots[i].textContent = S.typed[i] || '';
      slots[i].classList.toggle('is-on', !!S.typed[i]);
    }
    var letters = document.querySelectorAll('#gm-bank .gm-letter');
    for (var j = 0; j < letters.length; j++) {
      var used = S.used.indexOf(j) !== -1;
      letters[j].classList.toggle('is-gone', used);
      letters[j].disabled = used || S.stage !== 'asking';
    }
  }

  function paintRobotLetters() {
    var slots = document.querySelectorAll('#gm-botslots .gm-botslot, .gm-botslot');
    for (var i = 0; i < slots.length; i++) {
      slots[i].textContent = S.robotLetters[i] || '';
    }
  }

  function markChoices() {
    var wrap = document.getElementById('gm-choices');
    if (!wrap) return;
    var round = S.round;
    var kids = wrap.children;
    for (var i = 0; i < kids.length; i++) {
      var c = round.choices[i];
      kids[i].classList.toggle('is-mine', S.yourPick === i);
      kids[i].classList.toggle('is-bot', S.robotAnswered && round.robotPick === i);
      var show = S.stage === 'revealed' || (S.robotAnswered && c.correct);
      kids[i].classList.toggle('is-right', !!show && c.correct);
      kids[i].classList.toggle('is-wrong', !!show && !c.correct);
      kids[i].disabled = S.stage !== 'asking';
    }
    var blank = document.getElementById('gm-blank');
    if (blank) {
      var ok = S.yourPick !== null && round.choices[S.yourPick] && round.choices[S.yourPick].correct;
      blank.textContent = ok ? round.word : '';
      blank.classList.toggle('is-filled', !!ok);
    }
  }

  /* ------------------------------------------------------- round flow */

  function sayRound(round) {
    if (S.muted) return;
    if (round.kind === 'spell') speak(round.word);
    else if (round.kind === 'sent') {
      speak(((round.before || '') + ' mmm ' + (round.after || '')).replace(/\s+/g, ' ').trim());
    }
  }

  function startRound(round) {
    S.round = round;
    S.stage = 'asking';
    S.yourPick = null;
    S.robotAnswered = false;
    S.message = '';
    S.typed = [];
    S.used = [];
    S.robotLetters = [];
    S.robotStuck = false;
    done = false;
    render();
    setTimeout(function () { sayRound(round); }, 220);
    armRobot(round);
  }

  function finishRound(next) {
    clearTimers();
    done = true;
    S.stage = 'revealed';
    stopBar();
    markChoices();
    advanceTimer = setTimeout(function () {
      if (next > TOTAL_ROUNDS) {
        S.phase = 'done';
        render();
        if (!S.muted) {
          tone(523, 120, 'sine');
          setTimeout(function () { tone(659, 120, 'sine'); }, 140);
          setTimeout(function () { tone(784, 220, 'sine'); }, 280);
        }
        return;
      }
      var r = makeRound(next, S.game, S.level, lastKey, S.speed);
      lastKey = r.word;
      startRound(r);
    }, 1900);
  }

  function armRobot(round) {
    var think = thinkTime();

    if (round.kind === 'spell') {
      var letters = round.word.split('');
      var step = Math.max(520, Math.round(think / letters.length));
      var placed = 0;
      robotTimer = setInterval(function () {
        if (done) return;
        if (round.robotWrongAt === placed) {
          S.robotLetters = S.robotLetters.concat([wrongLetter(letters[placed])]);
          S.robotStuck = true;
          paintRobotLetters();
          stopBar();
          setMsg('The robot slipped. Finish the word!');
          if (!S.muted) tone(420, 140, 'triangle');
          clearInterval(robotTimer);
          graceTimer = setTimeout(function () {
            if (done) return;
            setMsg('Nobody scored that one.');
            finishRound(round.n + 1);
          }, 6000);
          return;
        }
        placed += 1;
        S.robotLetters = letters.slice(0, placed);
        paintRobotLetters();
        if (placed >= letters.length) {
          clearInterval(robotTimer);
          S.robotAnswered = true;
          S.robot += 1;
          setScore();
          stopBar();
          setMsg('The robot spelled it first.');
          if (!S.muted) tone(300, 200, 'triangle');
          later(function () { finishRound(round.n + 1); }, 1400);
        }
      }, step);
      return;
    }

    robotTimer = setTimeout(function () {
      if (done) return;
      S.robotAnswered = true;
      if (round.robotRight) {
        S.robot += 1;
        setScore();
        stopBar();
        setMsg('The robot got it first.');
        markChoices();
        if (!S.muted) tone(300, 200, 'triangle');
        later(function () { finishRound(round.n + 1); }, 1400);
      } else {
        setMsg('The robot got it wrong. Quick, you can still win this one.');
        markChoices();
        if (!S.muted) tone(420, 120, 'triangle');
        later(function () { finishRound(round.n + 1); }, 4000);
      }
    }, think);
  }

  function startGame(kind, level, speed) {
    clearTimers();
    S.game = kind;
    S.level = level;
    S.speed = speed;
    S.you = 0;
    S.robot = 0;
    S.phase = 'play';
    var r = makeRound(1, kind, level, '', speed);
    lastKey = r.word;
    tone(660, 90, 'sine');
    startRound(r);
  }

  function pick(i) {
    var round = S.round;
    if (!round || S.stage !== 'asking' || S.yourPick !== null || done) return;
    var right = round.choices[i].correct;
    var robotHad = S.robotAnswered;
    S.yourPick = i;
    if (right) {
      S.you += 1;
      S.robotAnswered = true;
      setScore();
      setMsg(robotHad ? 'Yes! You got it too.' : 'You got it first!');
      if (!S.muted) {
        tone(784, 110, 'sine');
        setTimeout(function () { tone(1046, 160, 'sine'); }, 120);
      }
      markChoices();
      if (round.kind === 'sent') {
        speak(((round.before || '') + ' ' + round.word + ' ' + (round.after || '')).replace(/\s+/g, ' ').trim());
      }
      finishRound(round.n + 1);
    } else {
      setMsg('Not that one. Look again.');
      markChoices();
      if (!S.muted) tone(180, 220, 'sawtooth', 0.05);
      if (S.robotAnswered) {
        done = true;
        later(function () { finishRound(round.n + 1); }, 1200);
      } else {
        setTimeout(function () {
          S.yourPick = null;
          if (S.stage === 'asking') markChoices();
        }, 800);
      }
    }
  }

  function tapLetter(i) {
    var round = S.round;
    if (!round || round.kind !== 'spell' || S.stage !== 'asking' || done) return;
    if (S.used.indexOf(i) !== -1) return;
    S.typed = S.typed.concat([round.bank[i]]);
    S.used = S.used.concat([i]);
    paintTyped();
    if (S.typed.length < round.word.length) return;

    if (S.typed.join('') === round.word) {
      S.you += 1;
      S.robotAnswered = true;
      setScore();
      setMsg(S.robotStuck ? 'You finished it. The robot slipped.' : 'You got it first!');
      if (!S.muted) {
        tone(784, 110, 'sine');
        setTimeout(function () { tone(1046, 160, 'sine'); }, 120);
      }
      finishRound(round.n + 1);
    } else {
      setMsg('Not quite. Try again.');
      var slots = document.getElementById('gm-slots');
      if (slots) slots.classList.add('is-shake');
      if (!S.muted) tone(180, 200, 'sawtooth', 0.05);
      setTimeout(function () {
        S.typed = [];
        S.used = [];
        if (slots) slots.classList.remove('is-shake');
        if (S.stage === 'asking') paintTyped();
      }, 700);
    }
  }

  /* ------------------------------------------------------------ events */

  board.addEventListener('click', function (ev) {
    var btn = ev.target.closest('[data-act]');
    if (!btn) return;
    var act = btn.getAttribute('data-act');

    if (act === 'game') {
      S.game = btn.getAttribute('data-kind');
      render();
      return;
    }
    if (act === 'level') {
      S.level = parseInt(btn.getAttribute('data-level'), 10);
      render();
      return;
    }
    if (act === 'speed') {
      S.speed = parseInt(btn.getAttribute('data-speed'), 10);
      writeSpeed(S.speed);
      render();
      return;
    }
    if (act === 'play') { startGame(S.game, S.level, S.speed); return; }
    if (act === 'choice') { pick(parseInt(btn.getAttribute('data-i'), 10)); return; }
    if (act === 'letter') { tapLetter(parseInt(btn.getAttribute('data-i'), 10)); return; }
    if (act === 'undo') {
      if (S.stage !== 'asking' || !S.typed.length) return;
      S.typed = S.typed.slice(0, -1);
      S.used = S.used.slice(0, -1);
      paintTyped();
      return;
    }
    if (act === 'say') {
      var round = S.round;
      if (!round) return;
      if (round.kind === 'sent') {
        speak(((round.before || '') + ' mmm ' + (round.after || '')).replace(/\s+/g, ' ').trim());
      } else {
        speak(round.word);
      }
      return;
    }
    if (act === 'again') { startGame(S.game, S.level, S.speed); return; }
    if (act === 'level2') { startGame(S.game, 2, S.speed); return; }
    if (act === 'menu') { S.phase = 'start'; clearTimers(); render(); return; }
  });

  foot.addEventListener('click', function (ev) {
    var btn = ev.target.closest('[data-act="sound"]');
    if (!btn) return;
    S.muted = !S.muted;
    if (S.muted && window.speechSynthesis) window.speechSynthesis.cancel();
    syncFoot();
  });

  render();
})();
