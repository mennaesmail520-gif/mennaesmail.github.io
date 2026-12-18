/* Confusable words: the data behind /library/confusable-words/.

   The three sources below are cited, never reproduced. Every definition, every
   explanation and every example sentence on the page was written for the
   Library; what comes from the sources is the fact of the difference, and each
   entry names the sources its facts rest on.

   Source keys: LW = Lindsey Wilson Writing Center handout, HW = Humber College
   Writing Centre deck, EE = Espresso English e-book. */

export const intro = {
  title: `Confusable words`,
  lines: [
    `Twenty-six pairs that come back in student writing: words that differ by a letter, words that sound the same, and words whose grammar decides which one is right. Each entry says what each word does, gives a sentence, and then names the trap that catches people.`,
  ],
  note: `The three sources these entries rest on are cited at the foot of this page, not reproduced. Their facts are used; the explanations and the example sentences are written for the Library.`,
  legend: `Each entry ends with the sources it rests on: LW the Lindsey Wilson Writing Center handout, HW the Humber College Writing Centre deck, EE the Espresso English e-book.`,
};

export const sources = [
  {
    key: `LW`,
    kind: `Handout`,
    title: `Commonly Confused Words`,
    by: `Lindsey Wilson College Writing Center, four pages. No author named, and no year printed on the copy she sent.`,
    good: `It gives the reason behind each pair instead of only the rule, and it covers ground the other two leave out: the full forms of lay and lie in a table, words that are often one word or two, and pairs such as elicit and illicit and emigrate, immigrate and migrate. Its own opening says the list was compiled from The Everyday Writer (5th edition), Writers Inc., The Chicago Manual of Style (16th edition) and Merriam-Webster's Dictionary of English Usage.`,
    note: `Published by the college's Writing Center on its own site.`,
    link: `https://www.lindsey.edu/academics/writing-center.cfm`,
    linkLabel: `Lindsey Wilson College Writing Center`,
  },
  {
    key: `HW`,
    kind: `Slide deck`,
    title: `Commonly Confused Words`,
    by: `Humber College Writing Centre, notice dated 2015 on the first slide; the file itself was built in 2016. The file's author metadata names Lauren King.`,
    good: `A quick table: each pair with its part of speech and one example, plus the plain tests that settle the hard ones, such as reading the sentence with it is to choose between it's and its, or replacing lay with put to see whether an object is there. Good when you want the shape of a pair in ten seconds.`,
    note: `Its first slide says the deck is the property of Humber College's Writing Centre and cannot be reproduced without the Centre's consent. It is cited here, not copied.`,
    link: `https://humber.ca/learningresources/writing-centre`,
    linkLabel: `Humber College Writing Centre`,
  },
  {
    key: `EE`,
    kind: `E-book`,
    title: `600 Confusing English Words Explained`,
    by: `Shayna Oliveira, Espresso English. The copy she sent is dated 2014 and its introduction is signed by the author; the publisher's own page carries the same name.`,
    good: `More than 600 pairs, several example sentences for each, and the small usage notes a bare rule misses: advice has no plural, assure is followed by a person, the past tense of lie is lay. The closest of the three to a reference book to keep open while writing.`,
    note: `Sold as a paid e-book, listed at 15 US dollars on Espresso English's course site when this page was written, 18 December 2026. It is cited here, not copied.`,
    link: `https://courses.espressoenglish.net/courses/600-confusing-english-words-explained-e-book/`,
    linkLabel: `Espresso English`,
  },
];

export const parts = [
  {
    id: `letters`,
    title: `One letter apart`,
    line: `Pairs whose spelling nearly matches, so the eye reads the wrong one and the sentence still looks right.`,
  },
  {
    id: `sound`,
    title: `The same sound`,
    line: `Pairs that come out of the mouth alike, so the spelling has to carry the whole difference.`,
  },
  {
    id: `grammar`,
    title: `Grammar decides`,
    line: `Pairs where the meaning is close but the grammar is not: one takes an object, one is countable, one needs a person after it.`,
  },
];

export const pairs = [
  {
    id: `affect-effect`,
    part: `letters`,
    name: `affect / effect`,
    line: `Affect is the verb: it changes something. Effect is the noun: it is the change.`,
    words: [
      { w: `affect`, pos: `verb`, mean: `to make a difference to something, to move or influence it.`, eg: `The cold snap affected the whole harvest.` },
      { w: `effect`, pos: `noun`, mean: `the result that a change leaves behind.`, eg: `The new timetable had an immediate effect on attendance.` },
    ],
    trap: `Two rarer uses catch people out. Effect can also be a verb, meaning to bring something about, as in to effect a change. Affect can also be a noun, a clinical word for the mood someone shows. In ordinary writing you almost always want the verb affect or the noun effect.`,
    sources: [`LW`, `HW`, `EE`],
  },
  {
    id: `accept-except`,
    part: `letters`,
    name: `accept / except`,
    line: `Accept takes something in. Except leaves something out.`,
    words: [
      { w: `accept`, pos: `verb`, mean: `to receive something willingly, or to agree to it.`, eg: `She accepted the offer before she had read the contract.` },
      { w: `except`, pos: `preposition`, mean: `not including; the one or the ones left out. It can also join a clause, as in I would have come except that I was ill.`, eg: `The whole class came except the two who had an exam.` },
    ],
    trap: `One letter separates them in the middle: -cce- against -xce-. If the sentence still works with but not in place of the word, you want except.`,
    sources: [`LW`, `HW`],
  },
  {
    id: `advice-advise`,
    part: `letters`,
    name: `advice / advise`,
    line: `Advice is the thing. Advise is the act of giving it.`,
    words: [
      { w: `advice`, pos: `noun`, mean: `an opinion offered about what someone should do. It is uncountable: there is no advices, only pieces of advice.`, eg: `Her advice was short and it was right.` },
      { w: `advise`, pos: `verb`, mean: `to tell someone what you think they should do.`, eg: `The doctor advised him to rest for a week.` },
    ],
    trap: `The spelling barely moves but the sound does: advice ends in an /s/, advise in a /z/. Say the sentence aloud when you are unsure.`,
    sources: [`HW`, `EE`],
  },
  {
    id: `loose-lose`,
    part: `letters`,
    name: `loose / lose`,
    line: `Loose is how something fits. Lose is what happens when it is gone.`,
    words: [
      { w: `loose`, pos: `adjective`, mean: `not fixed, not tight.`, eg: `The handle came loose after a month.` },
      { w: `lose`, pos: `verb`, mean: `to no longer have something.`, eg: `I lose my keys in this bag every week.` },
    ],
    trap: `The extra o belongs to the adjective. If the sentence needs a tense, as in lost, losing or loses, the word is lose.`,
    sources: [`HW`, `EE`],
  },
  {
    id: `quiet-quite`,
    part: `letters`,
    name: `quiet / quite`,
    line: `Quiet is silence. Quite is a degree.`,
    words: [
      { w: `quiet`, pos: `adjective`, mean: `with little noise; calm.`, eg: `The reading room is quiet after five.` },
      { w: `quite`, pos: `adverb`, mean: `to a fair degree, or to a complete one, depending on the word it sits with.`, eg: `The test was quite hard, and the last question was quite impossible.` },
    ],
    trap: `The last two letters swap: -et against -te. The vowel sound differs even when the spelling is nearly the same, so read the word aloud.`,
    sources: [`HW`],
  },
  {
    id: `principal-principle`,
    part: `letters`,
    name: `principal / principle`,
    line: `A principal is a person or a main thing. A principle is a rule or a belief.`,
    words: [
      { w: `principal`, pos: `adjective and noun`, mean: `main, most important; the head of a school; in finance, the amount borrowed before interest.`, eg: `The principal reason for the delay was the weather.` },
      { w: `principle`, pos: `noun`, mean: `a rule, a belief, or the basic law something works by.`, eg: `The engine runs on the same principle as a kettle.` },
    ],
    trap: `The ending settles it: -pal, as in your pal, is a person; -ple is a rule.`,
    sources: [`LW`, `HW`, `EE`],
  },
  {
    id: `personal-personnel`,
    part: `letters`,
    name: `personal / personnel`,
    line: `Personal belongs to one person. Personnel are the people who work somewhere.`,
    words: [
      { w: `personal`, pos: `adjective`, mean: `belonging to one person, or about their private life.`, eg: `He asked a personal question, so she changed the subject.` },
      { w: `personnel`, pos: `noun`, mean: `the people who work for an organisation. It is uncountable, so it has no plural form.`, eg: `The hospital needs more nursing personnel.` },
    ],
    trap: `Same sound, different ending: -al is the adjective about one person, -el is the people who work there.`,
    sources: [`HW`],
  },
  {
    id: `than-then`,
    part: `letters`,
    name: `than / then`,
    line: `Than compares. Then moves time on.`,
    words: [
      { w: `than`, pos: `conjunction`, mean: `used after a comparative to bring in the second thing.`, eg: `The second draft was shorter than the first.` },
      { w: `then`, pos: `adverb`, mean: `next in order, or at that time.`, eg: `Read the question twice, then start writing.` },
    ],
    trap: `In fast speech both come out the same. Before you choose, ask whether the sentence is comparing two things; if it is, the word is than.`,
    sources: [`LW`, `HW`, `EE`],
  },
  {
    id: `past-passed`,
    part: `letters`,
    name: `past / passed`,
    line: `Past is a time or a place. Passed is something that happened.`,
    words: [
      { w: `past`, pos: `noun, adjective, preposition`, mean: `the time before now; gone by; beyond a point.`, eg: `We walked past the station without noticing it.` },
      { w: `passed`, pos: `verb`, mean: `the past tense and past participle of pass.`, eg: `She passed the exam on the second attempt.` },
    ],
    trap: `Passed is only ever the verb. If the word could be replaced by went by or has gone by, it is passed; everywhere else it is past.`,
    sources: [`HW`],
  },

  {
    id: `there-their-theyre`,
    part: `sound`,
    name: `there / their / they're`,
    line: `There is a place, or the sentence's opening. Their is who owns. They're is they are.`,
    words: [
      { w: `there`, pos: `adverb and pronoun`, mean: `a place or a direction; also the empty opener in there is and there are.`, eg: `The boxes are over there. There are three chapters left.` },
      { w: `their`, pos: `determiner`, mean: `belonging to them.`, eg: `The students left their books on the desk.` },
      { w: `they're`, pos: `contraction`, mean: `they are.`, eg: `They're arriving at eight.` },
    ],
    trap: `Two questions in order. Does they are fit the sentence? Then write they're. Does the word name an owner? Then their. Everything else is there.`,
    sources: [`LW`, `HW`],
  },
  {
    id: `your-youre`,
    part: `sound`,
    name: `your / you're`,
    line: `Your is yours. You're is you are.`,
    words: [
      { w: `your`, pos: `determiner`, mean: `belonging to you.`, eg: `Your notebook is on the chair.` },
      { w: `you're`, pos: `contraction`, mean: `you are.`, eg: `You're the third person to ask that today.` },
    ],
    trap: `Put you are in the place of the word. If the sentence still works, write you're.`,
    sources: [`LW`, `HW`],
  },
  {
    id: `its-its`,
    part: `sound`,
    name: `it's / its`,
    line: `It's is it is or it has. Its shows possession and takes no apostrophe.`,
    words: [
      { w: `it's`, pos: `contraction`, mean: `it is, or it has.`, eg: `It's the last chapter. It's been raining since noon.` },
      { w: `its`, pos: `determiner`, mean: `belonging to it.`, eg: `The department changed its policy.` },
    ],
    trap: `Possessive pronouns never take an apostrophe: its, hers, theirs, ours, yours. The test that never fails: read the sentence with it is. If that works, use it's.`,
    sources: [`HW`, `EE`],
  },
  {
    id: `whose-whos`,
    part: `sound`,
    name: `whose / who's`,
    line: `Whose asks who owns something. Who's is who is or who has.`,
    words: [
      { w: `whose`, pos: `determiner and pronoun`, mean: `belonging to whom.`, eg: `Whose coat is on my chair?` },
      { w: `who's`, pos: `contraction`, mean: `who is, or who has.`, eg: `Who's taking the minutes tonight?` },
    ],
    trap: `The same test as it's: put who is into the sentence. If it reads, write who's.`,
    sources: [`HW`],
  },
  {
    id: `to-too-two`,
    part: `sound`,
    name: `to / too / two`,
    line: `To points somewhere. Too means also, or more than enough. Two is the number.`,
    words: [
      { w: `to`, pos: `preposition`, mean: `towards, as far as; also the marker before a verb in its base form.`, eg: `She walked to the library to return the book.` },
      { w: `too`, pos: `adverb`, mean: `also, or beyond what is wanted.`, eg: `The bag was too heavy, and it was too expensive.` },
      { w: `two`, pos: `number`, mean: `the number 2.`, eg: `Only two students had read the chapter.` },
    ],
    trap: `Too carries the extra o and the extra meaning: something added, or something excessive.`,
    sources: [`LW`, `HW`],
  },
  {
    id: `weather-whether`,
    part: `sound`,
    name: `weather / whether`,
    line: `Weather is the sky. Whether opens a choice between possibilities.`,
    words: [
      { w: `weather`, pos: `noun`, mean: `the state of the atmosphere: rain, heat, wind.`, eg: `The weather turned cold the day we left.` },
      { w: `whether`, pos: `conjunction`, mean: `used to introduce two or more possibilities, or an indirect question.`, eg: `I do not know whether the office opens on Friday.` },
    ],
    trap: `Whether can nearly always be replaced by if in a sentence like the second one. Weather cannot, because it names something in the world.`,
    sources: [`HW`],
  },
  {
    id: `maybe-may-be`,
    part: `sound`,
    name: `maybe / may be`,
    line: `Maybe is one word and means perhaps. May be is two words and is a verb.`,
    words: [
      { w: `maybe`, pos: `adverb`, mean: `perhaps.`, eg: `Maybe the file is in the other folder.` },
      { w: `may be`, pos: `verb`, mean: `it is possible that something is.`, eg: `The file may be in the other folder.` },
    ],
    trap: `Swap in might be. If might be fits, the two-word form fits too; if the word only means perhaps, keep it as one.`,
    sources: [`HW`],
  },
  {
    id: `every-day-everyday`,
    part: `sound`,
    name: `every day / everyday`,
    line: `Every day says how often. Everyday describes what is ordinary.`,
    words: [
      { w: `every day`, pos: `adverb phrase`, mean: `on each day, daily.`, eg: `She practises for twenty minutes every day.` },
      { w: `everyday`, pos: `adjective`, mean: `ordinary, part of daily life; it sits before a noun.`, eg: `The book is written in everyday English.` },
    ],
    trap: `If the words stand in front of a noun and mean ordinary, join them. If they answer how often, keep them apart.`,
    sources: [`LW`, `EE`],
  },
  {
    id: `a-while-awhile`,
    part: `sound`,
    name: `a while / awhile`,
    line: `A while is a noun with an article in front. Awhile is an adverb and stands alone.`,
    words: [
      { w: `a while`, pos: `noun phrase`, mean: `a period of time.`, eg: `Stay for a while after the class.` },
      { w: `awhile`, pos: `adverb`, mean: `for a short time.`, eg: `Stay awhile after the class.` },
    ],
    trap: `For awhile is the mistake to watch: awhile already carries the for. Write for a while or awhile, never both. The difference is small and many careful writers treat the two as interchangeable, but the pattern above is never wrong.`,
    sources: [`LW`, `HW`],
  },

  {
    id: `lay-lie`,
    part: `grammar`,
    name: `lay / lie`,
    line: `You lay something down. You lie down yourself.`,
    words: [
      { w: `lay`, pos: `verb`, mean: `to put something down, with that thing named after it. Forms: lay, laid, laid, laying.`, eg: `Lay the papers on my desk before you go.` },
      { w: `lie`, pos: `verb`, mean: `to be flat, or to get flat, with no object. Forms: lie, lay, lain, lying.`, eg: `The letters have lain on that shelf for a week.` },
    ],
    trap: `The past tense of lie is lay, which is also the present tense of lay. That collision causes most of the confusion. Two habits help: replace lay with put to check that an object is there, and remember that lain and lying belong to lie alone.`,
    sources: [`LW`, `HW`, `EE`],
  },
  {
    id: `fewer-less`,
    part: `grammar`,
    name: `fewer / less`,
    line: `Fewer counts things. Less measures an amount.`,
    words: [
      { w: `fewer`, pos: `determiner`, mean: `used with plural nouns you can count.`, eg: `There were fewer students this term than last.` },
      { w: `less`, pos: `determiner and adverb`, mean: `used with things you measure rather than count.`, eg: `There is less noise in the new room.` },
    ],
    trap: `Less with a plural count noun is everywhere in speech and on shop signs, and it is still marked in academic writing. If the noun has a plural form and a number can stand in front of it, use fewer.`,
    sources: [`LW`, `HW`, `EE`],
  },
  {
    id: `imply-infer`,
    part: `grammar`,
    name: `imply / infer`,
    line: `The speaker implies. The listener infers.`,
    words: [
      { w: `imply`, pos: `verb`, mean: `to suggest something without saying it directly.`, eg: `Her email implied that the deadline had moved.` },
      { w: `infer`, pos: `verb`, mean: `to reach a conclusion from what was said or shown.`, eg: `From her email I inferred that the deadline had moved.` },
    ],
    trap: `One event seen from two sides, like lend and borrow: the writer gives the hint, the reader takes it. If the subject of your sentence is the person receiving the information, the verb is infer.`,
    sources: [`LW`, `EE`],
  },
  {
    id: `bring-take`,
    part: `grammar`,
    name: `bring / take`,
    line: `Bring comes towards. Take goes away.`,
    words: [
      { w: `bring`, pos: `verb`, mean: `to carry something towards the speaker, or towards the person being spoken to.`, eg: `Bring the plates over here when you come.` },
      { w: `take`, pos: `verb`, mean: `to carry something away from the speaker, or away from the place in question.`, eg: `Take this letter to the post office.` },
    ],
    trap: `Direction is measured from the speaker, not from the person doing the action. In a message, bring it to me and take it to them can describe the same movement seen from two positions.`,
    sources: [`LW`, `EE`],
  },
  {
    id: `assure-ensure-insure`,
    part: `grammar`,
    name: `assure / ensure / insure`,
    line: `You assure a person. You ensure a result. You insure against loss.`,
    words: [
      { w: `assure`, pos: `verb`, mean: `to tell someone confidently, so that doubt goes away. The object is a person.`, eg: `I assured her that the file had been sent.` },
      { w: `ensure`, pos: `verb`, mean: `to make certain that something happens.`, eg: `Book early to ensure a seat.` },
      { w: `insure`, pos: `verb`, mean: `to arrange financial cover against damage or loss.`, eg: `The house is insured against fire.` },
    ],
    trap: `Only assure takes a person straight after it: assure her, assure the class. If a person follows the verb, that is the word you want.`,
    sources: [`LW`, `EE`],
  },
  {
    id: `disinterested-uninterested`,
    part: `grammar`,
    name: `disinterested / uninterested`,
    line: `Uninterested means not interested. Disinterested means with nothing to gain.`,
    words: [
      { w: `uninterested`, pos: `adjective`, mean: `having no interest in something.`, eg: `He is uninterested in the offer and did not read it.` },
      { w: `disinterested`, pos: `adjective`, mean: `neutral, with no personal advantage at stake.`, eg: `A referee has to be disinterested in the result.` },
    ],
    trap: `Disinterested is often used loosely for not interested, which the e-book names as a mistake. In academic writing keep the two apart: the neutral sense is the one that earns marks.`,
    sources: [`LW`, `EE`],
  },
  {
    id: `emigrate-immigrate-migrate`,
    part: `grammar`,
    name: `emigrate / immigrate / migrate`,
    line: `You emigrate from a country, immigrate to one, and migrate when you move inside one.`,
    words: [
      { w: `emigrate`, pos: `verb`, mean: `to leave your country in order to live somewhere else.`, eg: `Her grandparents emigrated from Alexandria in the 1960s.` },
      { w: `immigrate`, pos: `verb`, mean: `to arrive in a country in order to live there.`, eg: `They immigrated to Canada in the spring.` },
      { w: `migrate`, pos: `verb`, mean: `to move from one place to another: inside a country for people, with the seasons for animals.`, eg: `Thousands of families migrated north for work.` },
    ],
    trap: `The first letters carry the direction: e- for exit, i- for in. The same person emigrates from one place and immigrates to another, often in one sentence.`,
    sources: [`LW`],
  },
  {
    id: `elicit-illicit`,
    part: `grammar`,
    name: `elicit / illicit`,
    line: `Elicit is a verb: to draw something out. Illicit is an adjective: not allowed.`,
    words: [
      { w: `elicit`, pos: `verb`, mean: `to get a reply, a reaction or information from someone.`, eg: `The question elicited a long and careful answer.` },
      { w: `illicit`, pos: `adjective`, mean: `not permitted by law or by rules.`, eg: `The goods came in by an illicit route.` },
    ],
    trap: `One letter changes the word class. If the word could be replaced by illegal, you want illicit; if it could be replaced by draw out, you want elicit.`,
    sources: [`LW`],
  },
];

export const closing = {
  title: `About these three sources`,
  lines: [
    `Nothing from these three is reproduced on this site, and none of their files is hosted here. The explanations and the example sentences on this page were written for the Library; the facts behind them come from the three sources, and every entry names the ones it rests on.`,
    `Two of them may not be reposted, and each says so itself: the Humber deck carries the Writing Centre's consent line on its first slide, and the Espresso English book is sold. The handout is published by the Writing Center that wrote it, and the link above goes to that page rather than to a copy of the file.`,
    `If a pair you need is not here, the sources have it. The handout and the e-book between them cover far more ground than this page does.`,
  ],
};
