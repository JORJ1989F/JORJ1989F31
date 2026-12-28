/* The cupboard club: a story, shelf stamps, a weekly tour, unfinished business and a play streak.
   Reads the saves the games already write; its own notes are kept under ps.club. */
(function () {
  'use strict';
  var NOTES = [
    [0, 'The first note', 'You found the cupboard open. A card on the top shelf reads: “Whoever finds this is the keeper until somebody better turns up. Deal yourself in. — Winifred”'],
    [3, 'About the biscuit tin', '“I learned patience at this table, waiting for my husband’s ship. Three games in, you will have noticed some of them cheat. They do not. You were hurrying.”'],
    [8, 'The Sunday rule', '“On Sundays we played something nobody knew. Everyone was equally bad at it, which was the point.”'],
    [15, 'A pressed ticket', '“Arthur came home on the late train and beat me at draughts before he took his coat off. I let him have that one.”'],
    [25, 'The chipped die', '“The chip is from the winter the pipes froze. We rolled for who would go out to the pump. I still say he palmed it.”'],
    [40, 'Lessons for June', '“My granddaughter is seven and counts cards on her fingers, out loud. We are working on it.”'],
    [60, 'The quiet year', '“The year after Arthur, I played solitaire and nothing else. Then June brought a board game and would not take no.”'],
    [90, 'A list in two hands', 'Winifred’s list of favourites, with June’s crossings-out. Neighbours’ names run down the margin: the table had filled up again.'],
    [130, 'June’s note', '“Gran could not manage the small cards by then, so we played by touch and argument. She won more than was fair.”'],
    [180, 'The last card', '“Keeper: a cupboard is only shelves until somebody takes something down. Ask a person to play. That is all the rules.”']
  ];
  var D = document;
  function LS(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function SV(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function key(t) { var d = new Date(t == null ? Date.now() : t); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function ago(n) { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return key(d.getTime()); }
  function weekStart() { var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); }
  function hash(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }

  function start() {
    var GA = window.__GAMES, CATS = window.__CATS, home = D.getElementById('ps2');
    if (!GA || !CATS || !home) return false;
    var byId = {};
    GA.forEach(function (g) { byId[g.id] = g; });
    var shelves = CATS.map(function (c) { return { n: c[0].replace('&amp;', '&'), g: c[2].map(function (id) { return byId[id]; }).filter(Boolean) }; }).filter(function (s) { return s.g.length; });
    var own = LS('ps.club', null) || {};
    own.days = own.days || []; own.tours = own.tours || 0; own.read = own.read || 0;

    function stats() {
      var p = LS('imp.p', {}) || {}, out = { by: {}, tried: 0, today: false };
      GA.forEach(function (g) {
        var slug = g.url.slice(1), s = LS('deck.s.' + slug, null) || {};
        var plays = Math.max((p.plays || {})[g.id] || 0, s.plays || 0), last = (p.last || {})[g.id] || 0;
        out.by[g.id] = { plays: plays, last: last };
        if (plays) out.tried++;
        if (last && key(last) === key()) out.today = true;
      });
      return out;
    }
    function streak() {
      var n = 0, from = own.days.indexOf(key()) >= 0 ? 0 : 1;
      while (own.days.indexOf(ago(n + from)) >= 0) n++;
      return n;
    }
    function tour(S) {
      var w = weekStart();
      if (!own.tour || own.tour.w !== w || own.tour.g.some(function (id) { return !byId[id]; })) {
        var seed = hash(key(w)), order = shelves.map(function (s, i) { return [hash(seed + ':' + i), s]; }).sort(function (a, b) { return a[0] - b[0]; });
        var pick = [];
        for (var i = 0; i < order.length && pick.length < 5; i++) {
          var list = order[i][1].g.filter(function (g) { return !S.by[g.id].plays && pick.indexOf(g.id) < 0; });
          if (!list.length) list = order[i][1].g.filter(function (g) { return pick.indexOf(g.id) < 0; });
          if (list.length) pick.push(list[seed % list.length].id);
        }
        own.tour = { w: w, g: pick, paid: false };
        SV('ps.club', own);
      }
      var done = own.tour.g.filter(function (id) { return S.by[id].last >= w; });
      if (done.length === own.tour.g.length && !own.tour.paid) { own.tour.paid = true; own.tours++; SV('ps.club', own); }
      return done;
    }
    function note() {
      var S = stats(), k = key();
      /* the page keeps its own daily log: take those days too, so the streak counts play from before this card existed */
      var add = Object.keys((LS('imp.p', {}) || {}).day || {});
      if (S.today) add.push(k);
      add = add.filter(function (d, i) { return /^\d{4}-\d\d-\d\d$/.test(d) && own.days.indexOf(d) < 0 && add.indexOf(d) === i; });
      if (add.length) { own.days = own.days.concat(add).sort().slice(-400); SV('ps.club', own); }
      return S;
    }

    var css = D.createElement('style');
    css.textContent = '#psc{margin:0 0 22px}#psc>button{width:100%;text-align:left;padding:13px 16px;border:0;border-left:6px solid #ffc83d;border-radius:0;background:#2b1d14;color:#fbeed2;font:600 15px/1.4 var(--sans,system-ui);cursor:pointer}' +
      '#psc>button small{display:block;font-weight:500;opacity:.82}' +
      '#pscw{position:fixed;inset:0;z-index:2147483000;background:rgba(12,8,5,.86);overflow:auto;padding:22px 12px}#pscw[hidden]{display:none}' +
      '#pscw .bx{max-width:660px;margin:0 auto;background:#f6e9cc;color:#2b1d14;padding:20px 22px 26px;font:15px/1.5 var(--sans,system-ui);position:relative;text-align:left}' +
      '#pscw h2{margin:0 0 10px;font-size:25px;color:#2b1d14}#pscw h3{margin:20px 0 8px;font-size:16px;color:#2b1d14;border-bottom:2px solid #2b1d14}' +
      '#pscw .x{position:absolute;top:12px;right:12px;padding:8px 14px;border:0;border-radius:0;background:#2b1d14;color:#fbeed2;font-weight:700;cursor:pointer}' +
      '#pscw ul{list-style:none;margin:0;padding:0}#pscw a{display:block;padding:8px 10px;margin:5px 0;background:#fff8e6;color:#2b1d14;font-weight:700;text-decoration:none;border:2px solid #2b1d14;border-radius:0}' +
      '#pscw a.y{background:#cfe3b4}#pscw .st{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}#pscw .st div{border:2px dashed #9a8466;padding:8px;font-size:13px}#pscw .st div.y{border:2px solid #2b1d14;background:#ffd86b;font-weight:700}' +
      '#pscw .days{display:flex;gap:4px;flex-wrap:wrap}#pscw .days i{width:22px;height:22px;background:#e0cfa8}#pscw .days i.y{background:#2b1d14}#pscw details{margin:5px 0}#pscw summary{cursor:pointer;font-weight:700}';
    D.head.appendChild(css);

    var sec = D.createElement('section'); sec.id = 'psc';
    var btn = D.createElement('button'); btn.type = 'button'; sec.appendChild(btn);
    var find = home.querySelector('.psfind');
    if (find) home.insertBefore(sec, find); else home.appendChild(sec);
    var win = D.createElement('div'); win.id = 'pscw'; win.hidden = true; D.body.appendChild(win);

    function unlocked(S) { return NOTES.filter(function (n) { return S.tried >= n[0]; }).length; }
    function label() {
      var S = note(), n = unlocked(S), t = tour(S), fresh = n > own.read;
      btn.innerHTML = 'Winifred’s cupboard' + (fresh ? ' · a new note is waiting' : '') +
        '<small>Note ' + n + ' of ' + NOTES.length + ' · this week’s tour ' + t.length + '/' + own.tour.g.length + ' · ' + streak() + '-day streak</small>';
    }
    function link(g, cls, extra) { return '<li><a class="' + (cls || '') + '" href="' + esc(g.url) + '">' + esc(g.name) + (extra || '') + '</a></li>'; }
    function draw() {
      var S = note(), n = unlocked(S), t = tour(S), nx = NOTES[n];
      var notes = NOTES.slice(0, n).map(function (x, i) { return '<details' + (i === n - 1 ? ' open' : '') + '><summary>' + esc(x[1]) + '</summary><p>' + esc(x[2]) + '</p></details>'; }).reverse().join('');
      var stamps = shelves.map(function (s) {
        var need = Math.min(3, s.g.length), got = s.g.filter(function (g) { return S.by[g.id].plays; }).length;
        return '<div class="' + (got >= need ? 'y' : '') + '">' + esc(s.n) + '<br>' + (got >= need ? 'Stamped ✓' : got + ' of ' + need + ' tried') + '</div>';
      }).join('');
      var cut = Date.now() - 3 * 864e5;
      var back = GA.filter(function (g) { var x = S.by[g.id]; return x.plays === 1 && x.last && x.last < cut; }).sort(function (a, b) { return S.by[a.id].last - S.by[b.id].last; }).slice(0, 3);
      var days = '';
      for (var i = 13; i >= 0; i--) days += '<i class="' + (own.days.indexOf(ago(i)) >= 0 ? 'y' : '') + '" title="' + ago(i) + '"></i>';
      win.innerHTML = '<div class="bx" role="dialog" aria-modal="true" aria-label="Winifred’s cupboard"><button type="button" class="x">Close</button><h2>Winifred’s cupboard</h2>' +
        '<h3>Notes found</h3>' + notes + '<p>' + (nx ? 'Try ' + (nx[0] - S.tried) + ' more different game' + (nx[0] - S.tried === 1 ? '' : 's') + ' to find the next note.' : 'You have found every note.') + '</p>' +
        '<h3>This week’s tour</h3><p>Five games, five shelves. ' + (own.tours ? 'Tours finished: ' + own.tours + '.' : 'Play all five before Monday.') + '</p><ul>' +
        own.tour.g.map(function (id) { var d = t.indexOf(id) >= 0; return link(byId[id], d ? 'y' : '', d ? ' ✓' : ''); }).join('') + '</ul>' +
        '<h3>Shelf stamps</h3><div class="st">' + stamps + '</div>' +
        '<h3>Unfinished business</h3>' + (back.length ? '<p>Played once, never again.</p><ul>' + back.map(function (g) { return link(g); }).join('') + '</ul>' : '<p>Nothing waiting. Games you try once and leave will turn up here.</p>') +
        '<h3>Last 14 days · ' + streak() + ' in a row</h3><div class="days">' + days + '</div></div>';
      win.querySelector('.x').onclick = close;
      win.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', close); });
      own.read = n; SV('ps.club', own);
    }
    function close() { win.hidden = true; label(); }
    btn.onclick = function () { draw(); win.hidden = false; win.scrollTop = 0; };
    win.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); e.stopPropagation(); });
    label();
    window.addEventListener('imphash', function () { win.hidden = true; setTimeout(label, 900); });
    setInterval(function () { if (btn.offsetParent) label(); else note(); }, 5000);
    return true;
  }
  var tries = 0;
  (function wait() { if (!start() && ++tries < 100) setTimeout(wait, 200); })();
})();
