/* Home: the live board, the tape, the ledger and the PAID moment. All simulated. */
(function () {
  const { ic, identicon, BOUNTIES, QUEUE, fmt, posterHTML, huntersFor } = window.B;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = !!window.gsap;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const list = BOUNTIES.map((b) => ({ ...b }));
  const queue = QUEUE.map((b) => ({ ...b }));
  let filter = 'all';
  let sort = 'pot';
  let busy = false;

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!reduce && window.Lenis && hasGsap) {
    lenis = new Lenis({ lerp: 0.1 });
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
      const t = $(a.getAttribute('href'));
      if (t) { e.preventDefault(); lenis.scrollTo(t, { offset: -72 }); }
    }));
  }

  /* ---------- board ---------- */
  const order = { review: 0, open: 1, paid: 2 };
  function sorted() {
    const l = list.filter((b) => filter === 'all' || b.state === filter);
    const by = {
      pot: (a, b) => (order[a.state] === 2) - (order[b.state] === 2) || b.pot - a.pot,
      new: (a, b) => a.days - b.days,
      hunters: (a, b) => b.hunters - a.hunters,
      left: (a, b) => (a.state === 'paid') - (b.state === 'paid') || a.left - b.left,
    }[sort];
    return l.sort(by);
  }
  function counts() {
    const c = { all: list.length, open: 0, review: 0, paid: 0 };
    list.forEach((b) => c[b.state]++);
    $$('[data-n]').forEach((el) => (el.textContent = c[el.dataset.n]));
  }
  function render() {
    $('#grid').innerHTML = sorted().map(posterHTML).join('');
    // the biggest live pot leads the board
    const lead = $('#grid .poster:not(.is-paid)');
    if (lead && filter !== 'paid') lead.classList.add('feature');
    counts();
  }
  $$('.tab').forEach((t) => t.addEventListener('click', () => {
    $$('.tab').forEach((x) => x.setAttribute('aria-pressed', x === t));
    filter = t.dataset.f;
    render();
  }));
  $('#sort').addEventListener('change', (e) => { sort = e.target.value; render(); });

  /* ---------- ledger ---------- */
  const ledger = [
    { by: 'ottoline', amt: 212.4, what: 'murmurline #3310' },
    { by: 'kesh', amt: 88.6, what: 'prism #2291' },
    { by: 'fenna', amt: 23.1, what: 'quarry #512' },
    { by: 'olu', amt: 14.8, what: 'lumenpipe #77' },
    { by: 'juno-k', amt: 6.12, what: 'nibble #88' },
  ];
  const rowHTML = (r, fresh) => `<li class="l-row${fresh ? ' fresh' : ''}">${identicon(r.by)}<div class="who"><b>@${r.by}</b><span>${r.what}</span></div><span class="amt">${fmt(r.amt)} SOL</span></li>`;
  function renderLedger() {
    $('#ledger').innerHTML = ledger.slice(0, 4).map((r) => rowHTML(r)).join('');
    $('#ledger-total').textContent = ledger.reduce((s, r) => s + r.amt, 0).toFixed(1);
  }

  /* ---------- tape ---------- */
  function tapeHTML() {
    const ev = [];
    list.filter((b) => b.state !== 'paid').forEach((b, i) => {
      ev.push(`<span class="tape-item"><span class="t-fee">${ic('coins')}</span><b>+${(0.01 + (i * 0.037) % 0.4).toFixed(3)} SOL</b> into $${b.tk}</span>`);
      if (b.state === 'review') ev.push(`<span class="tape-item"><span class="t-open">${ic('git-pull-request')}</span><b>@${b.by}</b> opened PR #${b.pr} on ${b.repo}</span>`);
    });
    list.filter((b) => b.state === 'paid').forEach((b) => ev.push(`<span class="tape-item"><span class="t-merged">${ic('git-merge')}</span><b>@${b.by}</b> was paid ${fmt(b.pot)} SOL for ${b.repo.split('/')[1]} #${b.pr}</span>`));
    ev.splice(3, 0, `<span class="tape-item"><span class="t-open">${ic('rocket')}</span><b>$OFFMAP</b> launched on switchback-app/switchback</span>`);
    const one = ev.join('');
    $('#tape').innerHTML = one + one; // doubled for a seamless loop
  }

  /* ---------- pots tick up as people trade ---------- */
  function tick() {
    const live = list.filter((b) => b.state !== 'paid');
    if (!live.length) return;
    const b = live[Math.floor(Math.random() * live.length)];
    const add = +(0.004 + Math.random() * Math.random() * (b.pot > 50 ? 0.12 : 0.05)).toFixed(3);
    b.pot += add;
    const card = $(`.poster[data-id="${b.id}"]`);
    if (!card) return;
    $('.front .amt', card).textContent = fmt(b.pot);
    $('.back .paid-amt', card).textContent = fmt(b.pot) + ' SOL';
    const d = $('.delta', card);
    d.textContent = '+' + add.toFixed(3);
    d.classList.add('on');
    requestAnimationFrame(() => requestAnimationFrame(() => d.classList.remove('on')));
    const last = $('.cells i:last-child', card);
    if (last && +last.dataset.l < 4 && Math.random() < .15) last.dataset.l = +last.dataset.l + 1;
  }

  const inView = (el) => { const r = el.getBoundingClientRect(); return r.top > 64 && r.bottom < innerHeight - 8 && r.width > 0; };

  /* ---------- the PAID moment ---------- */
  function paidMoment(b) {
    busy = true;
    const card = $(`.poster[data-id="${b.id}"]`);
    const entry = { by: b.by, amt: b.pot, what: `${b.repo.split('/')[1]} #${b.pr}` };
    const finish = () => {
      b.state = 'paid'; b.left = 0;
      card && (card.dataset.state = 'paid');
      counts(); tapeHTML(); busy = false;
      setTimeout(advance, 2600);
    };
    if (!card || reduce || !hasGsap || !inView(card)) {
      if (card) { card.classList.add('is-paid'); $('.back', card).setAttribute('aria-hidden', 'false'); }
      ledger.unshift(entry); renderLedger(); finish(); return;
    }

    const front = $('.front', card);
    const pill = $('.state', front);
    const foot = $('.p-foot', front);
    const amt = $('.amt', front);
    const tl = gsap.timeline({ onComplete: finish });

    // 1. the PR merges
    tl.add(() => {
      pill.className = 'state paid';
      pill.innerHTML = ic('git-merge') + 'Merged';
      foot.innerHTML = `<span class="merge-line">${ic('git-merge')}@${b.by} merged PR #${b.pr}</span>`;
    })
      .fromTo(pill, { scale: 1.25 }, { scale: 1, duration: .5, ease: 'back.out(3)' })
      .fromTo(foot, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: .35, ease: 'power2.out' }, '<');

    // 2. the pot leaves the poster and flies to the builder
    tl.add(() => {
      const ledgerList = $('#ledger');
      const ledgerSeen = inView($('.ledger'));
      let target;
      if (ledgerSeen) {
        ledger.unshift(entry);
        ledgerList.insertAdjacentHTML('afterbegin', rowHTML(entry, true));
        const row = ledgerList.firstElementChild;
        const extra = $$('.l-row', ledgerList).slice(4);
        const rowAmt = $('.amt', row);
        rowAmt.textContent = '0.00 SOL';
        gsap.from($$('.l-row', ledgerList).slice(1), { y: -row.offsetHeight, duration: .5, ease: 'power3.out' });
        gsap.from(row, { opacity: 0, duration: .3 });
        extra.forEach((x) => x.remove());
        target = rowAmt;
      } else {
        target = toast(entry);
      }
      const s = amt.getBoundingClientRect();
      const t = target.getBoundingClientRect();
      const fly = document.createElement('div');
      fly.className = 'fly';
      fly.textContent = fmt(b.pot) + ' SOL';
      fly.style.left = s.left + 'px';
      fly.style.top = s.top + 'px';
      document.body.appendChild(fly);
      const dx = t.left - s.left - 10, dy = t.top - s.top - 6;
      const o = { v: b.pot };
      gsap.to(o, { v: 0, duration: .9, ease: 'power2.in', onUpdate: () => (amt.textContent = fmt(o.v)) });
      gsap.timeline()
        .to(fly, { x: dx, duration: 1.05, ease: 'power1.inOut' })
        .to(fly, { y: dy * 0.5 - 140, duration: .5, ease: 'power2.out' }, 0)
        .to(fly, { y: dy, duration: .55, ease: 'power2.in' }, .5)
        .to(fly, { scale: .55, duration: 1.05, ease: 'power1.in' }, 0)
        .to(fly, { opacity: 0, duration: .15 }, 1.0)
        .add(() => {
          fly.remove();
          const c = { v: 0 };
          gsap.to(c, { v: entry.amt, duration: .7, ease: 'power2.out', onUpdate: () => (target.textContent = fmt(c.v) + ' SOL') });
          const tot = $('#ledger-total');
          tot.textContent = ledger.reduce((s2, r) => s2 + r.amt, 0).toFixed(1);
          gsap.fromTo(target, { scale: 1.3 }, { scale: 1, duration: .5, ease: 'back.out(3)' });
        });
    }, '+=.35');

    // 3. the poster flips to PAID and the stamp lands
    tl.add(() => {
      $('.back .paid-amt', card).textContent = fmt(entry.amt) + ' SOL';
      card.classList.add('is-paid');
      $('.back', card).setAttribute('aria-hidden', 'false');
      gsap.fromTo($('.stamp', card), { scale: 2.4, opacity: 0, rotate: -24 }, { scale: 1, opacity: .88, rotate: 0, duration: .32, ease: 'power4.in', delay: .45 });
      gsap.fromTo(card, { x: 0 }, { keyframes: { x: [0, -3, 3, -1, 0] }, duration: .25, delay: .78 });
    }, '+=1.15');
    tl.to({}, { duration: 1.4 });
  }

  function toast(entry) {
    let t = $('.toast');
    if (!t) {
      t = document.createElement('div');
      t.className = 'toast';
      t.setAttribute('role', 'status');
      document.body.appendChild(t);
    }
    t.innerHTML = `${identicon(entry.by)}<div><b>@${entry.by}</b><span>${entry.what} merged</span></div><span class="amt">0.00 SOL</span>`;
    gsap.fromTo(t, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .35, ease: 'power3.out' });
    gsap.to(t, { y: 40, opacity: 0, duration: .3, delay: 4.2 });
    return $('.amt', t);
  }

  /* ---------- the simulated week, moving ---------- */
  let step = 1;
  function advance() {
    if (busy || document.hidden) return;
    step++;
    // a hunter opens a PR on an open bounty
    if (step % 2 === 1) {
      const cand = list.filter((b) => b.state === 'open' && b.hunters > 5).sort((a, b) => b.pot - a.pot)[0];
      if (cand) {
        const hs = huntersFor(cand);
        cand.state = 'review';
        cand.by = hs[1] || hs[0];
        cand.pr = 100 + (window.B.hash(cand.id) % 1900);
        replaceCard(cand);
        counts(); tapeHTML();
      }
      if (queue.length && step % 3 === 1) launchNew(queue.shift());
      return;
    }
    // a review bounty gets merged; prefer one on screen
    const rev = list.filter((b) => b.state === 'review');
    if (!rev.length) return;
    const seen = rev.find((b) => { const c = $(`.poster[data-id="${b.id}"]`); return c && inView(c); });
    paidMoment(seen || rev[0]);
  }

  function replaceCard(b) {
    const old = $(`.poster[data-id="${b.id}"]`);
    if (!old) return;
    const tmp = document.createElement('div');
    tmp.innerHTML = posterHTML(b);
    const neu = tmp.firstElementChild;
    old.replaceWith(neu);
    if (hasGsap && !reduce) gsap.fromTo($('.state', neu), { scale: 1.3 }, { scale: 1, duration: .5, ease: 'back.out(3)' });
  }

  function launchNew(b) {
    list.push(b);
    counts(); tapeHTML();
    if (filter !== 'all' && filter !== 'open') return;
    const ordered = sorted();
    const i = ordered.indexOf(b);
    const grid = $('#grid');
    const tmp = document.createElement('div');
    tmp.innerHTML = posterHTML(b);
    const el = tmp.firstElementChild;
    const before = grid.children[i];
    before ? grid.insertBefore(el, before) : grid.appendChild(el);
    if (hasGsap && !reduce) gsap.from(el, { y: -40, rotate: -4, opacity: 0, duration: .6, ease: 'back.out(1.6)' });
  }

  /* ---------- boot ---------- */
  render(); renderLedger(); tapeHTML();

  if (hasGsap && !reduce) {
    const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    tl.from('.h1 .ln', { yPercent: 105, duration: 1, clipPath: 'inset(0 0 100% 0)' })
      .from('.h1-sub', { y: 18, opacity: 0, duration: .7 }, '-=.6')
      .from('.hero-line, .hero-cta', { y: 14, opacity: 0, duration: .6, stagger: .08 }, '-=.5')
      .from('.ledger', { y: 24, opacity: 0, duration: .8 }, '-=.8')
      .from('#grid .poster', { y: -36, rotate: (i) => (i % 2 ? 3 : -3), opacity: 0, duration: .7, ease: 'back.out(1.5)', stagger: { each: .06, from: 'start' } }, '-=.6');
  }

  setInterval(tick, 900);
  setTimeout(() => { advance(); setInterval(() => { if (!busy) advance(); }, 7000); }, 3200);
})();
