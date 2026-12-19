/* ============================================================
   Phonics — the data the section runs on.

   The order of sounds follows Letters and Sounds (DfES, 2007),
   the sequence most of the validated systematic synthetic phonics
   programmes in England build on. The words are not taken from any
   programme: each one was chosen to be readable with only the
   graphemes a child has met by that lesson, and a check in the
   build rejects any word that is not.

   Nothing here is reproduced from a published scheme. The sound
   order is a sequence of English graphemes, which is not owned by
   anyone; the words are ordinary English words.
   ============================================================ */
(function () {
  'use strict';

  /* ---------- the sounds ----------
     g     the grapheme taught first for the sound
     alt   other spellings of the same sound (shown, taught later)
     ipa   the sound in the International Phonetic Alphabet
     key   the word a child hears it in
     art   the drawing that goes with the key word
     kind  what the sound is made of, which decides how it is played
     f     formants for vowels: the resonances that make the vowel
     to    where the formants glide to, for a vowel that moves
  ------------------------------------------------------------ */
  var SOUNDS = [
    /* Phase 2 — one set a week, nineteen letters */
    { id:'s', g:'s', alt:['ss'], ipa:'/s/', key:'sun',     art:'sun',      how:"Hiss like a snake, teeth almost together: ssss. Hold it, then stop. No \"suh\".", phase:2, set:1, kind:'fric',      f:6200, q:1.1, voiced:false },
    { id:'a', g:'a', alt:[],     ipa:'/æ/', key:'ant',     art:'ant',      how:"Short a as in cat: a. Mouth wide open, tongue flat. Not \"ay\".", phase:2, set:1, kind:'vowel',     f:[660,1720,2410] },
    { id:'t', g:'t', alt:['tt'], ipa:'/t/', key:'tap',     art:'tap',      how:"A tiny tap of the tongue behind the top teeth: t. Very short and quiet. No \"tuh\".", phase:2, set:1, kind:'plosive',   f:4200, q:1.4, voiced:false },
    { id:'p', g:'p', alt:['pp'], ipa:'/p/', key:'pig',     art:'pig',      how:"Lips together, then a small puff: p. Quiet. No \"puh\".", phase:2, set:1, kind:'plosive',   f:900,  q:1.0, voiced:false },
    { id:'i', g:'i', alt:[],     ipa:'/ɪ/', key:'igloo',   art:'igloo',    how:"Short i as in sit: i. Mouth nearly closed, lips relaxed. Not \"eye\".", phase:2, set:2, kind:'vowel',     f:[390,1990,2550] },
    { id:'n', g:'n', alt:['nn'], ipa:'/n/', key:'net',     art:'net',      how:"Hum with the tongue behind the top teeth: nnnn. Hold it. No \"nuh\".", phase:2, set:2, kind:'nasal',     f:250 },
    { id:'m', g:'m', alt:['mm'], ipa:'/m/', key:'map',     art:'map',      how:"Lips together and hum: mmmm. Hold it. No \"muh\".", phase:2, set:2, kind:'nasal',     f:220 },
    { id:'d', g:'d', alt:['dd'], ipa:'/d/', key:'dog',     art:'dog',      how:"A tiny tap like t, with the voice on: d. Very short. No \"duh\".", phase:2, set:2, kind:'plosive',   f:3000, q:1.4, voiced:true },
    { id:'g', g:'g', alt:['gg'], ipa:'/ɡ/', key:'goat',    art:'goat',     how:"Short, at the back of the mouth: g as in goat. No \"guh\".", phase:2, set:3, kind:'plosive',   f:1900, q:1.2, voiced:true },
    { id:'o', g:'o', alt:[],     ipa:'/ɒ/', key:'orange',  art:'orange',   how:"Short o as in hot: o. Mouth open and round. Not \"oh\".", phase:2, set:3, kind:'vowel',     f:[560,920,2410] },
    { id:'c', g:'c', alt:[],     ipa:'/k/', key:'cat',     art:'cat',      how:"A short k: back of the tongue, tiny puff. Same sound as k. No \"cuh\".", phase:2, set:3, kind:'plosive',   f:2000, q:1.2, voiced:false },
    { id:'k', g:'k', alt:[],     ipa:'/k/', key:'kite',    art:'kite',     how:"The same sound as c: a short k. No \"kuh\".", phase:2, set:3, kind:'plosive',   f:2000, q:1.2, voiced:false },
    { id:'ck', g:'ck',alt:[],     ipa:'/k/', key:'sock',    art:'sock',     how:"The same k sound again. Two letters, one sound, so record it like k.", phase:2, set:4, kind:'plosive',   f:2000, q:1.2, voiced:false, after:'short vowel' },
    { id:'e', g:'e', alt:[],     ipa:'/e/', key:'egg',     art:'egg',      how:"Short e as in egg: e. Mouth half open. Not \"ee\".", phase:2, set:4, kind:'vowel',     f:[530,1840,2480] },
    { id:'u', g:'u', alt:[],     ipa:'/ʌ/', key:'umbrella',art:'umbrella', how:"Short u as in umbrella: u. Mouth relaxed, tongue low. Not \"you\".", phase:2, set:4, kind:'vowel',     f:[640,1190,2390] },
    { id:'r', g:'r', alt:['rr'], ipa:'/r/', key:'rocket',  art:'rocket',   how:"r as in run: tongue pulled back a little. No vowel after it.", phase:2, set:4, kind:'approx',    f:[490,1350,1690] },
    { id:'h', g:'h', alt:[],     ipa:'/h/', key:'hat',     art:'hat',      how:"A breath out, like fogging a mirror: h. Quiet. No \"huh\".", phase:2, set:5, kind:'breath',    f:1500, q:0.7 },
    { id:'b', g:'b', alt:['bb'], ipa:'/b/', key:'ball',    art:'ball',     how:"Lips together with the voice on: b. Very short. No \"buh\".", phase:2, set:5, kind:'plosive',   f:900,  q:1.0, voiced:true },
    { id:'f', g:'f', alt:['ff'], ipa:'/f/', key:'fish',    art:'fish',     how:"Top teeth on the bottom lip and blow: ffff. Hold it. No \"fuh\".", phase:2, set:5, kind:'fric',      f:4000, q:0.5, voiced:false },
    { id:'l', g:'l', alt:['ll'], ipa:'/l/', key:'leaf',    art:'leaf',     how:"Tongue to the roof just behind the teeth: llll. Hold it. No \"luh\".", phase:2, set:5, kind:'approx',    f:[360,1300,2700] },

    /* Phase 3 — the rest of the code, one spelling for every sound */
    { id:'j', g:'j', alt:[],     ipa:'/dʒ/', key:'jam',     art:'jam',      how:"d and zh pushed together: j as in jam. Short. No \"juh\".", phase:3, set:6, kind:'affricate', f:2600, q:1.0, voiced:true },
    { id:'v', g:'v', alt:[],     ipa:'/v/', key:'van',     art:'van',      how:"Top teeth on the bottom lip, voice on: vvvv. No \"vuh\".", phase:3, set:6, kind:'fric',      f:4000, q:0.6, voiced:true },
    { id:'w', g:'w', alt:[],     ipa:'/w/', key:'web',     art:'web',      how:"Lips rounded, then open: w as in web. Very short. No \"wuh\".", phase:3, set:6, kind:'glide',     f:[300,610,2200] },
    { id:'x', g:'x', alt:[],     ipa:'/ks/',key:'box',     art:'box',      how:"k and s run together, quick: ks as in box.", phase:3, set:6, kind:'two',       f:2000, q:1.2, second:{ kind:'fric', f:6200, q:1.1 } },
    { id:'y', g:'y', alt:[],     ipa:'/j/', key:'yes',     art:'yes',      how:"y as in yes: tongue high, then open. Very short. No \"yuh\".", phase:3, set:7, kind:'glide',     f:[270,2290,3010] },
    { id:'z', g:'z', alt:['zz'], ipa:'/z/', key:'zebra',   art:'zebra',    how:"A buzzing s, voice on: zzzz. No \"zuh\".", phase:3, set:7, kind:'fric',      f:6200, q:1.1, voiced:true },
    { id:'qu', g:'qu',alt:[],     ipa:'/kw/',key:'quiz',    art:'quiz',     how:"k then w, quick: kw as in quiz.", phase:3, set:7, kind:'two',       f:2000, q:1.2, second:{ kind:'glide', f:[300,610,2200] } },
    { id:'ch', g:'ch',alt:['tch'],ipa:'/tʃ/',key:'chair',   art:'chair',    how:"t and sh together: ch as in chip. Short. No \"chuh\".", phase:3, set:8, kind:'affricate', f:2600, q:1.0, voiced:false },
    { id:'sh', g:'sh',alt:[],     ipa:'/ʃ/',key:'ship',    art:'ship',     how:"Finger on the lips: shhhh. Hold it. No \"shuh\".", phase:3, set:8, kind:'fric',      f:2500, q:1.4, voiced:false },
    { id:'th', g:'th',alt:[],     ipa:'/θ/',key:'thumb',   art:'thumb',    how:"Tongue between the teeth and blow: thhh, no voice. As in thumb. No \"thuh\".", phase:3, set:8, kind:'fric',      f:5400, q:0.6, voiced:false },
    { id:'ng', g:'ng',alt:[],     ipa:'/ŋ/',key:'ring',    art:'ring',     how:"The end of sing: ng. Back of the mouth, and no hard g after it.", phase:3, set:8, kind:'nasal',     f:250 },
    { id:'th-voiced', g:'th',alt:[],     ipa:'/ð/',key:'this',    art:null,       how:"The same tongue between the teeth, with the voice on: th as in this.", phase:3, set:8, kind:'fric',      f:5400, q:0.6, voiced:true, note:'the same two letters, with the voice on' },
    { id:'ai', g:'ai',alt:['ay','a-e'], ipa:'/eɪ/',key:'rain', art:'rain',  how:"The name of the letter a: ai as in rain.", phase:3, set:9, kind:'vowel',     f:[530,1840,2480], to:[390,1990,2550] },
    { id:'ee', g:'ee',alt:['ea','e-e'], ipa:'/iː/',key:'tree', art:'tree',  how:"The name of the letter e: ee as in tree. You can hold it.", phase:3, set:9, kind:'vowel',     f:[270,2290,3010] },
    { id:'igh', g:'igh',alt:['i-e'],ipa:'/aɪ/',key:'light',  art:'light',   how:"The name of the letter i: igh as in light.", phase:3, set:9, kind:'vowel',     f:[730,1090,2440], to:[390,1990,2550] },
    { id:'oa', g:'oa',alt:['o-e','ow'], ipa:'/əʊ/',key:'boat', art:'boat',  how:"The name of the letter o: oa as in boat.", phase:3, set:9, kind:'vowel',     f:[500,1500,2410], to:[300,870,2240] },
    { id:'oo-long', g:'oo',alt:[],     ipa:'/uː/',key:'moon',    art:'moon',     how:"oo as in moon: long, lips pushed forward.", phase:3, set:10, kind:'vowel',    f:[300,870,2240], long:true },
    { id:'oo-short', g:'oo',alt:[],     ipa:'/ʊ/',key:'book',    art:'book',     how:"oo as in book: short and relaxed. Say it after the moon one so the two are clearly different.", phase:3, set:10, kind:'vowel',    f:[440,1020,2240], short:true, note:'the same letters, the short sound' },
    { id:'ar', g:'ar',alt:[],     ipa:'/ɑː/',key:'car',     art:'car',      how:"ar as in car: mouth open. The r is soft, as in British English.", phase:3, set:10, kind:'vowel',    f:[730,1090,2440] },
    { id:'or', g:'or',alt:['aw','au'], ipa:'/ɔː/',key:'fork', art:'fork',  how:"or as in fork: lips rounded.", phase:3, set:10, kind:'vowel',    f:[570,840,2410] },
    { id:'ur', g:'ur',alt:['er','ir'], ipa:'/ɜː/',key:'purse', art:'purse', how:"ur as in purse: the sound in the middle of bird.", phase:3, set:11, kind:'vowel',   f:[490,1350,1690] },
    { id:'ow', g:'ow',alt:['ou'], ipa:'/aʊ/',key:'cow',     art:'cow',      how:"ow as in cow: starts open, closes towards oo.", phase:3, set:11, kind:'vowel',    f:[730,1090,2440], to:[440,1020,2240] },
    { id:'oi', g:'oi',alt:['oy'], ipa:'/ɔɪ/',key:'coin',    art:'coin',     how:"oi as in coin: starts round, ends in i.", phase:3, set:11, kind:'vowel',    f:[570,840,2410], to:[390,1990,2550] },
    { id:'ear', g:'ear',alt:['eer','ere'], ipa:'/ɪə/',key:'ear', art:'ear', how:"ear as in hear: ee sliding into a soft er.", phase:3, set:12, kind:'vowel',   f:[390,1990,2550], to:[500,1500,2410] },
    { id:'air', g:'air',alt:['are','ere'], ipa:'/eə/',key:'hair', art:'hair',how:"air as in hair: e sliding into a soft er.", phase:3, set:12, kind:'vowel',   f:[530,1840,2480], to:[500,1500,2410] },
    { id:'ure', g:'ure',alt:[],    ipa:'/ʊə/',key:'pure',   art:'pure',     how:"ure as in pure: oo sliding into er. Short.", phase:3, set:12, kind:'vowel',    f:[440,1020,2240], to:[500,1500,2410] },
    { id:'er', g:'er',alt:[],     ipa:'/ə/',key:'her',     art:'her',      how:"er as in her: the small sound at the end of sister.", phase:3, set:12, kind:'vowel',    f:[500,1500,2410] }
  ];

  /* ---------- the lessons ----------
     Each lesson adds sounds and then reads words built only from
     sounds already met. `tricky` are the words that cannot be
     sounded out yet, taught by sight; `part` marks the part of the
     word that does follow the code, so a child can see the rest.
  ------------------------------------------------------------ */
  var LESSONS = [
    { n:1, phase:2, set:'Set 1', title:'s a t p',
      focus:'Four sounds that already make words: at, sat, pat, tap.',
      words:['at','sat','pat','tap','sap','past'], tricky:[],
      sentences:[] },

    { n:2, phase:2, set:'Set 2', title:'i n',
      focus:'Two more, and the first word a child can read on their own: in.',
      words:['in','it','sit','pit','tip','tin','pin','nip','nap','pan','tan','ant','snap','spin'], tricky:[],
      sentences:[] },

    { n:3, phase:2, set:'Set 3', title:'m d',
      focus:'Now the words get longer: sand, mint, damp.',
      words:['am','man','mat','map','mad','dad','did','dim','dip','dam','sad','and','sand','mint','damp'],
      tricky:[{w:'the',part:''},{w:'to',part:'t'}], sentences:[] },

    { n:4, phase:2, set:'Set 4', title:'g o c k',
      focus:'c and k say the same sound; k comes before e and i.',
      words:['dog','cat','cot','cod','gap','got','cap','cog','kid','kit','gas','tag','pig','dig'],
      tricky:[{w:'I',part:''},{w:'no',part:'n'},{w:'go',part:'g'}], sentences:[] },

    { n:5, phase:2, set:'Set 5', title:'ck e u r',
      focus:'ck only comes after a short vowel, at the end of a word: sock, duck.',
      words:['sock','sack','pick','kick','neck','duck','deck','rock','sun','mud','mug','rug','rat','run','red','pet','ten','pen','get','cup','cut','up','rest','nest','test','step','drum'],
      tricky:[{w:'into',part:'in'},{w:'is',part:''}], sentences:[] },

    { n:6, phase:2, set:'Set 6', title:'h b f l',
      focus:'ff, ll and ss at the end of a short word: huff, bell, hiss.',
      words:['hat','hit','hen','hop','hug','bun','bus','bat','big','bug','fog','fun','fit','fan','leg','lip','lot','lap','hill','bell','tell','mess','hiss','puff','cuff','doll','fill','less','fuss'],
      tricky:[{w:'he',part:'h'},{w:'she',part:'sh'},{w:'we',part:'w'},{w:'me',part:'m'},{w:'be',part:'b'}], sentences:[] },

    { n:7, phase:2, set:'Phase 2 done', title:'Read a whole sentence',
      focus:'Everything from Phase 2, in a sentence with a full stop.',
      words:['sat','pin','duck','bell','hiss','rocket'],
      tricky:[], sentences:[
        {s:'A cat sat on the mat.'},
        {s:'The dog can run.'},
        {s:'A red hen sat in a pot.'},
        {s:'Pat the cat.'}
      ] },

    { n:8, phase:3, set:'Set 6', title:'j v w x',
      focus:'x is two sounds in one letter: /k/ and /s/, as in box.',
      words:['jet','jam','jog','jug','van','vet','vat','win','wet','wax','web','box','fox','six','mix','fix','tax','wag','jab'],
      tricky:[{w:'was',part:'w'},{w:'you',part:'y'}], sentences:[
        {s:'A fox is in the box.'},
        {s:'The jam is in the jug.'}
      ] },

    { n:9, phase:3, set:'Set 7', title:'y z qu',
      focus:'qu is /k/ and /w/ together. zz comes at the end after a short vowel.',
      words:['yes','yet','yell','yap','zip','buzz','fizz','jazz','quiz','quit','quick','quack','yum','zap'],
      tricky:[{w:'they',part:'th'},{w:'all',part:''}], sentences:[
        {s:'The van is quick.'},
        {s:'A zip on a bag.'}
      ] },

    { n:10, phase:3, set:'Set 8', title:'ch sh th ng',
      focus:'Two letters, one sound. th has two sounds: thin and this.',
      words:['chip','chin','chop','chat','much','rich','such','ship','shop','shed','fish','dish','wish','thin','thick','this','that','then','them','with','ring','king','song','long','sing','bang','thing','think','thank'],
      tricky:[{w:'are',part:''},{w:'my',part:'m'},{w:'her',part:'h'}], sentences:[
        {s:'The fish can swim.'},
        {s:'A thin cat sat on the mat.'},
        {s:'This is a chip shop.'}
      ] },

    { n:11, phase:3, set:'Set 9', title:'ai ee igh oa',
      focus:'Vowel sounds written with two or three letters. The vowels say their names.',
      words:['rain','tail','wait','sail','pain','paint','main','see','bee','tree','need','seed','feed','feel','keep','sleep','night','light','high','right','might','sight','boat','coat','road','goat','soap','float'],
      tricky:[{w:'said',part:'s'},{w:'have',part:'h'}], sentences:[
        {s:'It will rain on the boat.'},
        {s:'We can see the goat.'},
        {s:'A light in the night.'}
      ] },

    { n:12, phase:3, set:'Set 10', title:'oo ar or',
      focus:'oo has a long sound (moon) and a short one (book).',
      words:['moon','food','boot','roof','cool','pool','soon','book','look','good','took','foot','wood','hook','car','card','hard','farm','park','star','dark','mark','arm','for','fork','sort','born','corn','short','storm'],
      tricky:[{w:'like',part:'l'},{w:'so',part:'s'}], sentences:[
        {s:'Look at the moon.'},
        {s:'The car is in the dark.'},
        {s:'Get the fork.'}
      ] },

    { n:13, phase:3, set:'Set 11', title:'ur ow oi',
      focus:'ur, ow and oi: three more vowel sounds.',
      words:['hurt','burn','turn','curl','fur','now','how','cow','down','town','owl','brown','growl','oil','coin','join','soil','boil','point'],
      tricky:[{w:'do',part:'d'},{w:'some',part:'s'},{w:'come',part:'c'}], sentences:[
        {s:'The cow can go down the hill.'},
        {s:'Hear the owl in the dark.'},
        {s:'A coin in the soil.'}
      ] },

    { n:14, phase:3, set:'Set 12', title:'ear air ure er',
      focus:'The last four vowel sounds. er is the sound at the end of sister.',
      words:['hear','dear','near','year','fear','clear','air','fair','hair','chair','pair','stair','sure','pure','cure','her','fern','term','germ','herd','sister','better','under','river','summer','winter'],
      tricky:[{w:'were',part:'w'},{w:'there',part:'th'},{w:'one',part:''}], sentences:[
        {s:'My hair is wet.'},
        {s:'The chair is near the tree.'},
        {s:'My sister is better.'}
      ] },

    { n:15, phase:3, set:'Phase 3 done', title:'Read anything here',
      focus:'Every sound in the path, in longer sentences.',
      words:['night','light','chair','boat','moon','sock','quick','thumb'],
      tricky:[], sentences:[
        {s:'The boat is on the water.'},
        {s:'We can hear the rain on the roof.'},
        {s:'That is a good book.'},
        {s:'Look at the light in the dark.'}
      ] }
  ];

  /* ---------- the check ----------
     A short check a teacher can run in five minutes: sounds, then
     blending, then the tricky words. Pseudo-words are in it on
     purpose: they can only be read by decoding, which is the thing
     being checked. Letters and Sounds calls them silly names; the
     phonics screening check calls them alien words.
  ------------------------------------------------------------ */
  var CHECK = {
    sounds: ['s','a','t','p','i','n','m','d','g','o','c','k','e','u','r','h','b','f','l','j','v','w','x','z','qu','ch','sh','th','ng','ai','ee','igh','oa','oo','ar','or','ur','ow','oi','ear','air','er'],
    words: [
      { w:'sat', real:true }, { w:'hop', real:true }, { w:'mug', real:true },
      { w:'chip', real:true }, { w:'rain', real:true }, { w:'book', real:true },
      { w:'fot', real:false }, { w:'zab', real:false }, { w:'hep', real:false },
      { w:'quig', real:false }, { w:'shom', real:false }, { w:'doin', real:false }
    ],
    tricky: ['the','to','I','no','go','into','is','he','she','we','me','be','was','you','they','all','are','my','her','said','have','like','so','do','some','come','were','there','one'],
    trickyCheck: ['the','to','I','no','go','into','is','he','she','we','me','be','was','you','they','all']
  };

  window.PHONICS = { sounds: SOUNDS, lessons: LESSONS, check: CHECK };
})();
