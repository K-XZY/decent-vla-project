// Marks that scripts run, so reveal animations only hide content when they can show it again.
document.documentElement.classList.add('js');

// Copy button for the BibTeX entry. The page reads fully without this script.
document.querySelectorAll('[data-copy]').forEach(function (btn) {
  var src = document.getElementById(btn.getAttribute('data-copy'));
  if (!src || !navigator.clipboard) return;
  btn.hidden = false;
  btn.addEventListener('click', function () {
    navigator.clipboard.writeText(src.textContent).then(function () {
      btn.textContent = 'Copied';
      setTimeout(function () { btn.textContent = 'Copy'; }, 1500);
    });
  });
});

// Looping clips outside the hero (js/story.js runs its own): each plays only while it is on screen and the tab is
// visible, for at most LOOP_MS at a time, then holds its current frame; scrolling it back into view or clicking it
// plays it again. Under reduced motion every clip holds its poster frame.
(function () {
  var LOOP_MS = 20000;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var vids = Array.prototype.slice.call(document.querySelectorAll('video[autoplay]')).filter(function (v) { return !v.closest('#story'); });
  vids.forEach(function (v) { v.removeAttribute('autoplay'); v.pause(); v._seen = false; v._until = 0; });
  if (reduce || !vids.length) return;
  function sync(v) {
    var on = v._seen && !document.hidden && Date.now() < v._until;
    if (on && v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    else if (!on && !v.paused) v.pause();
    clearTimeout(v._t);
    if (on) v._t = setTimeout(function () { sync(v); }, v._until - Date.now() + 50);
  }
  function wake(v) { v._until = Date.now() + LOOP_MS; sync(v); }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { var v = e.target, was = v._seen; v._seen = e.isIntersecting; if (v._seen && !was) wake(v); else sync(v); });
    });
    vids.forEach(function (v) { io.observe(v); });
  } else vids.forEach(function (v) { v._seen = true; wake(v); });
  vids.forEach(function (v) { v.addEventListener('click', function () { wake(v); }); });
  document.addEventListener('visibilitychange', function () { vids.forEach(function (v) { if (!document.hidden) wake(v); else sync(v); }); });
})();

// Results explorer: a vertical tab list. One question is selected at a time; the URL hash
// names it, so links such as #q-shift open that question. Older section anchors map here too.
(function () {
  var list = document.querySelector('.rx-tabs');
  if (!list) return;
  var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
  var alias = { simulation: 'q-parity', 'sim-parity': 'q-parity', 'sim-scope': 'q-adapter', 'sim-shift': 'q-shift',
                real: 'q-real', 'real-result': 'q-real', 'real-why': 'q-why', results: null };
  var phone = window.matchMedia('(max-width: 760px)');

  function select(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  }
  function fromHash(scroll) {
    var id = decodeURIComponent(location.hash.slice(1));
    if (id in alias) id = alias[id];
    if (!id) return false;
    var tab = tabs.filter(function (t) { return t.getAttribute('aria-controls') === id || t.id === id; })[0];
    if (!tab) return false;
    select(tab, false);
    if (scroll) (phone.matches ? tab : document.getElementById('results')).scrollIntoView({ block: 'start' });
    return true;
  }

  if (!fromHash(true)) select(tabs[0], false);
  window.addEventListener('hashchange', function () { fromHash(true); });

  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () {
      select(tab, false);
      if (history.replaceState) history.replaceState(null, '', '#' + tab.getAttribute('aria-controls'));
      if (!phone.matches) {
        // Keep the new panel's top in view when the reader had scrolled down the previous one.
        var panel = document.getElementById(tab.getAttribute('aria-controls'));
        var top = panel.getBoundingClientRect().top;
        if (top < 0) window.scrollTo({ top: window.pageYOffset + top - 24 });
      } else {
        var r = tab.getBoundingClientRect();
        if (r.top < 0 || r.top > window.innerHeight * 0.6) tab.scrollIntoView({ block: 'start' });
      }
    });
    tab.addEventListener('keydown', function (e) {
      var j = null;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') j = (i + 1) % tabs.length;
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') j = 0;
      else if (e.key === 'End') j = tabs.length - 1;
      if (j === null) return;
      e.preventDefault();
      select(tabs[j], true);
      if (history.replaceState) history.replaceState(null, '', '#' + tabs[j].getAttribute('aria-controls'));
    });
  });
})();
