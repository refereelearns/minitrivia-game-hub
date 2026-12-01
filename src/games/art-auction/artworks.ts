export interface ChoiceQuestion {
  type: "choice";
  prompt: string;
  choices: readonly string[];
  answer: number;
  explanation: string;
  points: 100;
}

export interface EstimateQuestion {
  type: "year" | "price";
  prompt: string;
  answer: number;
  explanation: string;
  points: 150 | 250;
}

export type ArtQuestion = ChoiceQuestion | EstimateQuestion;

export interface Artwork {
  title: string;
  artist: string;
  date: string;
  image: string;
  imageAlt: string;
  signatureBlur?: {
    left: number;
    top: number;
    width: number;
    height: number;
  };
  imageSource: string;
  imageCredit: string;
  questions: readonly [ArtQuestion, ArtQuestion, ArtQuestion];
  saleNote: string;
  saleSource: string;
}

export const artworks: readonly Artwork[] = [
  {
    title: "The Scream",
    artist: "Edvard Munch",
    date: "1893",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c5/Edvard_Munch%2C_1893%2C_The_Scream%2C_oil%2C_tempera_and_pastel_on_cardboard%2C_91_x_73_cm%2C_National_Gallery_of_Norway.jpg/960px-Edvard_Munch%2C_1893%2C_The_Scream%2C_oil%2C_tempera_and_pastel_on_cardboard%2C_91_x_73_cm%2C_National_Gallery_of_Norway.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    imageAlt: "A lone figure clutches their head on a bridge beneath a turbulent orange-red sky.",
    signatureBlur: { left: 3.8, top: 98.1, width: 9.6, height: 1.7 },
    imageSource:
      "https://commons.wikimedia.org/wiki/File:Edvard_Munch,_1893,_The_Scream,_oil,_tempera_and_pastel_on_cardboard,_91_x_73_cm,_National_Gallery_of_Norway.jpg",
    imageCredit:
      "Edvard Munch, The Scream (1893); photo Børre Høstland / National Museum of Norway; public domain.",
    questions: [
      {
        type: "choice",
        prompt: "Who created this painting?",
        choices: ["Edvard Munch", "Henri Matisse", "Paul Gauguin", "Wassily Kandinsky"],
        answer: 0,
        explanation: "Edvard Munch created several versions of The Scream.",
        points: 100,
      },
      {
        type: "year",
        prompt: "When was this version created?",
        answer: 1893,
        explanation: "The tempera and pastel version shown here was created in 1893.",
        points: 150,
      },
      {
        type: "price",
        prompt: "How much did a pastel version of the motif sell for at Sotheby's in 2012?",
        answer: 119_922_500,
        explanation:
          "The 1895 pastel version sold for $119.9 million in 2012. It is a different version from the 1893 painting shown here.",
        points: 250,
      },
    ],
    saleNote:
      "The 1895 pastel version of the motif sold for $119.9 million at Sotheby's in 2012. This is not the version shown.",
    saleSource:
      "https://www.nytimes.com/2012/05/03/arts/design/edvard-munchs-the-scream-sells-for-119-9-million.html",
  },
  {
    title: "Salvator Mundi",
    artist: "Leonardo da Vinci (zugeschrieben)",
    date: "um 1500",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5c/Leonardo_da_Vinci%2C_Salvator_Mundi%2C_c.1500%2C_oil_on_walnut%2C_45.4_%C3%97_65.6_cm.jpg/960px-Leonardo_da_Vinci%2C_Salvator_Mundi%2C_c.1500%2C_oil_on_walnut%2C_45.4_%C3%97_65.6_cm.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    imageAlt: "A long-haired, bearded figure raises one hand and holds a transparent sphere.",
    imageSource:
      "https://commons.wikimedia.org/wiki/File:Leonardo_da_Vinci,_Salvator_Mundi,_c.1500,_oil_on_walnut,_45.4_%C3%97_65.6_cm.jpg",
    imageCredit:
      "Salvator Mundi, attributed to Leonardo da Vinci; image credit Getty Images, via Wikimedia Commons.",
    questions: [
      {
        type: "choice",
        prompt: "Who is this work attributed to?",
        choices: ["Raffael", "Caravaggio", "Leonardo da Vinci", "Michelangelo"],
        answer: 2,
        explanation:
          "The painting was attributed to Leonardo da Vinci at auction, though the attribution remains disputed.",
        points: 100,
      },
      {
        type: "year",
        prompt: "When was the painting created?",
        answer: 1500,
        explanation: "Salvator Mundi is generally dated to around 1500.",
        points: 150,
      },
      {
        type: "price",
        prompt: "How much did it sell for at Christie's in 2017?",
        answer: 450_312_500,
        explanation: "The price, including buyer's premium, was $450,312,500.",
        points: 250,
      },
    ],
    saleNote:
      "Sold for $450,312,500 at Christie's in 2017. Attribution to Leonardo da Vinci is disputed.",
    saleSource: "https://www.christies.com/en/lot/lot-6110563",
  },
  {
    title: "Portrait of Dr. Gachet",
    artist: "Vincent van Gogh",
    date: "1890",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1e/Portrait_of_Dr._Gachet.jpg/500px-Portrait_of_Dr._Gachet.jpg",
    imageAlt: "A seated doctor rests his head on one hand against a blue background.",
    imageSource: "https://commons.wikimedia.org/wiki/File:Portrait_of_Dr._Gachet.jpg",
    imageCredit: "Vincent van Gogh, public domain; via Wikimedia Commons.",
    questions: [
      {
        type: "choice",
        prompt: "Who painted this portrait?",
        choices: ["Paul Cézanne", "Vincent van Gogh", "Henri de Toulouse-Lautrec", "Paul Gauguin"],
        answer: 1,
        explanation: "Van Gogh painted Dr. Paul Gachet in 1890.",
        points: 100,
      },
      {
        type: "year",
        prompt: "When was this version created?",
        answer: 1890,
        explanation: "This first version of the portrait dates to 1890.",
        points: 150,
      },
      {
        type: "price",
        prompt: "How much did this version sell for at Christie's in 1990?",
        answer: 82_500_000,
        explanation: "It sold for $82.5 million at Christie's in 1990.",
        points: 250,
      },
    ],
    saleNote: "This first version of the portrait sold for $82.5 million at Christie's in 1990.",
    saleSource: "https://en.wikipedia.org/wiki/Portrait_of_Dr._Gachet",
  },
  {
    title: "Irises",
    artist: "Vincent van Gogh",
    date: "1889",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/17/Irises_by_Vincent_Van_Gogh_in_GettyCenter.jpg/960px-Irises_by_Vincent_Van_Gogh_in_GettyCenter.jpg",
    imageAlt: "A group of blue irises fills the canvas.",
    imageSource:
      "https://commons.wikimedia.org/wiki/File:Irises_by_Vincent_Van_Gogh_in_GettyCenter.jpg",
    imageCredit: "Vincent van Gogh, public domain; photograph via Wikimedia Commons.",
    questions: [
      {
        type: "choice",
        prompt: "Who created this painting?",
        choices: ["Claude Monet", "Vincent van Gogh", "Paul Cézanne", "Georges Seurat"],
        answer: 1,
        explanation: "Van Gogh painted this version of Irises in 1889.",
        points: 100,
      },
      {
        type: "year",
        prompt: "When was this version painted?",
        answer: 1889,
        explanation: "The Getty's Irises was painted in 1889.",
        points: 150,
      },
      {
        type: "price",
        prompt: "For how much did this painting sell at Sotheby's in 1987?",
        answer: 53_900_000,
        explanation: "It sold for $53.9 million in 1987, then a record auction price.",
        points: 250,
      },
    ],
    saleNote: "Sold for $53.9 million at Sotheby's in 1987; the Getty later acquired the painting.",
    saleSource: "https://en.wikipedia.org/wiki/Irises_(painting)",
  },
  {
    title: "Haystacks, end of Summer",
    artist: "Claude Monet",
    date: "1891",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/ff/Claude_Monet_-_Haystacks%2C_end_of_Summer_-_Google_Art_Project.jpg/960px-Claude_Monet_-_Haystacks%2C_end_of_Summer_-_Google_Art_Project.jpg",
    imageAlt: "Golden haystacks in a field beneath a pale sky.",
    imageSource:
      "https://commons.wikimedia.org/wiki/File:Claude_Monet_-_Haystacks,_end_of_Summer_-_Google_Art_Project.jpg",
    imageCredit: "Claude Monet, public domain; via Google Art Project and Wikimedia Commons.",
    questions: [
      {
        type: "choice",
        prompt: "Who painted this landscape?",
        choices: ["Camille Pissarro", "Claude Monet", "Alfred Sisley", "Pierre-Auguste Renoir"],
        answer: 1,
        explanation: "This canvas is part of Monet's Haystacks series.",
        points: 100,
      },
      {
        type: "year",
        prompt: "When was this painting created?",
        answer: 1891,
        explanation: "Monet painted this Haystacks canvas in 1891.",
        points: 150,
      },
      {
        type: "price",
        prompt: "How much did a Haystacks painting from this series sell for at Sotheby's in 2019?",
        answer: 110_747_000,
        explanation:
          "A different canvas from the series sold for $110.7 million at Sotheby's in 2019.",
        points: 250,
      },
    ],
    saleNote:
      "A different painting from Monet's Haystacks series sold for $110.7 million at Sotheby's in 2019.",
    saleSource: "https://en.wikipedia.org/wiki/Haystacks_(Monet)",
  },
  {
    title: "Nymphéas en fleur",
    artist: "Claude Monet",
    date: "um 1916",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2c/Claude_Monet_-_Nympheas_en_fleur.jpg/960px-Claude_Monet_-_Nympheas_en_fleur.jpg",
    imageAlt: "Water lilies and reflections fill a pond in soft greens and purples.",
    imageSource: "https://commons.wikimedia.org/wiki/File:Claude_Monet_-_Nympheas_en_fleur.jpg",
    imageCredit: "Claude Monet, public domain; via Wikimedia Commons.",
    questions: [
      {
        type: "choice",
        prompt: "Who painted this water garden?",
        choices: ["Paul Cézanne", "Claude Monet", "Henri Rousseau", "Édouard Manet"],
        answer: 1,
        explanation: "Monet painted the Nymphéas series at his garden in Giverny.",
        points: 100,
      },
      {
        type: "year",
        prompt: "Around when was this work created?",
        answer: 1916,
        explanation: "This work is dated to around 1914–1917.",
        points: 150,
      },
      {
        type: "price",
        prompt: "For how much did this painting sell at Christie's in 2018?",
        answer: 81_700_000,
        explanation: "It sold for $81.7 million in the 2018 Rockefeller collection auction.",
        points: 250,
      },
    ],
    saleNote: "Sold for $81.7 million in the 2018 Rockefeller collection auction.",
    saleSource: "https://en.wikipedia.org/wiki/Nymph%C3%A9as_en_fleur",
  },
  {
    title: "Dance at Le Moulin de la Galette",
    artist: "Pierre-Auguste Renoir",
    date: "1876",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6f/Renoir%2C_Pierre-Auguste_-_Dance_at_Le_Moulin_de_la_Galette%2C_1876.jpg/960px-Renoir%2C_Pierre-Auguste_-_Dance_at_Le_Moulin_de_la_Galette%2C_1876.jpg",
    imageAlt: "A lively crowd dances beneath trees at an outdoor Parisian café.",
    imageSource:
      "https://commons.wikimedia.org/wiki/File:Renoir,_Pierre-Auguste_-_Dance_at_Le_Moulin_de_la_Galette,_1876.jpg",
    imageCredit: "Pierre-Auguste Renoir, public domain; via Wikimedia Commons.",
    questions: [
      {
        type: "choice",
        prompt: "Who painted this Parisian scene?",
        choices: ["Édouard Manet", "Pierre-Auguste Renoir", "Edgar Degas", "Claude Monet"],
        answer: 1,
        explanation: "Renoir painted this celebrated scene of Parisian leisure.",
        points: 100,
      },
      {
        type: "year",
        prompt: "When was this painting created?",
        answer: 1876,
        explanation: "The painting dates to 1876.",
        points: 150,
      },
      {
        type: "price",
        prompt: "How much did a version of this scene sell for at auction in 1990?",
        answer: 78_100_000,
        explanation:
          "A version of the Moulin de la Galette scene sold for about $78.1 million in 1990; it was not this museum-held canvas.",
        points: 250,
      },
    ],
    saleNote:
      "A different version of the scene sold for about $78.1 million in 1990; the painting shown is in the Musée d'Orsay.",
    saleSource: "https://en.wikipedia.org/wiki/Bal_du_moulin_de_la_Galette",
  },
  {
    title: "Portrait of Adele Bloch-Bauer II",
    artist: "Gustav Klimt",
    date: "1912",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/33/Gustav_Klimt_047.jpg/960px-Gustav_Klimt_047.jpg",
    imageAlt: "A woman in a patterned dress stands against an abstract, colorful background.",
    imageSource: "https://commons.wikimedia.org/wiki/File:Gustav_Klimt_047.jpg",
    imageCredit: "Gustav Klimt, public domain; via Wikimedia Commons.",
    questions: [
      {
        type: "choice",
        prompt: "Who painted this portrait?",
        choices: ["Egon Schiele", "Gustav Klimt", "Oskar Kokoschka", "Alphonse Mucha"],
        answer: 1,
        explanation: "Klimt painted Adele Bloch-Bauer II in 1912.",
        points: 100,
      },
      {
        type: "year",
        prompt: "When was this portrait painted?",
        answer: 1912,
        explanation: "The second portrait of Adele Bloch-Bauer dates to 1912.",
        points: 150,
      },
      {
        type: "price",
        prompt: "How much did the portrait sell for at Christie's in 2006?",
        answer: 87_936_000,
        explanation: "It sold for approximately $87.9 million in 2006.",
        points: 250,
      },
    ],
    saleNote: "Sold for approximately $87.9 million at Christie's in 2006.",
    saleSource: "https://en.wikipedia.org/wiki/Portrait_of_Adele_Bloch-Bauer_II",
  },
  {
    title: "Nu couché (Red Nude)",
    artist: "Amedeo Modigliani",
    date: "1917",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2f/Modigliani_-_Nu_couch%C3%A9.jpg/960px-Modigliani_-_Nu_couch%C3%A9.jpg",
    imageAlt: "A reclining nude figure rests against a warm red background.",
    imageSource: "https://commons.wikimedia.org/wiki/File:Modigliani_-_Nu_couch%C3%A9.jpg",
    imageCredit: "Amedeo Modigliani, public domain; via Wikimedia Commons.",
    questions: [
      {
        type: "choice",
        prompt: "Who created this reclining nude?",
        choices: ["Henri Matisse", "Amedeo Modigliani", "Egon Schiele", "Gustav Klimt"],
        answer: 1,
        explanation: "Modigliani painted this reclining nude in 1917.",
        points: 100,
      },
      {
        type: "year",
        prompt: "When was this painting created?",
        answer: 1917,
        explanation: "This Nu couché dates to 1917.",
        points: 150,
      },
      {
        type: "price",
        prompt: "How much did a Nu couché by Modigliani sell for at Christie's in 2015?",
        answer: 170_405_000,
        explanation:
          "A different Nu couché from the series sold for $170.4 million at Christie's in 2015.",
        points: 250,
      },
    ],
    saleNote:
      "A different Nu couché from the series sold for $170.4 million at Christie's in 2015.",
    saleSource: "https://en.wikipedia.org/wiki/Nu_couch%C3%A9",
  },
];
