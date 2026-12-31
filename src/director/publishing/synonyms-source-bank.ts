// Editorial candidates, NOT independently approved synonyms. See docs/SYNONYMS_V2.md.
export interface SourceRow {word:string;pos:"noun"|"verb"|"adjective"|"adverb";sense:string;revision:number;zipf:number;wordnet:string;group:string;contextSentence:string;terms:[string,number,string][];aliases:Record<string,string[]>}
export const synonymSourceBank:SourceRow[]=[
 {
  "word": "active",
  "pos": "adjective",
  "sense": "full of energy; full of life",
  "revision": 89777761,
  "zipf": 4.93,
  "wordnet": "00031974",
  "group": "energy",
  "contextSentence": "She is an active person.",
  "terms": [
   [
    "energetic",
    3.71,
    "00873603"
   ],
   [
    "lively",
    3.86,
    "00119006"
   ],
   [
    "dynamic",
    4.31,
    "00041618"
   ],
   [
    "animated",
    4.07,
    "00118567"
   ],
   [
    "spirited",
    3.55,
    "00118844"
   ],
   [
    "vigorous",
    3.46,
    "00875422"
   ],
   [
    "vibrant",
    3.67,
    "00404110"
   ],
   [
    "vivacious",
    2.68,
    "02280969"
   ],
   [
    "brisk",
    3.2,
    "00035779"
   ],
   [
    "busy",
    4.75,
    "00035978"
   ],
   [
    "enthusiastic",
    3.84,
    "00885695"
   ],
   [
    "eager",
    4.03,
    "00810916"
   ],
   [
    "perky",
    2.95,
    "00363621"
   ],
   [
    "industrious",
    2.79,
    "00754682"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "attractive",
  "pos": "adjective",
  "sense": "having the ability to charm",
  "revision": 93812526,
  "zipf": 4.53,
  "wordnet": "00166146",
  "group": "appeal",
  "contextSentence": "She had an attractive personality.",
  "terms": [
   [
    "winning",
    4.98,
    "00167829"
   ],
   [
    "exciting",
    4.54,
    "00921014"
   ],
   [
    "engaging",
    4.13,
    "00167671"
   ],
   [
    "fascinating",
    4.13,
    "00166753"
   ],
   [
    "charming",
    4.07,
    "01576071"
   ],
   [
    "appealing",
    3.95,
    "00170358"
   ],
   [
    "inviting",
    3.86,
    "01358363"
   ],
   [
    "desirable",
    3.85,
    "00732960"
   ],
   [
    "captivating",
    3.17,
    "00166753"
   ],
   [
    "enchanting",
    3.15,
    "00166753"
   ],
   [
    "alluring",
    3.02,
    "02097480"
   ],
   [
    "bewitching",
    2.54,
    "00166753"
   ],
   [
    "winsome",
    2.39,
    "00169056"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "bad",
  "pos": "adjective",
  "sense": "having negative attributes",
  "revision": 95466899,
  "zipf": 5.53,
  "wordnet": "00478311",
  "group": "quality",
  "contextSentence": "It was a bad performance.",
  "terms": [
   [
    "terrible",
    4.71,
    "00193799"
   ],
   [
    "awful",
    4.46,
    "00193799"
   ],
   [
    "horrible",
    4.44,
    "00193480"
   ],
   [
    "miserable",
    4.07,
    "00107384"
   ],
   [
    "inadequate",
    3.82,
    "00051696"
   ],
   [
    "inferior",
    3.81,
    "02297409"
   ],
   [
    "rotten",
    3.81,
    "01070538"
   ],
   [
    "horrific",
    3.76,
    "00193799"
   ],
   [
    "hopeless",
    3.71,
    "01127440"
   ],
   [
    "dire",
    3.66,
    "00193799"
   ],
   [
    "dreadful",
    3.66,
    "00193799"
   ],
   [
    "hideous",
    3.45,
    "00221934"
   ],
   [
    "horrendous",
    3.43,
    "00193799"
   ],
   [
    "lousy",
    3.31,
    "00422374"
   ],
   [
    "horrid",
    3.28,
    "01127661"
   ],
   [
    "dismal",
    3.26,
    "00364881"
   ],
   [
    "intolerable",
    3.17,
    "02435671"
   ],
   [
    "atrocious",
    3.14,
    "00193480"
   ],
   [
    "abysmal",
    2.92,
    "00690683"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "cruel",
  "pos": "adjective",
  "sense": "desiring to cause, reveling in, or indifferent to pain and suffering",
  "revision": 91785810,
  "zipf": 4.12,
  "wordnet": "01263013",
  "group": "cruelty",
  "contextSentence": "The cruel ruler showed no mercy.",
  "terms": [
   [
    "nasty",
    4.22,
    "00421590"
   ],
   [
    "brutal",
    4.1,
    "00765173"
   ],
   [
    "savage",
    4.05,
    "00412788"
   ],
   [
    "malicious",
    3.67,
    "00224731"
   ],
   [
    "ruthless",
    3.65,
    "01508086"
   ],
   [
    "inhuman",
    3.27,
    "01260707"
   ],
   [
    "sadistic",
    3.18,
    "02057535"
   ],
   [
    "inhumane",
    3.14,
    "01262611"
   ],
   [
    "merciless",
    3.04,
    "01507402"
   ],
   [
    "unkind",
    2.99,
    "01264179"
   ],
   [
    "diabolical",
    2.96,
    "01132515"
   ],
   [
    "spiteful",
    2.92,
    "00225099"
   ],
   [
    "barbarous",
    2.54,
    "00413224"
   ],
   [
    "remorseless",
    2.36,
    "01508086"
   ],
   [
    "pitiless",
    2.31,
    "01264179"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "good",
  "pos": "adjective",
  "sense": "acceptable; pleasing; enjoyable",
  "revision": 92962422,
  "zipf": 6.12,
  "wordnet": "00064787",
  "group": "quality",
  "contextSentence": "That was a good performance.",
  "terms": [
   [
    "great",
    5.88,
    "00173391"
   ],
   [
    "nice",
    5.37,
    "00641460"
   ],
   [
    "fine",
    5.23,
    "00850183"
   ],
   [
    "amazing",
    5.1,
    "01282510"
   ],
   [
    "wonderful",
    4.85,
    "01676517"
   ],
   [
    "excellent",
    4.73,
    "02343110"
   ],
   [
    "solid",
    4.73,
    "00291181"
   ],
   [
    "fantastic",
    4.71,
    "00967646"
   ],
   [
    "incredible",
    4.63,
    "00645493"
   ],
   [
    "brilliant",
    4.55,
    "00281173"
   ],
   [
    "outstanding",
    4.5,
    "00580805"
   ],
   [
    "decent",
    4.4,
    "00682932"
   ],
   [
    "acceptable",
    4.27,
    "00017782"
   ],
   [
    "fabulous",
    4.08,
    "00645982"
   ],
   [
    "exceptional",
    4.05,
    "00488187"
   ],
   [
    "magnificent",
    4.04,
    "01285376"
   ],
   [
    "superb",
    3.96,
    "01125154"
   ],
   [
    "satisfying",
    3.93,
    "02081563"
   ],
   [
    "terrific",
    3.9,
    "00196449"
   ],
   [
    "delightful",
    3.77,
    "01807964"
   ],
   [
    "phenomenal",
    3.76,
    "01676993"
   ],
   [
    "stellar",
    3.76,
    "01472790"
   ],
   [
    "splendid",
    3.75,
    "00219389"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "excellent",
  "pos": "adjective",
  "sense": "of the highest quality",
  "revision": 95465484,
  "zipf": 4.73,
  "wordnet": "02343110",
  "group": "quality",
  "contextSentence": "That was an excellent performance.",
  "terms": [
   [
    "great",
    5.88,
    "00173391"
   ],
   [
    "amazing",
    5.1,
    "01282510"
   ],
   [
    "first-rate",
    5.1,
    "02341864"
   ],
   [
    "awesome",
    4.92,
    "01282510"
   ],
   [
    "wonderful",
    4.85,
    "01676517"
   ],
   [
    "fantastic",
    4.71,
    "00967646"
   ],
   [
    "incredible",
    4.63,
    "00645493"
   ],
   [
    "brilliant",
    4.55,
    "00281173"
   ],
   [
    "outstanding",
    4.5,
    "00580805"
   ],
   [
    "superior",
    4.46,
    "00072436"
   ],
   [
    "extraordinary",
    4.36,
    "00490650"
   ],
   [
    "remarkable",
    4.29,
    "01678417"
   ],
   [
    "stunning",
    4.27,
    "00220739"
   ],
   [
    "fabulous",
    4.08,
    "00645982"
   ],
   [
    "spectacular",
    4.06,
    "00580805"
   ],
   [
    "exceptional",
    4.05,
    "00488187"
   ],
   [
    "magnificent",
    4.04,
    "01285376"
   ],
   [
    "superb",
    3.96,
    "01125154"
   ],
   [
    "terrific",
    3.9,
    "00196449"
   ],
   [
    "top-notch",
    3.77,
    "02341864"
   ],
   [
    "phenomenal",
    3.76,
    "01676993"
   ],
   [
    "stellar",
    3.76,
    "01472790"
   ],
   [
    "splendid",
    3.75,
    "00219389"
   ],
   [
    "exquisite",
    3.61,
    "00218837"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "nervous",
  "pos": "adjective",
  "sense": "apprehensive or anxious; easily agitated or alarmed",
  "revision": 93531501,
  "zipf": 4.42,
  "wordnet": "00919155",
  "group": "anxiety",
  "contextSentence": "She felt nervous before the exam.",
  "terms": [
   [
    "concerned",
    4.75,
    "00543603"
   ],
   [
    "worried",
    4.63,
    "00822907"
   ],
   [
    "anxious",
    4.09,
    "00811248"
   ],
   [
    "disturbed",
    3.8,
    "01584017"
   ],
   [
    "restless",
    3.6,
    "00590271"
   ],
   [
    "uneasy",
    3.45,
    "00479073"
   ],
   [
    "edgy",
    3.39,
    "02406370"
   ],
   [
    "apprehensive",
    3.03,
    "00079069"
   ],
   [
    "jittery",
    2.68,
    "02406370"
   ],
   [
    "jumpy",
    2.67,
    "02243567"
   ],
   [
    "skittish",
    2.63,
    "00919155"
   ],
   [
    "fraught",
    3.12,
    "01084900"
   ],
   [
    "high-strung",
    3.31,
    "02406370"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "afraid",
  "pos": "adjective",
  "sense": "impressed with fear or apprehension; in fear; apprehensive",
  "revision": 89662142,
  "zipf": 4.7,
  "wordnet": "00077645",
  "group": "anxiety",
  "contextSentence": "She felt afraid when she heard the news.",
  "terms": [
   [
    "concerned",
    4.75,
    "00543603"
   ],
   [
    "worried",
    4.63,
    "00822907"
   ],
   [
    "scared",
    4.6,
    "00079629"
   ],
   [
    "anxious",
    4.09,
    "00811248"
   ],
   [
    "terrified",
    3.94,
    "00080357"
   ],
   [
    "frightened",
    3.74,
    "00079629"
   ],
   [
    "fearful",
    3.58,
    "00079485"
   ],
   [
    "wary",
    3.57,
    "00162386"
   ],
   [
    "alarmed",
    3.48,
    "00078851"
   ],
   [
    "horrified",
    3.43,
    "00079786"
   ],
   [
    "panicked",
    3.4,
    "00080357"
   ],
   [
    "apprehensive",
    3.03,
    "00079069"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "normal",
  "pos": "adjective",
  "sense": "according to norms or rules; having no special characteristics or function",
  "revision": 91503407,
  "zipf": 5.01,
  "wordnet": "01593649",
  "group": "ordinariness",
  "contextSentence": "It was a normal day.",
  "terms": [
   [
    "common",
    5.2,
    "00485711"
   ],
   [
    "average",
    5.16,
    "00486290"
   ],
   [
    "standard",
    5.03,
    "00487525"
   ],
   [
    "expected",
    4.96,
    "00929567"
   ],
   [
    "regular",
    4.95,
    "00489863"
   ],
   [
    "usual",
    4.62,
    "00489108"
   ],
   [
    "typical",
    4.59,
    "00357556"
   ],
   [
    "everyday",
    4.47,
    "00970947"
   ],
   [
    "ordinary",
    4.42,
    "00486290"
   ],
   [
    "routine",
    4.37,
    "01674242"
   ],
   [
    "run-of-the-mill",
    4.35,
    "01674926"
   ],
   [
    "conventional",
    4.25,
    "00605516"
   ],
   [
    "customary",
    3.53,
    "00489491"
   ],
   [
    "mundane",
    3.43,
    "01181446"
   ],
   [
    "commonplace",
    3.41,
    "00922840"
   ],
   [
    "unremarkable",
    2.83,
    "01674242"
   ],
   [
    "quotidian",
    2.23,
    "01674242"
   ],
   [
    "unexceptional",
    2.05,
    "01674926"
   ],
   [
    "workaday",
    2.03,
    "01674242"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "large",
  "pos": "adjective",
  "sense": "of exceedingly great size; very large",
  "revision": 92547239,
  "zipf": 5.39,
  "wordnet": "00173391",
  "group": "size",
  "contextSentence": "They saw a large building.",
  "terms": [
   [
    "huge",
    5.06,
    "01387319"
   ],
   [
    "giant",
    4.62,
    "01385773"
   ],
   [
    "enormous",
    4.25,
    "01385255"
   ],
   [
    "tremendous",
    4.07,
    "01385255"
   ],
   [
    "gigantic",
    3.63,
    "01386538"
   ],
   [
    "titanic",
    3.59,
    "01390683"
   ],
   [
    "monumental",
    3.5,
    "01389170"
   ],
   [
    "monstrous",
    3.41,
    "00221627"
   ],
   [
    "mammoth",
    3.4,
    "01386538"
   ],
   [
    "mountainous",
    3.38,
    "01219502"
   ],
   [
    "colossal",
    3.37,
    "01384730"
   ],
   [
    "bulky",
    3.3,
    "01384438"
   ],
   [
    "whopping",
    3.22,
    "01388062"
   ],
   [
    "stupendous",
    2.78,
    "01384730"
   ],
   [
    "gargantuan",
    2.66,
    "01385773"
   ],
   [
    "hulking",
    2.5,
    "01387902"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "intelligent",
  "pos": "adjective",
  "sense": "having intelligence, having a large capacity for thought",
  "revision": 91381351,
  "zipf": 4.29,
  "wordnet": "01334398",
  "group": "intellect",
  "contextSentence": "She is an intelligent person.",
  "terms": [
   [
    "quick",
    4.98,
    "00032733"
   ],
   [
    "smart",
    4.83,
    "00182718"
   ],
   [
    "bright",
    4.61,
    "00176387"
   ],
   [
    "brilliant",
    4.55,
    "00281173"
   ],
   [
    "wise",
    4.51,
    "00205295"
   ],
   [
    "sharp",
    4.48,
    "00438909"
   ],
   [
    "intellectual",
    4.3,
    "01332386"
   ],
   [
    "clever",
    4.21,
    "00061885"
   ],
   [
    "keen",
    4.13,
    "00802179"
   ],
   [
    "rational",
    4.06,
    "01333118"
   ],
   [
    "ingenious",
    3.35,
    "00061885"
   ],
   [
    "astute",
    3.1,
    "00438909"
   ],
   [
    "quick-witted",
    2.86,
    "00063087"
   ],
   [
    "brainy",
    2.62,
    "01335156"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "skilled",
  "pos": "adjective",
  "sense": "possessing skill",
  "revision": 90953129,
  "zipf": 4.13,
  "wordnet": "02225510",
  "group": "skill",
  "contextSentence": "She is a skilled musician.",
  "terms": [
   [
    "able",
    5.43,
    "00001740"
   ],
   [
    "capable",
    4.61,
    "00051373"
   ],
   [
    "expert",
    4.56,
    "02226162"
   ],
   [
    "accomplished",
    4.15,
    "00521329"
   ],
   [
    "competent",
    3.92,
    "00051571"
   ],
   [
    "practiced",
    3.82,
    "00936427"
   ],
   [
    "proficient",
    3.29,
    "02226162"
   ],
   [
    "adept",
    3.33,
    "02226162"
   ],
   [
    "skillful",
    3.13,
    "01838916"
   ],
   [
    "masterful",
    3.06,
    "02226979"
   ],
   [
    "consummate",
    3.04,
    "01520091"
   ],
   [
    "masterly",
    2.46,
    "02226979"
   ],
   [
    "deft",
    2.87,
    "00062367"
   ],
   [
    "adroit",
    2.31,
    "00061262"
   ],
   [
    "dexterous",
    2.28,
    "00062367"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "extremely",
  "pos": "adverb",
  "sense": "to an extreme degree",
  "revision": 93472100,
  "zipf": 4.79,
  "wordnet": "00046299",
  "group": "intensity",
  "contextSentence": "She was extremely unhappy with the decision.",
  "terms": [
   [
    "seriously",
    4.94,
    "00015953"
   ],
   [
    "highly",
    4.89,
    "00089267"
   ],
   [
    "badly",
    4.44,
    "00011516"
   ],
   [
    "terribly",
    3.91,
    "00054950"
   ],
   [
    "wildly",
    3.71,
    "00174735"
   ],
   [
    "hugely",
    3.65,
    "00196540"
   ],
   [
    "immensely",
    3.57,
    "00005779"
   ],
   [
    "intensely",
    3.52,
    "00190959"
   ],
   [
    "extraordinarily",
    3.42,
    "00046863"
   ],
   [
    "awfully",
    3.41,
    "00054950"
   ],
   [
    "exceedingly",
    3.35,
    "00046299"
   ],
   [
    "insanely",
    3.34,
    "00046639"
   ],
   [
    "acutely",
    3.13,
    "00140759"
   ],
   [
    "strikingly",
    3.12,
    "00193886"
   ],
   [
    "impossibly",
    2.97,
    "00300682"
   ],
   [
    "mightily",
    2.77,
    "00032299"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "command",
  "pos": "noun",
  "sense": "something that must be obeyed",
  "revision": 89885344,
  "zipf": 4.7,
  "wordnet": "04719376",
  "group": "authority",
  "contextSentence": "The officer issued a command.",
  "terms": [
   [
    "order",
    5.49,
    "01009871"
   ],
   [
    "direction",
    4.93,
    "00815320"
   ],
   [
    "demand",
    4.84,
    "01061333"
   ],
   [
    "instruction",
    4.14,
    "00883297"
   ],
   [
    "mandate",
    3.97,
    "01140658"
   ],
   [
    "decree",
    3.82,
    "06539770"
   ],
   [
    "directive",
    3.71,
    "07170080"
   ],
   [
    "fiat",
    3.63,
    "06539770"
   ],
   [
    "dictate",
    3.58,
    "05871245"
   ],
   [
    "injunction",
    3.48,
    "06542830"
   ],
   [
    "commandment",
    3.17,
    "06185955"
   ],
   [
    "edict",
    3.1,
    "06539770"
   ],
   [
    "behest",
    2.99,
    "07170572"
   ],
   [
    "precept",
    2.58,
    "06185955"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "dispute",
  "pos": "noun",
  "sense": "an argument or disagreement, a failure to agree",
  "revision": 90344064,
  "zipf": 4.27,
  "wordnet": "01170813",
  "group": "conflict",
  "contextSentence": "The dispute between the neighbors continued.",
  "terms": [
   [
    "fight",
    5.23,
    "00446493"
   ],
   [
    "difference",
    5.01,
    "04748836"
   ],
   [
    "argument",
    4.64,
    "05773049"
   ],
   [
    "conflict",
    4.64,
    "00953559"
   ],
   [
    "debate",
    4.64,
    "07140978"
   ],
   [
    "row",
    4.6,
    "00445351"
   ],
   [
    "controversy",
    4.26,
    "07183151"
   ],
   [
    "clash",
    3.97,
    "00959376"
   ],
   [
    "contention",
    3.73,
    "01168569"
   ],
   [
    "disagreement",
    3.66,
    "04749709"
   ],
   [
    "feud",
    3.62,
    "01236173"
   ],
   [
    "quarrel",
    3.31,
    "04031481"
   ],
   [
    "spat",
    3.3,
    "01956344"
   ],
   [
    "altercation",
    3.12,
    "07184545"
   ],
   [
    "tiff",
    3.03,
    "07184735"
   ],
   [
    "wrangle",
    2.6,
    "07150138"
   ],
   [
    "squabble",
    2.59,
    "07184735"
   ],
   [
    "disputation",
    2.08,
    "07183151"
   ],
   [
    "quibble",
    2.69,
    "06761798"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "skill",
  "pos": "noun",
  "sense": "capacity to do something well",
  "revision": 89701326,
  "zipf": 4.42,
  "wordnet": "05636887",
  "group": "skill",
  "contextSentence": "The craft requires skill.",
  "terms": [
   [
    "ability",
    4.96,
    "05200169"
   ],
   [
    "capacity",
    4.71,
    "00720951"
   ],
   [
    "talent",
    4.64,
    "05624042"
   ],
   [
    "facility",
    4.6,
    "00578549"
   ],
   [
    "technique",
    4.47,
    "05643190"
   ],
   [
    "craft",
    4.3,
    "00606370"
   ],
   [
    "capability",
    4.07,
    "05202497"
   ],
   [
    "competence",
    3.58,
    "05153520"
   ],
   [
    "proficiency",
    3.43,
    "05154114"
   ],
   [
    "prowess",
    3.35,
    "05638987"
   ],
   [
    "competency",
    3.27,
    "05153520"
   ],
   [
    "knack",
    3.26,
    "05624254"
   ],
   [
    "aptitude",
    3.2,
    "05622456"
   ],
   [
    "dexterity",
    3.07,
    "05642815"
   ],
   [
    "touch",
    4.91,
    "00046522"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "courage",
  "pos": "noun",
  "sense": "the quality of being courageous",
  "revision": 92374341,
  "zipf": 4.32,
  "wordnet": "04857083",
  "group": "courage",
  "contextSentence": "It took courage to admit the mistake.",
  "terms": [
   [
    "heart",
    5.31,
    "03507048"
   ],
   [
    "steel",
    4.71,
    "04310904"
   ],
   [
    "nerve",
    4.19,
    "04838210"
   ],
   [
    "guts",
    3.77,
    "05032351"
   ],
   [
    "daring",
    3.7,
    "04858785"
   ],
   [
    "bravery",
    3.59,
    "04857083"
   ],
   [
    "grit",
    3.43,
    "05032351"
   ],
   [
    "audacity",
    3.27,
    "04838510"
   ],
   [
    "valor",
    3.23,
    "04857738"
   ],
   [
    "pluck",
    3.13,
    "00116008"
   ],
   [
    "valour",
    2.91,
    "04857738"
   ],
   [
    "boldness",
    2.9,
    "04707252"
   ],
   [
    "spunk",
    2.66,
    "04857490"
   ],
   [
    "fearlessness",
    2.46,
    "04858455"
   ]
  ],
  "aliases": {
   "valor": [
    "valour"
   ]
  }
 },
 {
  "word": "error",
  "pos": "noun",
  "sense": "an accidental wrong action or a false statement not made deliberately",
  "revision": 91328163,
  "zipf": 4.55,
  "wordnet": "00070965",
  "group": "mistake",
  "contextSentence": "The report contained an error.",
  "terms": [
   [
    "mistake",
    4.67,
    "00070965"
   ],
   [
    "fault",
    4.64,
    "00070965"
   ],
   [
    "mess-up",
    4.56,
    "00075618"
   ],
   [
    "slip",
    4.28,
    "00059376"
   ],
   [
    "slip-up",
    4.28,
    "00073828"
   ],
   [
    "lapse",
    3.49,
    "00068333"
   ],
   [
    "blunder",
    3.13,
    "00074790"
   ],
   [
    "goof",
    2.99,
    "09930876"
   ],
   [
    "inaccuracy",
    2.77,
    "04804451"
   ],
   [
    "gaffe",
    2.66,
    "00076196"
   ],
   [
    "misstep",
    2.6,
    "00076563"
   ],
   [
    "howler",
    2.51,
    "00076323"
   ],
   [
    "blooper",
    2.42,
    "00074790"
   ],
   [
    "flub",
    2.17,
    "00074790"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "boss",
  "pos": "noun",
  "sense": "a person who oversees and directs the work of others",
  "revision": 79075473,
  "zipf": 4.76,
  "wordnet": "03626115",
  "group": "authority",
  "contextSentence": "She was their boss.",
  "terms": [
   [
    "head",
    5.51,
    "00854876"
   ],
   [
    "higher-up",
    5.16,
    "10676018"
   ],
   [
    "director",
    5.15,
    "09952539"
   ],
   [
    "chief",
    5.11,
    "10104209"
   ],
   [
    "manager",
    4.97,
    "09931640"
   ],
   [
    "leader",
    4.95,
    "03234795"
   ],
   [
    "master",
    4.93,
    "03727274"
   ],
   [
    "superior",
    4.46,
    "06820023"
   ],
   [
    "administrator",
    4.07,
    "09770472"
   ],
   [
    "superintendent",
    3.97,
    "10388732"
   ],
   [
    "supervisor",
    3.95,
    "06580351"
   ],
   [
    "overseer",
    2.93,
    "10388732"
   ],
   [
    "commander",
    4.51,
    "09780828"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "dirty",
  "pos": "verb",
  "sense": "to make physically dirty",
  "revision": 90357362,
  "zipf": 4.55,
  "wordnet": "01534147",
  "group": "cleanliness",
  "contextSentence": "Don't dirty the fabric.",
  "terms": [
   [
    "spot",
    4.89,
    "00509607"
   ],
   [
    "soil",
    4.42,
    "01534147"
   ],
   [
    "foul",
    4.05,
    "00492225"
   ],
   [
    "stain",
    3.7,
    "00283415"
   ],
   [
    "smear",
    3.46,
    "00846509"
   ],
   [
    "sully",
    3.11,
    "00846509"
   ],
   [
    "blot",
    3.03,
    "01531998"
   ],
   [
    "smut",
    2.87,
    "00089154"
   ],
   [
    "tarnish",
    2.85,
    "01537409"
   ],
   [
    "contaminate",
    2.83,
    "00492706"
   ],
   [
    "smudge",
    2.81,
    "01251928"
   ],
   [
    "defile",
    2.65,
    "00492410"
   ],
   [
    "blacken",
    2.25,
    "00280532"
   ],
   [
    "besmirch",
    2,
    "00846509"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "destroy",
  "pos": "verb",
  "sense": "to reduce to nothing, to destroy, to eradicate",
  "revision": 89882163,
  "zipf": 4.52,
  "wordnet": "01083373",
  "group": "destruction",
  "contextSentence": "The force could destroy the building.",
  "terms": [
   [
    "level",
    5.41,
    "00356649"
   ],
   [
    "total",
    5.21,
    "00259382"
   ],
   [
    "ruin",
    4.31,
    "00578993"
   ],
   [
    "eliminate",
    4.15,
    "00072989"
   ],
   [
    "wreck",
    3.96,
    "01566185"
   ],
   [
    "demolish",
    3.18,
    "01083373"
   ],
   [
    "annihilate",
    2.88,
    "00470701"
   ],
   [
    "obliterate",
    2.79,
    "00311338"
   ],
   [
    "devastate",
    2.62,
    "00260311"
   ],
   [
    "ravage",
    2.58,
    "00388635"
   ],
   [
    "raze",
    2.52,
    "01661804"
   ],
   [
    "pulverize",
    2.12,
    "00332154"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "join",
  "pos": "verb",
  "sense": "to combine more than one item into one",
  "revision": 77587329,
  "zipf": 5,
  "wordnet": "01291069",
  "group": "connection",
  "contextSentence": "Join the two lengths of rope.",
  "terms": [
   [
    "couple",
    5.19,
    "01292885"
   ],
   [
    "link",
    4.99,
    "00713167"
   ],
   [
    "fix",
    4.75,
    "00061595"
   ],
   [
    "connect",
    4.38,
    "00713167"
   ],
   [
    "hook",
    4.37,
    "00781652"
   ],
   [
    "combine",
    4.13,
    "00193486"
   ],
   [
    "unite",
    3.9,
    "00243124"
   ],
   [
    "attach",
    3.75,
    "01290255"
   ],
   [
    "bind",
    3.75,
    "00074558"
   ],
   [
    "knot",
    3.72,
    "01300144"
   ],
   [
    "knit",
    3.66,
    "01278817"
   ],
   [
    "hitch",
    3.42,
    "01327816"
   ],
   [
    "splice",
    2.87,
    "01559868"
   ],
   [
    "affix",
    2.63,
    "01298283"
   ],
   [
    "clasp",
    3.1,
    "01216522"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "give",
  "pos": "verb",
  "sense": "to move, shift, provide something abstract or concrete to someone or something or somewhere",
  "revision": 77443174,
  "zipf": 5.71,
  "wordnet": "00108604",
  "group": "giving",
  "contextSentence": "They will give the funds to the charity.",
  "terms": [
   [
    "hand",
    5.41,
    "02000133"
   ],
   [
    "present",
    5.18,
    "00772967"
   ],
   [
    "provide",
    5.15,
    "00406963"
   ],
   [
    "pass",
    5.05,
    "00072989"
   ],
   [
    "award",
    4.88,
    "02261888"
   ],
   [
    "supply",
    4.81,
    "01027174"
   ],
   [
    "grant",
    4.67,
    "00806049"
   ],
   [
    "deliver",
    4.55,
    "00056930"
   ],
   [
    "contribute",
    4.34,
    "02237782"
   ],
   [
    "donate",
    4.04,
    "02263027"
   ],
   [
    "accord",
    3.81,
    "02255268"
   ],
   [
    "assign",
    3.66,
    "00677683"
   ],
   [
    "furnish",
    3.14,
    "02327200"
   ],
   [
    "bestow",
    2.98,
    "02263346"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "throw",
  "pos": "verb",
  "sense": "to cause an object to move rapidly through the air",
  "revision": 90914902,
  "zipf": 4.83,
  "wordnet": "00621734",
  "group": "movement",
  "contextSentence": "She will throw the ball.",
  "terms": [
   [
    "project",
    5.22,
    "00706243"
   ],
   [
    "cast",
    4.79,
    "00076400"
   ],
   [
    "launch",
    4.69,
    "00347918"
   ],
   [
    "wing",
    4.61,
    "01940403"
   ],
   [
    "pitch",
    4.43,
    "00298244"
   ],
   [
    "chuck",
    4.17,
    "00076400"
   ],
   [
    "toss",
    3.91,
    "01418536"
   ],
   [
    "sling",
    3.34,
    "01514348"
   ],
   [
    "fling",
    3.33,
    "01512465"
   ],
   [
    "lob",
    2.98,
    "01513290"
   ],
   [
    "hurl",
    2.91,
    "01067664"
   ],
   [
    "heave",
    2.9,
    "00005526"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "class",
  "pos": "noun",
  "sense": "a group based on shared characteristics",
  "revision": 92070159,
  "zipf": 5.36,
  "wordnet": "00884466",
  "group": "classification",
  "contextSentence": "They studied a class of objects.",
  "terms": [
   [
    "family",
    5.66,
    "07970406"
   ],
   [
    "set",
    5.59,
    "00625699"
   ],
   [
    "kind",
    5.45,
    "05839024"
   ],
   [
    "type",
    5.27,
    "04504486"
   ],
   [
    "sort",
    5,
    "04746262"
   ],
   [
    "division",
    4.86,
    "00385791"
   ],
   [
    "category",
    4.57,
    "05838765"
   ],
   [
    "genre",
    4.17,
    "03434943"
   ],
   [
    "stripe",
    3.51,
    "02784732"
   ],
   [
    "ilk",
    2.91,
    "05845419"
   ],
   [
    "rubric",
    2.75,
    "05839776"
   ],
   [
    "description",
    4.73,
    "05840076"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "disorder",
  "pos": "noun",
  "sense": "absence of order; state of not being arranged in an orderly manner",
  "revision": 88415742,
  "zipf": 4.31,
  "wordnet": "13972797",
  "group": "order",
  "contextSentence": "The office was a scene of disorder.",
  "terms": [
   [
    "free-for-all",
    5.56,
    "01176431"
   ],
   [
    "mess",
    4.57,
    "03751065"
   ],
   [
    "chaos",
    4.27,
    "06246529"
   ],
   [
    "confusion",
    4.19,
    "00072473"
   ],
   [
    "shambles",
    3.11,
    "02666943"
   ],
   [
    "tangle",
    3.1,
    "05685879"
   ],
   [
    "disarray",
    2.96,
    "04897604"
   ],
   [
    "muddle",
    2.79,
    "14409489"
   ],
   [
    "bedlam",
    2.69,
    "02820798"
   ],
   [
    "snarl",
    2.62,
    "05685879"
   ],
   [
    "muss",
    2.43,
    "14500047"
   ],
   [
    "disorganization",
    2.32,
    "00552922"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "obvious",
  "pos": "adjective",
  "sense": "easily discovered, seen, or understood; self-explanatory",
  "revision": 89545986,
  "zipf": 4.63,
  "wordnet": "01618053",
  "group": "clarity",
  "contextSentence": "The mistake was obvious.",
  "terms": [
   [
    "clear",
    5.25,
    "00428404"
   ],
   [
    "open-and-shut",
    4.7,
    "01619475"
   ],
   [
    "plain",
    4.43,
    "00060605"
   ],
   [
    "apparent",
    4.32,
    "01618376"
   ],
   [
    "patent",
    4.18,
    "01618376"
   ],
   [
    "evident",
    3.99,
    "01287486"
   ],
   [
    "straightforward",
    3.83,
    "00761734"
   ],
   [
    "noticeable",
    3.75,
    "01286799"
   ],
   [
    "manifest",
    3.68,
    "01618376"
   ],
   [
    "blatant",
    3.45,
    "01920367"
   ],
   [
    "conspicuous",
    3.35,
    "00579084"
   ],
   [
    "glaring",
    3.31,
    "00280844"
   ],
   [
    "palpable",
    3.19,
    "01717117"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "hard",
  "pos": "adjective",
  "sense": "resistant to pressure",
  "revision": 88602506,
  "zipf": 5.53,
  "wordnet": "00744916",
  "group": "texture",
  "contextSentence": "The surface was hard.",
  "terms": [
   [
    "firm",
    4.79,
    "00842199"
   ],
   [
    "tough",
    4.77,
    "00478311"
   ],
   [
    "solid",
    4.73,
    "00291181"
   ],
   [
    "resistant",
    3.99,
    "00007990"
   ],
   [
    "robust",
    3.94,
    "01951112"
   ],
   [
    "stiff",
    3.9,
    "00798103"
   ],
   [
    "rigid",
    3.75,
    "01023706"
   ],
   [
    "stout",
    3.45,
    "00988077"
   ],
   [
    "sturdy",
    3.44,
    "00707795"
   ],
   [
    "stony",
    3.3,
    "01151951"
   ],
   [
    "inflexible",
    2.89,
    "01023289"
   ],
   [
    "unyielding",
    2.67,
    "01152620"
   ],
   [
    "lithic",
    2.24,
    "02830849"
   ],
   [
    "granitic",
    2.2,
    "01151951"
   ],
   [
    "unbending",
    2.11,
    "01029151"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "repair",
  "pos": "verb",
  "sense": "to restore to a sound or good state",
  "revision": 96608226,
  "zipf": 4.41,
  "wordnet": "00024279",
  "group": "restoration",
  "contextSentence": "They will repair the damaged house.",
  "terms": [
   [
    "right",
    5.96,
    "00199659"
   ],
   [
    "correct",
    4.79,
    "00079470"
   ],
   [
    "fix",
    4.75,
    "00061595"
   ],
   [
    "reform",
    4.53,
    "00167934"
   ],
   [
    "patch",
    4.2,
    "00261705"
   ],
   [
    "restore",
    4.18,
    "00168588"
   ],
   [
    "remedy",
    3.82,
    "00082563"
   ],
   [
    "renew",
    3.73,
    "00167652"
   ],
   [
    "amend",
    3.55,
    "00199912"
   ],
   [
    "mend",
    3.33,
    "00260648"
   ],
   [
    "revamp",
    3.2,
    "00163915"
   ],
   [
    "rectify",
    3.17,
    "00161731"
   ],
   [
    "renovate",
    3.05,
    "00024279"
   ],
   [
    "refurbish",
    2.57,
    "00163441"
   ],
   [
    "remediate",
    2.11,
    "00199912"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "achieve",
  "pos": "verb",
  "sense": "to successfully obtain or gain a desired result",
  "revision": 82582479,
  "zipf": 4.57,
  "wordnet": "02526085",
  "group": "success",
  "contextSentence": "She hoped to achieve her goal.",
  "terms": [
   [
    "get",
    6.28,
    "00054628"
   ],
   [
    "win",
    5.39,
    "01100145"
   ],
   [
    "land",
    5.22,
    "00135857"
   ],
   [
    "reach",
    4.94,
    "00743344"
   ],
   [
    "realize",
    4.83,
    "00591115"
   ],
   [
    "score",
    4.83,
    "00657728"
   ],
   [
    "gain",
    4.81,
    "00046151"
   ],
   [
    "earn",
    4.48,
    "02289295"
   ],
   [
    "obtain",
    4.4,
    "00522751"
   ],
   [
    "acquire",
    4.13,
    "00094460"
   ],
   [
    "fulfill",
    3.86,
    "01183573"
   ],
   [
    "attain",
    3.6,
    "02006834"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "very",
  "pos": "adverb",
  "sense": "to a great extent or degree",
  "revision": 96199148,
  "zipf": 6,
  "wordnet": "00031899",
  "group": "intensity",
  "contextSentence": "She was very pleased.",
  "terms": [
   [
    "really",
    5.97,
    "00031899"
   ],
   [
    "quite",
    5.29,
    "00018577"
   ],
   [
    "simply",
    5.08,
    "00004722"
   ],
   [
    "absolutely",
    4.98,
    "00007488"
   ],
   [
    "highly",
    4.89,
    "00089267"
   ],
   [
    "truly",
    4.87,
    "00037226"
   ],
   [
    "extremely",
    4.79,
    "00046299"
   ],
   [
    "greatly",
    4.33,
    "00056539"
   ],
   [
    "vastly",
    3.62,
    "00005779"
   ],
   [
    "exceedingly",
    3.35,
    "00046299"
   ],
   [
    "abundantly",
    3.11,
    "00214554"
   ],
   [
    "eminently",
    2.82,
    "00328378"
   ],
   [
    "mightily",
    2.77,
    "00032299"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "famous",
  "pos": "adjective",
  "sense": "famous; well known",
  "revision": 89534138,
  "zipf": 4.84,
  "wordnet": "01375831",
  "group": "reputation",
  "contextSentence": "She was a famous artist.",
  "terms": [
   [
    "known",
    5.39,
    "01375174"
   ],
   [
    "well-known",
    5.3,
    "00966167"
   ],
   [
    "noted",
    4.69,
    "01287972"
   ],
   [
    "legendary",
    4.23,
    "01376355"
   ],
   [
    "iconic",
    4.13,
    "02851550"
   ],
   [
    "notable",
    4.07,
    "01375831"
   ],
   [
    "renowned",
    3.96,
    "01375831"
   ],
   [
    "famed",
    3.6,
    "01375831"
   ],
   [
    "noteworthy",
    3.49,
    "02163602"
   ],
   [
    "recognizable",
    3.45,
    "01272920"
   ],
   [
    "proverbial",
    3.13,
    "01376522"
   ],
   [
    "storied",
    2.99,
    "01121402"
   ],
   [
    "fabled",
    2.89,
    "01935744"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "shy",
  "pos": "adjective",
  "sense": "reserved; coy; disinclined to familiar approach",
  "revision": 90320208,
  "zipf": 4.16,
  "wordnet": "00162863",
  "group": "temperament",
  "contextSentence": "He was shy around strangers.",
  "terms": [
   [
    "quiet",
    4.65,
    "00043615"
   ],
   [
    "distant",
    4.19,
    "00442917"
   ],
   [
    "embarrassed",
    4.05,
    "00154270"
   ],
   [
    "passive",
    4.03,
    "00039592"
   ],
   [
    "retiring",
    3.8,
    "00157268"
   ],
   [
    "hesitant",
    3.41,
    "00686573"
   ],
   [
    "timid",
    3.25,
    "00251809"
   ],
   [
    "coy",
    3.1,
    "00252310"
   ],
   [
    "reclusive",
    2.76,
    "01859055"
   ],
   [
    "bashful",
    2.54,
    "00204249"
   ],
   [
    "sheepish",
    2.42,
    "00154837"
   ],
   [
    "mousy",
    2.01,
    "00252826"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "explain",
  "pos": "verb",
  "sense": "to make clear",
  "revision": 89030567,
  "zipf": 4.89,
  "wordnet": "00893435",
  "group": "clarity",
  "contextSentence": "Can you explain the idea?",
  "terms": [
   [
    "teach",
    4.67,
    "00273734"
   ],
   [
    "describe",
    4.56,
    "00652346"
   ],
   [
    "inform",
    4.15,
    "00522613"
   ],
   [
    "justify",
    4.14,
    "00489699"
   ],
   [
    "elaborate",
    4.06,
    "00251463"
   ],
   [
    "clarify",
    3.85,
    "00505151"
   ],
   [
    "disclose",
    3.84,
    "00933821"
   ],
   [
    "specify",
    3.78,
    "00677683"
   ],
   [
    "illustrate",
    3.71,
    "01021128"
   ],
   [
    "instruct",
    3.31,
    "00749963"
   ],
   [
    "unravel",
    3.19,
    "00332672"
   ],
   [
    "elucidate",
    2.7,
    "00621058"
   ],
   [
    "expound",
    2.49,
    "00955601"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "eternal",
  "pos": "adjective",
  "sense": "lasting forever",
  "revision": 89890324,
  "zipf": 4.11,
  "wordnet": "01439784",
  "group": "duration",
  "contextSentence": "They hoped for eternal peace.",
  "terms": [
   [
    "never-ending",
    4.66,
    "00595299"
   ],
   [
    "permanent",
    4.57,
    "01754421"
   ],
   [
    "endless",
    4.18,
    "00596211"
   ],
   [
    "persistent",
    3.9,
    "00593071"
   ],
   [
    "enduring",
    3.67,
    "01736384"
   ],
   [
    "perpetual",
    3.61,
    "00595299"
   ],
   [
    "timeless",
    3.53,
    "00353431"
   ],
   [
    "perennial",
    3.51,
    "00592880"
   ],
   [
    "everlasting",
    3.44,
    "01520091"
   ],
   [
    "evergreen",
    3.41,
    "00913551"
   ],
   [
    "unending",
    2.95,
    "01755024"
   ],
   [
    "undying",
    2.91,
    "01558194"
   ],
   [
    "imperishable",
    2.16,
    "01753922"
   ]
  ],
  "aliases": {}
 },
 {
  "word": "certainly",
  "pos": "adverb",
  "sense": "with certainty; without question and beyond doubt",
  "revision": 77447260,
  "zipf": 5,
  "wordnet": "00144722",
  "group": "certainty",
  "contextSentence": "She will certainly come.",
  "terms": [
   [
    "sure",
    5.67,
    "00144722"
   ],
   [
    "definitely",
    4.96,
    "00036935"
   ],
   [
    "surely",
    4.55,
    "00144722"
   ],
   [
    "positively",
    3.89,
    "00182199"
   ],
   [
    "undoubtedly",
    3.88,
    "00079107"
   ],
   [
    "self-evidently",
    3.59,
    "00448773"
   ],
   [
    "unquestionably",
    3.19,
    "00036935"
   ],
   [
    "undeniably",
    3.16,
    "00485902"
   ],
   [
    "doubtless",
    3.09,
    "00079107"
   ],
   [
    "categorically",
    3.03,
    "00087188"
   ],
   [
    "assuredly",
    2.78,
    "00266812"
   ],
   [
    "indubitably",
    2.2,
    "00373216"
   ],
   [
    "doubtlessly",
    2.09,
    "00079107"
   ]
  ],
  "aliases": {}
 }
];
