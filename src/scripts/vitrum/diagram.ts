// Wide SVG schematic: shown whole in its plate; tapping opens it at full readable height to swipe or drag sideways.
export const mountDiagram = (root: HTMLElement): (() => void) => {
  const trigger = root.querySelector<HTMLButtonElement>('[data-diagram-open]');
  const dialog = root.querySelector<HTMLDialogElement>('[data-diagram-dialog]');
  const track = root.querySelector<HTMLElement>('[data-diagram-track]');
  if (!trigger || !dialog || !track) return () => {};

  let dragging = false;
  let moved = false;
  let startX = 0;
  let startScroll = 0;

  const open = () => {
    if (dialog.open) return;
    dialog.showModal();
    track.scrollLeft = 0;
  };

  const onBackdropClick = (e: MouseEvent) => {
    if (moved) {
      moved = false;
      return;
    }
    const img = track.querySelector('img');
    if (img && !img.contains(e.target as Node)) dialog.close();
  };

  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    dragging = true;
    moved = false;
    startX = e.clientX;
    startScroll = track.scrollLeft;
    track.classList.add('is-dragging');
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 4) moved = true;
    track.scrollLeft = startScroll - dx;
  };

  const onPointerUp = () => {
    if (!dragging) return;
    dragging = false;
    track.classList.remove('is-dragging');
  };

  trigger.addEventListener('click', open);
  dialog.addEventListener('click', onBackdropClick);
  track.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  return () => {
    if (dialog.open) dialog.close();
    trigger.removeEventListener('click', open);
    dialog.removeEventListener('click', onBackdropClick);
    track.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
  };
};
