// A link from a waitlist letter opens a moment, as ACCESS GRANTED does in Juvantia Auth: the plate waits with a white
// beam on its rim; on the answer the beam closes its circle, the rim flashes and the word changes.
// The key stands after "#", so no server log ever sees it.
import { startBeam, type Beam } from './beam';

// The beam runs once the plate's rim has drawn in, and makes at least about a lap.
const BEAM_AFTER = 1300;
const BEAM_AT_LEAST = 1100;

type Answer = 'confirm' | 'leave' | 'unknown' | 'failed';

const WAITS = { confirm: 'Confirming', leave: 'Unsubscribing' } as const;
const WORDS: Record<Answer, string> = { confirm: 'Confirmed', leave: 'Unsubscribed', unknown: 'Expired', failed: 'Failed' };

const pause = (ms: number) => new Promise<void>((done) => { window.setTimeout(done, ms); });

export const mountWaitlistLetter = (moment: HTMLElement): (() => void) => {
  const plate = moment.querySelector<HTMLElement>('.vt-plate');
  const word = moment.querySelector<HTMLElement>('[data-moment-word]');
  if (!plate || !word) return () => {};
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const leaving = new AbortController();
  let beam: Beam | null = null;

  const [, action, token] = /^#(confirm|leave)=([A-Za-z0-9_-]{43})$/.exec(window.location.hash) ?? [];
  // On a local server only: /waitlist?show=confirm plays an answer without a letter. A build leaves this out.
  const show = import.meta.env.DEV ? new URLSearchParams(window.location.search).get('show') : null;

  const ask = async (): Promise<Answer> => {
    if (show && show in WORDS) return show as Answer;
    if (!token) return 'unknown';
    try {
      const answer = await fetch(`${moment.dataset.waitlistLetter}/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'omit',
        signal: AbortSignal.any([leaving.signal, AbortSignal.timeout(15000)]),
        body: JSON.stringify({ token }),
      });
      if (!answer.ok) return answer.status === 404 ? 'unknown' : 'failed';
      window.history.replaceState(window.history.state, '', window.location.pathname);
      return action as Answer;
    } catch {
      return 'failed';
    }
  };

  const wait = async () => {
    if (still) return;
    await pause(BEAM_AFTER);
    const rim = plate.querySelector<SVGSVGElement>('.vt-plate-beam');
    if (leaving.signal.aborted || !rim) return;
    plate.classList.add('is-waiting');
    beam = startBeam(rim);
    await pause(BEAM_AT_LEAST);
  };

  const play = async () => {
    word.textContent = (action ?? show) === 'leave' ? WAITS.leave : WAITS.confirm;
    plate.setAttribute('aria-busy', 'true');
    const [answer] = await Promise.all([ask(), wait()]);
    if (leaving.signal.aborted) return;
    if (beam) await new Promise<void>((done) => { beam?.close(done); });
    beam?.stop();
    const good = answer === 'confirm' || answer === 'leave';
    plate.classList.remove('is-waiting');
    plate.classList.add(good ? 'is-granted' : 'is-refused');
    plate.removeAttribute('aria-busy');
    word.classList.add('is-out');
    await pause(still ? 0 : 170);
    word.textContent = WORDS[answer];
    word.classList.remove('is-waiting', 'is-out');
    word.classList.add('is-in');
    const note = moment.querySelector<HTMLElement>(`[data-moment-note="${answer}"]`);
    if (note) note.hidden = false;
  };
  void play();

  return () => {
    leaving.abort();
    beam?.stop();
  };
};
