// Generated with AI (Claude + Claude in Chrome), reviewed by QA.
// Closes a OneTrust cookie banner by choosing "Reject all" in the preferences panel.
(async () => {
  const waitFor = (sel, t = 10000) => new Promise(r => {
    const s0 = Date.now(), i = setInterval(() => {
      const e = document.querySelector(sel);
      if ((e && e.offsetParent) || Date.now() - s0 > t) {
        clearInterval(i); r(e && e.offsetParent ? e : null);
      }
    }, 250);
  });
  const prefs = await waitFor('#onetrust-pc-btn-handler');
  if (prefs) {
    prefs.click();
    const reject = await waitFor('.ot-pc-refuse-all-handler', 5000);
    if (reject) reject.click();
  }
})();
