// The waitlist form: checks the address, sends it once, and says what happened in words.
const LOOKS_LIKE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const mountWaitlist = (block: HTMLElement): (() => void) => {
  const form = block.querySelector<HTMLFormElement>('[data-waitlist-form]');
  const field = form?.querySelector<HTMLInputElement>('[name="email"]');
  const trap = form?.querySelector<HTMLInputElement>('[name="website"]');
  const say = form?.querySelector<HTMLElement>('[data-waitlist-say]');
  const key = form?.querySelector<HTMLElement>('.deck-key-title');
  const done = block.querySelector<HTMLElement>('[data-waitlist-done]');
  const sentTo = block.querySelector<HTMLElement>('[data-waitlist-email]');
  if (!form || !field || !say || !key || !done || !sentTo) return () => {};
  const keyWord = key.textContent ?? '';
  const leaving = new AbortController();

  const complain = (words: string, aboutAddress: boolean) => {
    say.textContent = words;
    say.hidden = false;
    if (aboutAddress) field.setAttribute('aria-invalid', 'true');
    field.focus();
  };
  const forget = () => {
    say.hidden = true;
    field.removeAttribute('aria-invalid');
  };

  const send = async (event: SubmitEvent) => {
    event.preventDefault();
    if (form.getAttribute('aria-busy') === 'true') return;
    const email = field.value.trim();
    if (!LOOKS_LIKE_EMAIL.test(email)) {
      complain('This does not look like a full email address.', true);
      return;
    }
    forget();
    form.setAttribute('aria-busy', 'true');
    key.textContent = 'Sending';
    try {
      const answer = await fetch(block.dataset.waitlist ?? '', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'omit',
        signal: AbortSignal.any([leaving.signal, AbortSignal.timeout(15000)]),
        body: JSON.stringify({ email, website: trap?.value ?? '' }),
      });
      if (!answer.ok) {
        complain(
          answer.status === 400 ? 'This does not look like a full email address.'
            : answer.status === 429 ? 'Too many tries. Wait a minute and send it again.'
              : 'It did not go through. Try again in a minute.',
          answer.status === 400,
        );
        return;
      }
      sentTo.textContent = email;
      form.hidden = true;
      done.hidden = false;
      done.focus({ preventScroll: true });
    } catch {
      if (!leaving.signal.aborted) complain('It did not go through. Try again in a minute.', false);
    } finally {
      form.removeAttribute('aria-busy');
      key.textContent = keyWord;
    }
  };

  form.addEventListener('submit', send);
  field.addEventListener('input', forget);
  return () => {
    leaving.abort();
    form.removeEventListener('submit', send);
    field.removeEventListener('input', forget);
  };
};
