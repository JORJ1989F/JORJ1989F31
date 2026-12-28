/* Plain words for the controls. The games write little pictures (emoji) into their own titles, tabs and buttons;
   here they are taken out of the controls, and only there: a playing piece, a clue or a prize keeps its picture.
   Also gives the menu of each game the picture of its box. Produced by Jack Orville Rose Jr */
(function () {
  'use strict';
  var D = document, H = D.documentElement, W = window, PIC = /^[\s\u2190-\u21ff\u2300-\u27bf\u2b00-\u2bff\u{1f000}-\u{1faff}\u{e0020}-\u{e007f}\ufe0f\u200d\u20e3]+|[\s\u2300-\u27bf\u2b00-\u2bff\u{1f000}-\u{1faff}\ufe0f\u200d]+$/gu;
  var AT = '#homebar .ttl,#menu .links a,#menu .xlink,#menu .howbtn,#menu h1,#picker h1,#menu .prompt,#menu h2,#menu .codebox b,#menu .unl,#menu .ach,#menu #jxe,#menu b,#menu p,#hud b,#boardbar span,#menu .acc-h span,#menu .seg>button,#mStart,#mResume,#bbRand,#bbBoard,#boardbar button,#pickbar button,#imptoast,#lcht,#peekbar button,#peekbar span,#hmdd .ct,#hmdd a,#svpop .svh,#modal .mb h2,#modal .mb button,.startbar button,#hubbar .ttl,#advov h1,#advov .stk button,#tourov h1,#tourov .stk button,#imppn b,#imppn .kv span,#impvp .vh b';
  function clean(e) {
    for (var n = e.firstChild; n; n = n.nextSibling) {
      if (n.nodeType !== 3 || !/[^\s\w]|level\d/i.test(n.data)) continue;
      if (e.tagName === 'P' && !/^\s*[\u{1f000}-\u{1faff}]/u.test(n.data)) continue; /* a rule that names a piece mid-sentence keeps it */
      var t = n.data.replace(PIC, function (m) { return /\S/.test(m) ? '' : m; });
      t = t.replace(/\b(level)(\d)/i, '$1 $2');
      if (t !== n.data && /[\p{L}\p{N}]/u.test(t)) n.data = t;
    }
  }
  function lid() {
    var g = W.__cur; if (!g || H.dataset.lid === g) return; H.dataset.lid = g;
    H.style.setProperty('--lid', 'url("' + new URL('real/c/' + g + '.webp', D.baseURI).href + '")');
    var h = D.querySelector('#menu h1'); if (h && !h.querySelector('.gxem')) { var e = D.createElement('span'); e.className = 'gxem'; e.setAttribute('aria-hidden', 'true'); h.insertBefore(e, h.firstChild); }
  }
  /* the pause button sits in the bar, where it covers nothing; the kit's own tab on the edge of the screen is off here */
  function pause() {
    var nav = D.querySelector('#homebar .nav'), K; try { K = W.parent !== W && W.parent.GameKit; } catch (e) { }
    if (!nav || !K || D.getElementById('pzb')) return;
    var b = D.createElement('button'); b.type = 'button'; b.id = 'pzb'; b.title = 'Pause, sound and controls'; b.setAttribute('aria-label', 'Pause, sound and controls'); b.innerHTML = '<i></i><i></i>';
    b.addEventListener('click', function () { K.show(); }); nav.insertBefore(b, D.getElementById('msv'));
  }
  var SAME = { '\u21a9': '\u21b6', '\u21aa': '\u21b7', '\ud83d\udd00': '\u21c4', '\ud83d\udd04': '\u21bb' };
  function docks() { D.querySelectorAll('#ctl button>span,#bar button>span').forEach(function (e) { var t = SAME[e.textContent.replace(/\ufe0f/g, '').trim()]; if (t) e.textContent = t; }); }
  /* Adventure and Board tour: each game shows its own box picture */
  function pics() { D.querySelectorAll('#tourov .cd[data-g],#advov .gr').forEach(function (e) { var b = e.querySelector('[data-adv]'), g = e.dataset.g || (b && b.dataset.adv.replace(/_\d+$/, '')); if (g && /^[a-z0-9]+$/.test(g) && !e.style.getPropertyValue('--pic')) e.style.setProperty('--pic', 'url("' + new URL('real/c/' + g + '.webp', D.baseURI).href + '")'); }); }
  var due = 0, seen = [];
  function watch() { ['homebar', 'menu', 'picker', 'boardbar', 'pickbar', 'hmdd', 'svpop', 'modal', 'ctl'].forEach(function (id) { var e = D.getElementById(id); if (e && seen.indexOf(e) < 0) { seen.push(e); new MutationObserver(soon).observe(e, { childList: true, subtree: true, characterData: id === 'pickbar' }); } }); }
  function run() { due = 0; try { lid(); pause(); docks(); watch(); pics(); D.querySelectorAll(AT).forEach(clean); } catch (e) { } }
  function soon() { if (!due) due = setTimeout(run, 60); }
  function start() {
    run();
    /* only the controls are watched, never the table: a game in play costs nothing here */
    D.addEventListener('click', function () { setTimeout(soon, 250); }, true);
    setTimeout(run, 400); setTimeout(run, 1500);
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start); else start();
})();
