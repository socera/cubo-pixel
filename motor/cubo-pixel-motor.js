/* ==== Cubo Pixel · motor de realidade aumentada (v2) ====
   Módulo da app Robô Pixel (São João da Madeira). Cria window.CuboPixel = { mount(el, opts), unmount() }.
   opts: { uid, name, escolaDe («do Espadanal»), base (pacotes), importThree, gallery: () => Promise<[{title,name,imgs,mine}]>,
           progresso: { load: () => Promise<obj>, save: obj => void }, onResult({th, an, p}), onMedalha(med), onUso(sec, sub),
           onExit(), pdf, camLink: () => endereço da página da câmara, semCamara (true dentro da app), projetor (modo do professor),
           vozAjuda: () => abre os passos para instalar a voz, fake (canvas de teste) }
   v2: um só elemento de cada vez (de pé, em cima do cubo, roda com o cubo), lista ao lado por grupos, missões e medalhas,
   leitura automática só com voz de Portugal (ou inglesa), dicas da câmara, pacotes guardados no aparelho, modo projetor.
   v3: jogos de responder com as faces, de pôr pela ordem e de inclinar o cubo (termómetro, labirinto, chuva), fotos com crédito,
   história contada, experiências, missão em casa e «o meu ciclo»; tudo conta para as missões e a medalha do pacote. */
/*   Reconhece os 6 marcadores do cubo impresso (ArUco 4x4, ids 0–5) com js-aruco2 (MIT) e desenha com three.js (MIT). */
(function () {
  if (window.CuboPixel && window.CuboPixel.ver === 'cubo3') return;
  var VER = 'cubo3';
  var DEF_BASE = 'https://socera.github.io/cubo-pixel';
  var CDN_THREE = 'https://cdn.jsdelivr.net/npm/three@0.170.0';
  var AR = window.__CPX_LIB.AR, POS = window.__CPX_LIB.POS;
  AR.DICTIONARIES.CUBO_PIXEL = { nBits: 16, tau: 3, codeList: [[181, 50], [15, 154], [51, 45], [153, 70], [84, 158], [121, 205]] };
  var CODES = ['1011010100110010', '0000111110011010', '0011001100101101', '1001100101000110', '0101010010011110', '0111100111001101'];
  var FACE_COL = ['#1f70d1', '#f2c218', '#2ea64a', '#d9332b', '#7a4f2e', '#8c5cd6'];
  var MK = 0.7; // marcador (4,2 cm) / lado do cubo (6 cm)
  var CACHE_NOME = 'cubo-pixel-v2';

  /* ---------- estilo ---------- */
  var css = '.cpx{--or:#e8792b;--bl:#17323f;color:#17323f;font-family:Nunito,system-ui,sans-serif}.cpx *{box-sizing:border-box}' +
    '.cpx .xctop{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px}' +
    '.cpx .xctop h2{margin:0;font:800 clamp(24px,4vw,34px)/1.05 "Baloo 2",Nunito,sans-serif}.cpx .xctop h2 b{color:var(--or)}' +
    '.cpx .xcb{font:800 16px "Baloo 2",Nunito,sans-serif;border:0;border-radius:12px;padding:8px 16px;min-height:46px;cursor:pointer;background:var(--or);color:#fff}' +
    '.cpx .xcb.xg{background:#2f5870}.cpx .xcb.xw{background:#fff;color:#17323f;border:2px solid #d5e2e6}.cpx .xcb:disabled{opacity:.5}.cpx .xcb.xon{border-color:#2fa66a;background:#eef9f2}' +
    '.cpx .xcgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,200px),1fr));gap:12px}' +
    '.cpx .xcc{background:#fff;border:2px solid #d5e2e6;border-radius:18px;padding:14px;cursor:pointer;text-align:left;font:inherit;color:inherit;border-left:8px solid var(--c,#e8792b);position:relative}' +
    '.cpx .xcc:hover,.cpx .xcc:focus-visible{border-color:var(--or);outline:none}.cpx .xcc .xci{font-size:34px}.cpx .xcc h3{margin:4px 0 0;font:800 21px "Baloo 2",sans-serif}.cpx .xcc p{margin:2px 0 0;color:#4b6674;font-size:14px}' +
    '.cpx .xcc .xmed{position:absolute;right:10px;top:10px;font-size:13px;font-weight:800;background:#fff7d6;color:#7a5a00;border-radius:10px;padding:2px 8px}' +
    '.cpx .xnote{color:#4b6674;font-size:14px;margin:8px 2px}.cpx .xmsg{padding:10px 14px;border-radius:12px;background:#eef4f5;margin:8px 0}.cpx .xmsg.xbad{background:#fde3df}' +
    '.cpx .xlay{display:grid;grid-template-columns:minmax(0,1fr) 250px;gap:10px;align-items:start}.cpx .xlay.xone{grid-template-columns:1fr}' +
    '@media(max-width:720px){.cpx .xlay{grid-template-columns:1fr}.cpx .xside .xsbody{max-height:240px}}' +
    '.cpx .xstage{position:relative;background:#0b1620;border-radius:16px;overflow:hidden;width:100%;touch-action:none;user-select:none;aspect-ratio:4/3}' +
    '.cpx .xstage video,.cpx .xstage canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.cpx .xstage.xmir video,.cpx .xstage.xmir canvas.xgl,.cpx .xstage.xmir canvas.xfk{transform:scaleX(-1)}' +
    '.cpx .xhint{position:absolute;left:50%;top:12px;transform:translateX(-50%);background:#17323fdd;color:#fff;border-radius:12px;padding:6px 14px;font-weight:800;font-size:15px;pointer-events:none;max-width:92%;text-align:center;z-index:2}' +
    '.cpx .xchip{position:absolute;right:10px;bottom:10px;border-radius:12px;padding:6px 12px;font-weight:800;color:#fff;pointer-events:none}' +
    '.cpx .xring{position:absolute;left:50%;top:50%;width:90px;height:90px;margin:-45px 0 0 -45px;border-radius:50%;pointer-events:none;background:conic-gradient(#ffd23f var(--p,0%),#ffffff33 0)}' +
    '.cpx .xnav{position:absolute;top:50%;margin-top:-26px;width:52px;height:52px;border-radius:50%;border:0;background:#ffffffdd;color:#17323f;font-size:22px;cursor:pointer;z-index:3;box-shadow:0 2px 8px #0004}.cpx .xprev{left:10px}.cpx .xnext{right:10px}' +
    '.cpx .xside{background:#fff;border:2px solid #d5e2e6;border-radius:16px;overflow:hidden}' +
    '.cpx .xtabs{display:flex;border-bottom:2px solid #d5e2e6}.cpx .xtabs button{flex:1;border:0;background:#f4f8fa;font:800 15px "Baloo 2",Nunito,sans-serif;padding:8px 6px;cursor:pointer;color:#4b6674;min-height:44px}.cpx .xtabs button.on{background:#fff;color:#17323f;box-shadow:inset 0 -3px 0 #e8792b}' +
    '.cpx .xsbody{padding:8px;max-height:min(70vh,560px);overflow:auto}' +
    '.cpx .xsbody h4{margin:8px 4px 4px;font:800 15px "Baloo 2",sans-serif;color:#e8792b}.cpx .xsbody h4:first-child{margin-top:2px}' +
    '.cpx .xit{display:flex;align-items:center;gap:8px;width:100%;text-align:left;border:2px solid transparent;background:#f4f8fa;border-radius:12px;padding:8px 10px;margin:3px 0;font:800 15px Nunito,sans-serif;color:#17323f;cursor:pointer;min-height:44px}' +
    '.cpx .xit small{display:block;font-weight:700;font-size:12px;color:#4b6674}.cpx .xit img{width:40px;height:40px;object-fit:cover;border-radius:8px;background:#fff;flex:none}' +
    '.cpx .xit.on{border-color:#e8792b;background:#fff3e8}.cpx .xit.xjogo{background:#eef9f2}.cpx .xit.xlock{opacity:.55;cursor:not-allowed}.cpx .xit .xv{margin-left:auto;color:#2fa66a;font-size:14px}' +
    '.cpx .xmis{background:#f4f8fa;border-radius:12px;padding:8px 10px;margin:4px 0;font-weight:800;font-size:14px}.cpx .xmis.ok{background:#eef9f2}.cpx .xmis small{display:block;color:#4b6674;font-weight:700}' +
    '.cpx .xmis .xpb{height:6px;background:#dde8ec;border-radius:4px;margin-top:4px;overflow:hidden}.cpx .xmis .xpb i{display:block;height:100%;background:#2fa66a}.cpx .xmis .xcb{min-height:36px;padding:4px 12px;font-size:14px;margin-top:6px}' +
    '.cpx .xmedbox{display:flex;align-items:center;gap:10px;background:#fff7d6;border-radius:12px;padding:8px 10px;margin-bottom:6px;font-weight:800;font-size:14px}.cpx .xmedbox svg{width:52px;height:64px;flex:none}.cpx .xmedbox.lock svg{filter:grayscale(1);opacity:.5}' +
    '.cpx .xcam{display:grid;grid-template-columns:auto 1fr;column-gap:14px;align-items:center;text-decoration:none;color:#fff;background:linear-gradient(135deg,#e8792b,#f2a03d);border-radius:18px;padding:12px 18px;margin:0 0 10px;box-shadow:0 5px 0 #b55a1b;animation:xpulse 1.8s ease-in-out infinite}' +
    '.cpx .xcam span{grid-row:1/3;font-size:34px}.cpx .xcam b{font:800 21px "Baloo 2",sans-serif}.cpx .xcam small{font-weight:700;opacity:.95}.cpx .xcam.xbig{padding:18px 22px}.cpx .xcam.xbig span{font-size:48px}.cpx .xcam.xbig b{font-size:26px}' +
    '@keyframes xpulse{0%,100%{transform:scale(1)}50%{transform:scale(1.025)}}@media(prefers-reduced-motion:reduce){.cpx .xcam{animation:none}}' +
    '.cpx .xbar{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.cpx .xinfo{background:#fff;border:2px solid #d5e2e6;border-radius:16px;padding:12px 14px;margin-top:8px}' +
    '.cpx .xinfo h3{margin:0 0 4px;font:800 22px "Baloo 2",sans-serif}.cpx .xinfo p{margin:0 0 6px}.cpx .xinfo .xsab{background:#fff7d6;border-radius:10px;padding:8px 10px;color:#5b4a00}' +
    '.cpx .xficha{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;margin-top:6px}.cpx .xficha div{background:#eef4f5;border-radius:10px;padding:6px 8px;font-size:14px}.cpx .xficha b{display:block;color:var(--or);font-size:12px;text-transform:uppercase}' +
    '.cpx .xmodal{position:absolute;inset:0;background:#0b1620cc;display:flex;align-items:center;justify-content:center;padding:14px;z-index:5}.cpx .xmodal>div{background:#fff;border-radius:18px;padding:16px;max-width:440px;width:100%;max-height:100%;overflow:auto}' +
    '.cpx .xmodal h3{margin:0 0 10px;font:800 21px "Baloo 2",sans-serif}.cpx .xmodal .xop{display:block;width:100%;margin:6px 0;text-align:left}.cpx .xmodal .xop.xok{background:#2fa66a}.cpx .xmodal .xop.xno{background:#e0533d}' +
    '.cpx .xmodal .xgrid2{display:grid;grid-template-columns:1fr 1fr;gap:6px}.cpx .xmodal .xgrid2 .xop{margin:0}.cpx .xmodal ol{padding-left:20px;margin:6px 0}' +
    '.cpx .xcele{text-align:center}.cpx .xcele svg{width:150px;height:184px;animation:xsobe .8s ease-out}.cpx .xcele h3{font-size:26px!important;color:#b55a1b}@keyframes xsobe{from{transform:scale(.3) rotate(-20deg);opacity:0}to{transform:none;opacity:1}}' +
    '.cpx .xfaces{display:flex;gap:6px;flex-wrap:wrap}.cpx .xfaces span{display:inline-flex;align-items:center;gap:4px;font-size:13px;background:#eef4f5;border-radius:8px;padding:3px 8px}.cpx .xfaces i{width:14px;height:14px;border-radius:4px;display:inline-block}' +
    '.cpx .xg2{position:absolute;inset:0;width:100%;height:100%;z-index:1}.cpx .xtb{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;align-items:center;margin:8px 0}.cpx .xtb .xcb{min-width:64px;font-size:22px;touch-action:none}.cpx .xtb small{flex-basis:100%;text-align:center;color:#4b6674;font-weight:700}' +
    '.cpx .xstars{font-size:34px;letter-spacing:4px;margin:4px 0}.cpx .xqimg{max-width:100%;max-height:150px;border-radius:10px;display:block;margin:4px 0}' +
    '.cpx .xfc{background:#fff;border:2px solid #d5e2e6;border-radius:16px;padding:12px 14px;margin:8px 0}.cpx .xfc h3{margin:0 0 4px;font:800 20px "Baloo 2",sans-serif}.cpx .xfc ul,.cpx .xfc ol{margin:4px 0 8px;padding-left:22px}.cpx .xfc li{margin:3px 0}.cpx .xfc .xwarn{background:#fde3df;border-radius:10px;padding:6px 10px;font-size:14px;font-weight:700}.cpx .xfc .xsab{background:#fff7d6;border-radius:10px;padding:8px 10px;color:#5b4a00}' +
    '.cpx .xchk{display:flex;align-items:center;gap:10px;background:#fff;border:2px solid #d5e2e6;border-radius:14px;padding:10px 12px;margin:6px 0;font-weight:700;cursor:pointer}.cpx .xchk input{width:26px;height:26px;accent-color:#2fa66a;flex:none}.cpx .xchk.ok{background:#dff5e6;border-color:#2fa66a;cursor:default}' +
    '.cpx .xmc{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px}.cpx .xmc label{background:#fff;border:2px solid #d5e2e6;border-left:8px solid var(--c);border-radius:12px;padding:8px;font-weight:800;font-size:14px;display:flex;flex-direction:column;gap:4px}.cpx .xmc select{font:700 14px Nunito,sans-serif;padding:4px;border-radius:8px}.cpx .xmc img{width:100%;height:80px;object-fit:contain;background:#f4f8fa;border-radius:8px}' +
    '.cpx .xlay.xgame{grid-template-columns:minmax(0,1fr) 320px}.cpx .xlay.xgame .xinfo{margin-top:0}@media(max-width:900px){.cpx .xlay.xgame{grid-template-columns:1fr}}.cpx:fullscreen .xcam,.cpx:-webkit-full-screen .xcam{display:none}' +
    '.cpx:fullscreen{background:#dfeef2;overflow:auto;padding:10px}.cpx:-webkit-full-screen{background:#dfeef2;overflow:auto;padding:10px}.cpx .xstage{margin-left:auto;margin-right:auto}' +
    '.cpx.xproj .xctop h2{font-size:clamp(30px,4vw,46px)}.cpx.xproj .xstage{aspect-ratio:auto;height:min(72vh,720px)}.cpx.xproj .xit{font-size:19px;min-height:52px}.cpx.xproj .xinfo{font-size:20px}.cpx.xproj .xinfo h3{font-size:30px}';
  function addCss() { if (document.getElementById('cpxCss2')) return; var s = document.createElement('style'); s.id = 'cpxCss2'; s.textContent = css; document.head.appendChild(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }

  /* ---------- estado ---------- */
  var ROOT = null, OPTS = {}, BASE = DEF_BASE, T = null, CUR = null, CAT = null, MAN = {}, SCORE = null, PROG = null, saveT = null;
  var muted = lsGet('cpx_mudo2', false), autoLer = lsGet('cpx_auto', true);

  /* ---------- ficheiros guardados no aparelho (Cache Storage): abrem sem internet depois da 1.ª vez ---------- */
  function cfetch(u) {
    if (!window.caches || OPTS.cache === false || String(u).indexOf(BASE) !== 0) return fetch(u);
    var json = /\.json(\?|$)/.test(String(u));
    return caches.open(CACHE_NOME).then(function (c) {
      if (json) return fetch(u, { cache: 'no-cache' }).then(function (r) { if (r.ok) { try { c.put(u, r.clone()); } catch (e) { } return r; } return c.match(u).then(function (h) { return h || r; }); },
        function (er) { return c.match(u).then(function (h) { if (h) return h; throw er; }); });
      return c.match(u).then(function (hit) {
        if (hit) return hit;
        return fetch(u).then(function (r) { if (r.ok) { try { c.put(u, r.clone()); } catch (e) { } } return r; });
      });
    }).catch(function () { return fetch(u); });
  }
  function getJSON(u) { return cfetch(u).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }); }
  function blobURL(u) { return cfetch(u).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); }).then(function (b) { return URL.createObjectURL(b); }); }

  /* ---------- three.js: um só ficheiro no GitHub Pages (com a jsDelivr como reserva) ---------- */
  function loadThree() {
    if (T) return Promise.resolve(T);
    var pick = function (m) { return { THREE: m.THREE, GLTFLoader: m.GLTFLoader, MeshoptDecoder: m.MeshoptDecoder }; };
    var cdn = function () {
      return Promise.all([import(CDN_THREE + '/+esm'), import(CDN_THREE + '/examples/jsm/loaders/GLTFLoader.js/+esm'), import(CDN_THREE + '/examples/jsm/libs/meshopt_decoder.module.js/+esm')])
        .then(function (m) { return { THREE: m[0], GLTFLoader: m[1].GLTFLoader, MeshoptDecoder: m[2].MeshoptDecoder }; });
    };
    var p = OPTS.importThree ? OPTS.importThree() : import(BASE + '/vendor/three-cubo.js').then(pick).catch(cdn);
    return p.then(function (x) { T = x; return T; });
  }

  /* ---------- progresso: missões, medalhas, o que já viu ---------- */
  function progNovo() { return { v: 2, m: {}, vis: {}, qz: {}, sab: {}, med: {}, j: {}, f: {}, mi: {} }; }
  function progOk(p) { var n = progNovo(); if (!p || typeof p !== 'object') return n; Object.keys(n).forEach(function (k) { if (!p[k] || typeof p[k] !== 'object') p[k] = n[k]; }); p.v = 2; return p; }
  function progUnir(a, b) { a = progOk(a); b = progOk(b); ['m', 'vis', 'qz', 'sab', 'j', 'f', 'mi'].forEach(function (k) { Object.keys(b[k]).forEach(function (pk) { a[k][pk] = a[k][pk] || {}; Object.keys(b[k][pk] || {}).forEach(function (x) { a[k][pk][x] = 1; }); }); }); Object.keys(b.med).forEach(function (x) { if (!a.med[x]) a.med[x] = b.med[x]; }); return a; }
  function progKey() { return 'cpx_prog_' + (OPTS.uid || 'anon'); }
  function progLoad() {
    PROG = progOk(lsGet(progKey(), null));
    if (OPTS.projetor || !OPTS.progresso || !OPTS.progresso.load) return Promise.resolve(PROG);
    return Promise.resolve(OPTS.progresso.load()).then(function (s) { if (s) PROG = progUnir(PROG, s); lsSet(progKey(), PROG); return PROG; }, function () { return PROG; });
  }
  function progSave() {
    if (OPTS.projetor || !PROG) return; lsSet(progKey(), PROG);
    clearTimeout(saveT); saveT = setTimeout(function () { if (OPTS.progresso && OPTS.progresso.save) try { OPTS.progresso.save(PROG); } catch (e) { } }, 1500);
  }
  function marca(tipo, pk, x) { if (!PROG || OPTS.projetor) return false; PROG[tipo][pk] = PROG[tipo][pk] || {}; if (PROG[tipo][pk][x]) return false; PROG[tipo][pk][x] = 1; progSave(); return true; }
  function conta(tipo, pk, lista) { var o = (PROG && PROG[tipo][pk]) || {}; return lista ? lista.filter(function (k) { return o[k]; }).length : Object.keys(o).length; }
  function misProg(m, ms) {
    var pk = m.id, feito = PROG && PROG.m[pk] && PROG.m[pk][ms.id];
    if (ms.t === 'ver') { var l = ms.itens || Object.keys(m.itens), n = ms.n || l.length; return { v: Math.min(n, conta('vis', pk, l)), n: n, ok: feito || conta('vis', pk, l) >= n }; }
    if (ms.t === 'quiz') return { v: Math.min(ms.n, conta('qz', pk)), n: ms.n, ok: feito || conta('qz', pk) >= ms.n };
    if (ms.t === 'sabias') return { v: Math.min(ms.n, conta('sab', pk)), n: ms.n, ok: feito || conta('sab', pk) >= ms.n };
    if (ms.t === 'jogos') return { v: Math.min(ms.n, conta('j', pk)), n: ms.n, ok: feito || conta('j', pk) >= ms.n };
    if (ms.t === 'fichas') return { v: Math.min(ms.n, conta('f', pk)), n: ms.n, ok: feito || conta('f', pk) >= ms.n };
    if (ms.t === 'casa') { var cj = conjDe(m, ms.conj), l = cj && cj.desafios ? cj.desafios.map(function (d) { return d.id; }) : null, nn = ms.n || (l ? l.length : 1), vv = conta('mi', pk, l); return { v: Math.min(nn, vv), n: nn, ok: feito || vv >= nn }; }
    return { v: feito ? 1 : 0, n: 1, ok: !!feito };
  }
  function conjDe(m, id) { return (m.conjuntos || []).filter(function (c) { return c.id === id; })[0]; }
  function relata(r) { if (OPTS.onResult && !OPTS.projetor) try { OPTS.onResult(r); } catch (e) { } }
  var actx0 = null; function bip(f, d) { if (muted) return; try { actx0 = actx0 || new (window.AudioContext || window.webkitAudioContext)(); var o = actx0.createOscillator(), g = actx0.createGain(), t = actx0.currentTime; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(actx0.destination); o.start(t); o.stop(t + d); } catch (e) { } }
  /* medalha ganha fora do palco (experiências, missão em casa) */
  function celebraFora(novas, med) {
    if (!med || !ROOT) return; var md = document.createElement('div'); md.className = 'xmodal'; md.style.position = 'fixed';
    md.innerHTML = '<div class="xcele">' + medalSVG(med) + '<h3>Nova medalha!</h3><p><b>«' + esc(med.nome) + '»</b></p><p>Cumpriste todas as missões do pacote ' + esc(med.pacote) + '.</p><button class="xcb" data-close>Fantástico!</button></div>';
    md.onclick = function (e) { if (e.target.closest('[data-close]')) md.remove(); }; ROOT.appendChild(md);
    [523, 659, 784, 1047, 1319].forEach(function (f, i) { setTimeout(function () { bip(f, .14); }, i * 110); });
    falar('Parabéns! Ganhaste a medalha ' + med.nome + '!', null);
  }
  function escolaDe() { return OPTS.escolaDe ? ' ' + OPTS.escolaDe : ''; }
  function medalhaDe(m) { return m.medalha ? { id: 'cubo-' + m.id, nome: m.medalha.nome + escolaDe(), icone: m.medalha.icone || '🏅', cor: m.medalha.cor || '#f2c218', pacote: m.titulo } : null; }
  function medalSVG(med, lock) {
    var c = med.cor || '#f2c218';
    return '<svg viewBox="0 0 100 124" aria-hidden="true"><path d="M30 0h16l10 34H40z" fill="#2f7fd1"/><path d="M70 0H54L44 34h16z" fill="#e0533d"/>' +
      '<circle cx="50" cy="76" r="40" fill="' + c + '" stroke="#17323f" stroke-width="4"/><circle cx="50" cy="76" r="31" fill="none" stroke="#ffffffaa" stroke-width="3" stroke-dasharray="4 4"/>' +
      '<text x="50" y="90" text-anchor="middle" font-size="36">' + esc(lock ? '🔒' : med.icone) + '</text></svg>';
  }
  /* verifica missões e medalha do pacote; devolve as missões acabadas agora */
  function verMissoes(m, cb) {
    if (!m.missoes || !PROG || OPTS.projetor) return;
    var novas = [];
    m.missoes.forEach(function (ms) { var p = misProg(m, ms); if (p.ok && !(PROG.m[m.id] && PROG.m[m.id][ms.id])) { marca('m', m.id, ms.id); novas.push(ms); } });
    var med = medalhaDe(m);
    if (med && !PROG.med[med.id] && m.missoes.every(function (ms) { return misProg(m, ms).ok; })) {
      PROG.med[med.id] = Date.now(); progSave();
      if (OPTS.onMedalha) try { OPTS.onMedalha({ id: med.id, nome: med.nome, icone: med.icone, pacote: med.pacote, t: PROG.med[med.id] }); } catch (e) { }
      if (cb) cb(novas, med); return;
    }
    if (cb) cb(novas, null);
  }

  /* ---------- voz: só Portugal (pt-PT); se não houver, inglês; as outras ficam bloqueadas ---------- */
  function escolheVoz() {
    if (!window.speechSynthesis) return null; var vs = speechSynthesis.getVoices() || [];
    return vs.filter(function (v) { return /^pt[-_]PT/i.test(v.lang); })[0] || vs.filter(function (v) { return /^en[-_]/i.test(v.lang); })[0] || null;
  }
  if (window.speechSynthesis) { try { speechSynthesis.getVoices(); speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', function () { }); } catch (e) { } }
  var avisouVoz = false;
  function falar(t, onde) {
    if (muted || !window.speechSynthesis || !t) return; var v = escolheVoz();
    if (!v) { if (!avisouVoz && onde) { avisouVoz = true; modalVoz(onde); } return; }
    try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(t); u.voice = v; u.lang = v.lang; u.rate = .95; speechSynthesis.speak(u); } catch (e) { }
  }
  function modalVoz(onde) {
    var md = document.createElement('div'); md.className = 'xmodal';
    md.innerHTML = '<div><h3>🔇 Falta a voz de Portugal</h3><p>Para ouvir as explicações, o aparelho precisa da voz <b>Português (Portugal)</b>. As outras vozes ficam desligadas.</p>' +
      (OPTS.vozAjuda ? '' : '<ol><li><b>Android:</b> Definições › Idiomas e introdução › Saída de texto para voz › Serviços de voz da Google › instalar «Português (Portugal)».</li><li><b>iPhone/iPad:</b> Definições › Acessibilidade › Conteúdo falado › Vozes › Português (Portugal).</li><li><b>Windows:</b> Definições › Hora e idioma › Voz › Adicionar vozes › Português (Portugal).</li></ol><p class="xnote">Depois, fecha e volta a abrir o navegador.</p>') +
      '<div class="xbar">' + (OPTS.vozAjuda ? '<button class="xcb" data-va>📋 Como instalar a voz</button>' : '') + '<button class="xcb xw" data-close>Fechar</button></div></div>';
    onde.appendChild(md);
    md.onclick = function (e) { if (e.target.closest('[data-va]')) { md.remove(); try { OPTS.vozAjuda(); } catch (er) { } } else if (e.target.closest('[data-close]') || e.target === md) md.remove(); };
  }

  /* ---------- desenho de uma face do cubo (igual ao PDF) ---------- */
  function faceCanvas(i, px) {
    px = px || 256; var c = document.createElement('canvas'); c.width = c.height = px; var g = c.getContext('2d'), u = px / 6;
    g.fillStyle = FACE_COL[i]; g.fillRect(0, 0, px, px);
    var q = (4.2 + .9) * u, o = (px - q) / 2; g.fillStyle = '#fff'; g.fillRect(o, o, q, q);
    var m = 4.2 * u, mo = (px - m) / 2, md = m / 6; g.fillStyle = '#000'; g.fillRect(mo, mo, m, m); g.fillStyle = '#fff';
    for (var y = 0; y < 4; y++) for (var x = 0; x < 4; x++) if (CODES[i][y * 4 + x] === '1') g.fillRect(mo + (x + 1) * md, mo + (y + 1) * md, md + .5, md + .5);
    g.fillStyle = '#fff'; g.font = '800 ' + Math.round(px * .1) + 'px sans-serif'; g.fillText(String(i + 1), px * .03, px * .1);
    return c;
  }
  var FACES = [
    { x: [1, 0, 0], y: [0, 1, 0], n: [0, 0, 1] }, { x: [0, 0, -1], y: [0, 1, 0], n: [1, 0, 0] },
    { x: [-1, 0, 0], y: [0, 1, 0], n: [0, 0, -1] }, { x: [0, 0, 1], y: [0, 1, 0], n: [-1, 0, 0] },
    { x: [1, 0, 0], y: [0, 0, -1], n: [0, 1, 0] }, { x: [1, 0, 0], y: [0, 0, 1], n: [0, -1, 0] }];
  var FINV = null;
  function faceMats(THREE) {
    if (FINV) return FINV;
    FINV = FACES.map(function (f) {
      var m = new THREE.Matrix4().makeBasis(new THREE.Vector3().fromArray(f.x), new THREE.Vector3().fromArray(f.y), new THREE.Vector3().fromArray(f.n));
      m.setPosition(f.n[0] * .5, f.n[1] * .5, f.n[2] * .5); return m.clone().invert();
    });
    return FINV;
  }

  /* ---------- menus ---------- */
  function fsOk() { try { return !!(document.fullscreenEnabled || document.webkitFullscreenEnabled); } catch (e) { return false; } }
  function fsBtn() { return fsOk() || OPTS.projetor ? '<button class="xcb xg" data-x="full" title="Ecrã inteiro">' + (OPTS.projetor ? '⛶ Ecrã inteiro' : '⛶') + '</button>' : ''; }
  function fsToggle() { try { var fe = document.fullscreenElement || document.webkitFullscreenElement; var r = fe ? (document.exitFullscreen || document.webkitExitFullscreen).call(document) : (ROOT.requestFullscreen || ROOT.webkitRequestFullscreen).call(ROOT); if (r && r.catch) r.catch(function () { }); } catch (er) { } }
  function top(title, back) {
    return '<div class="xctop"><button class="xcb xg" data-x="' + back + '">← ' + (back === 'exit' ? 'Voltar' : 'Pacotes') + '</button><h2>' + title + '</h2>' +
      '<span style="display:flex;gap:6px">' + fsBtn() + '<button class="xcb xg" data-x="mute">' + (muted ? '🔇 Som' : '🔊 Som') + '</button></span></div>';
  }
  function camCTA(big) {
    if (!OPTS.camLink || OPTS.projetor) return '';
    return big ? '<a class="xcam xbig" data-cam href="#" target="_blank" rel="noopener"><span>📷</span><b>Experimenta a realidade aumentada!</b><small>Abre a câmara, mostra o teu cubo e vê os planetas e os animais na tua mão.</small></a>'
      : '<a class="xcam" data-cam href="#" target="_blank" rel="noopener"><span>📷</span><b>Ver com a câmara</b><small>Realidade aumentada: mostra o teu cubo à câmara!</small></a>';
  }
  function ligaCam() { if (!OPTS.camLink || !ROOT) return; ROOT.querySelectorAll('[data-cam]').forEach(function (a) { var f = function () { try { a.href = OPTS.camLink(); } catch (e) { } }; f(); a.onclick = f; }); }
  var MODO_IC = { separar: '🎮', resposta: '🎯', ordem: '🔁', termometro: '🌡️', labirinto: '🌀', chuva: '🌧️', fichas: '🧪', missao: '🚿', meuciclo: '🎨' };
  var MODO_SUB = { separar: 'Usa as faces do cubo', resposta: 'Responde com as faces do cubo', ordem: 'Mostra as faces pela ordem', termometro: 'Inclina o cubo', labirinto: 'Inclina o cubo', chuva: 'Inclina o cubo', fichas: 'Para fazer na escola ou em casa', missao: 'Para fazer com a família', meuciclo: 'Os teus desenhos no cubo' };
  function jogoFeito(m, J) {
    if (!PROG) return false; var pk = m.id;
    if (J.modo === 'fichas') return conta('f', pk) >= (J.fichas || []).length;
    if (J.modo === 'missao') return conta('mi', pk, (J.desafios || []).map(function (d) { return d.id; })) >= (J.desafios || []).length;
    return !!(PROG.j[pk] && PROG.j[pk][J.id || J.modo]);
  }
  function uso(sub) { if (OPTS.onUso && !OPTS.projetor) try { OPTS.onUso('cubo', sub); } catch (e) { } }
  function menu() {
    stopAR(); ROOT.innerHTML = top('Cubo <b>Pixel</b>', 'exit') + '<p class="xmsg">A carregar os pacotes…</p>';
    Promise.all([CAT ? Promise.resolve(CAT) : getJSON(BASE + '/pacotes/catalogo.json').then(function (c) { CAT = c; return c; }), PROG ? Promise.resolve(PROG) : progLoad()]).then(function (r) {
      var c = r[0];
      var h = top('Cubo <b>Pixel</b>' + (OPTS.projetor ? ' · projetor' : ''), 'exit') + camCTA(true) + '<p class="xnote">Escolhe o que queres ver no teu cubo.' + (OPTS.projetor ? '' : ' Cumpre as missões de cada pacote e ganha medalhas!') + '</p><div class="xcgrid">';
      c.pacotes.forEach(function (p) {
        var ganhou = PROG && PROG.med['cubo-' + p.id];
        h += '<button class="xcc" style="--c:' + esc(p.cor) + '" data-p="' + esc(p.id) + '">' + (ganhou && !OPTS.projetor ? '<span class="xmed">🏅 Medalha</span>' : '') + '<span class="xci">' + esc(p.icone) + '</span><h3>' + esc(p.titulo) + '</h3><p>' + esc(p.descricao) + '</p></button>';
      });
      if (!OPTS.projetor) h += '<button class="xcc" style="--c:#8c5cd6" data-p="__galeria"><span class="xci">🎨</span><h3>Desenhos da turma</h3><p>Vê a galeria da turma e põe os teus desenhos no cubo.</p></button>';
      h += '</div><p class="xnote">' + (OPTS.pdf ? 'Ainda não tens cubo? <a href="' + esc(OPTS.pdf) + '" target="_blank" rel="noopener">Imprime o Cubo Pixel</a>.' : '') + (c.creditos !== false ? ' <a href="#" data-x="cred">Créditos dos modelos 3D</a>' : '') + '</p>';
      ROOT.innerHTML = h; ligaCam();
    }).catch(function () { ROOT.innerHTML = top('Cubo <b>Pixel</b>', 'exit') + '<p class="xmsg xbad">Não foi possível abrir o Cubo Pixel: a ligação à internet está fraca. Tenta daqui a pouco.</p>'; });
  }
  function creditos() {
    stopAR(); ROOT.innerHTML = top('Créditos', 'menu') + '<p class="xmsg">A carregar…</p>';
    var ids = (CAT && CAT.pacotes || []).map(function (p) { return p.id; });
    Promise.all(ids.map(function (id) { return loadMan(id).catch(function () { return null; }); })).then(function (ms) {
      var h = top('Créditos dos modelos 3D', 'menu') + '<p class="xnote">Modelos com licença CC0 (livre) ou CC-BY (indicar o autor). Textos escritos para o 3.º ano pela Bots & Kids.</p>';
      ms.forEach(function (m) { if (!m || !m.creditos) return; h += '<div class="xinfo"><h3>' + esc(m.icone) + ' ' + esc(m.titulo) + '</h3>' + (Array.isArray(m.creditos) ? m.creditos.map(function (c) { return '<p class="xnote" style="margin:2px 0">' + esc(c) + '</p>'; }).join('') : '<p class="xnote">' + esc(m.creditos) + '</p>') + '</div>'; });
      ROOT.innerHTML = h;
    });
  }
  function loadMan(id) { var cp = (CAT && CAT.pacotes || []).filter(function (p) { return p.id === id; })[0]; return MAN[id] ? Promise.resolve(MAN[id]) : getJSON(BASE + '/pacotes/' + id + '/' + ((cp && cp.manifesto) || 'manifest.json')).then(function (m) { m._dir = BASE + '/pacotes/' + id + '/'; m.id = m.id || id; MAN[id] = m; return m; }); }
  function pack(id, jogo) {
    stopAR();
    if (id === '__galeria') return galeria();
    ROOT.innerHTML = top('A abrir…', 'menu') + '<p class="xmsg">A carregar o pacote…</p>';
    Promise.all([loadMan(id), PROG ? Promise.resolve(PROG) : progLoad()]).then(function (r) {
      var m = r[0], vis = {};
      var grupos = m.conjuntos.filter(function (c) { return !MODO_IC[c.modo]; }).map(function (c) {
        return { titulo: (c.icone && m.conjuntos.length > 3 ? c.icone + ' ' : '') + c.titulo, itens: (c.faces || []).filter(function (k) { if (vis[k] || !m.itens[k]) return false; vis[k] = 1; return true; }) };
      }).filter(function (g) { return g.itens.length; });
      var jogos = m.conjuntos.filter(function (c) { return !!MODO_IC[c.modo]; });
      uso(m.titulo);
      if (jogo != null && jogos[jogo]) { var J = jogos[jogo]; if (J.modo === 'fichas') return fichas(m, J); if (J.modo === 'missao') return missaoCasa(m, J); if (J.modo === 'meuciclo') return meuCiclo(m, J); return startAR(m, J, { voltar: id }); }
      if (!grupos.length && jogos.length) return startAR(m, jogos[0], {});
      startAR(m, { titulo: m.titulo, faces: grupos[0].itens }, { grupos: grupos, jogos: jogos });
    }).catch(function () { ROOT.innerHTML = top('Pacote', 'menu') + '<p class="xmsg xbad">Não foi possível abrir este pacote agora. Verifica a ligação à internet.</p>'; });
  }
  function painelTopo(m, c) { return '<div class="xctop"><button class="xcb xg" data-x="pack" data-id="' + esc(m.id) + '">← ' + esc(m.titulo) + '</button><h2>' + esc((c.icone ? c.icone + ' ' : '') + c.titulo) + '</h2><span style="display:flex;gap:6px">' + fsBtn() + '<button class="xcb xg" data-x="mute">' + (muted ? '🔇 Som' : '🔊 Som') + '</button></span></div>'; }
  /* experiências: material, passos e uma pergunta no fim */
  function fichas(m, c) {
    stopAR(); var fd = (PROG && PROG.f[m.id]) || {};
    ROOT.innerHTML = painelTopo(m, c) + '<p class="xnote">' + esc(c.instrucao || '') + '</p>' + c.fichas.map(function (f, i) {
      return '<div class="xfc" data-f="' + i + '"><h3>' + esc(f.ic || '🧪') + ' ' + esc(f.titulo) + (fd[f.id] ? ' <small style="color:#2fa66a">✅ feita</small>' : '') + '</h3>' +
        (f.adulto ? '<p class="xwarn">⚠️ ' + esc(f.adulto) + '</p>' : '') + '<b>Precisas de:</b><ul>' + (f.material || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
        '<b>Como fazer:</b><ol>' + (f.passos || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>' +
        (f.q ? '<b>❓ ' + esc(f.q.p) + '</b><div class="xbar">' + f.q.o.map(function (o, k) { return '<button class="xcb xg" data-fo="' + k + '">' + esc(o) + '</button>'; }).join('') + '</div><p class="xsab" data-fr hidden></p>' : '') + '</div>';
    }).join('');
    ROOT.querySelectorAll('[data-fo]').forEach(function (b) {
      b.onclick = function () {
        var card = b.closest('[data-f]'), f = c.fichas[+card.dataset.f], k = +b.dataset.fo, ok = k === f.q.c, r = card.querySelector('[data-fr]');
        card.querySelectorAll('[data-fo]').forEach(function (x) { x.style.background = +x.dataset.fo === f.q.c ? '#2fa66a' : (x === b ? '#e0533d' : ''); });
        r.hidden = false; r.textContent = (ok ? '🎉 Certo! ' : '🔎 Quase! ') + (f.q.e || ''); ok ? (bip(660, .1), setTimeout(function () { bip(990, .12); }, 90)) : bip(160, .25);
        if (marca('f', m.id, f.id)) { relata({ th: 'Cubo Pixel · ' + m.titulo, an: 'Experiência: ' + f.titulo, p: ok ? 100 : 50 }); var h = card.querySelector('h3'); if (h && !h.querySelector('small')) h.insertAdjacentHTML('beforeend', ' <small style="color:#2fa66a">✅ feita</small>'); verMissoes(m, celebraFora); }
      };
    });
  }
  /* missão em casa: desafios para fazer com a família (o que se marca fica marcado) */
  function missaoCasa(m, c) {
    stopAR();
    var draw = function () {
      var md = (PROG && PROG.mi[m.id]) || {}, n = c.desafios.filter(function (d) { return md[d.id]; }).length;
      ROOT.innerHTML = painelTopo(m, c) + '<p class="xnote">' + esc(c.instrucao || '') + '</p>' +
        c.desafios.map(function (d, i) { var ok = !!md[d.id]; return '<label class="xchk' + (ok ? ' ok' : '') + '"><input type="checkbox" data-mi="' + i + '"' + (ok ? ' checked disabled' : '') + (OPTS.projetor ? ' disabled' : '') + '><span style="font-size:26px">' + esc(d.ic || '✅') + '</span><span>' + esc(d.t) + (d.d ? '<br><small class="xnote" style="margin:0">' + esc(d.d) + '</small>' : '') + '</span></label>'; }).join('') +
        '<p class="xmsg">' + (n >= c.desafios.length ? '🎉 Missão completa! Obrigado por ajudares a poupar água.' : 'Já fizeste ' + n + ' de ' + c.desafios.length + '. Marca só o que já fizeste: depois de marcado, fica marcado.') + '</p>';
      ROOT.querySelectorAll('[data-mi]').forEach(function (x) {
        x.onchange = function () {
          if (!x.checked) return; var d = c.desafios[+x.dataset.mi]; marca('mi', m.id, d.id); bip(660, .1);
          var mdd = PROG.mi[m.id] || {};
          if (c.desafios.every(function (q) { return mdd[q.id]; }) && marca('mi', m.id, '_ok')) relata({ th: 'Cubo Pixel · ' + m.titulo, an: 'Missão: ' + c.titulo, p: 100 });
          draw(); verMissoes(m, celebraFora);
        };
      });
    }; draw();
  }
  /* o meu ciclo: um desenho da galeria para cada fase, e depois vê-se no cubo */
  function meuCiclo(m, c) {
    stopAR(); ROOT.innerHTML = painelTopo(m, c) + '<p class="xmsg">A carregar os desenhos…</p>';
    (OPTS.gallery ? OPTS.gallery() : Promise.resolve([])).then(function (list) {
      list = (list || []).filter(function (x) { return x && x.imgs && x.imgs.length && x.mine !== false; }).slice(0, 40);
      var key = 'cpx_meu_' + (OPTS.uid || 'anon') + '_' + m.id, sel = lsGet(key, {}) || {}, fases = c.fases, msg = ROOT.querySelector('.xmsg');
      if (!msg) return;
      if (!list.length) { msg.textContent = 'Ainda não tens desenhos na galeria. Faz um desenho de cada fase na secção «Desenho» e envia-os para a galeria!'; return; }
      msg.outerHTML = '<p class="xnote">' + esc(c.instrucao || '') + '</p><div class="xmc">' + fases.map(function (f, k) {
        var it = m.itens[f] || {}, v = sel[f] != null ? sel[f] : -1;
        return '<label style="--c:' + FACE_COL[k] + '">' + esc(it.nome || f) + '<img data-im="' + k + '" alt="" ' + (v >= 0 && list[v] ? 'src="' + esc(list[v].imgs[0]) + '"' : '') + '><select data-sf="' + k + '"><option value="-1">— escolhe um desenho —</option>' +
          list.map(function (d, i) { return '<option value="' + i + '"' + (i === v ? ' selected' : '') + '>' + esc(d.title || 'Desenho ' + (i + 1)) + '</option>'; }).join('') + '</select></label>';
      }).join('') + '</div><div class="xbar"><button class="xcb" data-go>📦 Ver no meu cubo</button></div>';
      ROOT.querySelectorAll('[data-sf]').forEach(function (s) { s.onchange = function () { var k = +s.dataset.sf, v = +s.value, im = ROOT.querySelector('[data-im="' + k + '"]'); sel[fases[k]] = v; lsSet(key, sel); if (v >= 0) im.src = list[v].imgs[0]; else im.removeAttribute('src'); }; });
      ROOT.querySelector('[data-go]').onclick = function () {
        var mm = { id: m.id, titulo: m.titulo, icone: m.icone, cor: m.cor, _dir: m._dir, itens: {} }, faces = [];
        fases.forEach(function (f) { var v = sel[f], it = m.itens[f] || {}, nk = 'meu_' + f; faces.push(nk); mm.itens[nk] = v != null && v >= 0 && list[v] ? { nome: it.nome, tipo: 'desenho', imgs: list[v].imgs, legenda: it.legenda } : { nome: it.nome, modelo: it.modelo, tipo: it.tipo, legenda: it.legenda }; });
        if (marca('j', m.id, c.id)) verMissoes(m, celebraFora);
        startAR(mm, { titulo: c.titulo, faces: faces }, { voltar: m.id, semMarca: true });
      };
    }).catch(function () { var x = ROOT && ROOT.querySelector('.xmsg'); if (x) x.textContent = 'Não foi possível ler a galeria agora.'; });
  }
  function galeria() {
    ROOT.innerHTML = top('🎨 Desenhos da turma', 'menu') + '<p class="xmsg">A carregar os desenhos…</p>';
    uso('Desenhos da turma');
    var g = OPTS.gallery ? OPTS.gallery() : Promise.resolve([]);
    g.then(function (list) {
      list = (list || []).filter(function (x) { return x && x.imgs && x.imgs.length; });
      var meus = list.filter(function (x) { return x.mine; }), outros = list.filter(function (x) { return !x.mine; });
      if (!list.length) { ROOT.innerHTML = top('🎨 Desenhos da turma', 'menu') + '<p class="xmsg">Ainda não há desenhos na galeria da tua turma. Faz um desenho na secção «Desenho» e envia-o para a galeria!</p>'; return; }
      var m = { id: 'galeria', titulo: 'Desenhos da turma', icone: '🎨', cor: '#8c5cd6', _dir: '', itens: {} }, km = [], ko = [];
      meus.forEach(function (d, i) { var k = 'm' + i; km.push(k); m.itens[k] = { nome: d.title || 'Desenho', tipo: 'desenho', imgs: d.imgs, autor: d.name || '', legenda: 'Desenho de ' + (d.name || 'ti') + '.' }; });
      outros.forEach(function (d, i) { var k = 'o' + i; ko.push(k); m.itens[k] = { nome: d.title || 'Desenho', tipo: 'desenho', imgs: d.imgs, autor: d.name || '', lock: true }; });
      var grupos = []; grupos.push({ titulo: 'Os meus desenhos', itens: km, vazio: 'Ainda não tens desenhos na galeria. Faz um na secção «Desenho» e envia-o!' });
      if (ko.length) grupos.push({ titulo: 'Da turma (só para ver na lista)', itens: ko });
      startAR(m, { titulo: 'Galeria da turma', faces: km.length ? km : [] }, { grupos: grupos, galeria: true });
    }).catch(function () { ROOT.innerHTML = top('🎨 Desenhos da turma', 'menu') + '<p class="xmsg xbad">Não foi possível ler a galeria agora.</p>'; });
  }

  /* ---------- palco ---------- */
  function startAR(m, conj, o) {
    o = o || {}; var sep = conj.modo === 'separar', LG = !!o.grupos, GJ = !LG && !!MODO_IC[conj.modo]; conj.faces = conj.faces || [];
    var volta = sep || o.voltar ? '<button class="xcb xg" data-x="pack" data-id="' + esc(o.voltar || m.id) + '">← ' + esc(m.titulo) + '</button>' : '<button class="xcb xg" data-x="menu">← Pacotes</button>';
    ROOT.innerHTML = '<div class="xctop">' + volta + '<h2>' + esc(conj.titulo) + '</h2><span style="display:flex;gap:6px">' + fsBtn() + '<button class="xcb xg" data-x="mute">' + (muted ? '🔇 Som' : '🔊 Som') + '</button></span></div>' +
      camCTA(false) +
      '<div class="xlay' + (LG ? '' : GJ ? ' xgame' : ' xone') + '">' + (GJ ? '<div class="xcol">' : '') + '<div class="xstage"><p class="xhint">A preparar…</p>' + (LG && !o.galeria || LG && conj.faces.length > 1 ? '<button class="xnav xprev" data-n="-1" aria-label="Anterior">◀</button><button class="xnav xnext" data-n="1" aria-label="Seguinte">▶</button>' : '') + '</div>' + (GJ ? '</div><div class="xinfo" hidden></div>' : '') +
      (LG ? '<div class="xside"><div class="xtabs"><button class="on" data-tab="l">📋 Lista</button>' + (m.missoes && !OPTS.projetor ? '<button data-tab="m">🎯 Missões <span class="xmc"></span></button>' : '') + '</div><div class="xsbody"></div></div>' : '') + '</div>' +
      '<div class="xbar xmain"' + (GJ && OPTS.semCamara ? ' hidden' : '') + '><button class="xcb xw" data-v="cam"' + (OPTS.semCamara ? ' hidden' : '') + '>📷 Mudar câmara</button><button class="xcb xw" data-v="nocam"' + (OPTS.semCamara ? ' hidden' : '') + '>🖐️ Sem câmara</button>' + (m._dir && !GJ ? '<button class="xcb xw" data-v="prep">⬇️ Guardar o pacote no aparelho</button>' : '') + '</div>' +
      (GJ ? '' : '<div class="xinfo" hidden></div>') + (LG && m.imprimir && m._dir ? '<p class="xnote">🖨️ <a href="' + esc(m._dir + m.imprimir) + '" target="_blank" rel="noopener">' + esc(m.imprimir_txt || 'Imprimir o cubo deste pacote') + '</a></p>' : '');
    ligaCam(); if (GJ) try { ROOT.scrollIntoView({ block: 'start' }); } catch (e) { }
    var stage = ROOT.querySelector('.xstage'), hint = ROOT.querySelector('.xhint'), info = ROOT.querySelector('.xinfo');
    if (!conj.faces.length && !conj.modo) { hint.textContent = 'Escolhe um desenho teu na lista'; }
    loadThree().then(function (L) { if (!ROOT || !stage.isConnected) return; CUR = arSession(L, m, conj, stage, hint, info, o); })
      .catch(function () { hint.textContent = 'Sem ligação: não foi possível carregar o 3D.'; });
  }
  function stopAR() { if (CUR) { try { CUR.stop(); } catch (e) { } CUR = null; } reportScore(); }
  function reportScore() {
    if (SCORE && SCORE.n && OPTS.onResult && !OPTS.projetor) { try { OPTS.onResult({ th: 'Cubo Pixel · ' + SCORE.pack, an: SCORE.conj, p: Math.round(SCORE.ok / SCORE.n * 100) }); } catch (e) { } }
    SCORE = null;
  }

  function arSession(L, m, conj, stage, hint, info, opt) {
    var THREE = L.THREE, alive = true, Lst = [];
    function on(t, ev, fn, o) { t.addEventListener(ev, fn, o); Lst.push([t, ev, fn, o]); }
    SCORE = { pack: m.titulo, conj: conj.titulo, ok: 0, n: 0 };
    var sep = conj.modo === 'separar', LG = !!opt.grupos;
    var GM = conj.modo || 'sequencia', resp = GM === 'resposta', ordm = GM === 'ordem', tilt = ['termometro', 'labirinto', 'chuva'].indexOf(GM) >= 0, game = sep || resp || ordm || tilt, mov = false;
    function falarJ(t) { falar(t, stage); }
    var DW = 320, DH = 240, F = DW * 0.9;
    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.domElement.className = 'xgl'; stage.appendChild(renderer.domElement);
    var scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(2 * Math.atan(DH / 2 / F) * 180 / Math.PI, DW / DH, .05, 200);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x667788, 2.2)); var dl = new THREE.DirectionalLight(0xffffff, 2); dl.position.set(2, 4, 3); scene.add(dl);
    var float = new THREE.Group(); scene.add(float);   // por cima do cubo, sempre de pé; roda com o cubo (só à volta do eixo vertical)
    var virtCube = null, faceNow = -1, faceCand = -1, faceCnt = 0, lostT = 0, semVerT = 0, dicaT = 0, dicaI = 0;
    var loader = new L.GLTFLoader(); loader.setMeshoptDecoder(L.MeshoptDecoder);
    var cache = {}, mixers = [], urls = [];
    var det = new AR.Detector({ dictionaryName: 'CUBO_PIXEL', maxHammingDistance: 3 }), posit = new POS.Posit(MK, F);
    var dc = document.createElement('canvas'); dc.width = DW; dc.height = DH; var dg = dc.getContext('2d', { willReadFrequently: true });
    var HW = 480, HH = 360, hc = document.createElement('canvas'); hc.width = HW; hc.height = HH; var hg = hc.getContext('2d', { willReadFrequently: true });
    var src = null, video = null, stream = null, facing = 'environment', noCam = false;
    var sm = { p: new THREE.Vector3(), q: new THREE.Quaternion(), ok: false }, eu = new THREE.Euler();

    function fit() {
      if (OPTS.projetor || !ROOT) return; var used = 26;
      Array.prototype.forEach.call(ROOT.children, function (el) { if (el.classList.contains('xlay') || el.hidden || !el.offsetParent || el.classList.contains('xinfo')) return; used += Math.min(el.offsetHeight, 400) + 8; });
      var lay = stage.closest('.xlay'); if (lay && lay.classList.contains('xgame') && !info.hidden && info.offsetTop > stage.offsetTop + 20) used += Math.min(info.offsetHeight, 230) + 10;
      var tb = ROOT.querySelector('.xtb'); if (tb) used += tb.offsetHeight + 8;
      var availH = Math.max(220, window.innerHeight - used), maxW = Math.round(availH * 4 / 3);
      stage.style.maxWidth = maxW + 'px';
    }
    function resize() { fit(); var r = stage.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); cam.aspect = DW / DH; cam.updateProjectionMatrix(); }
    var fitRaf = 0; function refit() { if (fitRaf) return; fitRaf = requestAnimationFrame(function () { fitRaf = 0; if (alive) resize(); }); }
    resize(); on(window, 'resize', refit); on(document, 'fullscreenchange', function () { setTimeout(refit, 60); }); on(document, 'webkitfullscreenchange', function () { setTimeout(refit, 60); });
    var mo = window.MutationObserver ? new MutationObserver(refit) : null; if (mo) mo.observe(info, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });

    function norm(o, size) {
      var b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), k = size / Math.max(s.x, s.y, s.z || 1e-6);
      var g = new THREE.Group(); o.position.sub(c); o.position.y += s.y / 2; g.add(o); g.scale.setScalar(k);
      var w = new THREE.Group(); w.add(g); w.userData.h = s.y * k; return w;
    }
    function pixelBot() {
      var M = function (c) { return new THREE.MeshStandardMaterial({ color: c, flatShading: true }); }, g = new THREE.Group();
      var add = function (geo, mat, x, y, z) { var o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); g.add(o); return o; };
      add(new THREE.BoxGeometry(.9, .7, .6), M('#e8792b'), 0, .75, 0); add(new THREE.BoxGeometry(.55, .3, .05), M('#17323f'), .05, .8, .31);
      add(new THREE.BoxGeometry(.1, .12, .02), M('#7fe0ff'), -.05, .8, .34); add(new THREE.BoxGeometry(.1, .12, .02), M('#7fe0ff'), .15, .8, .34);
      add(new THREE.CylinderGeometry(.03, .03, .2), M('#17323f'), 0, 1.2, 0); add(new THREE.SphereGeometry(.07), M('#ffd23f'), 0, 1.32, 0);
      add(new THREE.BoxGeometry(.8, .3, .5), M('#f39a52'), 0, .3, 0);
      [-.3, .3].forEach(function (x) { var w = add(new THREE.CylinderGeometry(.18, .18, .12, 16), M('#25313a'), x, .15, .28); w.rotation.x = Math.PI / 2; });
      return g;
    }
    function tex(u) { return blobURL(u).then(function (b) { urls.push(b); return new Promise(function (res, rej) { new THREE.TextureLoader().load(b, function (t) { t.colorSpace = THREE.SRGBColorSpace; res(t); }, undefined, rej); }); }); }
    function build(key) {
      if (cache[key]) return cache[key];
      var it = m.itens[key] || {}, P;
      if (it.tipo === 'esfera') {
        P = tex(m._dir + it.textura).then(function (tx) {
          var g = new THREE.Group(), mat = it.brilho ? new THREE.MeshBasicMaterial({ map: tx }) : new THREE.MeshStandardMaterial({ map: tx, roughness: .9 });
          var sph = new THREE.Mesh(new THREE.SphereGeometry(.5, 40, 28), mat); sph.position.y = .5; g.add(sph); g.userData.spin = sph;
          if (it.inclinacao) sph.rotation.z = it.inclinacao * Math.PI / 180;
          if (it.aneis) tex(m._dir + it.aneis).then(function (rt) {
            var geo = new THREE.RingGeometry(.62, 1.05, 64, 1), pos = geo.attributes.position, uv = geo.attributes.uv, v = new THREE.Vector3();
            for (var i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); uv.setXY(i, (v.length() - .62) / .43, .5); }
            var ring = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: rt, transparent: true, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2 + .45; ring.position.y = .5; g.add(ring);
          }).catch(function () { });
          return norm(g, it.aneis ? 1.3 : 1.05);
        }).catch(function () { return norm(pixelBot(), 1); });
      } else if (it.tipo === 'desenho' || it.tipo === 'foto') {
        P = (it.foto ? blobURL(m._dir + it.foto).then(function (b) { urls.push(b); return [b]; }) : Promise.resolve(it.imgs)).then(function (srcs) { return new Promise(function (res) {
          var img = new Image(); img.onload = function () {
            var tx = new THREE.Texture(img); tx.needsUpdate = true; tx.colorSpace = THREE.SRGBColorSpace; var a = img.width / img.height || 1, w = a >= 1 ? 1 : a, h = a >= 1 ? 1 / a : 1;
            var g = new THREE.Group(), frame = new THREE.Mesh(new THREE.BoxGeometry(w + .08, h + .08, .05), new THREE.MeshStandardMaterial({ color: '#ffffff' }));
            var pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tx })); pic.position.z = .026;
            var back = pic.clone(); back.rotation.y = Math.PI; back.position.z = -.026; frame.add(pic, back); frame.position.y = (h + .08) / 2; g.add(frame);
            if (srcs.length > 1) { var k = 0, ims = srcs.map(function (s) { var x = new Image(); x.src = s; return x; }); g.userData.anim = setInterval(function () { k = (k + 1) % ims.length; if (ims[k].complete) { tx.image = ims[k]; tx.needsUpdate = true; } }, 350); }
            res(norm(g, 1.2));
          }; img.onerror = function () { res(norm(pixelBot(), 1)); }; img.src = srcs[0];
        }); }).catch(function () { return norm(pixelBot(), 1); });
      } else if (it.modelo) {
        P = blobURL(m._dir + it.modelo).then(function (b) { urls.push(b); return loader.loadAsync(b); }).then(function (gl) {
          var g = norm(gl.scene, it.tipo === 'cena' ? 1.5 : 1.15);
          if (gl.animations && gl.animations.length) {
            var mx = new THREE.AnimationMixer(gl.scene), clip = it.animacao ? gl.animations.filter(function (a) { return a.name === it.animacao; })[0] : null;
            [/^(.*\|)?idle$/i, /^(.*\|)?(swim|fly|ciclo)$/i, /idle/i, /^(.*\|)?walk$/i].forEach(function (re) { if (!clip) clip = gl.animations.filter(function (a) { return re.test(a.name); })[0]; });
            (clip ? [clip] : gl.animations).forEach(function (a) { mx.clipAction(a).play(); }); g.userData.mixer = mx;
          }
          return g;
        }).catch(function () { return norm(pixelBot(), 1); });
      } else P = Promise.resolve(norm(pixelBot(), 1));
      cache[key] = P; return P;
    }
    var shown = null, shownKey = null, wantKey = null, pop = 1;
    function show(key) {
      if (!key || key === wantKey) return; wantKey = key;
      if (!OPTS.projetor && m.id !== 'galeria' && !game && !opt.semMarca) { if (marca('vis', m.id, key)) { verMissoes(m, celebrar); refreshMis(); } }
      build(key).then(function (o) {
        if (!alive || wantKey !== key) return;
        if (shown) { shown.parent && shown.parent.remove(shown); var i = mixers.indexOf(shown.userData.mixer); if (i >= 0) mixers.splice(i, 1); }
        shown = o; shownKey = key; float.add(o); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0);
        if (o.userData.mixer) mixers.push(o.userData.mixer);
        pop = 0; showInfo(key); marcaLista(); semVerT = 0;
        if (autoLer && !game) { var it = m.itens[key] || {}; if (it.legenda) falar(it.nome + '. ' + it.legenda, stage); }
      });
    }

    /* --- lista ao lado (por grupos) e missões --- */
    var side = ROOT.querySelector('.xside'), sbody = side && side.querySelector('.xsbody'), tab = 'l', ord = [];
    function listaHTML() {
      var h = ''; ord = [];
      opt.grupos.forEach(function (G, gi) {
        h += '<h4>' + esc(G.titulo) + '</h4>';
        if (!G.itens.length && G.vazio) h += '<p class="xnote">' + esc(G.vazio) + '</p>';
        G.itens.forEach(function (k) {
          var it = m.itens[k] || {}; if (!it.lock) ord.push([k, gi]);
          var visto = PROG && PROG.vis[m.id] && PROG.vis[m.id][k];
          h += '<button class="xit' + (it.lock ? ' xlock' : '') + '" data-k="' + esc(k) + '"' + (it.lock ? ' aria-disabled="true"' : '') + '>' + (it.imgs && it.imgs[0] ? '<img alt="" src="' + esc(it.imgs[0]) + '">' : '') +
            '<span>' + esc(it.nome || k) + (it.autor ? '<small>' + esc(it.autor) + '</small>' : it.categoria ? '<small>' + esc(it.categoria) + '</small>' : (it.ficha && it.ficha.classe) ? '<small>' + esc(it.ficha.classe) + '</small>' : '') + '</span>' +
            (it.lock ? '<span class="xv">🔒</span>' : visto && m.id !== 'galeria' ? '<span class="xv">✔</span>' : '') + '</button>';
        });
      });
      var ls = null;
      (opt.jogos || []).forEach(function (J, ji) {
        var md = J.modo || 'separar', s = J.secao || 'Jogo'; if (s !== ls) { h += '<h4>' + esc(s) + '</h4>'; ls = s; }
        h += '<button class="xit xjogo" data-j="' + ji + '"><span>' + (J.icone || MODO_IC[md] || '🎮') + ' ' + esc(J.titulo) + '<small>' + esc(MODO_SUB[md] || 'Usa as faces do cubo') + '</small></span>' + (jogoFeito(m, J) ? '<span class="xv">✔</span>' : '') + '</button>';
      });
      return h;
    }
    function misHTML() {
      var med = medalhaDe(m), tem = med && PROG && PROG.med[med.id], h = '';
      if (med) h += '<div class="xmedbox' + (tem ? '' : ' lock') + '">' + medalSVG(med, !tem) + '<span>' + (tem ? 'Ganhaste a medalha<br>«' + esc(med.nome) + '»!' : 'Cumpre todas as missões e ganha a medalha<br>«' + esc(med.nome) + '»') + '</span></div>';
      m.missoes.forEach(function (ms, i) {
        var p = misProg(m, ms), acao = '';
        if (!p.ok && ms.t === 'achar') acao = '<button class="xcb" data-ms="' + i + '">Responder</button>';
        if (!p.ok && ms.t === 'ordem') acao = '<button class="xcb" data-ms="' + i + '">Ordenar</button>';
        if (!p.ok && ms.t === 'jogo') acao = '<button class="xcb" data-ms="' + i + '">Jogar</button>';
        if (!p.ok && ms.conj) acao = '<button class="xcb" data-mc="' + esc(ms.conj) + '">Abrir</button>';
        h += '<div class="xmis' + (p.ok ? ' ok' : '') + '">' + (p.ok ? '✅ ' : '🎯 ') + esc(ms.texto) + (p.n > 1 ? '<small>' + p.v + ' de ' + p.n + '</small><div class="xpb"><i style="width:' + Math.round(100 * p.v / p.n) + '%"></i></div>' : '') + acao + '</div>';
      });
      return h;
    }
    function refreshMis() {
      if (!side) return; var mc = side.querySelector('.xmc');
      if (mc && m.missoes) mc.textContent = m.missoes.filter(function (ms) { return misProg(m, ms).ok; }).length + '/' + m.missoes.length;
      if (tab === 'm') sbody.innerHTML = misHTML(); else if (tab === 'l') { var st = sbody.scrollTop; sbody.innerHTML = listaHTML(); sbody.scrollTop = st; marcaLista(true); }
    }
    function marcaLista(semScroll) {
      if (!sbody || tab !== 'l') return; sbody.querySelectorAll('[data-k]').forEach(function (b) { b.classList.toggle('on', b.dataset.k === shownKey); });
      var o = sbody.querySelector('.on'); if (o && !semScroll && o.scrollIntoView) try { o.scrollIntoView({ block: 'nearest' }); } catch (e) { }
    }
    function vai(k) { show(k); }
    if (side) {
      sbody.innerHTML = listaHTML(); refreshMis();
      on(side, 'click', function (e) {
        var t = e.target.closest('[data-tab]'); if (t) { tab = t.dataset.tab; side.querySelectorAll('[data-tab]').forEach(function (b) { b.classList.toggle('on', b === t); }); sbody.innerHTML = tab === 'l' ? listaHTML() : misHTML(); marcaLista(); return; }
        var b = e.target.closest('[data-k],[data-j],[data-ms],[data-mc]'); if (!b) return;
        if (b.dataset.j != null) return pack(m.id, +b.dataset.j);
        if (b.dataset.mc != null) { var jj = -1; (opt.jogos || []).forEach(function (J, i) { if (J.id === b.dataset.mc) jj = i; }); if (jj >= 0) pack(m.id, jj); return; }
        if (b.dataset.ms != null) return missao(m.missoes[+b.dataset.ms]);
        var it = m.itens[b.dataset.k] || {};
        if (it.lock) { hint.style.display = ''; hint.textContent = '🔒 Só os teus desenhos podem ir para o cubo'; return; }
        vai(b.dataset.k);
      });
      ROOT.querySelectorAll('.xnav').forEach(function (bt) {
        on(bt, 'click', function (e) {
          e.stopPropagation(); var p = -1; ord.forEach(function (x, i) { if (x[0] === shownKey) p = i; }); if (p < 0) { if (ord[0]) vai(ord[0][0]); return; }
          var gi = ord[p][1], mesmo = ord.filter(function (x) { return x[1] === gi; }).map(function (x) { return x[0]; }), q = mesmo.indexOf(shownKey), n = mesmo.length;
          vai(mesmo[(q + (+bt.dataset.n) + n) % n]);
        });
      });
    }

    /* --- missões com resposta (achar / ordenar / jogo) --- */
    function missao(ms) {
      if (ms.t === 'jogo') { var ji = (opt.jogos || []).length ? 0 : -1; if (ji >= 0) pack(m.id, ji); return; }
      var md = document.createElement('div'); md.className = 'xmodal';
      if (ms.t === 'achar') {
        var lista = ms.opcoes || [].concat.apply([], opt.grupos.map(function (g) { return g.itens; }));
        md.innerHTML = '<div><h3>🎯 ' + esc(ms.pergunta || ms.texto) + '</h3><div class="xgrid2">' + lista.map(function (k) { return '<button class="xcb xg xop" data-o="' + esc(k) + '">' + esc((m.itens[k] || {}).nome || k) + '</button>'; }).join('') + '</div><p class="xnote" data-r></p><button class="xcb xw" data-close>Fechar</button></div>';
        md.onclick = function (e) {
          if (e.target.closest('[data-close]')) { md.remove(); return; } var b = e.target.closest('[data-o]'); if (!b) return;
          var ok = ms.certo.indexOf(b.dataset.o) >= 0; b.classList.add(ok ? 'xok' : 'xno');
          md.querySelector('[data-r]').textContent = ok ? '🎉 Muito bem! Missão cumprida.' : 'Ainda não. Tenta outra vez!';
          if (ok) { beep(660, .1); setTimeout(function () { beep(990, .12); }, 90); marca('m', m.id, ms.id); verMissoes(m, celebrar); refreshMis(); setTimeout(function () { md.remove(); vai(b.dataset.o); }, 1200); } else beep(160, .25);
        };
      } else if (ms.t === 'ordem') {
        var cert = ms.ordem.slice(), mist = cert.slice().sort(function () { return Math.random() - .5; }), passo = 0;
        md.innerHTML = '<div><h3>🎯 ' + esc(ms.texto) + '</h3><p class="xnote">Toca nas etapas pela ordem certa.</p><div class="xgrid2">' + mist.map(function (k) { return '<button class="xcb xg xop" data-o="' + esc(k) + '">' + esc(((m.itens[k] || {}).nome || k).replace(/^\d+\s*·\s*/, '')) + '</button>'; }).join('') + '</div><p class="xnote" data-r></p><button class="xcb xw" data-close>Fechar</button></div>';
        md.onclick = function (e) {
          if (e.target.closest('[data-close]')) { md.remove(); return; } var b = e.target.closest('[data-o]'); if (!b || b.disabled) return;
          if (b.dataset.o === cert[passo]) { passo++; b.disabled = true; b.classList.add('xok'); b.textContent = passo + '. ' + b.textContent; beep(500 + passo * 80, .08);
            if (passo === cert.length) { md.querySelector('[data-r]').textContent = '🎉 Perfeito! Missão cumprida.'; marca('m', m.id, ms.id); verMissoes(m, celebrar); refreshMis(); setTimeout(function () { md.remove(); }, 1400); } }
          else { beep(160, .25); md.querySelector('[data-r]').textContent = 'Ups! Recomeça do início.'; passo = 0; md.querySelectorAll('[data-o]').forEach(function (x) { x.disabled = false; x.classList.remove('xok'); x.textContent = x.textContent.replace(/^\d+\.\s*/, ''); }); }
        };
      }
      stage.appendChild(md);
    }
    function celebrar(novas, med) {
      if (!alive) return;
      if (med) {
        var md = document.createElement('div'); md.className = 'xmodal';
        md.innerHTML = '<div class="xcele">' + medalSVG(med) + '<h3>Nova medalha!</h3><p><b>«' + esc(med.nome) + '»</b></p><p>Cumpriste todas as missões do pacote ' + esc(med.pacote) + '.</p><button class="xcb" data-close>Fantástico!</button></div>';
        md.onclick = function (e) { if (e.target.closest('[data-close]')) md.remove(); }; stage.appendChild(md);
        [523, 659, 784, 1047, 1319].forEach(function (f, i) { setTimeout(function () { beep(f, .14); }, i * 110); });
        falar('Parabéns! Ganhaste a medalha ' + med.nome + '!', null);
      } else if (novas && novas.length) { hint.style.display = ''; hint.textContent = '🎯 Missão cumprida: ' + novas[0].texto; setTimeout(function () { if (alive && hint.textContent.indexOf('🎯') === 0) hint.style.display = 'none'; }, 3500); }
    }

    /* --- painel de informação --- */
    function showInfo(key) {
      if (game) return;
      var it = m.itens[key] || {}; info.hidden = false;
      var f = it.ficha ? '<div class="xficha">' + [['classe', 'Classe'], ['revestimento', 'Revestimento'], ['alimentacao', 'Alimentação'], ['locomocao', 'Locomoção'], ['reproducao', 'Reprodução'], ['habitat', 'Onde vive']]
        .filter(function (x) { return it.ficha[x[0]]; }).map(function (x) { return '<div><b>' + x[1] + '</b>' + esc(it.ficha[x[0]]) + '</div>'; }).join('') + '</div>' : '';
      info.innerHTML = '<h3>' + esc(it.nome) + '</h3>' + (it.categoria ? '<p class="xnote" style="margin:0 0 4px">' + esc(it.categoria) + '</p>' : '') + '<p>' + esc(it.legenda || '') + '</p>' + (it.credito ? '<p class="xnote" style="font-size:12px;margin:0 0 6px">📷 ' + esc(it.credito) + '</p>' : '') +
        (it.nao ? '<p class="xnote">⚠️ ' + esc(it.nao) + '</p>' : '') + f +
        '<div class="xbar">' + (it.legenda ? '<button class="xcb xw" data-i="ouvir">🔊 Ouvir</button><button class="xcb xw' + (autoLer ? ' xon' : '') + '" data-i="auto">' + (autoLer ? '🗣️ Ler sozinho: sim' : '🗣️ Ler sozinho: não') + '</button>' : '') + (it.historia ? '<button class="xcb xw" data-i="hist">📖 A Gota Pixel conta</button>' : '') + (it.sabias ? '<button class="xcb xw" data-i="sab">💡 Sabias que…?</button>' : '') + (it.quiz && !OPTS.projetor ? '<button class="xcb" data-i="quiz">❓ Desafio</button>' : it.quiz ? '<button class="xcb" data-i="quiz">❓ Pergunta à turma</button>' : '') + '</div><p class="xsab" hidden></p>';
    }
    var actx = null; function beep(f, d) { if (muted) return; try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); var o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + d); } catch (e) { } }
    function quiz(key) {
      var it = m.itens[key], q = it.quiz, md = document.createElement('div'); md.className = 'xmodal';
      md.innerHTML = '<div><h3>❓ ' + esc(q.p) + '</h3>' + q.o.map(function (o, i) { return '<button class="xcb xg xop" data-o="' + i + '">' + esc(o) + '</button>'; }).join('') + '<p class="xnote" data-r></p><button class="xcb xw" data-close>Fechar</button></div>';
      stage.appendChild(md); var done = false;
      md.onclick = function (e) {
        var b = e.target.closest('[data-o]'); if (e.target.closest('[data-close]')) { md.remove(); return; } if (!b || done) return; done = true;
        var ok = +b.dataset.o === q.c; b.classList.add(ok ? 'xok' : 'xno'); if (!ok) md.querySelector('[data-o="' + q.c + '"]').classList.add('xok');
        md.querySelector('[data-r]').textContent = ok ? '🎉 Muito bem!' : 'Quase! A resposta certa está a verde.'; SCORE.n++; if (ok) SCORE.ok++; ok ? (beep(660, .1), setTimeout(function () { beep(990, .12); }, 90)) : beep(160, .25);
        if (ok && marca('qz', m.id, key)) { verMissoes(m, function (n, med) { setTimeout(function () { md.remove(); celebrar(n, med); }, med ? 900 : 0); }); refreshMis(); }
      };
    }
    on(info, 'click', function (e) {
      var b = e.target.closest('[data-i]'); if (!b) return; var it = m.itens[shownKey] || {};
      if (b.dataset.i === 'ouvir') falar(it.nome + '. ' + it.legenda, stage);
      if (b.dataset.i === 'auto') { autoLer = !autoLer; lsSet('cpx_auto', autoLer); b.classList.toggle('xon', autoLer); b.textContent = autoLer ? '🗣️ Ler sozinho: sim' : '🗣️ Ler sozinho: não'; if (!autoLer && window.speechSynthesis) speechSynthesis.cancel(); }
      if (b.dataset.i === 'sab') { var p = info.querySelector('.xsab'); p.hidden = false; p.textContent = '💡 ' + it.sabias; falar(it.sabias, stage); if (marca('sab', m.id, shownKey)) { verMissoes(m, celebrar); refreshMis(); } }
      if (b.dataset.i === 'quiz') quiz(shownKey);
      if (b.dataset.i === 'hist') { var ph = info.querySelector('.xsab'); ph.hidden = false; ph.textContent = '💧 ' + it.historia; falar(it.historia, stage); }
    });

    /* --- jogo da reciclagem: roda o cubo até ao ecoponto certo --- */
    var G = null;
    function sepNext() {
      if (!sep) return; G = G || { r: 0, ok: 0, order: conj.objetos.slice().sort(function () { return Math.random() - .5; }), t: 0, face: -1 };
      if (G.r >= Math.min(conj.rondas || 8, G.order.length)) {
        var p = Math.round(G.ok / G.r * 100); SCORE.n = G.r; SCORE.ok = G.ok; hint.style.display = ''; hint.textContent = '🏁 Acertaste ' + G.ok + ' de ' + G.r + '!'; info.hidden = false;
        info.innerHTML = '<h3>Fim do jogo</h3><p>Acertaste ' + G.ok + ' de ' + G.r + ' (' + p + '%).</p><div class="xbar"><button class="xcb" data-g="again">Jogar outra vez</button></div>'; G.end = true;
        (m.missoes || []).forEach(function (ms) { if (ms.t === 'jogo' && G.ok >= (ms.min || 0)) marca('m', m.id, ms.id); }); marca('j', m.id, conj.id || 'separar'); verMissoes(m, celebrar);
        return;
      }
      var key = G.order[G.r]; G.key = key; G.t = 0; G.lock = false; G.mov = false; G.block = faceNow; show(key); var it = m.itens[key];
      info.hidden = false; info.innerHTML = '<h3>' + (G.r + 1) + '. ' + esc(it.nome) + '</h3><p>' + esc(conj.instrucao || 'Roda o cubo até ao ecoponto certo.') + '</p><div class="xfaces">' +
        conj.faces.slice(0, 5).map(function (f, k) { return '<span><i style="background:' + FACE_COL[k] + '"></i>' + esc(m.itens[f].nome.split('·')[0]) + '</span>'; }).join('') + '</div>';
    }
    on(info, 'click', function (e) { if (e.target.closest('[data-g="again"]')) { G = null; sepNext(); } if (e.target.closest('[data-g="again2"]') && alive) startAR(m, conj, opt); });
    var ring = null, chip = null;
    function sepTick(dt, face) {
      if (!G || G.end || G.lock) return;
      if (noCam && !G.mov) { G.t = 0; setRing(0); setChip(face); return; }               // sem câmara: só conta depois de rodar o cubo
      if (face === G.block) { G.t = 0; setRing(0); setChip(face); return; }
      if (G.block !== -9) G.block = -9;
      if (face < 0 || face > 4) { G.t = 0; G.face = face; setRing(0); setChip(face); return; }
      if (face !== G.face) { G.face = face; G.t = 0; } G.t += dt; setChip(face); setRing(Math.min(1, G.t / (conj.tempo_confirmar_s || 1.5)));
      if (G.t >= (conj.tempo_confirmar_s || 1.5)) {
        G.lock = true; var it = m.itens[G.key], right = conj.faces[face] === it.destino; G.r++; if (right) G.ok++;
        setRing(0); right ? (beep(660, .1), setTimeout(function () { beep(990, .12); }, 90)) : beep(160, .25);
        var dest = m.itens[it.destino]; info.innerHTML = '<h3>' + (right ? '🎉 Certo!' : '🙈 Ups!') + '</h3><p>' + esc(it.nome) + ' → <b>' + esc(dest.nome) + '</b>. ' + esc(it.dica || '') + '</p>';
        falar((right ? 'Certo! ' : 'Ups! ') + it.nome + ' vai para o ' + dest.nome.split('·')[0] + '. ' + (it.dica || ''), stage);
        setTimeout(function () { if (alive) sepNext(); }, 2600);
      }
    }
    function setRing(p) { if (!ring) { ring = document.createElement('div'); ring.className = 'xring'; stage.appendChild(ring); } ring.style.display = p > 0 ? '' : 'none'; ring.style.setProperty('--p', Math.round(p * 100) + '%'); }
    function setChip(face) { if (!chip) { chip = document.createElement('div'); chip.className = 'xchip'; stage.appendChild(chip); } if (face < 0 || !m.itens[conj.faces[face]]) { chip.style.display = 'none'; return; } chip.style.display = ''; chip.style.background = FACE_COL[face]; chip.textContent = m.itens[conj.faces[face]].nome.split('·')[0]; }

    /* =========== jogos da versão 2 =========== */
    function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function gameEnd(stars, txt, extra) {
      SCORE = null; setRing(0); marca('j', m.id, conj.id || GM);
      relata({ th: 'Cubo Pixel · ' + m.titulo, an: conj.titulo + ' · ' + stars + '⭐', p: Math.round(stars / 3 * 100) });
      beep(660, .1); setTimeout(function () { beep(880, .1); }, 110); setTimeout(function () { beep(1175, .16); }, 230);
      info.hidden = false; info.innerHTML = '<h3>🏁 Fim do jogo!</h3><p class="xstars">' + '⭐'.repeat(stars) + '<span style="opacity:.25">' + '⭐'.repeat(3 - stars) + '</span></p><p>' + esc(txt) + '</p>' + (extra || '') +
        '<div class="xbar"><button class="xcb" data-g="again2">Jogar outra vez</button><button class="xcb xg" data-x="pack" data-id="' + esc(m.id) + '">Voltar ao pacote</button></div>';
      falarJ('Fim do jogo! ' + txt); setTimeout(function () { if (alive) verMissoes(m, celebrar); }, 900);
    }
    function legendHTML(fs) { return '<div class="xfaces" style="margin-top:6px">' + fs.map(function (f) { return '<span><i style="background:' + FACE_COL[f] + '"></i>' + esc(labelOf(f)) + '</span>'; }).join('') + '</div>'; }
    function labelOf(f) { if (conj.rotulos) return conj.rotulos[f] || ''; var it = m.itens[conj.faces[f]]; return it ? it.nome.replace(/^\d+\s*·\s*/, '') : ''; }
    var HOLD = conj.tempo_confirmar_s || 1.2;

    /* --- responder com a face do cubo (quiz, detetive, verdadeiro/falso) --- */
    var Q = null;
    function validF() { return conj.validas || [0, 1, 2, 3, 4, 5]; }
    function respNext() {
      if (!Q) Q = { i: 0, ok: 0, list: shuffle(conj.perguntas.slice()).slice(0, Math.min(conj.rondas || 8, conj.perguntas.length)) };
      if (Q.i >= Q.list.length) { var r = Q.ok / Q.list.length; Q.end = true; setRing(0); return gameEnd(r >= .85 ? 3 : r >= .6 ? 2 : 1, 'Acertaste ' + Q.ok + ' de ' + Q.list.length + '.'); }
      var q = Q.list[Q.i]; Q.q = q; Q.t = 0; Q.face = -2; Q.lock = false; Q.block = faceNow; Q.wait = 1.6; mov = false;
      info.hidden = false; info.innerHTML = '<p class="xnote" style="margin:0">Pergunta ' + (Q.i + 1) + ' de ' + Q.list.length + ' · certas: ' + Q.ok + '</p><h3>' + esc(q.p) + '</h3>' + (q.img ? '<img class="xqimg" src="' + esc(m._dir + q.img) + '" alt="">' : '') +
        '<p class="xnote">' + esc(conj.instrucao_curta || 'Roda o cubo até à face da resposta e segura-o.') + '</p>' + legendHTML(validF());
      hint.style.display = ''; hint.textContent = conj.rotulos ? 'Roda o cubo: verde ou vermelha?' : 'Roda o cubo até à resposta';
      falarJ(q.p);
    }
    function respTick(dt, face) {
      if (!Q || Q.end || Q.lock) return;
      if (Q.wait > 0) { Q.wait -= Math.max(dt, 1 / 60); setRing(0); setChipTxt(face); return; }   // tempo para ler a pergunta
      if (noCam && !mov) { Q.t = 0; setRing(0); setChipTxt(face); hint.style.display = ''; hint.textContent = 'Roda o cubo com o dedo até à resposta 👆'; return; }
      if (face === Q.block && face >= 0) { Q.t = 0; setRing(0); setChipTxt(face); hint.style.display = ''; hint.textContent = 'Roda o cubo para outra face 🔄'; return; }
      if (Q.block !== -9) { Q.block = -9; }
      if (face < 0 || validF().indexOf(face) < 0) { Q.t = 0; Q.face = face; setRing(0); setChipTxt(face); return; }
      if (face !== Q.face) { Q.face = face; Q.t = 0; if (!conj.rotulos) show(conj.faces[face]); hint.style.display = 'none'; }
      Q.t += dt; setChipTxt(face); setRing(Math.min(1, Q.t / HOLD));
      if (Q.t >= HOLD) {
        Q.lock = true; var q = Q.q, right = face === q.c; Q.i++; if (right) Q.ok++; setRing(0);
        right ? (beep(660, .1), setTimeout(function () { beep(990, .12); }, 90)) : beep(160, .25);
        info.innerHTML = '<h3>' + (right ? '🎉 Certo!' : '🙈 Ups! Era «' + esc(labelOf(q.c)) + '»') + '</h3><p>' + esc(q.e || '') + '</p>';
        falarJ((right ? 'Certo! ' : 'Ups! A resposta era ' + labelOf(q.c) + '. ') + (q.e || ''));
        setTimeout(function () { if (alive) respNext(); }, right ? 2600 : 3600);
      }
    }
    function setChipTxt(face) { if (!chip) { chip = document.createElement('div'); chip.className = 'xchip'; stage.appendChild(chip); } var l = face >= 0 ? labelOf(face) : ''; if (!l) { chip.style.display = 'none'; return; } chip.style.display = ''; chip.style.background = FACE_COL[face]; chip.textContent = l; }

    /* --- pôr a água a viajar: mostrar as fases pela ordem do ciclo --- */
    var O = null;
    function ordStart() {
      O = { path: conj.ordem.slice(), step: 0, err: 0, t: 0, face: -2, last: -1, br: -1, bad: -1, block: faceNow, t0: performance.now() }; mov = false;
      ordInfo('Começa pela primeira fase: mostra a face onde a viagem começa!'); hint.style.display = ''; hint.textContent = 'Mostra a primeira fase';
    }
    function ordWant() { var w = O.path[O.step]; if (w === 'b') return conj.ramos; if (w === 'b2') return conj.ramos.filter(function (x) { return x !== O.br; }); return [w]; }
    function ordInfo(msg) {
      var done = O.path.slice(0, O.step).map(function (w, i) { var f = w === 'b' ? O.br : w === 'b2' ? conj.ramos.filter(function (x) { return x !== O.br; })[0] : w; return '<span><i style="background:' + FACE_COL[f] + '"></i>' + esc(labelOf(f)) + '</span>'; }).join('<span style="background:none">➜</span>');
      info.hidden = false; info.innerHTML = '<p class="xnote" style="margin:0">Volta ' + (O.step < O.path.length / 2 ? 1 : 2) + ' de 2 · passo ' + Math.min(O.step + 1, O.path.length) + ' de ' + O.path.length + ' · enganos: ' + O.err + '</p><h3>💧 ' + esc(msg) + '</h3><div class="xfaces">' + (done || '<span>A viagem ainda não começou…</span>') + '</div>' + legendHTML([0, 1, 2, 3, 4]);
    }
    function ordTick(dt, face) {
      if (!O || O.end) return;
      if (noCam && !mov) { O.t = 0; setRing(0); setChipTxt(face); return; }
      if (O.block !== -9) { if (face === O.block && face >= 0) { O.t = 0; setRing(0); setChipTxt(face); return; } O.block = -9; }
      if (face !== O.bad) O.bad = -1;
      if (face < 0 || face > 4 || face === O.last || face === O.bad) { O.t = 0; O.face = face; setRing(0); setChipTxt(face); return; }
      if (face !== O.face) { O.face = face; O.t = 0; show(conj.faces[face]); hint.style.display = 'none'; }
      O.t += dt; setChipTxt(face); setRing(Math.min(1, O.t / HOLD)); if (O.t < HOLD) return;
      O.t = -1.2; setRing(0);
      if (ordWant().indexOf(face) >= 0) {
        if (O.path[O.step] === 'b') O.br = face; O.last = face; O.step++; beep(660, .1); setTimeout(function () { beep(990, .12); }, 90);
        if (O.step >= O.path.length) {
          O.end = true; var s = (performance.now() - O.t0) / 1000, st = O.err <= 1 ? 3 : O.err <= 3 ? 2 : 1;
          return gameEnd(st, 'A gota deu 2 voltas ao ciclo em ' + Math.round(s) + ' segundos, com ' + O.err + ' engano' + (O.err === 1 ? '' : 's') + '. A água anda sempre a dar voltas!');
        }
        var nx = O.path[O.step]; var msg = conj.frases[face] || 'Boa! E agora?';
        if (nx === 'b2') msg = 'Agora a gota vai pelo outro caminho: ' + (O.br === 3 ? 'desta vez entra na terra!' : 'desta vez corre pelos rios!');
        ordInfo(msg); falarJ(msg.replace(/[💧]/g, ''));
      } else {
        O.err++; O.bad = face; beep(160, .25); var w = ordWant(), msg2 = '🙈 Ainda não! Depois de «' + labelOf(O.last >= 0 ? O.last : 0) + '» vem outra fase. Pista: ' + (conj.pistas[w[0]] || '');
        if (O.last < 0) msg2 = '🙈 A viagem começa quando o Sol aquece a água do mar…';
        ordInfo(msg2); falarJ(msg2.replace('🙈', ''));
      }
    }

    /* --- jogos de inclinar o cubo (termómetro, labirinto, chuva) --- */
    var q0 = null, ctl = { lr: 0, ud: 0 }, keyC = { lr: 0, ud: 0 }, g2 = null, G2 = null, TV = null, cv2 = null;
    function dz(v) { var a = Math.abs(v); if (a < .08) return 0; return Math.sign(v) * Math.min(1, (a - .08) / .38); }
    function readTilt(got) {
      var lr = 0, ud = 0;
      if (got && sm.ok) {
        if (!q0) { q0 = sm.q.clone(); hint.style.display = ''; hint.textContent = 'Cubo apanhado! Inclina-o 👍'; setTimeout(function () { if (alive && hint.textContent.indexOf('apanhado') > 0) hint.style.display = 'none'; }, 1500); }
        var dq = sm.q.clone().multiply(q0.clone().invert()); if (dq.w < 0) { dq.x = -dq.x; dq.y = -dq.y; dq.z = -dq.z; dq.w = -dq.w; }
        var pitch = 2 * dq.x, yaw = 2 * dq.y, roll = 2 * dq.z; if (stage.classList.contains('xmir')) { yaw = -yaw; roll = -roll; }
        lr = dz(Math.abs(roll) > Math.abs(yaw) ? -roll : yaw); ud = dz(-pitch);
      }
      if (keyC.lr) lr = keyC.lr; if (keyC.ud) ud = keyC.ud;
      ctl.lr += (lr - ctl.lr) * .35; ctl.ud += (ud - ctl.ud) * .35;
    }
    function tiltSetup() {
      cv2 = document.createElement('canvas'); cv2.className = 'xg2'; cv2.width = 640; cv2.height = 480; stage.appendChild(cv2); g2 = cv2.getContext('2d');
      var tb = document.createElement('div'); tb.className = 'xtb'; tb.innerHTML = '<button class="xcb xg" data-k="lr:-1">◀</button><button class="xcb xg" data-k="ud:1">▲</button><button class="xcb xg" data-k="ud:-1">▼</button><button class="xcb xg" data-k="lr:1">▶</button><button class="xcb xw" data-v="centrar" style="font-size:16px">🎯 Centrar o cubo</button>';
      stage.parentNode.insertBefore(tb, stage.nextSibling);
      tb.querySelectorAll('[data-k]').forEach(function (b) { var k = b.dataset.k.split(':'); var dn = function (e) { e.preventDefault(); keyC[k[0]] = +k[1]; }, up = function () { keyC[k[0]] = 0; }; b.onpointerdown = dn; b.onpointerup = b.onpointerleave = b.onpointercancel = up; });
      tb.querySelector('[data-v="centrar"]').onclick = function () { q0 = null; hint.style.display = ''; hint.textContent = 'Segura o cubo direito à frente da câmara…'; };
      on(window, 'keydown', function (e) { var k = { ArrowLeft: ['lr', -1], ArrowRight: ['lr', 1], ArrowUp: ['ud', 1], ArrowDown: ['ud', -1] }[e.key]; if (k) { e.preventDefault(); keyC[k[0]] = k[1]; } });
      on(window, 'keyup', function (e) { if (/Arrow(Left|Right)/.test(e.key)) keyC.lr = 0; if (/Arrow(Up|Down)/.test(e.key)) keyC.ud = 0; });
      tb.insertAdjacentHTML('beforeend', '<small>' + (noCam ? 'Roda o cubo no ecrã com o dedo ou usa as setas ◀ ▲ ▼ ▶ (no ecrã ou no teclado).' : 'Sem cubo? Usa as setas ◀ ▲ ▼ ▶ (no ecrã ou no teclado).') + '</small>');
      info.hidden = false; info.innerHTML = '<h3>' + esc(conj.titulo) + '</h3><p>' + esc(conj.instrucao || '') + '</p>';
      TV = ({ termometro: termo, labirinto: labir, chuva: chuva })[GM]();
    }
    function tiltTick(dt, got) {
      readTilt(got); if (!TV) return; var g = g2, W = 640, H = 480; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
      TV.step(dt); TV.draw(g, W, H);
      // indicador de inclinação (canto)
      var ix = 46; g.fillStyle = '#17323fcc'; g.beginPath(); g.arc(ix, H - 46, 34, 0, 7); g.fill(); g.strokeStyle = '#ffffff55'; g.lineWidth = 2; g.beginPath(); g.arc(ix, H - 46, 24, 0, 7); g.stroke();
      g.fillStyle = sm.ok || noCam ? '#ffd23f' : '#e0533d'; g.beginPath(); g.arc(ix + ctl.lr * 24, H - 46 - ctl.ud * 24, 8, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.font = '800 11px Nunito,sans-serif'; g.textAlign = 'center'; g.fillText(sm.ok || noCam ? 'cubo ✔' : 'sem cubo', ix, H - 4);
    }
    function panel(g, W, H, a) { g.fillStyle = 'rgba(11,22,32,' + (a || .82) + ')'; g.fillRect(0, 0, W, H); }
    function txt(g, t, x, y, sz, col, al) { g.font = '800 ' + sz + 'px Nunito,sans-serif'; g.textAlign = al || 'center'; g.lineWidth = 4; g.strokeStyle = '#0b1620'; g.strokeText(t, x, y); g.fillStyle = col || '#fff'; g.fillText(t, x, y); }

    /* termómetro mágico: inclina para cima → aquece; para baixo → arrefece */
    function termo() {
      var T = 20, mi = 0, hold = 0, t0 = performance.now(), bub = [], vap = [], done = false;
      var MIS = conj.missoes;
      function state() { return T <= 0 ? 'solido' : T >= 100 ? 'gasoso' : 'liquido'; }
      function ok() { var c = MIS[mi].alvo; return c === 'solido' ? T <= 0 : c === 'gasoso' ? T >= 100 : (T > 4 && T < 96); }
      function nextMsg() { info.hidden = false; info.innerHTML = '<p class="xnote" style="margin:0">Missão ' + (mi + 1) + ' de ' + MIS.length + '</p><h3>🌡️ ' + esc(MIS[mi].p) + '</h3><p class="xnote">Inclina o cubo para cima para aquecer e para baixo para arrefecer.</p>'; falarJ(MIS[mi].p); }
      nextMsg();
      return {
        step: function (dt) {
          if (done) return; T = Math.max(-20, Math.min(120, T + ctl.ud * 55 * dt));
          if (ok()) { hold += dt; if (hold > 1.4) { hold = 0; beep(660, .1); setTimeout(function () { beep(990, .12); }, 90); info.innerHTML = '<h3>🎉 ' + esc(MIS[mi].e) + '</h3>'; falarJ(MIS[mi].e); mi++; if (mi >= MIS.length) { done = true; var s = (performance.now() - t0) / 1000; setTimeout(function () { gameEnd(s < 60 ? 3 : s < 100 ? 2 : 1, 'Fizeste as ' + MIS.length + ' missões em ' + Math.round(s) + ' segundos. A água gela a 0 °C e ferve a 100 °C!'); }, 2500); } else setTimeout(function () { if (alive && !done) nextMsg(); }, 2600); } } else hold = 0;
          if (T > 85) for (var i = 0; i < 2; i++) if (Math.random() < (T - 85) / 30) bub.push({ x: 230 + Math.random() * 160, y: 400, v: 60 + Math.random() * 80 });
          bub.forEach(function (b) { b.y -= b.v * dt; }); bub = bub.filter(function (b) { return b.y > 210; });
          if (T >= 100 && Math.random() < .5) vap.push({ x: 250 + Math.random() * 140, y: 200, a: 1, r: 10 + Math.random() * 10 });
          vap.forEach(function (v) { v.y -= 50 * dt; v.r += 14 * dt; v.a -= .45 * dt; v.x += Math.sin(v.y / 20) * .6; }); vap = vap.filter(function (v) { return v.a > 0; });
        },
        draw: function (g, W, H) {
          panel(g, W, H, .78); var st = state();
          // copo
          g.fillStyle = '#ffffff22'; g.strokeStyle = '#e6f6ff'; g.lineWidth = 5; g.beginPath(); g.moveTo(210, 170); g.lineTo(228, 420); g.lineTo(392, 420); g.lineTo(410, 170); g.stroke();
          var lvl = 215;
          if (st === 'solido') { g.fillStyle = '#cdefff'; g.fillRect(224, lvl, 172, 420 - lvl); for (var k = 0; k < 6; k++) { g.fillStyle = '#ffffffcc'; g.fillRect(236 + (k % 3) * 52, 240 + Math.floor(k / 3) * 70, 38, 38); g.strokeStyle = '#9bd7f5'; g.lineWidth = 2; g.strokeRect(236 + (k % 3) * 52, 240 + Math.floor(k / 3) * 70, 38, 38); } }
          else { g.fillStyle = '#3fa7ffcc'; g.beginPath(); g.moveTo(222, lvl + 6); for (var x = 222; x <= 398; x += 8) g.lineTo(x, lvl + 4 + Math.sin(x / 14 + performance.now() / 300) * (st === 'gasoso' || T > 85 ? 5 : 2)); g.lineTo(392, 420); g.lineTo(228, 420); g.closePath(); g.fill();
            bub.forEach(function (b) { g.strokeStyle = '#ffffffcc'; g.lineWidth = 2; g.beginPath(); g.arc(b.x, b.y, 5, 0, 7); g.stroke(); }); }
          vap.forEach(function (v) { g.fillStyle = 'rgba(255,255,255,' + Math.max(0, v.a * .55) + ')'; g.beginPath(); g.arc(v.x, v.y, v.r, 0, 7); g.fill(); });
          // termómetro
          var tx = 520, ty0 = 90, ty1 = 400, f = (T + 20) / 140; g.fillStyle = '#fff'; g.beginPath(); g.roundRect ? g.roundRect(tx - 14, ty0 - 10, 28, ty1 - ty0 + 20, 14) : g.rect(tx - 14, ty0 - 10, 28, ty1 - ty0 + 20); g.fill();
          g.beginPath(); g.arc(tx, ty1 + 22, 24, 0, 7); g.fill(); g.fillStyle = '#e0533d'; g.beginPath(); g.arc(tx, ty1 + 22, 17, 0, 7); g.fill(); g.fillRect(tx - 6, ty1 - f * (ty1 - ty0), 12, f * (ty1 - ty0) + 10);
          [[0, '0 °C gela'], [100, '100 °C ferve']].forEach(function (z) { var y = ty1 - (z[0] + 20) / 140 * (ty1 - ty0); g.fillStyle = '#17323f'; g.fillRect(tx - 14, y - 1, 28, 3); txt(g, z[1], tx - 22, y + 5, 14, '#fff', 'right'); });
          txt(g, Math.round(T) + ' °C', tx, 66, 26, '#ffd23f');
          txt(g, st === 'solido' ? 'SÓLIDO · gelo' : st === 'gasoso' ? 'GASOSO · vapor' : 'LÍQUIDO · água', 310, 120, 30, st === 'solido' ? '#cdefff' : st === 'gasoso' ? '#ffffff' : '#7fd0ff');
          txt(g, '▲ inclina para cima = aquecer · ▼ para baixo = arrefecer', 320, 466, 15, '#cfe0e6');
          if (hold > 0) { g.strokeStyle = '#ffd23f'; g.lineWidth = 8; g.beginPath(); g.arc(310, 300, 60, -Math.PI / 2, -Math.PI / 2 + hold / 1.4 * Math.PI * 2); g.stroke(); }
        }
      };
    }
    /* labirinto da gota: inclina o cubo e leva a gota da montanha até ao mar */
    function labir() {
      var LV = conj.niveis, li = 0, map, cs = 40, ball, sea = [], amigas, got = 0, t0 = performance.now(), lt0, done = false, msg = 0;
      function load() { map = LV[li].mapa.map(function (r) { return r.split(''); }); amigas = []; sea = [];
        map.forEach(function (r, y) { r.forEach(function (c, x) { if (c === 'M') ball = { x: x * cs + cs / 2, y: y * cs + cs / 2, vx: 0, vy: 0 }; if (c === 'g') amigas.push({ x: x * cs + cs / 2, y: y * cs + cs / 2, ok: false }); }); });
        lt0 = performance.now(); info.hidden = false; info.innerHTML = '<p class="xnote" style="margin:0">Nível ' + (li + 1) + ' de ' + LV.length + '</p><h3>🌀 ' + esc(LV[li].t) + '</h3><p class="xnote">Inclina o cubo para a gota rolar pelo rio. Apanha as gotas amigas 💧 pelo caminho!</p>'; falarJ(LV[li].t); }
      function wall(x, y) { var cx = Math.floor(x / cs), cy = Math.floor(y / cs); if (cy < 0 || cy >= map.length || cx < 0 || cx >= map[0].length) return true; return map[cy][cx] === '#'; }
      function hit(x, y) { var r = 11; return wall(x - r, y - r) || wall(x + r, y - r) || wall(x - r, y + r) || wall(x + r, y + r); }
      load();
      return {
        step: function (dt) {
          if (done) return; var a = 720; ball.vx += ctl.lr * a * dt; ball.vy -= ctl.ud * a * dt; var fr = Math.pow(.2, dt); ball.vx *= fr; ball.vy *= fr;
          var sp = Math.hypot(ball.vx, ball.vy); if (sp > 240) { ball.vx *= 240 / sp; ball.vy *= 240 / sp; }
          var n = 3; for (var i = 0; i < n; i++) { var nx = ball.x + ball.vx * dt / n; if (hit(nx, ball.y)) ball.vx *= -.3; else ball.x = nx; var ny = ball.y + ball.vy * dt / n; if (hit(ball.x, ny)) ball.vy *= -.3; else ball.y = ny; }
          amigas.forEach(function (a2) { if (!a2.ok && Math.hypot(a2.x - ball.x, a2.y - ball.y) < 22) { a2.ok = true; got++; beep(880, .08); } });
          var c = map[Math.floor(ball.y / cs)] && map[Math.floor(ball.y / cs)][Math.floor(ball.x / cs)];
          if (c === 'S') { beep(660, .1); setTimeout(function () { beep(990, .14); }, 100); li++; if (li >= LV.length) { done = true; var s = (performance.now() - t0) / 1000, tot = LV.reduce(function (a3, l) { return a3 + l.mapa.join('').split('g').length - 1; }, 0);
              var st = (s < 90 ? 2 : 1) + (got >= tot ? 1 : 0); gameEnd(Math.min(3, st), 'A gota chegou ao mar em ' + Math.round(s) + ' segundos e apanhou ' + got + ' de ' + tot + ' gotas amigas. É o escoamento: os rios levam a água até ao mar!'); }
            else { info.innerHTML = '<h3>🌊 Chegaste ao mar!</h3><p>Agora um rio mais difícil…</p>'; setTimeout(function () { if (alive) load(); }, 1600); done = true; setTimeout(function () { done = false; }, 1600); } }
        },
        draw: function (g, W, H) {
          panel(g, W, H, .55); var t = performance.now() / 1000;
          map.forEach(function (r, y) { r.forEach(function (c, x) { var X = x * cs, Y = y * cs;
            if (c === '#') { g.fillStyle = (x + y) % 2 ? '#5fae4b' : '#58a645'; g.fillRect(X, Y, cs, cs); }
            else if (c === 'S') { g.fillStyle = '#1f78c8'; g.fillRect(X, Y, cs, cs); g.fillStyle = '#ffffff66'; g.fillRect(X + ((t * 20 + y * 7) % cs), Y + 14, 12, 3); }
            else { g.fillStyle = '#7cc8ff'; g.fillRect(X, Y, cs, cs); }
            if (c === 'M') { g.fillStyle = '#8d84a6'; g.beginPath(); g.moveTo(X + 2, Y + cs - 2); g.lineTo(X + cs / 2, Y + 4); g.lineTo(X + cs - 2, Y + cs - 2); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(X + cs / 2 - 7, Y + 14); g.lineTo(X + cs / 2, Y + 4); g.lineTo(X + cs / 2 + 7, Y + 14); g.fill(); } }); });
          amigas.forEach(function (a2) { if (a2.ok) return; g.fillStyle = '#e6f6ff'; g.beginPath(); g.moveTo(a2.x, a2.y - 9); g.quadraticCurveTo(a2.x + 8, a2.y + 2, a2.x, a2.y + 7); g.quadraticCurveTo(a2.x - 8, a2.y + 2, a2.x, a2.y - 9); g.fill(); });
          var bx = ball.x, by = ball.y; g.fillStyle = '#2f8fd6'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(bx, by - 15); g.quadraticCurveTo(bx + 13, by + 2, bx, by + 11); g.quadraticCurveTo(bx - 13, by + 2, bx, by - 15); g.fill(); g.stroke();
          g.fillStyle = '#fff'; g.fillRect(bx - 5, by - 2, 3, 4); g.fillRect(bx + 2, by - 2, 3, 4);
          txt(g, 'MAR', (map[0].length - 1.5) * cs, (map.length - 1.6) * cs, 14, '#fff');
        }
      };
    }
    /* apanha a chuva: inclina o cubo para mexer o balde */
    function chuva() {
      var D = [], tt = 0, dur = conj.duracao_s || 40, score = 0, cnt = { agua: 0, neve: 0, granizo: 0 }, bx = 320, cl = 320, done = false, sp = 0, spl = [];
      info.hidden = false; info.innerHTML = '<h3>🌧️ ' + esc(conj.titulo) + '</h3><p>Inclina o cubo para a esquerda e para a direita e apanha a precipitação no balde: 💧 chuva = 1, ❄️ neve = 2, 🧊 granizo = 3.</p>';
      return {
        step: function (dt) {
          if (done) return; tt += dt; cl = 320 + Math.sin(tt * .7) * 230 + Math.sin(tt * 1.9) * 40; bx += ((320 + ctl.lr * 270) - bx) * Math.min(1, dt * 8);
          sp -= dt; if (sp <= 0) { sp = .38 + Math.random() * .35; var r = Math.random(), k = r < .62 ? 'agua' : r < .85 ? 'neve' : 'granizo'; D.push({ k: k, x: cl + (Math.random() - .5) * 130, y: 110, v: k === 'agua' ? 170 : k === 'neve' ? 95 : 250, ph: Math.random() * 6 }); }
          D.forEach(function (d) { d.y += d.v * dt; if (d.k === 'neve') d.x += Math.sin(tt * 2 + d.ph) * 30 * dt;
            if (!d.c && d.y > 400 && d.y < 420 && Math.abs(d.x - bx) < 52) { d.c = true; var v = d.k === 'agua' ? 1 : d.k === 'neve' ? 2 : 3; score += v; cnt[d.k]++; beep(500 + v * 180, .06); }
            if (!d.c && d.y > 460) { d.c = true; spl.push({ x: d.x, t: .4 }); } });
          D = D.filter(function (d) { return !d.c; }); spl.forEach(function (s) { s.t -= dt; }); spl = spl.filter(function (s) { return s.t > 0; });
          if (tt >= dur) { done = true; gameEnd(score >= 34 ? 3 : score >= 20 ? 2 : 1, 'Apanhaste ' + score + ' pontos: ' + cnt.agua + ' gotas de chuva, ' + cnt.neve + ' flocos de neve e ' + cnt.granizo + ' pedras de granizo. Chuva, neve e granizo são formas de precipitação!'); }
        },
        draw: function (g, W, H) {
          panel(g, W, H, .6); g.fillStyle = '#b9c7d6'; [[-50, 0, 46], [0, -22, 56], [52, -4, 44], [96, 6, 34], [-90, 8, 32]].forEach(function (c) { g.beginPath(); g.arc(cl + c[0], 80 + c[1], c[2], 0, 7); g.fill(); });
          D.forEach(function (d) {
            if (d.k === 'agua') { g.fillStyle = '#3fa7ff'; g.beginPath(); g.moveTo(d.x, d.y - 10); g.quadraticCurveTo(d.x + 7, d.y + 2, d.x, d.y + 6); g.quadraticCurveTo(d.x - 7, d.y + 2, d.x, d.y - 10); g.fill(); }
            else if (d.k === 'neve') { g.strokeStyle = '#fff'; g.lineWidth = 2; for (var a = 0; a < 3; a++) { var an = a * Math.PI / 3 + d.y / 40; g.beginPath(); g.moveTo(d.x - Math.cos(an) * 8, d.y - Math.sin(an) * 8); g.lineTo(d.x + Math.cos(an) * 8, d.y + Math.sin(an) * 8); g.stroke(); } }
            else { g.fillStyle = '#e6f6ff'; g.strokeStyle = '#9bd7f5'; g.lineWidth = 2; g.beginPath(); g.arc(d.x, d.y, 7, 0, 7); g.fill(); g.stroke(); } });
          spl.forEach(function (s) { g.strokeStyle = 'rgba(127,200,255,' + s.t * 2 + ')'; g.lineWidth = 2; g.beginPath(); g.arc(s.x, 462, (1 - s.t / .4) * 16 + 3, Math.PI, 0); g.stroke(); });
          g.fillStyle = '#5fae4b'; g.fillRect(0, 462, W, 18);
          g.fillStyle = '#e8792b'; g.strokeStyle = '#17323f'; g.lineWidth = 3; g.beginPath(); g.moveTo(bx - 52, 405); g.lineTo(bx + 52, 405); g.lineTo(bx + 40, 458); g.lineTo(bx - 40, 458); g.closePath(); g.fill(); g.stroke();
          g.strokeStyle = '#17323f'; g.beginPath(); g.arc(bx, 405, 46, Math.PI, 0); g.stroke();
          txt(g, '⭐ ' + score, 18, 36, 26, '#ffd23f', 'left'); txt(g, '⏱ ' + Math.max(0, Math.ceil(dur - tt)) + ' s', W - 18, 36, 22, '#fff', 'right');
        }
      };
    }

    /* --- câmara --- */
    function startCam() {
      if (OPTS.fake) { src = OPTS.fake; src.className = 'xfk'; stage.insertBefore(src, stage.firstChild); hint.textContent = 'Mostra o cubo à câmara 📦'; return Promise.resolve(); }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject(new Error('sem câmara'));
      return navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 640 }, height: { ideal: 480 } }, audio: false }).then(function (s) {
        if (!alive) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
        stream = s; video = document.createElement('video'); video.setAttribute('playsinline', ''); video.muted = true; video.srcObject = s; stage.insertBefore(video, stage.firstChild);
        var st = s.getVideoTracks()[0].getSettings ? s.getVideoTracks()[0].getSettings() : {}; stage.classList.toggle('xmir', st.facingMode === 'user' || (!st.facingMode && facing === 'user'));
        src = video; return video.play().then(function () { hint.textContent = 'Mostra o cubo à câmara 📦'; });
      });
    }
    function stopCam() { if (OPTS.fake && src === OPTS.fake) OPTS.fake.style.display = 'none'; if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; if (video) video.remove(); video = null; src = null; }
    function goNoCam() {
      noCam = true; stopCam(); stage.classList.remove('xmir'); stage.style.background = 'radial-gradient(circle at 50% 40%,#2f5870,#0b1620)'; hint.style.display = ''; hint.textContent = 'Arrasta o cubo com o dedo para o rodar';
      if (!virtCube) {
        virtCube = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), [1, 3, 4, 5, 0, 2].map(function (i) { var t = new THREE.CanvasTexture(faceCanvas(i, 256)); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t }); }));
        virtCube.matrixAutoUpdate = true;
      }
      scene.add(virtCube); virtCube.position.set(0, -.55, -4.6); virtCube.rotation.set(.35, -.5, 0);
    }
    var drag = null;
    on(stage, 'pointerdown', function (e) { if (!noCam || e.target.closest('.xmodal') || e.target.closest('.xnav')) return; drag = { x: e.clientX, y: e.clientY }; stage.setPointerCapture && stage.setPointerCapture(e.pointerId); });
    on(stage, 'pointermove', function (e) { if (!drag || !virtCube) return; var dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY }; if (Math.abs(dx) + Math.abs(dy) > 2) { mov = true; if (G) G.mov = true; } var q = new THREE.Quaternion().setFromEuler(new THREE.Euler(dy * .01, dx * .01, 0)); virtCube.quaternion.premultiply(q); });
    on(window, 'pointerup', function () { drag = null; });

    /* --- botões --- */
    var bar = ROOT.querySelector('.xmain');
    on(bar, 'click', function (e) {
      var b = e.target.closest('[data-v]'); if (!b) return; var v = b.dataset.v;
      if (v === 'cam') { if (noCam) { noCam = false; stage.style.background = ''; if (virtCube) scene.remove(virtCube); } facing = facing === 'environment' ? 'user' : 'environment'; stopCam(); startCam().catch(function () { goNoCam(); }); }
      if (v === 'nocam') goNoCam();
      if (v === 'prep') { b.disabled = true; b.textContent = '⬇️ A guardar…'; Promise.all(Object.keys(m.itens).map(function (k) { return build(k).catch(function () { }); })).then(function () { b.textContent = '✅ Pacote guardado no aparelho'; }); }
    });

    /* --- ciclo: deteção + desenho --- */
    var S3 = new THREE.Matrix4().makeScale(1, 1, -1), Mk = new THREE.Matrix4(), C = new THREE.Matrix4(), tmpP = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3();
    var faceV = FACES.map(function (f) { return new THREE.Vector3().fromArray(f.n); }), FI = faceMats(THREE);
    function detect() {
      var vw = src.videoWidth || src.width, vh = src.videoHeight || src.height; if (!vw || !vh) return null;
      var sw = vw, sh = vw * 3 / 4; if (sh > vh) { sh = vh; sw = vh * 4 / 3; }
      dg.drawImage(src, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, DW, DH);
      var mk = det.detect(dg.getImageData(0, 0, DW, DH)), k0 = 1;
      if (!mk.length && det.candidates.length) { hg.drawImage(src, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, HW, HH); mk = det.detect(hg.getImageData(0, 0, HW, HH)); k0 = DW / HW; }
      if (!mk.length) return null;
      if (k0 !== 1) mk.forEach(function (k) { k.corners.forEach(function (c) { c.x *= k0; c.y *= k0; }); });
      var best = null, ba = 0;
      mk.forEach(function (k) { if (k.id > 5) return; var c = k.corners, a = Math.abs((c[2].x - c[0].x) * (c[3].y - c[1].y) - (c[3].x - c[1].x) * (c[2].y - c[0].y)); if (a > ba) { ba = a; best = k; } });
      if (!best || ba < 120) return null;
      var pts = best.corners.map(function (c) { return { x: c.x - DW / 2, y: DH / 2 - c.y }; });
      var pose = posit.pose(pts), R = pose.bestRotation, t = pose.bestTranslation;
      Mk.set(R[0][0], R[0][1], R[0][2], t[0], R[1][0], R[1][1], R[1][2], t[1], R[2][0], R[2][1], R[2][2], t[2], 0, 0, 0, 1);
      Mk.premultiply(S3).multiply(S3);
      return C.copy(Mk).multiply(FI[best.id]);
    }
    function visibleFace(mat) {
      var q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(); mat.decompose(p, q, s); var toCam = p.clone().negate().normalize(), bi = -1, bd = -2;
      faceV.forEach(function (n, i) { var d = n.clone().applyQuaternion(q).dot(toCam); if (d > bd) { bd = d; bi = i; } }); return bi;
    }
    var DICAS = ['💡 Põe mais luz no cubo', '💡 Mostra uma face inteira, sem dedos por cima dos quadrados', '💡 Afasta ou aproxima o cubo da câmara (30 a 50 cm)', '💡 Segura o cubo quieto um segundo'];
    var last = 0;
    function frame(ts) {
      if (!alive) return; requestAnimationFrame(frame); var dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts;
      var got = null;
      if (noCam && virtCube) { virtCube.updateMatrix(); got = virtCube.matrix; }
      else if (src) { try { got = detect(); } catch (e) { got = null; } }
      if (got) {
        got.decompose(tmpP, tmpQ, tmpS);
        if (!sm.ok) { sm.p.copy(tmpP); sm.q.copy(tmpQ); sm.ok = true; } else { sm.p.lerp(tmpP, .55); sm.q.slerp(tmpQ, .55); }
        lostT = 0; semVerT = 0; var f = visibleFace(got); if (f === faceCand) faceCnt++; else { faceCand = f; faceCnt = 0; }
        if (faceCnt >= (noCam ? 0 : 4) && f !== faceNow) { faceNow = f; if (!game && !LG) show(conj.faces[f]); }
        if (resp && (hint.textContent.indexOf('Mostra') === 0 || hint.textContent.indexOf('💡') === 0)) hint.textContent = conj.rotulos ? 'Roda o cubo: verde ou vermelha?' : 'Roda o cubo até à resposta'; else if (hint.textContent.indexOf('Mostra') === 0 || hint.textContent.indexOf('💡') === 0) hint.style.display = 'none';
      } else {
        lostT += dt; if (lostT > .4) { sm.ok = false; }
        if (!noCam && src) {                                    // dicas: o cubo não é reconhecido há 8 s
          semVerT += dt; hint.style.display = '';
          if (semVerT > 8) { dicaT -= dt; if (dicaT <= 0) { dicaT = 4; hint.textContent = DICAS[dicaI++ % DICAS.length]; } }
          else if (lostT > .4) hint.textContent = 'Mostra o cubo à câmara 📦';
        }
      }
      if (sep) sepTick(got ? dt : 0, got ? faceNow : -1);
      if (resp) respTick(got ? dt : 0, got ? faceNow : -1);
      if (ordm) ordTick(got ? dt : 0, got ? faceNow : -1);
      if (tilt) tiltTick(dt, got);
      var vis = sm.ok && !tilt; float.visible = vis;
      if (vis) {
        float.position.copy(sm.p).add(new THREE.Vector3(0, .62, 0));
        var desenho = (m.itens[shownKey] || {}).tipo === 'desenho';
        if (game) float.rotation.set(.12, (ts / 1000) * .6, 0);
        else { eu.setFromQuaternion(sm.q, 'YXZ'); float.rotation.set(0, eu.y + (desenho ? 0 : 0), 0); }
      }
      if (shown) { if (pop < 1) { pop = Math.min(1, pop + dt * 4); shown.scale.setScalar(.5 + .5 * pop); } else shown.scale.setScalar(1); if (shown.userData.spin) shown.userData.spin.rotation.y += dt * .4; }
      mixers.forEach(function (mx) { mx.update(dt); });
      renderer.render(scene, cam);
    }
    if (OPTS.semCamara) { goNoCam(); }
    else { hint.textContent = 'A ligar a câmara… (aceita o pedido de acesso)'; startCam().catch(function () { goNoCam(); hint.textContent = 'Sem câmara: arrasta o cubo com o dedo'; }); }
    if (sep) sepNext(); else if (resp) respNext(); else if (ordm) ordStart(); else if (tilt) tiltSetup(); else if (conj.faces[0]) show(conj.faces[0]);
    requestAnimationFrame(frame);
    return {
      show: function (k) { show(k); }, get atual() { return shownKey; },
      stop: function () { alive = false; if (mo) mo.disconnect(); stopCam(); Lst.forEach(function (x) { x[0].removeEventListener(x[1], x[2], x[3]); }); Object.keys(cache).forEach(function (k) { cache[k].then(function (o) { if (o.userData.anim) clearInterval(o.userData.anim); }); }); urls.forEach(function (u) { try { URL.revokeObjectURL(u); } catch (e) { } }); try { renderer.dispose(); } catch (e) { } if (window.speechSynthesis) speechSynthesis.cancel(); },
      _test: { get face() { return faceNow; }, get pose() { return sm; }, detect: function () { return detect(); }, get shown() { return shownKey; }, cam: cam, THREE: THREE, get G() { return G; }, get Q() { return Q; }, get O() { return O; }, get ctl() { return ctl; }, keyC: keyC, get virt() { return virtCube; }, get mov() { return mov; }, missao: missao, get prog() { return PROG; } }
    };
  }

  /* ---------- montar / desmontar ---------- */
  function onClick(e) {
    var b = e.target.closest('[data-x],[data-p]'); if (!b || !ROOT || !ROOT.contains(b)) return;
    if (b.dataset.p) return pack(b.dataset.p);
    var x = b.dataset.x;
    if (x === 'exit') { var f = OPTS.onExit; unmount(); if (f) f(); }
    else if (x === 'menu') menu();
    else if (x === 'cred') { e.preventDefault(); creditos(); }
    else if (x === 'pack') pack(b.dataset.id);
    else if (x === 'full') fsToggle();
    else if (x === 'mute') { muted = !muted; lsSet('cpx_mudo2', muted); b.textContent = muted ? '🔇 Som' : '🔊 Som'; if (muted && window.speechSynthesis) speechSynthesis.cancel(); }
  }
  function mount(el, opts) {
    unmount(); addCss(); OPTS = opts || {}; BASE = (OPTS.base || DEF_BASE).replace(/\/$/, ''); ROOT = el; ROOT.classList.add('cpx'); ROOT.classList.toggle('xproj', !!OPTS.projetor);
    if (OPTS.projetor) { ROOT.style.background = '#dfeef2'; ROOT.style.padding = ROOT.style.padding || '10px'; }
    PROG = null; CAT = null; ROOT.addEventListener('click', onClick); menu();
  }
  function unmount() { try { if ((document.fullscreenElement || document.webkitFullscreenElement) === ROOT) { var rr = (document.exitFullscreen || document.webkitExitFullscreen).call(document); if (rr && rr.catch) rr.catch(function () { }); } } catch (e) { } stopAR(); clearTimeout(saveT); if (PROG && OPTS.progresso && OPTS.progresso.save && !OPTS.projetor) try { OPTS.progresso.save(PROG); } catch (e) { } if (ROOT) { ROOT.removeEventListener('click', onClick); ROOT.innerHTML = ''; ROOT.classList.remove('cpx', 'xproj'); } ROOT = null; }
  window.CuboPixel = { ver: VER, mount: mount, unmount: unmount, faceCanvas: faceCanvas, get cur() { return CUR; }, get progresso() { return PROG; } };
})();
