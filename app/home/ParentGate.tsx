import { useRef, useState } from 'react';
import { ANSWER_DIGITS, isRightAnswer, makeQuestion } from '../gate';
import { strings } from '../strings';

const KEYS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

/**
 * The grown-up check: the sum of two random numbers from 5 to 9, typed on a number pad.
 * The right answer opens the parent area; a wrong one closes the gate.
 */
export function ParentGate({ onPass, onClose }: { onPass: () => void; onClose: () => void }) {
  const [question] = useState(() => makeQuestion());
  const [typed, setTyped] = useState('');
  const [wrong, setWrong] = useState(false);
  // The digits so far, read by the handlers: quick taps can come before the next render.
  const digits = useRef('');

  const type = (digit: number) => {
    if (digits.current.length >= ANSWER_DIGITS) return;
    const next = digits.current + String(digit);
    digits.current = next;
    setTyped(next);
    if (next.length < ANSWER_DIGITS) return;
    if (isRightAnswer(question, next)) {
      onPass();
    } else {
      setWrong(true);
      window.setTimeout(onClose, 450);
    }
  };

  const erase = () => {
    if (wrong) return;
    digits.current = digits.current.slice(0, -1);
    setTyped(digits.current);
  };

  return (
    <div className="gate" role="dialog" aria-modal="true" aria-labelledby="gate-title">
      <div className="gate__card" data-wrong={wrong}>
        <button
          type="button"
          className="gate__close"
          aria-label={strings.gate.close}
          onClick={onClose}
        >
          ×
        </button>
        <h2 id="gate-title" className="gate__title">
          {strings.gate.title}
        </h2>
        <p
          className="gate__question"
          data-testid="gate-question"
          data-a={question.a}
          data-b={question.b}
        >
          {strings.gate.question(question.a, question.b)}
        </p>
        <div className="gate__answer" aria-live="polite" aria-label={strings.gate.hint}>
          {Array.from({ length: ANSWER_DIGITS }, (_, i) => (
            <span key={i} className="gate__digit">
              {typed[i] ?? ''}
            </span>
          ))}
        </div>
        <div className="gate__pad">
          {KEYS.map((digit) => (
            <button key={digit} type="button" className="gate__key" onClick={() => type(digit)}>
              {strings.gate.digit(digit)}
            </button>
          ))}
          <button
            type="button"
            className="gate__key gate__key--quiet"
            aria-label={strings.gate.erase}
            onClick={erase}
          >
            ⌫
          </button>
          <button type="button" className="gate__key" onClick={() => type(0)}>
            {strings.gate.digit(0)}
          </button>
          <span />
        </div>
      </div>
    </div>
  );
}
