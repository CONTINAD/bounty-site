/* Launch flow. The repo check reads public GitHub data; launching itself is stubbed. */
(function () {
  const { ic } = window.B;
  const $ = (s) => document.querySelector(s);
  const repoIn = $('#repo'), taskIn = $('#task'), critIn = $('#crit'), tkIn = $('#tk'), dlIn = $('#dl');
  let tkTouched = false;
  let checked = null; // { full_name } once GitHub confirms the repo

  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function parseRepo(v) {
    const m = v.trim().replace(/\.git$/, '').match(/^(?:https?:\/\/)?(?:www\.)?(?:github\.com\/)?([A-Za-z0-9-]{1,39})\/([A-Za-z0-9._-]{1,100})\/?$/);
    return m ? `${m[1]}/${m[2]}` : null;
  }

  const STOP = new Set('the a an and or for to of in on with add fix make ship any all from into under over that this support new our your'.split(' '));
  function suggestTicker(t) {
    const words = t.toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w.toLowerCase()));
    if (!words.length) return '';
    const two = words.slice(0, 2).join('');
    return (two.length <= 10 ? two : words[0]).slice(0, 10);
  }

  function setErr(input, el, msg) {
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    el.textContent = msg || '';
    el.classList.toggle('on', !!msg);
  }

  function update() {
    const t = taskIn.value.trim();
    $('#task-count').textContent = `${taskIn.value.length}/80`;
    $('#pv-task').textContent = t || 'Your task goes here';
    if (!tkTouched) tkIn.value = suggestTicker(t);
    $('#pv-tk').textContent = '$' + (tkIn.value.trim().toUpperCase() || 'TICKER');
    $('#pv-repo').textContent = checked ? checked.full_name : parseRepo(repoIn.value) || 'owner/repo';
    $('#pv-dl').textContent = dlIn.value + 'd left';
    const lines = critIn.value.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 4);
    $('#pv-crit').innerHTML = lines.map((l) => `<li>${ic('check')}<span>${esc(l)}</span></li>`).join('');
  }

  async function check() {
    const name = parseRepo(repoIn.value);
    const card = $('#repo-card');
    checked = null;
    card.classList.remove('on');
    if (!name) { setErr(repoIn, $('#repo-err'), 'Use the form owner/name or paste the GitHub link.'); update(); return false; }
    setErr(repoIn, $('#repo-err'), '');
    const btn = $('#check');
    btn.disabled = true;
    btn.lastChild.textContent = 'Checking…';
    try {
      const r = await fetch(`https://api.github.com/repos/${name}`, { headers: { Accept: 'application/vnd.github+json' } });
      if (r.status === 404) throw new Error(`GitHub can’t find ${name}. Check the spelling, and that the repo is public.`);
      if (r.status === 403) throw new Error('GitHub is rate limiting this browser. Try again in a few minutes.');
      if (!r.ok) throw new Error(`GitHub answered ${r.status}. Try again.`);
      const d = await r.json();
      if (d.archived) throw new Error(`${d.full_name} is archived, so nothing can be merged into it.`);
      checked = d;
      card.innerHTML = `<img src="${esc(d.owner.avatar_url)}&s=96" alt="" width="48" height="48">
        <div><b>${esc(d.full_name)}</b><p>${esc(d.description || 'No description')}</p>
        <div class="meta"><span>${ic('flame')}${d.stargazers_count.toLocaleString('en-US')} stars</span><span>${ic('circle-dot')}${d.open_issues_count.toLocaleString('en-US')} open issues</span>${d.language ? `<span>${ic('git-commit-horizontal')}${esc(d.language)}</span>` : ''}<span>${ic('check')}Public, accepts PRs</span></div></div>`;
      card.classList.add('on');
      return true;
    } catch (e) {
      setErr(repoIn, $('#repo-err'), e.message === 'Failed to fetch' ? "Couldn’t reach GitHub. Check your connection and try again." : e.message);
      return false;
    } finally {
      btn.disabled = false;
      btn.lastChild.textContent = 'Check repo';
      update();
    }
  }

  $('#check').addEventListener('click', check);
  repoIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); check(); } });
  repoIn.addEventListener('input', () => { checked = null; $('#repo-card').classList.remove('on'); update(); });
  repoIn.addEventListener('blur', () => { if (repoIn.value.trim() && !checked) check(); });
  tkIn.addEventListener('input', () => { tkTouched = tkIn.value.trim() !== ''; tkIn.value = tkIn.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); update(); });
  [taskIn, critIn, dlIn].forEach((el) => el.addEventListener('input', update));

  $('#form').addEventListener('submit', async (e) => {
    e.preventDefault();
    let ok = true;
    if (!checked) ok = (await check()) && ok;
    if (taskIn.value.trim().length < 10) { setErr(taskIn, $('#task-err'), 'Describe the task in at least 10 characters.'); ok = false; }
    else setErr(taskIn, $('#task-err'), '');
    if (!ok) { document.querySelector('[aria-invalid="true"]')?.focus(); return; }
    $('#ld-body').innerHTML = `When it’s live, this would launch <b>$${esc(tkIn.value || 'TICKER')}</b> on pump.fun with the task “${esc(taskIn.value.trim())}” on <code>${esc(checked.full_name)}</code>, and pin it to the board.`;
    $('#launch-dialog').showModal();
  });

  update();
})();
