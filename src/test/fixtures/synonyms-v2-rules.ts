// Rule contract uploaded by the owner; snapshot used solely for tests.
export const synonymsV2Rules={
  "answers": {
    "acceptBritishAndAmericanSpelling": true,
    "acceptEquivalentInflections": true,
    "allowAntonyms": false,
    "allowEstablishedHyphenatedWords": true,
    "allowMerelyRelatedWords": false,
    "allowMultiwordPhrases": false,
    "allowSingleWords": true,
    "caseSensitive": false,
    "forceTierDistribution": false,
    "minCommonOrFamiliarAnswers": 3,
    "minVerifiedAnswersPerWord": 12,
    "requireCompatibleWordClass": true,
    "requireSameContextualMeaning": true,
    "targetVerifiedAnswersPerWord": [
      20,
      50
    ],
    "typoPolicy": "Conservative correction only if unambiguous. Never increase rarity through speculative correction. No timer extension.",
    "unknownAnswerPolicy": "Score zero under the published list; allow later review without silently changing completed results."
  },
  "diversity": {
    "checkScheduledAndPublishedHistory": true,
    "distinctMeaningGroupsPerDay": true,
    "neverSilentlyRelaxConstraints": true,
    "preventTrivialInflectionRepeats": true,
    "sourceWordRepeatCooldownDays": 365,
    "targetDifferentWordClassesPerDay": true
  },
  "gameplay": {
    "allowRetryAfterSubmission": false,
    "answersPerWord": 1,
    "invalidAnswerPoints": 0,
    "language": "en",
    "maxDailyScore": 330,
    "sequentialRounds": true,
    "timeMsPerWord": 30000,
    "timeoutPoints": 0,
    "timerStartsOnWordReveal": true,
    "wordsPerDay": 3
  },
  "generation": {
    "generateBeforePublication": true,
    "mode": "AI-assisted offline generation",
    "outputFields": [
      "word",
      "partOfSpeech",
      "contextSentence",
      "answerTiers",
      "sourceReferences",
      "fingerprint"
    ],
    "requireDictionaryEvidence": true,
    "requireFrequencyEvidence": true,
    "runtimeAIRequired": false
  },
  "objective": "Reward semantic precision, vocabulary, eloquence and recall under time pressure.",
  "quality": {
    "blockIncompleteChallenges": true,
    "rejectDuplicateNormalizedAnswers": true,
    "rejectIncorrectWordClasses": true,
    "rejectUnnaturalOrMisleadingTerms": true,
    "rejectUnsupportedRarityClaims": true,
    "requireEvidenceForAcceptedAnswers": true,
    "requireHumanApproval": true,
    "requireIndependentSemanticReview": true
  },
  "rarityEvaluation": {
    "criteria": [
      "documented lexical frequency",
      "contextual semantic precision",
      "natural English usage",
      "register and expressive quality"
    ],
    "excludeInventedWords": true,
    "noFabricatedFrequencyStatistics": true,
    "rareButIncorrectWordsScoreZero": true,
    "requireFrequencyEvidenceForRareTiers": true,
    "wordLengthIsNotQuality": true
  },
  "scoring": {
    "maxSpeedBonus": 10,
    "scorePrinciple": "Semantic correctness is mandatory. Rarity and eloquence determine the base score. Speed is secondary.",
    "speedBonusFormula": "floor(10 * remainingMs / 30000)",
    "speedBonusOnlyForValidAnswers": true,
    "tiers": {
      "Common": 10,
      "Exceptional": 100,
      "Familiar": 25,
      "Rare": 75,
      "Uncommon": 50
    }
  },
  "sourceWords": {
    "allowedWordClasses": [
      "adjective",
      "verb",
      "noun",
      "adverb"
    ],
    "exclude": [
      "proper names",
      "abbreviations",
      "obscure technical vocabulary",
      "ambiguous words without context"
    ],
    "preferredVocabularyLevel": "A1-B2",
    "requireClearMeaning": true,
    "requireCommonEnglishWords": true,
    "requirePartOfSpeech": true,
    "requireShortContextSentence": true
  },
  "version": "synonyms-v2",
  "weekly": {
    "immutableAfterScheduling": true,
    "mainWords": 21,
    "onShortage": "Block the draft and report missing or unverified content.",
    "prepare": "Saturday 06:00 for next Monday-Sunday",
    "publishOnlyAfterHumanApproval": true,
    "reserveWords": 3,
    "timezone": "Europe/Berlin"
  }
};
