export interface AnswerTier {
  points: number;
  rarity: string;
  terms: string[];
}

export interface Challenge {
  word: string;
  prompt: string;
  answers: AnswerTier[];
}

const baseChallenges: Challenge[] = [
  {
    word: "happy",
    prompt: "What word or phrase could also describe someone who is happy?",
    answers: [
      { points: 10, rarity: "Common", terms: ["glad", "pleased", "cheerful"] },
      { points: 25, rarity: "Familiar", terms: ["joyful", "merry", "in good spirits", "content"] },
      { points: 50, rarity: "Uncommon", terms: ["elated", "blissful", "gleeful", "buoyant"] },
      { points: 75, rarity: "Rare", terms: ["jubilant", "euphoric", "exultant", "ebullient"] },
      { points: 100, rarity: "Exceptional", terms: ["beatific", "blithe", "walking on air"] },
    ],
  },
  {
    word: "brave",
    prompt: "What word or phrase could also describe someone who is brave?",
    answers: [
      { points: 10, rarity: "Common", terms: ["bold", "fearless", "courageous"] },
      { points: 25, rarity: "Familiar", terms: ["daring", "valiant", "gutsy", "dauntless"] },
      { points: 50, rarity: "Uncommon", terms: ["gallant", "intrepid", "undaunted", "heroic"] },
      { points: 75, rarity: "Rare", terms: ["plucky", "lionhearted", "stalwart"] },
      { points: 100, rarity: "Exceptional", terms: ["doughty", "audacious", "unflinching"] },
    ],
  },
  {
    word: "beautiful",
    prompt: "What word or phrase could also describe something beautiful?",
    answers: [
      { points: 10, rarity: "Common", terms: ["pretty", "lovely", "attractive"] },
      { points: 25, rarity: "Familiar", terms: ["gorgeous", "stunning", "elegant", "radiant"] },
      {
        points: 50,
        rarity: "Uncommon",
        terms: ["exquisite", "splendid", "picturesque", "graceful"],
      },
      { points: 75, rarity: "Rare", terms: ["resplendent", "beauteous", "ravishing"] },
      { points: 100, rarity: "Exceptional", terms: ["pulchritudinous", "sublime", "fair"] },
    ],
  },
  {
    word: "tired",
    prompt: "What word or phrase could also describe someone who is tired?",
    answers: [
      { points: 10, rarity: "Common", terms: ["sleepy", "weary", "exhausted"] },
      { points: 25, rarity: "Familiar", terms: ["worn out", "drained", "fatigued", "spent"] },
      { points: 50, rarity: "Uncommon", terms: ["depleted", "enervated", "languid", "dog tired"] },
      { points: 75, rarity: "Rare", terms: ["enfeebled", "jaded", "bushed"] },
      { points: 100, rarity: "Exceptional", terms: ["knackered", "fagged out", "ready to drop"] },
    ],
  },
  {
    word: "smart",
    prompt: "What word or phrase could also describe someone who is smart?",
    answers: [
      { points: 10, rarity: "Common", terms: ["clever", "bright", "intelligent"] },
      { points: 25, rarity: "Familiar", terms: ["sharp", "wise", "brainy", "quick-witted"] },
      { points: 50, rarity: "Uncommon", terms: ["astute", "shrewd", "perceptive", "incisive"] },
      { points: 75, rarity: "Rare", terms: ["sagacious", "erudite", "perspicacious"] },
      { points: 100, rarity: "Exceptional", terms: ["sapient", "cerebral", "with it"] },
    ],
  },
  {
    word: "quiet",
    prompt: "What word or phrase could also describe a quiet place or person?",
    answers: [
      { points: 10, rarity: "Common", terms: ["silent", "calm", "peaceful"] },
      { points: 25, rarity: "Familiar", terms: ["still", "hushed", "tranquil", "soft-spoken"] },
      { points: 50, rarity: "Uncommon", terms: ["serene", "subdued", "muted", "reposeful"] },
      { points: 75, rarity: "Rare", terms: ["placid", "taciturn", "reticent"] },
      { points: 100, rarity: "Exceptional", terms: ["sepulchral", "noiseless", "soundless"] },
    ],
  },
  {
    word: "strange",
    prompt: "What word or phrase could also describe something strange?",
    answers: [
      { points: 10, rarity: "Common", terms: ["weird", "odd", "unusual"] },
      { points: 25, rarity: "Familiar", terms: ["peculiar", "bizarre", "curious", "outlandish"] },
      { points: 50, rarity: "Uncommon", terms: ["eccentric", "uncanny", "freakish", "alien"] },
      { points: 75, rarity: "Rare", terms: ["otherworldly", "grotesque", "quixotic"] },
      { points: 100, rarity: "Exceptional", terms: ["eldritch", "outré", "preternatural"] },
    ],
  },
  {
    word: "angry",
    prompt: "What word or phrase could also describe someone who is angry?",
    answers: [
      { points: 10, rarity: "Common", terms: ["mad", "upset", "cross"] },
      { points: 25, rarity: "Familiar", terms: ["furious", "irritated", "annoyed", "livid"] },
      { points: 50, rarity: "Uncommon", terms: ["incensed", "irate", "indignant", "seething"] },
      { points: 75, rarity: "Rare", terms: ["apoplectic", "irascible", "wrathful"] },
      {
        points: 100,
        rarity: "Exceptional",
        terms: ["choleric", "splenetic", "in a towering rage"],
      },
    ],
  },
  {
    word: "fast",
    prompt: "What word or phrase could also describe something fast?",
    answers: [
      { points: 10, rarity: "Common", terms: ["quick", "rapid", "swift"] },
      { points: 25, rarity: "Familiar", terms: ["speedy", "brisk", "hasty", "fleet"] },
      { points: 50, rarity: "Uncommon", terms: ["expeditious", "breakneck", "lightning-fast"] },
      { points: 75, rarity: "Rare", terms: ["swift-footed", "express", "meteoric"] },
      { points: 100, rarity: "Exceptional", terms: ["velocious", "fulminant", "at a clip"] },
    ],
  },
  {
    word: "careful",
    prompt: "What word or phrase could also describe someone who is careful?",
    answers: [
      { points: 10, rarity: "Common", terms: ["cautious", "prudent", "wary"] },
      {
        points: 25,
        rarity: "Familiar",
        terms: ["attentive", "thorough", "meticulous", "watchful"],
      },
      {
        points: 50,
        rarity: "Uncommon",
        terms: ["diligent", "scrupulous", "vigilant", "conscientious"],
      },
      { points: 75, rarity: "Rare", terms: ["circumspect", "punctilious", "painstaking"] },
      { points: 100, rarity: "Exceptional", terms: ["provident", "chary", "sedulous"] },
    ],
  },
  {
    word: "messy",
    prompt: "What word or phrase could also describe something messy?",
    answers: [
      { points: 10, rarity: "Common", terms: ["untidy", "dirty", "disorderly"] },
      { points: 25, rarity: "Familiar", terms: ["cluttered", "scruffy", "sloppy", "disheveled"] },
      { points: 50, rarity: "Uncommon", terms: ["chaotic", "disarrayed", "unkempt", "shambolic"] },
      { points: 75, rarity: "Rare", terms: ["raffish", "slapdash", "unmethodical"] },
      { points: 100, rarity: "Exceptional", terms: ["frowzy", "raddled", "in a shambles"] },
    ],
  },
  {
    word: "kind",
    prompt: "What word or phrase could also describe someone who is kind?",
    answers: [
      { points: 10, rarity: "Common", terms: ["nice", "caring", "helpful"] },
      {
        points: 25,
        rarity: "Familiar",
        terms: ["thoughtful", "compassionate", "generous", "gentle"],
      },
      {
        points: 50,
        rarity: "Uncommon",
        terms: ["benevolent", "considerate", "charitable", "gracious"],
      },
      { points: 75, rarity: "Rare", terms: ["magnanimous", "tenderhearted", "philanthropic"] },
      { points: 100, rarity: "Exceptional", terms: ["benignant", "altruistic", "humane"] },
    ],
  },
  {
    word: "sad",
    prompt: "What word or phrase could also describe someone who is sad?",
    answers: [
      { points: 10, rarity: "Common", terms: ["unhappy", "down", "gloomy"] },
      { points: 25, rarity: "Familiar", terms: ["miserable", "heartbroken", "dejected", "blue"] },
      { points: 50, rarity: "Uncommon", terms: ["melancholy", "mournful", "despondent", "woeful"] },
      { points: 75, rarity: "Rare", terms: ["forlorn", "disconsolate", "crestfallen"] },
      { points: 100, rarity: "Exceptional", terms: ["lugubrious", "woebegone", "dolorous"] },
    ],
  },
  {
    word: "strong",
    prompt: "What word or phrase could also describe someone or something strong?",
    answers: [
      { points: 10, rarity: "Common", terms: ["powerful", "tough", "sturdy"] },
      { points: 25, rarity: "Familiar", terms: ["robust", "resilient", "solid", "muscular"] },
      { points: 50, rarity: "Uncommon", terms: ["stalwart", "forceful", "hardy", "stout"] },
      { points: 75, rarity: "Rare", terms: ["indomitable", "tenacious", "unyielding"] },
      { points: 100, rarity: "Exceptional", terms: ["mighty", "adamantine", "ironclad"] },
    ],
  },
  {
    word: "small",
    prompt: "What word or phrase could also describe something small?",
    answers: [
      { points: 10, rarity: "Common", terms: ["little", "tiny", "short"] },
      { points: 25, rarity: "Familiar", terms: ["miniature", "petite", "compact", "wee"] },
      {
        points: 50,
        rarity: "Uncommon",
        terms: ["minuscule", "diminutive", "pocket-sized", "slight"],
      },
      { points: 75, rarity: "Rare", terms: ["microscopic", "minute", "infinitesimal"] },
      { points: 100, rarity: "Exceptional", terms: ["Lilliputian", "teeny-weeny", "teeny-tiny"] },
    ],
  },
  {
    word: "big",
    prompt: "What word or phrase could also describe something big?",
    answers: [
      { points: 10, rarity: "Common", terms: ["large", "huge", "great"] },
      { points: 25, rarity: "Familiar", terms: ["enormous", "massive", "giant", "vast"] },
      { points: 50, rarity: "Uncommon", terms: ["immense", "colossal", "monumental", "mammoth"] },
      { points: 75, rarity: "Rare", terms: ["gargantuan", "titanic", "prodigious"] },
      { points: 100, rarity: "Exceptional", terms: ["Brobdingnagian", "cyclopean", "elephantine"] },
    ],
  },
  {
    word: "easy",
    prompt: "What word or phrase could also describe a task that is easy?",
    answers: [
      { points: 10, rarity: "Common", terms: ["simple", "basic", "effortless"] },
      { points: 25, rarity: "Familiar", terms: ["straightforward", "uncomplicated", "painless"] },
      { points: 50, rarity: "Uncommon", terms: ["undemanding", "elementary", "manageable"] },
      { points: 75, rarity: "Rare", terms: ["facile", "unexacting", "plain sailing"] },
      { points: 100, rarity: "Exceptional", terms: ["a breeze", "child's play", "a cakewalk"] },
    ],
  },
  {
    word: "difficult",
    prompt: "What word or phrase could also describe a difficult task?",
    answers: [
      { points: 10, rarity: "Common", terms: ["hard", "tough", "challenging"] },
      { points: 25, rarity: "Familiar", terms: ["complicated", "tricky", "demanding", "rough"] },
      { points: 50, rarity: "Uncommon", terms: ["arduous", "formidable", "onerous", "laborious"] },
      { points: 75, rarity: "Rare", terms: ["knotty", "intractable", "exacting"] },
      { points: 100, rarity: "Exceptional", terms: ["herculean", "Sisyphean", "Herculean effort"] },
    ],
  },
  {
    word: "old",
    prompt: "What word or phrase could also describe something old?",
    answers: [
      { points: 10, rarity: "Common", terms: ["aged", "elderly", "ancient"] },
      { points: 25, rarity: "Familiar", terms: ["antique", "historic", "old-fashioned", "mature"] },
      {
        points: 50,
        rarity: "Uncommon",
        terms: ["archaic", "venerable", "timeworn", "long-standing"],
      },
      { points: 75, rarity: "Rare", terms: ["hoary", "antediluvian", "age-old"] },
      { points: 100, rarity: "Exceptional", terms: ["immemorial", "primordial", "superannuated"] },
    ],
  },
  {
    word: "new",
    prompt: "What word or phrase could also describe something new?",
    answers: [
      { points: 10, rarity: "Common", terms: ["fresh", "recent", "modern"] },
      { points: 25, rarity: "Familiar", terms: ["novel", "latest", "unused", "brand-new"] },
      { points: 50, rarity: "Uncommon", terms: ["innovative", "unprecedented", "original"] },
      { points: 75, rarity: "Rare", terms: ["cutting-edge", "state-of-the-art", "nascent"] },
      { points: 100, rarity: "Exceptional", terms: ["neoteric", "avant-garde", "untried"] },
    ],
  },
  {
    word: "interesting",
    prompt: "What word or phrase could also describe something interesting?",
    answers: [
      { points: 10, rarity: "Common", terms: ["engaging", "exciting", "fun"] },
      {
        points: 25,
        rarity: "Familiar",
        terms: ["fascinating", "intriguing", "compelling", "captivating"],
      },
      { points: 50, rarity: "Uncommon", terms: ["absorbing", "thought-provoking", "stimulating"] },
      { points: 75, rarity: "Rare", terms: ["riveting", "engrossing", "arresting"] },
      { points: 100, rarity: "Exceptional", terms: ["beguiling", "enthralling", "piquant"] },
    ],
  },
  {
    word: "boring",
    prompt: "What word or phrase could also describe something boring?",
    answers: [
      { points: 10, rarity: "Common", terms: ["dull", "tedious", "plain"] },
      { points: 25, rarity: "Familiar", terms: ["monotonous", "tiresome", "repetitive", "dry"] },
      { points: 50, rarity: "Uncommon", terms: ["prosaic", "banal", "insipid", "uninspiring"] },
      { points: 75, rarity: "Rare", terms: ["wearisome", "dreary", "humdrum"] },
      {
        points: 100,
        rarity: "Exceptional",
        terms: ["jejune", "pedestrian", "tedious as dishwater"],
      },
    ],
  },
  {
    word: "scared",
    prompt: "What word or phrase could also describe someone who is scared?",
    answers: [
      { points: 10, rarity: "Common", terms: ["afraid", "frightened", "fearful"] },
      { points: 25, rarity: "Familiar", terms: ["terrified", "nervous", "uneasy", "spooked"] },
      {
        points: 50,
        rarity: "Uncommon",
        terms: ["apprehensive", "petrified", "intimidated", "timorous"],
      },
      { points: 75, rarity: "Rare", terms: ["trepidatious", "panic-stricken", "cowed"] },
      { points: 100, rarity: "Exceptional", terms: ["afeared", "aghast", "in a cold sweat"] },
    ],
  },
  {
    word: "calm",
    prompt: "What word or phrase could also describe someone who is calm?",
    answers: [
      { points: 10, rarity: "Common", terms: ["relaxed", "peaceful", "quiet"] },
      {
        points: 25,
        rarity: "Familiar",
        terms: ["composed", "collected", "serene", "level-headed"],
      },
      {
        points: 50,
        rarity: "Uncommon",
        terms: ["unruffled", "placid", "even-tempered", "imperturbable"],
      },
      { points: 75, rarity: "Rare", terms: ["equanimous", "phlegmatic", "unflappable"] },
      { points: 100, rarity: "Exceptional", terms: ["ataraxic", "unperturbed", "sanguine"] },
    ],
  },
  {
    word: "funny",
    prompt: "What word or phrase could also describe something funny?",
    answers: [
      { points: 10, rarity: "Common", terms: ["amusing", "humorous", "silly"] },
      { points: 25, rarity: "Familiar", terms: ["comical", "witty", "hilarious", "hysterical"] },
      { points: 50, rarity: "Uncommon", terms: ["ludicrous", "laughable", "uproarious", "droll"] },
      { points: 75, rarity: "Rare", terms: ["risible", "facetious", "rib-tickling"] },
      { points: 100, rarity: "Exceptional", terms: ["jocular", "waggish", "side-splitting"] },
    ],
  },
  {
    word: "important",
    prompt: "What word or phrase could also describe something important?",
    answers: [
      { points: 10, rarity: "Common", terms: ["significant", "major", "big"] },
      { points: 25, rarity: "Familiar", terms: ["vital", "essential", "crucial", "key"] },
      {
        points: 50,
        rarity: "Uncommon",
        terms: ["paramount", "consequential", "pivotal", "notable"],
      },
      { points: 75, rarity: "Rare", terms: ["momentous", "imperative", "cardinal"] },
      { points: 100, rarity: "Exceptional", terms: ["of the essence", "weighty", "preeminent"] },
    ],
  },
  {
    word: "busy",
    prompt: "What word or phrase could also describe someone or somewhere busy?",
    answers: [
      { points: 10, rarity: "Common", terms: ["occupied", "active", "working"] },
      { points: 25, rarity: "Familiar", terms: ["swamped", "overloaded", "hectic", "bustling"] },
      { points: 50, rarity: "Uncommon", terms: ["industrious", "engaged", "overwhelmed", "abuzz"] },
      { points: 75, rarity: "Rare", terms: ["assiduous", "multitasking", "frantic"] },
      { points: 100, rarity: "Exceptional", terms: ["incessant", "tied up", "at full tilt"] },
    ],
  },
  {
    word: "rich",
    prompt: "What word or phrase could also describe someone who is rich?",
    answers: [
      { points: 10, rarity: "Common", terms: ["wealthy", "well-off", "loaded"] },
      { points: 25, rarity: "Familiar", terms: ["affluent", "prosperous", "flush", "moneyed"] },
      { points: 50, rarity: "Uncommon", terms: ["opulent", "well-to-do", "well-heeled", "plush"] },
      { points: 75, rarity: "Rare", terms: ["substantial", "monied", "rolling in it"] },
      { points: 100, rarity: "Exceptional", terms: ["propertied", "midas-like", "deep-pocketed"] },
    ],
  },
  {
    word: "cold",
    prompt: "What word or phrase could also describe something cold?",
    answers: [
      { points: 10, rarity: "Common", terms: ["chilly", "freezing", "icy"] },
      { points: 25, rarity: "Familiar", terms: ["frigid", "frosty", "nippy", "biting"] },
      { points: 50, rarity: "Uncommon", terms: ["glacial", "bitter", "raw", "wintry"] },
      { points: 75, rarity: "Rare", terms: ["gelid", "algid", "perishing"] },
      {
        points: 100,
        rarity: "Exceptional",
        terms: ["ice-cold", "frozen to the bone", "intensely wintry"],
      },
    ],
  },
  {
    word: "hot",
    prompt: "What word or phrase could also describe something hot?",
    answers: [
      { points: 10, rarity: "Common", terms: ["warm", "heated", "boiling"] },
      { points: 25, rarity: "Familiar", terms: ["scorching", "sweltering", "sizzling", "blazing"] },
      { points: 50, rarity: "Uncommon", terms: ["torrid", "searing", "stifling", "sultry"] },
      { points: 75, rarity: "Rare", terms: ["baking", "roasting", "incandescent"] },
      { points: 100, rarity: "Exceptional", terms: ["ardent", "fervid", "infernally hot"] },
    ],
  },
];

const associatedTerms: Record<string, string[]> = {
  happy: [
    "amazed",
    "fulfilled",
    "excited",
    "grateful",
    "optimistic",
    "proud",
    "satisfied",
    "hopeful",
  ],
  brave: [
    "determined",
    "confident",
    "adventurous",
    "resilient",
    "independent",
    "defiant",
    "risk-taking",
  ],
  beautiful: [
    "enchanting",
    "charming",
    "stylish",
    "dazzling",
    "pleasing",
    "harmonious",
    "captivating",
  ],
  tired: ["sluggish", "drowsy", "foggy", "low energy", "worn down", "burnt out", "lethargic"],
  smart: [
    "analytical",
    "knowledgeable",
    "curious",
    "resourceful",
    "logical",
    "observant",
    "quick learner",
    "articulate",
  ],
  quiet: [
    "introverted",
    "reserved",
    "private",
    "discreet",
    "meditative",
    "undisturbed",
    "peaceful",
  ],
  strange: [
    "surprising",
    "unexpected",
    "mysterious",
    "surreal",
    "unfamiliar",
    "confusing",
    "imaginative",
    "dreamlike",
  ],
  angry: [
    "frustrated",
    "offended",
    "bitter",
    "resentful",
    "hostile",
    "tense",
    "outraged",
    "heated",
  ],
  fast: [
    "efficient",
    "agile",
    "nimble",
    "time saving",
    "quick thinking",
    "responsive",
    "rapid fire",
  ],
  careful: ["responsible", "precise", "deliberate", "thoughtful", "risk averse", "methodical"],
  messy: ["chaotic", "crowded", "disorganized", "scattered", "muddy", "tangled"],
  kind: ["loving", "warm", "supportive", "friendly", "empathetic", "forgiving", "understanding"],
  sad: ["lonely", "disappointed", "grieving", "discouraged", "homesick", "tearful", "heartbroken"],
  strong: ["confident", "independent", "durable", "solid", "healthy", "unbreakable", "powerful"],
  small: ["delicate", "young", "modest", "limited", "narrow", "insignificant", "subtle"],
  big: ["ambitious", "powerful", "expansive", "mature", "famous", "oversized", "substantial"],
  easy: ["convenient", "comfortable", "accessible", "obvious", "low effort", "intuitive", "simple"],
  difficult: [
    "confusing",
    "frustrating",
    "complicated",
    "stressful",
    "overwhelming",
    "exhausting",
    "demanding",
  ],
  old: ["classic", "traditional", "experienced", "outdated", "worn", "familiar", "obsolete"],
  new: ["unfamiliar", "updated", "improved", "exciting", "experimental", "fresh", "innovative"],
  interesting: [
    "memorable",
    "unusual",
    "entertaining",
    "educational",
    "engaging",
    "thought provoking",
    "curious",
  ],
  boring: [
    "forgettable",
    "predictable",
    "unexciting",
    "stale",
    "lifeless",
    "repetitive",
    "uninspiring",
  ],
  scared: [
    "worried",
    "anxious",
    "insecure",
    "cautious",
    "startled",
    "concerned",
    "panicked",
    "threatened",
  ],
  calm: ["patient", "balanced", "unbothered", "mindful", "even-tempered", "relaxed", "peaceful"],
  funny: ["surprising", "ridiculous", "quirky", "entertaining", "absurd", "playful", "sarcastic"],
  important: [
    "urgent",
    "meaningful",
    "influential",
    "valuable",
    "necessary",
    "relevant",
    "high stakes",
  ],
  busy: ["crowded", "productive", "engaged", "overwhelmed", "packed", "active", "occupied"],
  rich: [
    "luxurious",
    "successful",
    "valuable",
    "abundant",
    "thriving",
    "influential",
    "upper class",
  ],
  cold: ["uncaring", "unfriendly", "distant", "detached", "blunt", "reserved", "emotionless"],
  hot: ["popular", "attractive", "spicy", "heated", "trending", "passionate", "intense"],
};

function normalizeTerm(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export const challenges: Challenge[] = baseChallenges.map((challenge) => {
  const known = new Set(challenge.answers.flatMap((tier) => tier.terms.map(normalizeTerm)));
  const related = [challenge.word, ...(associatedTerms[challenge.word] ?? [])].filter((term) => {
    const normalized = normalizeTerm(term);
    if (known.has(normalized)) return false;
    known.add(normalized);
    return true;
  });
  return {
    ...challenge,
    answers: [...challenge.answers, { points: 15, rarity: "Related", terms: related }],
  };
});
