// One-click copy for install commands on /downloads: copies exact command text, flashes green check state,
// and selects the command line when clicked directly.
export const mountCopyCommand = (root: HTMLElement): (() => void) => {
  const button = root.querySelector<HTMLButtonElement>('[data-copy-text]');
  const code = root.querySelector<HTMLElement>('[data-command-text]');
  const label = button?.querySelector<HTMLElement>('.deck-key-title');
  const status = root.querySelector<HTMLElement>('[data-copy-status]');
  if (!button) return () => {};

  const command = button.dataset.copyText || code?.textContent?.trim() || '';
  const defaultTitle = label?.textContent || 'Copy';
  let timer = 0;

  const fallbackCopy = (text: string) => {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand('copy');
    } finally {
      area.remove();
    }
  };

  const onCopy = async () => {
    if (!command) return;
    try {
      await navigator.clipboard.writeText(command);
    } catch {
      fallbackCopy(command);
    }
    window.clearTimeout(timer);
    button.classList.add('is-copied');
    if (label) label.textContent = 'Copied';
    if (status) status.textContent = 'Install command copied to clipboard.';
    timer = window.setTimeout(() => {
      button.classList.remove('is-copied');
      if (label) label.textContent = defaultTitle;
      if (status) status.textContent = '';
    }, 1800);
  };

  const onSelectCode = () => {
    if (!code) return;
    const selection = window.getSelection();
    if (!selection) return;
    const range = document.createRange();
    range.selectNodeContents(code);
    selection.removeAllRanges();
    selection.addRange(range);
  };

  button.addEventListener('click', onCopy);
  code?.addEventListener('click', onSelectCode);

  return () => {
    window.clearTimeout(timer);
    button.removeEventListener('click', onCopy);
    code?.removeEventListener('click', onSelectCode);
  };
};
