// Generated with AI (Claude + Claude in Chrome), reviewed by QA.
// agame.com: closes the age gate (enters year of birth and submits).
// The cookie banner on this domain is closed by onetrust-reject.js.
(async () => {
  const waitFor = (sel, t = 10000) => new Promise(r => {
    const s0 = Date.now(), i = setInterval(() => {
      const e = document.querySelector(sel);
      if ((e && e.offsetParent) || Date.now() - s0 > t) {
        clearInterval(i); r(e && e.offsetParent ? e : null);
      }
    }, 250);
  });
  const age = await waitFor('.confirm-age');
  if (age) {
    const b = document.querySelector('#birthdate');
    b.value = '1990';
    b.dispatchEvent(new Event('input', { bubbles: true }));
    b.dispatchEvent(new Event('change', { bubbles: true }));
    document.querySelector('#age-submit').click();
  }
})();
