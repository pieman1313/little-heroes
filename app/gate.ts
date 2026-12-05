import { randomInt, unseededRandom, type Rng } from '@kit/random';

/** The grown-up question: the sum of two random numbers from 5 to 9. */
export interface GateQuestion {
  a: number;
  b: number;
}

export const GATE_MIN = 5;
export const GATE_MAX = 9;
/** Every answer (10 to 18) has two digits. */
export const ANSWER_DIGITS = 2;
/** How long the gear must be held, in ms. */
export const GATE_HOLD_MS = 2000;

export function makeQuestion(rng: Rng = unseededRandom()): GateQuestion {
  return { a: randomInt(GATE_MIN, GATE_MAX, rng), b: randomInt(GATE_MIN, GATE_MAX, rng) };
}

export function isRightAnswer(question: GateQuestion, typed: string): boolean {
  return typed === String(question.a + question.b);
}
