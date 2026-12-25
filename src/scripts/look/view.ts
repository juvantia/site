// The Robulus or the Domus in its page's head and the viewer over the page. The page itself carries a still picture; three.js
// and the model come when the picture is on the screen, single parts and the video only when somebody asks for them.
import { navigate } from 'astro:transitions/client';
import { mountPane } from '../vitrum/media';
import type { Mark, Stage } from './stage';
import type { CreateSubject } from './subject';

// What can be looked at.
const SUBJECTS: Record<string, () => Promise<{ createSubject: CreateSubject }>> = {
  robulus: () => import('../robulus/subject'),
  domus: () => import('../domus/subject'),
};
const HASH = '#look';
const WIDE = window.matchMedia('(min-width: 901px)');

// Whether a context can really be had shows when the model comes; asking here would only slow the page down.
const canDraw = () => 'WebGL2RenderingContext' in window && 'DecompressionStream' in window;

// A request for a WebGL context waits in line behind everything the browser still draws, and the page stands still with it.
// So it is made when the page has run evenly for a quarter of a second: its entrance is over and its glass is drawn.
const calm = () => new Promise<void>((resolve) => {
  const start = performance.now();
  let last = start;
  let even = 0;
  const step = (now: number) => {
    even = now - last < 24 ? even + 1 : 0;
    last = now;
    if (even > 15 || now - start > 5000) resolve();
    else requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
});

export const mountLookView = (root: HTMLElement, reduced: MediaQueryList): (() => void) => {
  const find = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-look-${name}]`)!;
  const button = find<HTMLButtonElement>('open');
  const dialog = find<HTMLDialogElement>('room');
  const holder = find('stage');
  const foot = find('foot');
  const video = root.querySelector<HTMLElement>('[data-look-video]');
  const strip = find('tabs');
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[data-look-tab]')];
  const texts = [...root.querySelectorAll<HTMLElement>('[data-look-text]')];
  const marks = new Map([...root.querySelectorAll<HTMLButtonElement>('[data-look-mark]')].map((mark) => [mark.dataset.lookMark, mark]));
  if (!canDraw()) return () => {};

  let gone = false;
  let stage: Stage | null = null;
  let coming: Promise<Stage | null> | null = null;
  let part = 'whole';
  let onScreen = false;
  let leaving = 0;
  // Opened by a link that already carried the hash: there is no step of ours in the history to take back.
  let linked = location.hash === HASH;
  let freeVideo: (() => void) | null = null;

  button.disabled = false;
  button.setAttribute('aria-label', root.dataset.lookLabel!);
  button.setAttribute('aria-haspopup', 'dialog');
  root.classList.add('is-live');

  const windowFrame = () => ({ width: button.clientWidth, height: button.clientHeight, left: 0, bottom: 0 });
  // The words stand on the left of a wide screen and under the thing on a phone: it keeps to what is left.
  const lookFrame = () => {
    const [width, height] = [dialog.clientWidth, dialog.clientHeight];
    if (!WIDE.matches) return { width, height, left: 0, bottom: foot.offsetHeight };
    const copy = foot.querySelector('.look-copy')!.getBoundingClientRect();
    return { width, height, left: copy.right * 0.86, bottom: strip.offsetHeight * 0.6 };
  };

  const load = () => {
    // Whoever has already pressed the picture does not wait for the page.
    coming ??= Promise.all([import('./stage'), SUBJECTS[root.dataset.lookView!](), dialog.open ? null : calm()])
      .then(([{ createStage }, { createSubject }]) => {
        const canvas = document.createElement('canvas');
        canvas.className = 'look-canvas';
        return createStage(canvas, reduced, createSubject);
      })
      .then((ready) => {
        if (gone) {
          ready.dispose();
          return null;
        }
        stage = ready;
        if (dialog.open) enter();
        else {
          button.append(ready.canvas);
          ready.resize(windowFrame());
          ready.run(onScreen && !document.hidden);
        }
        requestAnimationFrame(() => root.classList.add('is-drawn'));
        return ready;
      })
      .catch((error) => {
        // The still picture stays, and nothing promises a viewer that cannot come.
        console.error(error);
        if (dialog.open) dialog.close();
        button.disabled = true;
        root.classList.remove('is-live', 'is-drawn');
        return null;
      });
    return coming;
  };

  const placeMarks = (list: Mark[]) => {
    for (const { id, x, y, seen } of list) {
      const mark = marks.get(id)!;
      mark.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      mark.classList.toggle('is-seen', seen);
      // A tag looks away from the middle of the picture, never off the screen.
      mark.classList.toggle('is-left', x < (dialog.clientWidth + (WIDE.matches ? 460 : 0)) / 2 - 4);
    }
  };

  const playVideo = (on: boolean) => {
    if (!on) {
      freeVideo?.();
      freeVideo = null;
      video?.replaceChildren();
      return;
    }
    if (freeVideo || !video) return;
    const frame = document.createElement('iframe');
    // The player without cookies; nothing goes to YouTube before CAMERA is pressed.
    frame.src = `https://www.youtube-nocookie.com/embed/${video.dataset.video}?controls=0`;
    frame.title = video.dataset.title!;
    frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.allowFullscreen = true;
    video.append(frame);
    freeVideo = mountPane(video);
  };

  const show = (id: string) => {
    part = id;
    dialog.dataset.part = id;
    for (const tab of tabs) {
      const chosen = tab.dataset.lookTab === id;
      tab.setAttribute('aria-pressed', String(chosen));
      if (chosen) tab.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduced.matches ? 'auto' : 'smooth' });
    }
    for (const text of texts) text.hidden = text.dataset.lookText !== id;
    for (const [name, mark] of marks) mark.classList.toggle('is-on', name === id);
    playVideo(id === video?.dataset.part);
    stage?.show(id);
    void stage?.load(id);
  };

  // ---- the viewer
  // The page steps aside and leaves its land, so the thing comes forward on the ground it already stands on.
  const copyLand = () => {
    const relief = document.querySelector<HTMLCanvasElement>('.vt-relief');
    const land = root.querySelector<HTMLCanvasElement>('[data-look-land]')!;
    if (!relief) return;
    land.width = relief.width;
    land.height = relief.height;
    // The scroll bar is gone while the viewer is open: the land takes its room too.
    land.style.cssText = `${relief.style.cssText}; width: 100%`;
    land.getContext('2d')?.drawImage(relief, 0, 0);
  };
  const enter = (from = button.getBoundingClientRect()) => {
    if (!stage) return;
    holder.append(stage.canvas);
    stage.enter(from, lookFrame());
    stage.marks(placeMarks);
    stage.show(part);
    void stage.load(part);
    stage.run(!document.hidden);
    window.setTimeout(() => { if (dialog.open) void stage?.prepareNight(); }, 700);
  };
  const open = () => {
    if (dialog.open) return;
    const from = button.getBoundingClientRect();
    copyLand();
    part = 'whole';
    dialog.classList.remove('is-leaving');
    dialog.showModal();
    // Not the first control inside: the arrows turn the thing from the start.
    dialog.focus({ preventScroll: true });
    document.documentElement.classList.add('is-looking');
    show('whole');
    if (stage) enter(from);
    else void load();
  };
  const onOpen = () => {
    open();
    // The system's back closes the viewer and not the page.
    if (location.hash !== HASH) void navigate(HASH);
  };
  const close = () => {
    if (!dialog.open || leaving) return;
    if (reduced.matches) return dialog.close();
    // The scroll bar comes back under the fading viewer, not after it.
    document.documentElement.classList.remove('is-looking');
    dialog.classList.add('is-leaving');
    leaving = window.setTimeout(() => dialog.close(), 200);
  };
  const onClosed = () => {
    window.clearTimeout(leaving);
    leaving = 0;
    dialog.classList.remove('is-leaving');
    document.documentElement.classList.remove('is-looking');
    playVideo(false);
    if (stage) {
      button.append(stage.canvas);
      stage.leave(windowFrame());
      stage.run(onScreen && !document.hidden);
    }
    if (location.hash === HASH) {
      if (linked) history.replaceState(history.state, '', location.pathname + location.search);
      else history.back();
    }
    linked = false;
    button.focus({ preventScroll: true });
  };
  const onHash = () => {
    if (location.hash === HASH) open();
    else close();
  };
  const onCancel = (event: Event) => {
    if (!event.cancelable || leaving) return;
    event.preventDefault();
    close();
  };
  const onKey = (event: KeyboardEvent) => {
    const turn = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[event.key];
    if (!turn || !stage) return;
    event.preventDefault();
    stage.nudge(turn[0], turn[1]);
  };
  const onPress = (event: MouseEvent) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-look-tab], [data-look-mark], [data-look-back]');
    if (!target) return;
    if ('lookBack' in target.dataset) return close();
    const id = (target.dataset.lookTab ?? target.dataset.lookMark)!;
    // The open part pressed again gives the whole back.
    show(id === part ? 'whole' : id);
  };

  button.addEventListener('click', onOpen);
  dialog.addEventListener('click', onPress);
  dialog.addEventListener('cancel', onCancel);
  dialog.addEventListener('close', onClosed);
  dialog.addEventListener('keydown', onKey);
  window.addEventListener('hashchange', onHash);

  const pause = () => stage?.run(!document.hidden && (dialog.open || onScreen));
  document.addEventListener('visibilitychange', pause);
  const sizes = new ResizeObserver(() => stage?.resize(dialog.open ? lookFrame() : windowFrame()));
  [button, dialog, foot].forEach((node) => sizes.observe(node));

  // A still picture needs no model until it is opened.
  const thrifty = reduced.matches || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
  let idle = 0;
  const later = window.requestIdleCallback ?? ((task: () => void) => window.setTimeout(task, 300));
  const sight = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen && !coming && !thrifty) idle = later(() => void load(), { timeout: 1500 });
    if (!dialog.open) pause();
  });
  sight.observe(button);
  if (linked) open();

  return () => {
    gone = true;
    window.clearTimeout(leaving);
    (window.cancelIdleCallback ?? window.clearTimeout)(idle);
    sight.disconnect();
    sizes.disconnect();
    document.removeEventListener('visibilitychange', pause);
    window.removeEventListener('hashchange', onHash);
    dialog.removeEventListener('close', onClosed);
    document.documentElement.classList.remove('is-looking');
    playVideo(false);
    if (dialog.open) dialog.close();
    stage?.dispose();
    stage = null;
  };
};
