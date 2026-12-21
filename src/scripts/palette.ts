/** Command palette: opens with Ctrl/Cmd + K or any [data-cmdk-open] button, filters, and runs commands. */

type Action =
  | { type: 'section'; id: string }
  | { type: 'lens'; view: string; href: string }
  | { type: 'go'; href: string }
  | { type: 'download'; href: string }
  | { type: 'copy'; value: string; done: string }
  | { type: 'open'; href: string };

/** True when every word of the query appears in the text. Exported for reuse; kept dependency-free. */
export function matches(query: string, text: string): boolean {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return words.every((w) => text.includes(w));
}

let toastTimer = 0;
function toast(message: string) {
  const el = document.querySelector<HTMLElement>('[data-cmdk-toast]');
  if (!el) return;
  el.textContent = message;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (el.textContent = ''), 2600);
}

async function run(action: Action) {
  switch (action.type) {
    case 'section': {
      if (document.getElementById(action.id)) location.hash = action.id;
      else location.href = `/#${action.id}`;
      break;
    }
    case 'lens': {
      const link = document.querySelector<HTMLAnchorElement>(`a[data-lens="${action.view}"]`);
      if (link) {
        link.click();
        link.closest('section, nav')?.scrollIntoView({ block: 'start' });
      } else location.href = action.href;
      break;
    }
    case 'go':
      location.href = action.href;
      break;
    case 'download': {
      const a = Object.assign(document.createElement('a'), { href: action.href, download: '' });
      document.body.append(a);
      a.click();
      a.remove();
      toast('Downloading CV');
      break;
    }
    case 'copy': {
      try {
        await navigator.clipboard.writeText(action.value);
        toast(action.done);
      } catch {
        toast(`Couldn’t copy. It’s ${action.value}`);
      }
      break;
    }
    case 'open':
      if (action.href.startsWith('mailto:')) location.href = action.href;
      else window.open(action.href, '_blank', 'noopener');
      break;
  }
}

let ready = false;

export function initPalette() {
  if (ready) return;
  const dialog = document.querySelector<HTMLDialogElement>('[data-cmdk]');
  const input = dialog?.querySelector<HTMLInputElement>('[data-cmdk-input]');
  const list = dialog?.querySelector<HTMLElement>('[data-cmdk-list]');
  if (!dialog || !input || !list) return;
  ready = true;

  const options = [...list.querySelectorAll<HTMLElement>('[data-cmdk-option]')];
  const groups = [...list.querySelectorAll<HTMLElement>('[data-cmdk-group]')];
  const empty = dialog.querySelector<HTMLElement>('[data-cmdk-empty]')!;
  const status = dialog.querySelector<HTMLElement>('[data-cmdk-status]')!;
  let visible = options;
  let active = 0;
  let opener: HTMLElement | null = null;

  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  document.querySelectorAll<HTMLElement>('[data-cmdk-key]').forEach((k) => (k.textContent = isMac ? '⌘K' : 'Ctrl K'));
  document.querySelectorAll<HTMLElement>('[data-cmdk-open]').forEach((b) =>
    b.setAttribute('aria-keyshortcuts', isMac ? 'Meta+K' : 'Control+K'),
  );

  const setActive = (i: number, scroll = true) => {
    options.forEach((o) => o.setAttribute('aria-selected', 'false'));
    if (!visible.length) {
      input.removeAttribute('aria-activedescendant');
      return;
    }
    active = (i + visible.length) % visible.length;
    const o = visible[active];
    o.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', o.id);
    if (scroll) o.scrollIntoView({ block: 'nearest' });
  };

  const filter = () => {
    const q = input.value;
    visible = options.filter((o) => {
      const hit = matches(q, o.dataset.search || '');
      o.hidden = !hit;
      return hit;
    });
    groups.forEach((g) => (g.hidden = !g.querySelector('[data-cmdk-option]:not([hidden])')));
    empty.hidden = visible.length > 0;
    list.hidden = visible.length === 0;
    status.textContent = q.trim() ? `${visible.length} ${visible.length === 1 ? 'result' : 'results'}` : '';
    list.scrollTop = 0;
    setActive(0, false);
  };

  const open = () => {
    if (dialog.open) return;
    opener = document.activeElement as HTMLElement | null;
    input.value = '';
    filter();
    dialog.showModal();
    input.focus();
  };

  const close = () => {
    if (dialog.open) dialog.close();
  };

  dialog.addEventListener('close', () => {
    if (opener?.isConnected && opener.offsetParent !== null) opener.focus({ preventScroll: true });
  });

  const choose = (o: HTMLElement | undefined) => {
    if (!o) return;
    const action = JSON.parse(o.dataset.action || '{}') as Action;
    opener = null; // the command decides where focus goes next
    close();
    void run(action);
  };

  input.addEventListener('input', filter);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
    else if (e.key === 'Home' && e.ctrlKey) { e.preventDefault(); setActive(0); }
    else if (e.key === 'End' && e.ctrlKey) { e.preventDefault(); setActive(visible.length - 1); }
    else if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); choose(visible[active]); }
  });

  list.addEventListener('pointermove', (e) => {
    const o = (e.target as Element).closest<HTMLElement>('[data-cmdk-option]');
    const i = o ? visible.indexOf(o) : -1;
    if (i >= 0 && i !== active) setActive(i, false);
  });
  list.addEventListener('click', (e) => {
    choose((e.target as Element).closest<HTMLElement>('[data-cmdk-option]') || undefined);
  });

  // Clicking the backdrop (the dialog element itself, outside the panel) closes it.
  dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); });
  dialog.querySelector('[data-cmdk-close]')?.addEventListener('click', close);

  document.querySelectorAll('[data-cmdk-open]').forEach((b) => b.addEventListener('click', open));

  document.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey) {
      e.preventDefault();
      if (dialog.open) close();
      else open();
    }
  });
}
