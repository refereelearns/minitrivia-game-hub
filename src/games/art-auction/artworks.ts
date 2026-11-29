export interface ChoiceQuestion {
  type: "choice";
  prompt: string;
  choices: readonly string[];
  answer: number;
  explanation: string;
  points: 200;
}

export interface EstimateQuestion {
  type: "year" | "price";
  prompt: string;
  answer: number;
  explanation: string;
  points: 300 | 500;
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
        points: 200,
      },
      {
        type: "year",
        prompt: "When was this version created?",
        answer: 1893,
        explanation: "The tempera and pastel version shown here was created in 1893.",
        points: 300,
      },
      {
        type: "price",
        prompt: "How much did a pastel version of the motif sell for at Sotheby's in 2012?",
        answer: 119_922_500,
        explanation:
          "The 1895 pastel version sold for $119.9 million in 2012. It is a different version from the 1893 painting shown here.",
        points: 500,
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
        points: 200,
      },
      {
        type: "year",
        prompt: "When was the painting created?",
        answer: 1500,
        explanation: "Salvator Mundi is generally dated to around 1500.",
        points: 300,
      },
      {
        type: "price",
        prompt: "How much did it sell for at Christie's in 2017?",
        answer: 450_312_500,
        explanation: "The price, including buyer's premium, was $450,312,500.",
        points: 500,
      },
    ],
    saleNote:
      "Sold for $450,312,500 at Christie's in 2017. Attribution to Leonardo da Vinci is disputed.",
    saleSource: "https://www.christies.com/en/lot/lot-6110563",
  },
];
