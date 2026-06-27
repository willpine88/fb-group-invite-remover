/* =========================================================================
   fb-group-invite-remover.js
   BULK-REMOVE PENDING FACEBOOK GROUP INVITES  — v5
   -------------------------------------------------------------------------
   VERIFIED WORKING. Key insight: a person you've already removed stays in the
   list (until you reload) and their "..." menu can NO LONGER be opened — so the
   script remembers who it has handled, skips them, and moves down to the next
   person.

   HOW TO USE:
   1. Open your group > "People" tab > set the filter to "Invited to join"
      (you should see names with the line "Invited by <you> …").
   2. Open the Console: press F12 (or Ctrl+Shift+J) > "Console" tab.
   3. If Facebook warns about pasting, type:  allow pasting  then Enter.
   4. Paste this ENTIRE file, press Enter.
   5. Watch the counter in the console. To stop early: reload the page.

   - Each run removes up to LIMIT people; ~2.5–4s between people and
     ~0.8–1.5s between the individual clicks (to avoid Facebook throttling).
   - When the script finishes and invites remain: RELOAD the page, set the
     "Invited to join" filter again, and paste/run once more. (After a reload
     the already-removed people are gone, so the list keeps getting shorter.)
   ========================================================================= */

(async () => {
  const LIMIT     = 40;     // max people removed per run
  const DELAY_MIN = 2500;   // min pause BETWEEN people (ms)
  const DELAY_MAX = 4000;   // max pause BETWEEN people (ms)
  const DELAY = () => DELAY_MIN + Math.random() * (DELAY_MAX - DELAY_MIN);
  const STEP_MIN = 800;     // min pause BETWEEN the clicks for one person (ms)
  const STEP_MAX = 1500;    // max pause BETWEEN the clicks for one person (ms)

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const gap   = () => sleep(STEP_MIN + Math.random() * (STEP_MAX - STEP_MIN));
  const norm  = s => (s || '').replace(/\s+/g, ' ').trim();
  const vis   = el => !!(el && el.offsetParent && el.getBoundingClientRect().width > 0);
  const waitFor = async (fn, t = 2500, s = 150) => {
    const t0 = Date.now();
    while (Date.now() - t0 < t) { const v = fn(); if (v) return v; await sleep(s); }
    return null;
  };

  // All visible "..." (Member actions menu) buttons, top-to-bottom
  const allBtns = () =>
    [...document.querySelectorAll('[aria-label="Member actions menu"]')].filter(vis)
      .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);

  // A stable identity for each row (profile link if present, else row text)
  const rowOf = btn => {
    let r = btn;
    for (let i = 0; i < 10 && r; i++, r = r.parentElement)
      if (r.textContent && /Invited by/.test(r.textContent)) return r;
    return null;
  };
  const keyOf = btn => {
    const r = rowOf(btn);
    if (!r) return null;
    const a = r.querySelector('a[href*="/user/"], a[href*="profile.php"], a[href*="/groups/"]');
    return a ? a.getAttribute('href') : norm(r.textContent).slice(0, 60);
  };

  const findRemove  = () => [...document.querySelectorAll('[role="menuitem"]')].find(e => vis(e) && norm(e.textContent).startsWith('Remove invitation'));
  const findConfirm = () => [...document.querySelectorAll('[role="button"]')].find(e => vis(e) && norm(e.textContent) === 'Confirm');
  const dialogOpen  = () => [...document.querySelectorAll('[role="dialog"]')].some(vis);
  const closeMenu   = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, which: 27, bubbles: true }));
  const fbBlocked   = () => [...document.querySelectorAll('div')].some(d => d.children.length <= 4 && /Something isn't working|technical error|try again later|temporarily/i.test(d.textContent || ''));

  const done = new Set();
  let removed = 0;
  console.log('%c▶ Starting removal run...', 'color:#1877f2;font-size:14px;font-weight:bold');

  for (let n = 0; n < LIMIT; n++) {
    // Stop if Facebook is rate-limiting us
    if (fbBlocked()) {
      console.log('%c⛔ Facebook is temporarily blocking actions. Reload, re-apply the filter, wait a few minutes, then run again. Removed this run: ' + removed,
        'color:orange;font-size:14px;font-weight:bold');
      break;
    }

    // Find the top-most person we haven't handled yet
    let target = null, key = null;
    for (const b of allBtns()) { const k = keyOf(b); if (k && !done.has(k)) { target = b; key = k; break; } }

    // None left in view -> scroll to load more, then retry
    if (!target) {
      const bs = allBtns();
      if (bs.length) bs[bs.length - 1].scrollIntoView({ block: 'center' });
      await sleep(1600);
      for (const b of allBtns()) { const k = keyOf(b); if (k && !done.has(k)) { target = b; key = k; break; } }
      if (!target) { console.log('%c✅ No more invites in the current list. Removed this run: ' + removed,
        'color:green;font-size:16px;font-weight:bold'); break; }
    }

    done.add(key);
    target.scrollIntoView({ block: 'center' });
    await gap();
    target.click();                       // 1) open the "..." menu

    const rm = await waitFor(findRemove, 2500);
    if (!rm) { closeMenu(); await sleep(500); continue; } // already-removed row -> skip
    await gap();
    rm.click();                           // 2) click "Remove invitation"

    const cf = await waitFor(findConfirm, 2500);
    if (!cf) { closeMenu(); await sleep(500); continue; }
    await gap();
    cf.click();                           // 3) click "Confirm"
    await waitFor(() => !dialogOpen(), 4000);

    removed++;
    console.log('… removed: ' + removed);
    await sleep(DELAY());
  }

  console.log('%c=== RUN FINISHED. Removed: ' + removed + '. (Reload, re-apply filter, run again if invites remain.) ===',
    'color:green;font-size:16px;font-weight:bold');
})();
