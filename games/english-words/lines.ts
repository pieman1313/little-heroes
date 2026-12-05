// Everything the hero can say, built from the word list. Each line has a clip in
// voice/clips/<id>.mp3, made by the dev-only tool in voice/tools/ (see voice/README.md).
// Plain TypeScript with no runtime imports outside this folder, so that tool can read it.
import { COLOR_THINGS, COUNT_THINGS, NUMBERS, THING_COLORS, WORDS, word, type Word } from './words';

export interface Line {
  /** Also the clip's file name. */
  id: string;
  /** What the hero says. */
  text: string;
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** "the cat", "red", "your brother" */
function named(w: Word): string {
  return w.article ? `${w.article} ${w.text}` : w.text;
}

export const PRAISE = [
  { id: 'praise-yes', text: 'Yes!' },
  { id: 'praise-great', text: 'Great!' },
  { id: 'praise-well-done', text: 'Well done!' },
  { id: 'praise-you-found-it', text: 'You found it!' },
  { id: 'praise-hooray', text: 'Hooray!' },
  { id: 'praise-good-job', text: 'Good job!' },
] as const satisfies readonly Line[];

/** Line ids, so the game never spells one by hand. */
export const lineId = {
  /** "Cat!" */
  excited: (wordId: string) => `excited-${wordId}`,
  /** "Cat." */
  calm: (wordId: string) => `calm-${wordId}`,
  /** "Where's the cat?" */
  question: (wordId: string) => `where-${wordId}`,
  /** "Where's the red car?" */
  colorQuestion: (color: string, thingId: string) => `where-${color}-${thingId}`,
  /** "Show me three ducks!" */
  countQuestion: (numberId: string, thingId: string) => `show-${numberId}-${thingId}`,
  praise: PRAISE.map((line) => line.id) as readonly string[],
  hello: 'hello',
  look: 'look',
  bye: 'bye-bye',
};

function build(): Line[] {
  const lines: Line[] = [];
  for (const w of WORDS) {
    lines.push(
      { id: lineId.excited(w.id), text: `${capital(w.text)}!` },
      { id: lineId.calm(w.id), text: `${capital(w.text)}.` },
      { id: lineId.question(w.id), text: `Where's ${named(w)}?` },
    );
  }
  for (const thingId of COLOR_THINGS) {
    for (const color of THING_COLORS) {
      lines.push({
        id: lineId.colorQuestion(color, thingId),
        text: `Where's the ${color} ${word(thingId).text}?`,
      });
    }
  }
  for (const thingId of COUNT_THINGS) {
    const thing = word(thingId);
    for (const [i, numberId] of NUMBERS.entries()) {
      const many = i === 0 ? thing.text : (thing.plural ?? `${thing.text}s`);
      lines.push({
        id: lineId.countQuestion(numberId, thingId),
        text: `Show me ${word(numberId).text} ${many}!`,
      });
    }
  }
  lines.push(
    ...PRAISE,
    { id: lineId.hello, text: 'Hello!' },
    { id: lineId.look, text: 'Look!' },
    { id: lineId.bye, text: 'Bye-bye!' },
  );
  return lines;
}

/** Every line, in a fixed order: words, color questions, number questions, then the rest. */
export const LINES: readonly Line[] = build();

const texts = new Map(LINES.map((line) => [line.id, line.text]));

export function lineText(id: string): string | undefined {
  return texts.get(id);
}
