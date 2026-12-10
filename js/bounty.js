/* Bounty page. Simulated data; Claim is a stub. */
(function () {
  const { ic, identicon, BOUNTIES, QUEUE, history, prsFor, huntersFor, fmt, stateLabel, stateIcon } = window.B;
  const $ = (s) => document.querySelector(s);
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const id = new URLSearchParams(location.search).get('b');
  const b = { ...([...BOUNTIES, ...QUEUE].find((x) => x.id === id) || BOUNTIES[1]) };
  const hs = huntersFor(b);

  document.title = `$${b.tk} · ${b.task} · Bounty`;
  $('#crumb-tk').textContent = '$' + b.tk;
  $('#split-tk').textContent = '$' + b.tk;

  /* poster */
  $('#poster').innerHTML = `<div class="face front">
    <div class="p-head"><span class="ticker">$${b.tk}</span><span class="state ${b.state}">${ic(stateIcon[b.state])}${stateLabel[b.state]}</span></div>
    <p class="pot"><span class="amt" id="pot">${fmt(b.pot)}</span><span class="unit">SOL</span></p>
    <p class="pot-lbl">${b.state === 'paid' ? 'paid out' : 'in the pot'} <span class="delta" id="delta"></span></p>
    ${b.state === 'paid' ? '<div class="stamp-wrap"><div class="stamp">PAID</div></div>' : ''}
    <h1 class="task">${b.task}</h1>
    <a class="repo" href="https://github.com/${b.repo}" rel="noopener" target="_blank">${ic('github')}<span>${b.repo}</span></a>
    <ul class="criteria">${b.crit.map((c) => `<li>${ic('check')}<span>${c}</span></li>`).join('')}</ul>
    <div class="p-foot"><span>${ic('users')}${b.hunters} hunters</span><span>${ic('clock')}${b.state === 'paid' ? 'Closed' : b.left + ' days left'}</span><span>${ic('rocket')}Launched ${b.days ? b.days + ' days ago' : 'today'}</span></div>
  </div>`;

  /* claim panel */
  const note = $('#claim-note');
  const btn = $('#claim');
  if (b.state === 'paid') {
    note.innerHTML = `Claimed by <b>@${b.by}</b> after PR #${b.pr} was merged into <code>${b.repo}</code>.`;
    btn.disabled = true;
    btn.lastChild.textContent = 'Claimed';
  } else if (b.state === 'review') {
    note.innerHTML = `PR #${b.pr} by <b>@${b.by}</b> is in review. If it’s merged, only @${b.by} can claim.`;
  } else {
    note.innerHTML = `Opens when a pull request you wrote is merged into <code>${b.repo}</code>.`;
  }
  const perDay = b.days ? b.pot / b.days : b.pot;
  $('#kv').innerHTML = (b.state === 'paid' ? [
    ['Coin', '$' + b.tk],
    ['Hunters', b.hunters],
    ['Paid to', '@' + b.by],
    ['Winning PR', '#' + b.pr],
  ] : [
    ['Coin', '$' + b.tk],
    ['Hunters', b.hunters],
    ['Fees, last 24h', b.state === 'paid' ? 'Closed' : fmt(perDay * 1.1) + ' SOL'],
    ['Deadline', b.left + ' days'],
  ]).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');

  const steps = [
    'Sign in with GitHub (read-only, public profile).',
    `We check a merged PR in <code>${b.repo}</code> is linked to this bounty and you’re its author.`,
    'You paste the Solana wallet to receive the pot.',
    'After a 72-hour dispute window, the pot is sent.',
  ];
  $('#cd-steps').innerHTML = steps.map((s) => `<li>${s}</li>`).join('');
  btn.addEventListener('click', () => $('#claim-dialog').showModal());

  /* PRs */
  const prs = prsFor(b);
  const icn = { open: 'git-pull-request', draft: 'git-pull-request', merged: 'git-merge', closed: 'git-pull-request-closed' };
  const word = { open: 'Open', draft: 'Draft', merged: 'Merged', closed: 'Closed' };
  $('#prs-sub').textContent = prs.length ? `PRs on ${b.repo} that reference $${b.tk}.` : 'No pull requests yet. Be the first.';
  $('#prs').innerHTML = prs.length ? prs.map((p) => `<div class="pr">
      <span class="ic-${p.st}" title="${word[p.st]}">${ic(icn[p.st])}</span>
      <div><div class="pr-title">${p.title}</div>
        <div class="pr-meta"><span>#${p.n}</span><span class="who">${identicon(p.by)}@${p.by}</span><span>${word[p.st]}, ${p.when}</span></div></div>
      ${p.checks ? `<span class="pr-checks">${ic(p.checks.split('/')[0] === p.checks.split('/')[1] ? 'check' : 'circle-dot')}${p.checks}</span>` : '<span></span>'}
    </div>`).join('') : `<div class="pr"><span class="ic-draft">${ic('git-pull-request')}</span><div><div class="pr-title">Open a PR on ${b.repo} and mention $${b.tk}</div><div class="pr-meta">It shows up here once GitHub reports it.</div></div><span></span></div>`;

  $('#hunters').innerHTML = hs.slice(0, 11).map((h) => `<div class="hunter">${identicon(h)}<span>@${h}</span></div>`).join('') + (hs.length > 11 ? `<div class="more">and ${b.hunters - 11} more</div>` : '');

  /* pot chart: TradingView Lightweight Charts */
  const data = history(b);
  const el = $('#chart');
  if (window.LightweightCharts) {
    const chart = LightweightCharts.createChart(el, {
      autoSize: true,
      layout: { attributionLogo: false, background: { color: 'transparent' }, textColor: css('--chalk-faint'), fontFamily: css('--body'), fontSize: 12 },
      grid: { vertLines: { visible: false }, horzLines: { color: css('--slate-raised') } },
      rightPriceScale: { borderVisible: false },
      timeScale: { borderVisible: false, timeVisible: true, secondsVisible: false },
      crosshair: { vertLine: { color: css('--chalk-faint'), labelBackgroundColor: css('--slate-raised') }, horzLine: { color: css('--chalk-faint'), labelBackgroundColor: css('--slate-raised') } },
      handleScroll: false, handleScale: false,
    });
    const line = b.state === 'paid' ? css('--merged') : css('--paper');
    const series = chart.addAreaSeries({
      lineColor: line, lineWidth: 2,
      topColor: line + '55', bottomColor: line + '00',
      priceFormat: { type: 'custom', formatter: (v) => v.toFixed(2) + ' SOL' },
      lastValueVisible: true, priceLineVisible: false,
    });
    series.setData(data);
    if (b.state === 'paid') series.setMarkers([{ time: data[data.length - 1].time, position: 'aboveBar', color: css('--merged'), shape: 'circle', text: `PR #${b.pr} merged` }]);
    chart.timeScale().fitContent();

    /* the pot keeps growing while it's open */
    if (b.state !== 'paid') {
      let last = data[data.length - 1];
      setInterval(() => {
        const add = +(0.004 + Math.random() * Math.random() * 0.08).toFixed(3);
        b.pot += add;
        last = { time: last.time + 3600, value: +b.pot.toFixed(3) };
        series.update(last);
        $('#pot').textContent = fmt(b.pot);
        const d = $('#delta');
        d.textContent = '+' + add.toFixed(3) + ' SOL';
        d.classList.add('on');
        requestAnimationFrame(() => requestAnimationFrame(() => d.classList.remove('on')));
      }, 2400);
    }
  }
})();
