/* Bounty: shared data + helpers. Everything here is simulated preview data. */
(function () {
  const ic = (name, cls = '') =>
    `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${(window.ICONS || {})[name] || ''}</svg>`;

  // deterministic PRNG so a bounty's history is stable across reloads
  function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // GitHub-style identicon: 5x5 mirrored grid, one hue per handle
  function identicon(handle) {
    const h = hash(handle), r = rng(h);
    const hue = h % 360, col = `hsl(${hue} 52% 52%)`;
    let rects = '';
    for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) {
      if (r() > .5) {
        rects += `<rect x="${x + 1}" y="${y + 1}" width="1" height="1"/>`;
        if (x < 2) rects += `<rect x="${5 - x}" y="${y + 1}" width="1" height="1"/>`;
      }
    }
    return `<span class="avatar" role="img" aria-label="${handle}"><svg viewBox="0 0 7 7" shape-rendering="crispEdges"><rect width="7" height="7" fill="#f0f0f0"/><g fill="${col}">${rects}</g></svg></span>`;
  }

  const BOUNTIES = [
    { id: 'darkmode', tk: 'DARKMODE', task: 'Add a dark mode that follows the system setting', repo: 'kelpwork/kelp-dash', pot: 41.86, hunters: 14, state: 'open', days: 9, left: 21,
      crit: ['Toggle in settings plus an "auto" option that follows the OS', 'Every screen passes WCAG AA contrast in both themes', 'No flash of the wrong theme on load'] },
    { id: 'solwoo', tk: 'SOLWOO', task: 'Ship a Solana Pay checkout plugin for WooCommerce', repo: 'paywire-oss/paywire-woo', pot: 128.4, hunters: 31, state: 'review', days: 22, left: 8, pr: 418, by: 'mira-dev',
      crit: ['Pay in SOL or USDC from the checkout page', 'Order flips to paid after on-chain confirmation', 'Installable from a zip, with a settings page'] },
    { id: 'quillpdf', tk: 'INKPDF', task: 'Export notes to PDF with working internal links', repo: 'inkwell-notes/inkwell', pot: 22.7, hunters: 9, state: 'open', days: 6, left: 24,
      crit: ['Links between notes stay clickable in the PDF', 'Code blocks keep syntax colours', 'Export of 500 notes finishes under a minute'] },
    { id: 'cold', tk: 'COLD', task: 'Cut Android cold start to under 200 ms', repo: 'sproutdb/sprout-mobile', pot: 64.12, hunters: 18, state: 'open', days: 14, left: 16,
      crit: ['p50 cold start under 200 ms on a Pixel 6a', 'Benchmark script checked into the repo', 'No feature removed to get there'] },
    { id: 'offline', tk: 'OFFMAP', task: 'Offline maps for any saved route under 50 km', repo: 'switchback-app/switchback', pot: 51.3, hunters: 22, state: 'review', days: 17, left: 13, pr: 1207, by: 'tbx',
      crit: ['Download tiles for a saved route in one tap', 'Navigation works in airplane mode', 'Storage use shown before download'] },
    { id: 'drift', tk: 'DRIFT', task: 'Fix timezone drift in recurring events', repo: 'almanac-cal/almanac', pot: 33.05, hunters: 11, state: 'open', days: 11, left: 19,
      crit: ['Weekly events stay at local time across DST', 'Regression tests for 3 timezones', 'Existing events migrate without edits'] },
    { id: 'hexkey', tk: 'HEXKEY', task: 'Keyboard navigation for the map editor', repo: 'hexmapper/hexmapper', pot: 9.44, hunters: 4, state: 'open', days: 3, left: 27,
      crit: ['Arrow keys move between hexes', 'Every tool has a shortcut', 'Screen reader announces the selected tile'] },
    { id: 'csv', tk: 'TALLY', task: 'Import bank CSVs without manual column mapping', repo: 'tallybook/tallybook', pot: 17.9, hunters: 7, state: 'open', days: 5, left: 25,
      crit: ['Auto-detects 5 common bank formats', 'Shows a preview before import', 'Duplicates skipped'] },
    { id: 'limit', tk: 'LIMIT', task: 'Rate limit the public API per key', repo: 'railyard-api/railyard', pot: 14.2, hunters: 6, state: 'open', days: 4, left: 26,
      crit: ['Sliding window per API key', 'Limits set per plan in config', 'Returns 429 with Retry-After'] },
    { id: 'wgpu', tk: 'WGPU', task: 'WebGPU renderer behind a feature flag', repo: 'prismforge/prism', pot: 88.6, hunters: 19, state: 'paid', days: 31, left: 0, pr: 2291, by: 'kesh',
      crit: ['Renders the demo scenes at parity with WebGL', 'Falls back cleanly when WebGPU is missing'] },
    { id: 'e2e', tk: 'HUSH', task: 'End-to-end encrypted group calls for up to 8 people', repo: 'murmurline/murmurline', pot: 212.4, hunters: 40, state: 'paid', days: 44, left: 0, pr: 3310, by: 'ottoline',
      crit: ['MLS-based key exchange', 'Audit notes in the PR'] },
    { id: 'compl', tk: 'NIBBLE', task: 'Shell completions for zsh and fish', repo: 'nibblecli/nibble', pot: 6.12, hunters: 3, state: 'paid', days: 5, left: 0, pr: 88, by: 'juno-k',
      crit: ['Completions for every subcommand and flag'] },
  ];

  // waiting in the wings: new launches the preview drops onto the board
  const QUEUE = [
    { id: 'ipv6', tk: 'SIX', task: 'IPv6 support for the self-hosted relay', repo: 'tinyrelay/relay', pot: 0.8, hunters: 1, state: 'open', days: 0, left: 30, crit: ['Relay listens on v4 and v6', 'Docs updated'] },
    { id: 'i18n', tk: 'LOCAL', task: 'Translate the app into Spanish and Portuguese', repo: 'crumbapp/crumb', pot: 0.6, hunters: 1, state: 'open', days: 0, left: 30, crit: ['All strings extracted', 'Native speakers review'] },
    { id: 'sso', tk: 'SSO', task: 'Sign in with any OIDC provider', repo: 'wikiwork/wikiwork', pot: 1.1, hunters: 2, state: 'open', days: 0, left: 30, crit: ['Works with Keycloak and Authentik', 'Admin can restrict by domain'] },
  ];

  const HANDLES = ['mira-dev', 'tbx', 'kesh', 'ottoline', 'juno-k', 'ren-s', 'patchwork', 'olu', 'devika-r', 'sammo', 'wrenfield', 'arlo-b', 'q-lin', 'hazelnut', 'brunov', 'fenna', 'ika', 'tomasz-w', 'yusra', 'pell', 'casper-io', 'ninefold', 'lark', 'odalys', 'mkii', 'jarrah', 'zuko-t', 'beaumont', 'iris-k', 'halcyon', 'perrin', 'voss', 'minh-a', 'cleo-r', 'dax', 'emeka', 'saoirse', 'kit-c', 'nadir', 'ulla'];

  function huntersFor(b) {
    const r = rng(hash(b.id + 'h'));
    const pool = HANDLES.slice().sort(() => r() - .5);
    const list = pool.slice(0, Math.min(b.hunters, pool.length));
    if (b.by && !list.includes(b.by)) list[0] = b.by;
    return list;
  }

  // 14 daily fee cells, levels 0-4
  function cells(b) {
    const r = rng(hash(b.id + 'c'));
    const out = [];
    for (let i = 0; i < 14; i++) {
      const alive = i >= 14 - Math.min(14, Math.max(1, b.days || 1));
      const v = alive ? Math.min(4, Math.floor(r() * 3 + (i / 14) * 2 + (b.pot > 40 ? 1 : 0))) : 0;
      out.push(v);
    }
    return out;
  }

  // hourly pot history ending at the current pot
  function history(b) {
    const r = rng(hash(b.id + 'p'));
    const hours = Math.max(24, (b.days || 1) * 24);
    const now = Math.floor(Date.now() / 1000 / 3600) * 3600;
    const raw = [];
    let acc = 0;
    let heat = 1;
    for (let i = 0; i < hours; i++) {
      // attention comes in waves: a tweet, a big trader, then quiet nights
      if (r() < .03) heat = 2 + r() * 6;
      heat = Math.max(.15, heat * (0.9 + r() * 0.06));
      const night = ((i % 24) < 7) ? .35 : 1;
      const burst = r() < .02 ? r() * 14 : 0;
      acc += r() * heat * night + burst;
      raw.push(acc);
    }
    const k = b.pot / acc;
    return raw.map((v, i) => ({ time: now - (hours - 1 - i) * 3600, value: +(v * k).toFixed(3) }));
  }

  function prsFor(b) {
    const r = rng(hash(b.id + 'r'));
    const hs = huntersFor(b);
    const base = b.pr || 100 + Math.floor(r() * 900);
    const t = b.task.charAt(0).toLowerCase() + b.task.slice(1);
    const list = [];
    if (b.state === 'paid') {
      list.push({ n: b.pr, title: t, by: b.by, st: 'merged', checks: '14/14', when: 'merged ' + (2 + Math.floor(r() * 5)) + 'd ago' });
      list.push({ n: b.pr - 7, title: 'WIP: ' + t, by: hs[1], st: 'closed', checks: '9/14', when: 'closed' });
    } else if (b.state === 'review') {
      list.push({ n: b.pr, title: t, by: b.by, st: 'open', checks: '14/14', when: 'review requested 3h ago' });
      list.push({ n: b.pr - 12, title: 'Draft: ' + t, by: hs[2], st: 'draft', checks: '6/14', when: 'updated 2d ago' });
      list.push({ n: b.pr - 31, title: 'Spike, ' + t, by: hs[3], st: 'closed', checks: '', when: 'closed 6d ago' });
    } else if (b.hunters > 5) {
      list.push({ n: base, title: t, by: hs[1], st: 'draft', checks: '3/12', when: 'updated ' + (1 + Math.floor(r() * 20)) + 'h ago' });
      list.push({ n: base - 4, title: 'Prototype, ' + t, by: hs[2], st: 'draft', checks: '1/12', when: 'updated 1d ago' });
    } else if (b.hunters > 2) {
      list.push({ n: base, title: t, by: hs[0], st: 'draft', checks: '2/12', when: 'updated 5h ago' });
    }
    return list;
  }

  const fmt = (v) => v.toFixed(2);
  const stateLabel = { open: 'Open', review: 'In review', paid: 'Paid' };
  const stateIcon = { open: 'circle-dot', review: 'git-pull-request', paid: 'git-merge' };

  function posterHTML(b) {
    const hs = huntersFor(b);
    const c = cells(b).map((l) => `<i data-l="${l}"></i>`).join('');
    const prs = prsFor(b).filter((p) => p.st !== 'closed').length;
    const foot = b.state === 'review'
      ? `<span class="pr-line">${ic('git-pull-request')}PR #${b.pr} in review</span><span>${ic('users')}${b.hunters}</span>`
      : `<span>${ic('users')}${b.hunters} hunters</span><span>${ic('git-pull-request')}${prs} PRs</span><span>${ic('clock')}${b.left}d left</span>`;
    return `<a class="poster${b.state === 'paid' ? ' is-paid' : ''}" href="bounty.html?b=${b.id}" data-id="${b.id}" data-state="${b.state}">
  <div class="poster-in">
    <div class="face front">
      <div class="p-head"><span class="ticker">$${b.tk}</span><span class="state ${b.state}">${ic(stateIcon[b.state])}${stateLabel[b.state]}</span></div>
      <p class="pot"><span class="amt">${fmt(b.pot)}</span><span class="unit">SOL</span></p>
      <p class="pot-lbl">in the pot <span class="delta"></span></p>
      <h3 class="task">${b.task}</h3>
      <div class="repo">${ic('github')}<span>${b.repo}</span></div>
      <div class="cells" title="Fees into the pot, last 14 days">${c}</div>
      <div class="p-foot">${foot}</div>
    </div>
    <div class="face back" aria-hidden="${b.state === 'paid' ? 'false' : 'true'}">
      <div class="p-head" style="width:100%"><span class="ticker">$${b.tk}</span><span class="state paid">${ic('git-merge')}Paid</span></div>
      <div class="stamp">PAID</div>
      <div class="paid-to">Pot sent to the builder</div>
      <div class="paid-amt">${fmt(b.pot)} SOL</div>
      <div class="builder">${identicon(b.by || hs[0])}<span>@${b.by || hs[0]}</span></div>
      <h3 class="task">${b.task}</h3>
      <div class="p-foot"><span class="merge-line">${ic('git-merge')}PR #${b.pr || ''} merged</span><span class="code">${b.repo.split('/')[1]}</span></div>
    </div>
  </div>
</a>`;
  }

  window.B = { ic, identicon, BOUNTIES, QUEUE, huntersFor, cells, history, prsFor, fmt, posterHTML, stateLabel, stateIcon, hash, rng };

  // header icons + preview badge, shared by every page
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-ic]').forEach((el) => { el.insertAdjacentHTML('afterbegin', ic(el.dataset.ic)); });
    document.querySelectorAll('dialog [data-close]').forEach((b) => b.addEventListener('click', () => b.closest('dialog').close()));
  });
})();
