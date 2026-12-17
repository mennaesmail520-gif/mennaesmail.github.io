const parts = [
  { id: "desktop", title: "Desktop tools you install", line: "The three or four names that appear in agency job posts, and the smaller tools that take their packages." },
  { id: "cloud", title: "Platforms that run in the browser", line: "Nothing to install: the project lives on the company server and you open it in a tab." },
  { id: "open", title: "Free and open source", line: "No licence fee at all. You pay in setup time and in fewer automatic comforts." },
  { id: "subs", title: "Subtitling tools", line: "Timing to a waveform, line breaks, reading speed and the formats a broadcaster or a streaming platform will accept." }
];
const intro = {
  points: [
    "A CAT tool is an editor built around a memory. The document is cut into segments, usually one sentence each, and as you confirm a segment the tool stores the source sentence next to your translation. When the same sentence comes back, in this job or in a job three years from now, the tool offers your own version instead of an empty box.",
    "That memory is the asset, and it is the reason the tools exist. A translator with five years of confirmed segments in a subject translates faster and more consistently than a better translator starting from nothing, and the memory can be exported as a TMX file and carried into another tool. It belongs to whoever the contract says it belongs to, which is why agencies ask about it before they ask about your rate.",
    'A termbase is not the same thing. The memory holds whole segments you have already translated; the termbase holds single terms with the rendering you have decided on, and the tool flags every place that term appears so that "draft" is \u0645\u0633\u0648\u062F\u0629 in this document and not something else in paragraph nine. A glossary in a Word file cannot do that.',
    "The quality checks are the quiet reason agencies insist on a CAT tool. The tool can see that a number is missing from the target, that a term does not match the termbase, that a segment was left empty, that the tags that carry the bold or the hyperlink no longer match. A Word file comes back as a file; a CAT project comes back as something that can be checked.",
    "Machine translation lives inside the tool as an option, not as the tool. Where there is no match, the engine fills the segment and you post-edit it. The memory and the termbase are what stop the output from drifting between page one and page forty.",
    "What a CAT tool does not do is translate. A 100% match is a sentence you once wrote in another context, and it can be wrong here. The tool removes the typing and the inconsistency; the decisions are still yours, segment by segment."
  ],
  terms: [
    { en: "segment", ar: "\u0645\u0642\u0637\u0639", def: "The unit the tool works in, usually a sentence. You confirm segments one by one, and each confirmed pair goes into the memory." },
    { en: "translation memory", ar: "\u0630\u0627\u0643\u0631\u0629 \u0627\u0644\u062A\u0631\u062C\u0645\u0629", def: "The store of source segments with their confirmed translations. It grows with every job and can be exported as TMX." },
    { en: "termbase", ar: "\u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0645\u0635\u0637\u0644\u062D\u0627\u062A", def: "A list of single terms with the rendering you have fixed, which the tool checks and flags across the document." },
    { en: "fuzzy match", ar: "\u062A\u0637\u0627\u0628\u0642 \u062C\u0632\u0626\u064A", def: "A stored segment that is close but not identical, shown with a percentage. You edit the difference instead of retyping the sentence." },
    { en: "match rate", ar: "\u0646\u0633\u0628\u0629 \u0627\u0644\u062A\u0637\u0627\u0628\u0642", def: "The share of the document the memory already covers. Agencies price work from it, which is why they ask for your memory." },
    { en: "QA check", ar: "\u0641\u062D\u0635 \u0627\u0644\u062C\u0648\u062F\u0629", def: "The automatic pass at the end: numbers, terms, tags, empty segments, double spaces, punctuation." },
    { en: "post-editing", ar: "\u0627\u0644\u062A\u062D\u0631\u064A\u0631 \u0627\u0644\u0644\u0627\u062D\u0642", def: "Editing machine output until it reads as your own. It is faster than translating and slower than reviewing your own work." },
    { en: "project package", ar: "\u062D\u0632\u0645\u0629 \u0627\u0644\u0645\u0634\u0631\u0648\u0639", def: "The file an agency sends: the source, the memory, the termbase and the settings in one bundle, usually .sdlppx or .mqxliff." }
  ],
  steps: [
    "Create a project and set the source and target languages. Getting this wrong is the one mistake that cannot be fixed later without starting again.",
    "Add the source file. The tool converts it to segments and shows them in a grid or an editor, with the original layout kept for the export.",
    "Attach the memory and the termbase you were sent, or create empty ones if this is your own job.",
    "Translate segment by segment, confirming each one. Confirming is what writes it into the memory, so a segment left unconfirmed is work you will do twice.",
    "Run the quality check, fix what it finds, then export the target file. The tool rebuilds the original document with your text in it."
  ]
};
const desktop = [
  {
    id: "trados",
    name: "Trados Studio",
    line: "The desktop tool most agencies name first, and the one whose packages arrive in your inbox.",
    part: "desktop",
    access: "paid",
    price: "Trados Freelance, desktop and browser, \xA334 a month or \xA3408 billed annually. The browser-only plan, Trados Go, is \xA324 a month. The page also prices in dollars and euros, and there is a 14-day trial.",
    platform: "Windows 10 and 11. The desktop application is not supported on macOS, though RWS notes it can be run through a virtual machine.",
    subtitles: false,
    subtitleNote: "No subtitle timing. Subtitles are done in a subtitle editor.",
    what: [
      "A translation editor with a translation memory, terminology management, quality checks, alignment of old source and target files, and project packages that open in other people\u2019s Studio installations.",
      "The 2026 release runs as a native 64-bit application and adds a dark theme. Machine translation comes from Language Weaver or, through the AI Bridge add-on, from any large language model you point it at."
    ],
    who: "Agencies in Egypt and the Gulf send Studio packages, so it is the tool named in most job posts and paid test tasks. In-house teams in localization companies use it as their default.",
    good: [
      "A .sdlppx or .sdlxliff package opens exactly as the client built it, and most agency work arrives that way.",
      "Termbases and quality checks are mature, and those checks are what a client audits before paying.",
      "The AppStore add-ons cover file types that other tools refuse, including some InDesign and scanned formats."
    ],
    bad: [
      "Windows only, and heavy: a large project on an ordinary laptop is slow.",
      "The interface is dense, and the vocabulary of the tool itself takes a week before it stops getting in the way.",
      "The plans on the price list are subscriptions. There is no perpetual licence on it, so stopping payment stops the work."
    ],
    first: [
      "Install Studio and start a New Project rather than opening the file on its own.",
      "Add the file, set the language pair, then add the client memory and termbase if they were sent with it.",
      "Open the file in the Editor, translate the first segment and confirm it: confirming is what writes it into the memory.",
      "Run the verification pass, fix what it flags, then save the target in the format the client sent."
    ],
    link: "https://www.trados.com/pricing/",
    linkLabel: "Trados pricing and system requirements",
    checked: "Price and platform read on trados.com on 16 December 2026."
  },
  {
    id: "memoq",
    name: "memoQ",
    line: "The second name in most agency job posts, and the one translators tend to prefer once they have used both.",
    part: "desktop",
    access: "paid",
    price: "memoQ translator pro: 396 euros a year, or 44 euros month to month, and 436 or 54 dollars on the same page. The team product, memoQ TMS, starts at 2,750 euros a year for one project manager licence with five translator subscriptions.",
    platform: "Windows 10 and 11, 64-bit. It may run on a Mac but that is not supported. The browser side, memoQ TMS, is provided by the client.",
    subtitles: false,
    subtitleNote: "No subtitle timing. Subtitles are done in a subtitle editor.",
    what: [
      "A desktop CAT tool with a translation editor, memories, termbases, quality checks, alignment, and a project manager for sending work out to other translators.",
      "It reads Studio packages and exports them again, so work can move between the two tools without going back to the client."
    ],
    who: "Common in European agencies and in the localization companies that serve them. After Trados it is the tool most often required in a test.",
    good: [
      "Lighter than Studio on the same machine, and quicker to open a big file.",
      "The editor, the preview and the QA are easier to learn, and the termbase handling is the best of the desktop tools.",
      "It handles Studio packages and returns them, so it is a real alternative rather than a compromise."
    ],
    bad: [
      "Windows only in practice.",
      "The cheap monthly price is the single-translator product; the features an agency needs belong to memoQ TMS, which is priced per project manager.",
      "Some clients insist the package comes back from Studio, and then memoQ is not enough."
    ],
    first: [
      "Create a new project, name it, and set the languages and the client.",
      "Add the documents, then the memory and the termbase.",
      "Translate in the editor and confirm each segment as you finish it.",
      "Run QA, then deliver: memoQ builds the target file and, if the client asked, a return package."
    ],
    link: "https://www.memoq.com/pricing/individual-use/",
    linkLabel: "memoQ translator pro pricing",
    checked: "Price and system requirements read on memoq.com and its help centre on 16 December 2026."
  },
  {
    id: "wordfast-pro",
    name: "Wordfast Pro",
    line: "The desktop tool you pay for once every three years instead of every month.",
    part: "desktop",
    access: "paid",
    price: "A three-year licence. Wordfast does not print the number on its pricing page; its own cost sheet puts the three-year licence at 480 dollars with a 240 dollar renewal, and the buy page shows the live total at checkout.",
    platform: "Windows, macOS and Linux. Wordfast Anywhere is the browser version of the same idea.",
    subtitles: false,
    subtitleNote: "No subtitle timing. Subtitles are done in a subtitle editor.",
    what: [
      "A standalone CAT tool with a WYSIWYG editor, memories, glossaries, alignment, and batch processing of many files at once.",
      "Its project packages and TMX exports mean the memory can be carried to another tool and back."
    ],
    who: "Freelancers who want a desktop tool without a yearly subscription, and the many translators who learned on Wordfast Classic inside Microsoft Word.",
    good: [
      "One payment covers three years, upgrades and support included.",
      "Runs on a Mac and on Linux, which Studio and memoQ do not.",
      "Wordfast Anywhere comes with the licence, so the same memory is reachable from a phone or a borrowed laptop."
    ],
    bad: [
      "No price on the site until checkout, which makes it hard to compare before committing.",
      "No refunds: you are expected to evaluate the trial properly first.",
      "A smaller community than Trados or memoQ, so there are fewer people to ask when a file misbehaves."
    ],
    first: [
      "Download the trial and install it. Wordfast expects the evaluation before the purchase.",
      "Create a project, add the file, set the languages.",
      "Attach the memory and the glossary, or create empty ones.",
      "Translate and confirm each segment, then save the target and export the memory as TMX so it stays portable."
    ],
    link: "https://www.wordfast.com/pricing",
    linkLabel: "Wordfast pricing and licence terms",
    checked: "Licence terms and the Anywhere price read on wordfast.com on 16 December 2026; the three-year figure is from the cost sheet Wordfast links from its own buying FAQ."
  },
  {
    id: "deja-vu",
    name: "D\xE9j\xE0 Vu X3",
    line: "The veteran desktop tool with the best fuzzy-match repair, sold once rather than rented.",
    part: "desktop",
    access: "paid",
    price: "420 euros for the Professional licence, a one-time purchase. A free version runs as the Professional edition for 30 days and then continues with limits.",
    platform: "Windows only, from Windows 7 to Windows 10 on its own system requirements page.",
    subtitles: false,
    subtitleNote: "No subtitle timing. Subtitles are done in a subtitle editor.",
    what: [
      "A desktop CAT tool with a translation grid, memories, termbases, and the two features it built its name on: DeepMiner, which repairs fuzzy matches by mining your own databases, and AutoWrite, which proposes phrases as you type.",
      "It reads and writes XLIFF, TMX and termbase exports, so it can trade data with the other tools."
    ],
    who: "Long-standing freelancers, more in Europe than in Egypt. You meet it in job posts far less often than Trados or memoQ.",
    good: [
      "The match repair is genuinely good on repetitive legal and technical text.",
      "One payment, no subscription.",
      "It opens almost any file format, including old ones the newer tools drop."
    ],
    bad: [
      "Windows only, and its own requirements stop at Windows 10, which tells you how fast it is being updated.",
      "The interface feels dated next to Studio 2026 or memoQ.",
      "Few agencies ask for it, so the licence buys less work than a Studio subscription does."
    ],
    first: [
      "Install, create a project, choose the languages.",
      "Add the file, then the memory and the termbase.",
      "Translate in the grid and read the AutoWrite suggestions instead of typing every word.",
      "Export the target, then export the memory as TMX."
    ],
    link: "https://atril.com/product/deja-vu-x3-professional/",
    linkLabel: "D\xE9j\xE0 Vu X3 Professional on atril.com",
    checked: "Price and system requirements read on atril.com on 16 December 2026."
  },
  {
    id: "cafetran",
    name: "CafeTran Espresso",
    line: "The one-person CAT tool that opens other people\u2019s packages on a Mac for 200 euros once.",
    part: "desktop",
    access: "freemium",
    price: "200 euros once, or 80 euros a year. The download runs without a licence indefinitely, but it will not work with memories over 1,000 translation units and cannot use glossaries, which is the limit that matters.",
    platform: "Windows, macOS and Linux. One licence covers two computers, so a laptop and a desktop can both run it.",
    subtitles: false,
    subtitleNote: "No subtitle timing. Subtitles are done in a subtitle editor.",
    what: [
      "A CAT tool with memories, glossaries, quality checks, a clipboard mode for translating anything on screen, and direct reading of other tools packages: .sdlxliff, .sdlppx, .mqxliff and .txml.",
      "It also connects to machine translation and to AI models."
    ],
    who: "Freelancers who work alone, want to open an agency Studio package without paying for Studio, and are willing to configure a tool to their own habits.",
    good: [
      "The cheapest legitimate way to open an agency Studio package on a Mac.",
      "One payment, two machines, no subscription.",
      "The clipboard mode alone is worth it for work that arrives as a table inside an email."
    ],
    bad: [
      "You configure it yourself; the defaults do not guide you the way memoQ does.",
      "Its own project format is not what agencies ask for, so the packages still come from the client.",
      "One-person development: the documentation is thinner, and help comes from the forum."
    ],
    first: [
      "Download it and run it without a licence first, to see whether the limits bite for the work you get.",
      "Create a project, set the languages, add the file.",
      "Open the memory and glossary you were sent; it reads the other tools formats directly.",
      "Translate, run QA, then export the target in the format the client sent."
    ],
    link: "https://www.cafetran.com/buy-license/",
    linkLabel: "CafeTran Espresso licences",
    checked: "Prices, licence limits and platforms read on cafetran.com on 16 December 2026."
  }
];
const cloud = [
  {
    id: "phrase",
    name: "Phrase",
    line: "The cloud platform most agencies hand you a login for, and the one that grew out of Memsource.",
    part: "cloud",
    access: "paid",
    price: "Freelancer plan: 27 dollars a month billed annually, one seat, after a 14-day free trial. Professional is 525 dollars a month billed annually.",
    platform: "Browser. Nothing to install for the translation editor, and it works from a phone or a borrowed machine.",
    subtitles: false,
    subtitleNote: "No subtitle timing. Subtitles are done in a subtitle editor.",
    what: [
      "A cloud translation management system: projects, memories, termbases, machine translation, quality checks, and a vendor side for sending jobs to translators. It came from Memsource, which merged with Phrase and kept the name.",
      "The editor runs in a browser tab, and one account can hold several clients projects side by side."
    ],
    who: "Agencies and software companies with continuous content. Freelancers usually meet it as the platform a client logs them into rather than as something they buy.",
    good: [
      "Nothing to install, and the same job opens on any machine.",
      "Termbase handling and QA are strong, and the job list shows every client in one place.",
      "If a client already works in Phrase, the freelance plan costs less than a Studio subscription."
    ],
    bad: [
      "You are renting: stop paying and the work stops, though the memory can be exported as TMX first.",
      "The interface is built for project managers, so the translator side hides settings inside the job.",
      "The cheap plan is one seat and one workflow; anything collaborative climbs to the Professional price."
    ],
    first: [
      "Create the account and start the Freelancer trial.",
      "Create a project, add the file, choose the languages, then attach a memory and a termbase.",
      "Open the job in the editor: segments arrive pre-filled with matches, and with machine translation where there is no match.",
      "Save, export the target, and download the memory as TMX before the trial ends."
    ],
    link: "https://phrase.com/pricing/",
    linkLabel: "Phrase pricing",
    checked: "Price and plan limits read on phrase.com on 16 December 2026."
  },
  {
    id: "wordfast-anywhere",
    name: "Wordfast Anywhere",
    line: "The Wordfast memory in a browser tab, for a few dollars a month and free if you own the desktop tool.",
    part: "cloud",
    access: "paid",
    price: "A subscription: 1 dollar for a 30-day trial, then 9.90 dollars a month, with Wordfast\u2019s 50 per cent discount for developing economies and a further discount on a 10-month plan. It comes free with a Wordfast Pro, Classic or Studio licence.",
    platform: "Browser. It runs in any browser, including on a phone or a tablet.",
    subtitles: false,
    subtitleNote: "No subtitle timing. Subtitles are done in a subtitle editor.",
    what: [
      "A translation memory tool that lives entirely on Wordfast\u2019s server: the project, the memory and the glossary stay in a private workspace and open in a browser tab.",
      "It reads the usual document formats and trades memories as TMX, so the work can move to a desktop tool later."
    ],
    who: "Translators working on a laptop they do not own, students, and anyone who wants a Wordfast memory they can reach from a phone.",
    good: [
      "Nothing to install, and the memory sits in the cloud instead of on one machine.",
      "The monthly price is small, and the developing-economy discount applies to Egypt.",
      "Free with a Wordfast Pro licence, so the desktop tool and the browser share one memory."
    ],
    bad: [
      "A browser editor is slower than a desktop tool on a long document.",
      "You depend on their server being up, on a connection, and on their terms for the data you put there.",
      "The interface shows its age beside Phrase or Smartcat."
    ],
    first: [
      "Create the account and start the 30-day trial for a dollar.",
      "Create a project, upload the file, set the languages.",
      "Attach the memory and the glossary, or create empty ones.",
      "Translate in the browser, confirm the segments, then download the target and export the memory as TMX."
    ],
    link: "https://www.wordfast.com/store_faqs",
    linkLabel: "Wordfast buying FAQ, which states the Anywhere price",
    checked: "The Anywhere price and the developing-economy discount read on wordfast.com on 16 December 2026."
  },
  {
    id: "smartcat",
    name: "Smartcat",
    line: "The platform where the client, the translator and the payment sit in the same window.",
    part: "cloud",
    access: "freemium",
    price: "Free to start, with no card. Paid plans start at 1,200 dollars a year, billed annually, and they are sold to teams rather than to individual translators. A 15-day free trial includes API access.",
    platform: "Browser. Nothing to install.",
    subtitles: false,
    subtitleNote: "No subtitle timing. Subtitles are done in a subtitle editor.",
    what: [
      "A cloud platform that keeps the client, the translator, the review and the payment in one place: a client posts a job, a translator claims it, and the work is done in a browser editor with a memory and a termbase.",
      "The company now sells AI coworkers for content teams, so the freelancer side is closer to a marketplace than to the product."
    ],
    who: "Agencies and direct clients who want to pay translators through the platform, and translators who pick up work in its marketplace.",
    good: [
      "Free to start, and no card to look at it.",
      "The client pays inside the platform, which removes the invoice chase.",
      "The editor is good enough for ordinary documents and needs no installation."
    ],
    bad: [
      "You work inside somebody else\u2019s workspace, so the memory belongs to them, not to you.",
      "The freelancer is no longer the customer: the paid plans are for companies, and the product follows them.",
      "Rates in the marketplace are set by the client, so the work that arrives there is price-driven."
    ],
    first: [
      "Create a free account and fill in the translator profile, including the language pairs and the subjects.",
      "Open a job from the marketplace, or accept an invitation into a client workspace.",
      "Work in the browser editor: matches appear beside the segment and the termbase flags the terms.",
      "Submit the job, then watch for the client to approve it or send it back with comments."
    ],
    link: "https://www.smartcat.com/pricing/",
    linkLabel: "Smartcat pricing",
    checked: "Price, trial and plan structure read on smartcat.com on 16 December 2026."
  },
  {
    id: "crowdin",
    name: "Crowdin",
    line: "The tool you are given when the thing being translated is an app or a website, not a document.",
    part: "cloud",
    access: "freemium",
    price: "Free for public projects, where translators donate their work to the Crowdin memory. Pro starts at 75 dollars a month and Team at 450 dollars a month, both billed annually.",
    platform: "Browser, with command line tools and integrations for developers.",
    subtitles: false,
    subtitleNote: "No subtitle timing. Subtitles are done in a subtitle editor.",
    what: [
      "A localization platform built for software and websites: strings come in from a repository, translators work in the browser, and approved translations go back to the code.",
      "It has apps for GitHub, GitLab, mobile SDKs and content systems, and an in-context editor that shows each string inside the live page."
    ],
    who: "Software companies and the translators they hire. If you translate apps or websites rather than documents, this is the shape of tool you will be given.",
    good: [
      "Free for open source projects, which is where many translators first meet it.",
      "The in-context editor is the clearest way to translate an interface, because you see the string where it appears.",
      "Strings, screenshots and comments sit together, so ambiguity is settled in the platform instead of by email."
    ],
    bad: [
      "Built for strings, not documents: a Word file with layout is not what it does well.",
      "The free plan is public projects only, and the translations go into their memory.",
      "The price jumps from 75 to 450 dollars a month between Pro and Team, which is a wall for a small agency."
    ],
    first: [
      "Create an account and a project, then connect the repository or upload the strings file.",
      "Set the target languages and invite the translators.",
      "Translate in the editor or the in-context view, with the glossary and the screenshots beside each string.",
      "Approve the strings, then let the integration push them back into the code."
    ],
    link: "https://crowdin.com/pricing",
    linkLabel: "Crowdin pricing",
    checked: "Plans and prices read on crowdin.com on 16 December 2026."
  },
  {
    id: "xtm",
    name: "XTM Cloud",
    line: "The enterprise platform with the strongest workflow engine, and no price on the page.",
    part: "cloud",
    access: "paid",
    price: "No published price. XTM quotes, and the pricing page sends you to sales; the same page sells three other products, Transifex, XTRF and Rigi, beside it.",
    platform: "Browser. It is a hosted platform, so the login comes from the client.",
    subtitles: false,
    subtitleNote: "No subtitle timing. Subtitles are done in a subtitle editor.",
    what: [
      "A cloud translation management system for companies: workflows, memories, termbases, machine translation, language quality assessment and invoicing around the translation.",
      "It is one product in a group that now includes Transifex for continuous localization and XTRF for running a language company."
    ],
    who: "Larger agencies and enterprise localization departments, more in Europe than in Egypt. A freelancer meets it as the platform the client works in.",
    good: [
      "The workflow engine is the point: translator, reviewer and proofreader are routed by rules written once.",
      "Built-in language quality assessment scores a translation against a rubric, which is how some clients justify their feedback.",
      "It holds large volumes in many languages at once without the project falling apart."
    ],
    bad: [
      "No public price at all, so it cannot be compared without a sales conversation.",
      "The interface assumes a project manager; a translator sees the task and little else.",
      "It has absorbed Transifex and XTRF, so product names and documentation are still settling."
    ],
    first: [
      "You do not start here on your own: the client creates the user and the task.",
      "Open the task from the link in the email, accept it, and read the instructions attached to the project.",
      "Translate in the editor with the memory and termbase the client attached to it.",
      "Save, then mark the task complete so the workflow can move it to review."
    ],
    link: "https://xtm.cloud/pricing/",
    linkLabel: "XTM pricing",
    checked: "Pricing structure and product family read on xtm.cloud and xtm.ai on 16 December 2026."
  }
];
const open = [
  {
    id: "omegat",
    name: "OmegaT",
    line: "The free one that asks for nothing: no licence, no word count, no expiry.",
    part: "open",
    access: "free",
    price: "Free. It is published under the GNU General Public License version 3, so there is no licence fee and no paid tier.",
    platform: "Windows, macOS and Linux.",
    subtitles: false,
    subtitleNote: "No subtitle timing. Subtitles are done in a subtitle editor.",
    what: [
      "A free translation memory application with fuzzy matching, match propagation, team projects, autocompletion, several memories open at once, and glossaries that recognise inflected forms.",
      "It handles more than 30 file formats and exchanges data through TMX, XLIFF and PO, so its memories work in the paid tools and theirs work in it."
    ],
    who: "Translators who will not pay for a licence, students, and non-profit projects. It is the tool most often recommended when somebody asks for a free CAT tool.",
    good: [
      "No cost and no limits: no word count, no memory size, no expiry date.",
      "It runs on all three systems and reads other tools memories through TMX.",
      "A project is a folder of plain files, so nothing is locked inside a vendor."
    ],
    bad: [
      "The editor is a grid of segments, not a page, so you never see the document as the reader will.",
      "Setup is manual: a first project takes an hour of reading before the first word.",
      "No support line, and the interface shows its age next to Studio or memoQ."
    ],
    first: [
      "Install it, then create a New Project and choose where it lives and the language pair.",
      "Put the source file in the project source folder, or add it from the project settings.",
      "Put the memory and glossary you were sent in their project folders, then reload the project.",
      "Translate in the editor, confirm each segment, then Create Translated Documents to build the target file."
    ],
    link: "https://omegat.org/",
    linkLabel: "OmegaT on omegat.org",
    checked: "Licence, platforms and features read on omegat.org on 16 December 2026."
  },
  {
    id: "matecat",
    name: "MateCat",
    line: "Free, in the browser, no installation: the quickest way to run a real CAT project today.",
    part: "open",
    access: "free",
    price: "Free. It is open source under the LGPL, and free for translators, translation companies and enterprise users in its own words.",
    platform: "Browser. Nothing to install.",
    subtitles: false,
    subtitleNote: "No subtitle timing. Subtitles are done in a subtitle editor.",
    what: [
      "An online CAT tool from a research consortium, run by the translation company Translated: upload the file, get segments with matches from a shared memory and machine translation, and post-edit in the browser.",
      "It is built around machine translation post-editing, and a job can be handed on to another translator inside the platform."
    ],
    who: "Translators taking small jobs without buying software, and agencies that want a free shared workspace for one project.",
    good: [
      "Free with no installation: a project is running ten minutes after you decide to start.",
      "It returns the file in its original layout, and reads and writes the usual document formats.",
      "The interface is plain enough to learn in an afternoon."
    ],
    bad: [
      "It is a public hosted service: read their terms before a client file goes up.",
      "Fewer settings than the paid tools, and termbase work and QA are basic.",
      "A project is only as available as the site is, which is not something you control on a deadline."
    ],
    first: [
      "Create an account, upload the file, choose the languages.",
      "Set the subject and decide whether to pre-fill the segments with machine translation.",
      "Translate in the browser editor, where matches and machine output appear in the segment.",
      "Export the translated file, or the XLIFF if the job has to finish in a desktop tool."
    ],
    link: "https://site.matecat.com/",
    linkLabel: "MateCat on site.matecat.com",
    checked: "Licence and terms read on site.matecat.com on 16 December 2026."
  }
];
const subs = [
  {
    id: "subtitle-edit",
    name: "Subtitle Edit",
    line: "The free subtitle editor that most freelance subtitlers actually use, and the one to learn first.",
    part: "subs",
    access: "free",
    price: "Free and open source, under the MIT licence.",
    platform: "Windows 10 and later, macOS 12 and later, and Linux. Version 4 is the older Windows-only build.",
    subtitles: true,
    subtitleNote: "A subtitling tool first: waveform, spectrogram, timing, format conversion, transcription and quality checks.",
    what: [
      "A subtitle editor: open the video, read the waveform, set the in and out of every line, and keep the timing honest against the audio.",
      "It reads and writes more than 300 subtitle formats, transcribes with Whisper, translates through DeepL or a local model, and runs the Netflix quality checks."
    ],
    who: "The default starting tool for subtitlers outside a broadcaster pipeline. Almost every freelance subtitler has used it, and many never leave it.",
    good: [
      "Free, and it does the two jobs that matter: timing and format conversion.",
      "The waveform, the shot changes and the quality checks produce a file that survives review.",
      "Speech to text and machine translation are built in, which gives a fast first pass on a rough cut."
    ],
    bad: [
      "No translation memory in the CAT sense: consistency across episodes depends on your own notes, not on the tool.",
      "Windows was the only platform for years; the cross-platform version is new and not every corner has caught up.",
      "The number of options is overwhelming on the first open."
    ],
    first: [
      "Install it and open the video: the audio appears as a waveform under the list of lines.",
      "Type the first line, drag its start and end on the waveform, then start the next line at the end of this one.",
      "Run fix-common-errors and the quality check before you call the file done.",
      "Save in the format the client asked for, usually SRT or WebVTT, and keep the project file."
    ],
    link: "https://www.nikse.dk/subtitleedit",
    linkLabel: "Subtitle Edit on nikse.dk",
    checked: "Platforms, formats and licence read on nikse.dk on 16 December 2026."
  },
  {
    id: "aegisub",
    name: "Aegisub",
    line: "The timing and styling tool the fansub world standardised on, and the reference for ASS subtitles.",
    part: "subs",
    access: "free",
    price: "Free and open source, under a BSD-style licence.",
    platform: "Windows, macOS and Linux.",
    subtitles: true,
    subtitleNote: "A subtitling tool: audio timing with a spectrum view, karaoke tools, and full styling of ASS subtitles.",
    what: [
      "A subtitle editor built around timing and styling: audio with a spectrum view, karaoke timing tools, and a styling system for the fonts, colours and positions that ASS subtitles carry.",
      "It is the tool fansub groups standardised on, and the reason ASS subtitles look the way they do."
    ],
    who: "Fansubbers, and anyone whose deliverable is a styled subtitle file rather than plain text.",
    good: [
      "The audio timing view is the best of any free tool.",
      "Styling and typesetting go far beyond what Subtitle Edit does.",
      "It is the format reference for ASS, so it opens files that other tools mangle."
    ],
    bad: [
      "It is not a translation tool: no memory, no termbase, no machine translation.",
      "Development has been slow, and the site now lists version 3.5.1 from a community continuation.",
      "Its advanced features assume you already know the format."
    ],
    first: [
      "Install it, open the video, then open the audio view.",
      "Type a line, drag its start and end on the audio, then move to the next line.",
      "Set the style once: font, size, margins, outline.",
      "Export as ASS or SRT, depending on what the client will accept."
    ],
    link: "https://aegisub.org/",
    linkLabel: "Aegisub on aegisub.org",
    checked: "Licence, platforms and version read on aegisub.org on 16 December 2026."
  },
  {
    id: "eztitles",
    name: "EZTitles",
    line: "The professional subtitling suite: the formats and the QC that broadcasters and streaming vendors demand.",
    part: "subs",
    access: "paid",
    price: "Lifetime licence or monthly rental: Essentials 1,720 euros or 80 euros a month, Standard 1,940 or 90, Ultimate 2,380 or 100. EZTitles One is 30 euros for seven days of the Ultimate edition, and renewal after the first year runs from 160 to 200 euros a year.",
    platform: "Desktop software installed on the workstation, built to work offline without a browser or a cloud connection.",
    subtitles: true,
    subtitleNote: "A professional subtitling tool: frame-accurate timing, proofing, automated technical QC, and direct export to broadcast and streaming formats.",
    what: [
      "A professional subtitling suite: frame-accurate timing, proofing, automated technical QC, and direct export in the formats broadcasters and streaming platforms demand, including EBU-TT, IMSC, DVB and image formats.",
      "The editions differ by the formats and workflows they support, with optional speech recognition, machine translation and a separate conversion tool beside them."
    ],
    who: "Subtitlers working for broadcasters, streaming vendors and localization companies, and the in-house teams at those companies.",
    good: [
      "It is built for delivery: the QC and the format coverage are what a platform specification asks for.",
      "Offline and frame-accurate, which matters when the media cannot leave the building.",
      "The seven-day rental lets you take one paid job without buying a licence."
    ],
    bad: [
      "Expensive beside everything else on this page: the cheapest lifetime edition is 1,720 euros.",
      "The editions are split by format, which is hard to judge before a client specification is in front of you.",
      "Licences are allocated per user or per workstation through their online manager, one more thing to learn before the first job."
    ],
    first: [
      "Ask for the trial, open the media, and check the frame rate against the specification.",
      "Import the template or the spotting list the client sent, or start a new file from their specification.",
      "Spot and translate, watching the reading speed and the character limits the QC enforces.",
      "Run the technical QC, fix what it flags, then export the deliverable format."
    ],
    link: "https://www.eztitles.com/pricing",
    linkLabel: "EZTitles licensing and pricing",
    checked: "Editions, prices and platforms read on eztitles.com on 16 December 2026."
  },
  {
    id: "ooona",
    name: "OOONA",
    line: "The browser platform the streaming vendors run their subtitle work on, with a free toolbox open to anyone.",
    part: "subs",
    access: "paid",
    price: "Packages are a subscription and are priced by quote: the packages page lists Standard, Pro and Enterprise and asks you to choose a version and a duration rather than showing a price. Timed Text Lab, their set of online conversion and validation tools, is free and needs no account.",
    platform: "Browser. The toolkit runs online.",
    subtitles: true,
    subtitleNote: "A subtitling platform: create, translate, review, convert, QC and burn in, in the browser.",
    what: [
      "A media localization platform in the browser: create, translate, review, convert, QC and burn in subtitles and captions, with project management for teams around it.",
      "Its clients are the streaming platforms and the vendors that supply them, and the tools are built to their specifications."
    ],
    who: "Subtitlers and QC teams inside media localization vendors, and the freelancers those vendors bring into a project.",
    good: [
      "Nothing to install, and the formats are the ones streaming platforms actually ask for.",
      "The free Timed Text Lab is useful on its own for converting and checking a file.",
      "Review and QC sit in the same window as the translation."
    ],
    bad: [
      "No price without a conversation, which makes it hard to plan around one job.",
      "It is a vendor platform: you use it because a client put you in it.",
      "The free tools are converters and validators; the editing tools are behind the paid package."
    ],
    first: [
      "Ask the client for the project invitation, or start with the free Timed Text Lab on a file you already have.",
      "Open the job, read the specification attached to it, and check the frame rate.",
      "Translate in the create or translate tool, with the review window beside it.",
      "Run the multilingual QC, fix what it reports, then export in the format the client named."
    ],
    link: "https://www.ooona.net/",
    linkLabel: "OOONA on ooona.net",
    checked: "Packages and the free toolbox read on ooona.net on 16 December 2026."
  }
];
const tools = [...desktop, ...cloud, ...open, ...subs];
const paths = [
  {
    id: "no-money",
    title: "If you have no money",
    line: "Start free and stay free until a client pays you enough to justify a licence. Nothing here expires, and the memories you build move with you.",
    picks: [
      { name: "OmegaT", why: "A full CAT tool with no limits. Slow to set up, and it keeps your memory in a folder you own." },
      { name: "MateCat", why: "A real project in the browser in ten minutes, when a client sends one file today." },
      { name: "Subtitle Edit", why: "If the work is subtitles, this is the whole toolchain: timing, formats, transcription, QC." },
      { name: "CafeTran without a licence", why: "Opens a Studio package on a Mac for nothing, as long as the memory stays under 1,000 units." }
    ]
  },
  {
    id: "agencies",
    title: "If you work with agencies",
    line: "The package decides the tool, not you. Buy the one that opens what arrives, and keep the memory exportable so it is never trapped.",
    picks: [
      { name: "Trados Studio", why: "The packages most agencies send, and the name in most job posts. The subscription is the cost of being available for that work." },
      { name: "memoQ", why: "The second most requested, lighter on the machine, and it opens Studio packages if most of your clients allow it." },
      { name: "Phrase or XTM Cloud", why: "Not bought but logged into, when the client works on a platform. Learn the editor, not the licence." },
      { name: "Wordfast Pro", why: "A three-year licence instead of a yearly subscription, if the agencies you work with accept TMX rather than packages." }
    ]
  },
  {
    id: "subtitling",
    title: "If you subtitle",
    line: "Timing first, formats second, translation third. A subtitle file that is late, long or in the wrong format fails review before anybody reads the words.",
    picks: [
      { name: "Subtitle Edit", why: "Learn on this. It is free, it does the timing and the formats, and it is what most freelance subtitlers deliver from." },
      { name: "Aegisub", why: "Add it when a job needs styled or positioned subtitles, or an ASS file that has to survive intact." },
      { name: "EZTitles", why: "The step up when a broadcaster or a streaming vendor specifies the formats and the QC. Rent it for seven days for one job." },
      { name: "OOONA", why: "You do not choose it: a vendor puts you in it. Use the free Timed Text Lab now so the formats are familiar when they do." }
    ]
  },
  {
    id: "in-house",
    title: "If you want to work in-house",
    line: "In-house work is judged on consistency across a team, so learn the parts of the tool that a freelance job never makes you touch.",
    picks: [
      { name: "Termbases before memories", why: "A company lives on its terminology. Being the person who maintains the termbase is a job in itself." },
      { name: "Trados Studio and memoQ TMS", why: "The two systems an in-house team is most likely to run, including the project manager side." },
      { name: "Quality assessment", why: "Learn how a rubric scores a translation, in XTM or in memoQ, because that is how in-house quality is measured." },
      { name: "XLIFF and TMX", why: "The two interchange formats. Whoever understands them can move work between tools without losing anything." }
    ]
  }
];
export {
  intro,
  parts,
  paths,
  tools
};
