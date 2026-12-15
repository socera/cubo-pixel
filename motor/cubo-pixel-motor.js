/* ==== Cubo Pixel · motor de realidade aumentada (v2) ====
   Módulo da app Robô Pixel (São João da Madeira). Cria window.CuboPixel = { mount(el, opts), unmount() }.
   opts: { uid, name, escolaDe («do Espadanal»), base (pacotes), importThree, gallery: () => Promise<[{title,name,imgs,mine}]>,
           progresso: { load: () => Promise<obj>, save: obj => void }, onResult({th, an, p}), onMedalha(med), onUso(sec, sub),
           onExit(), pdf, camLink: () => endereço da página da câmara, semCamara (true dentro da app), projetor (modo do professor),
           vozAjuda: () => abre os passos para instalar a voz, fake (canvas de teste) }
   v2: um só elemento de cada vez (de pé, em cima do cubo, roda com o cubo), lista ao lado por grupos, missões e medalhas,
   leitura automática só com voz de Portugal (ou inglesa), dicas da câmara, pacotes guardados no aparelho, modo projetor.
   Reconhece os 6 marcadores do cubo impresso (ArUco 4x4, ids 0–5) com js-aruco2 (MIT) e desenha com three.js (MIT). */
(function () {
  if (window.CuboPixel && window.CuboPixel.ver === 'cubo2') return;
  var VER = 'cubo2';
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
    return caches.open(CACHE_NOME).then(function (c) {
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
  function progNovo() { return { v: 2, m: {}, vis: {}, qz: {}, sab: {}, med: {} }; }
  function progOk(p) { var n = progNovo(); if (!p || typeof p !== 'object') return n; Object.keys(n).forEach(function (k) { if (!p[k] || typeof p[k] !== 'object') p[k] = n[k]; }); p.v = 2; return p; }
  function progUnir(a, b) { a = progOk(a); b = progOk(b); ['m', 'vis', 'qz', 'sab'].forEach(function (k) { Object.keys(b[k]).forEach(function (pk) { a[k][pk] = a[k][pk] || {}; Object.keys(b[k][pk] || {}).forEach(function (x) { a[k][pk][x] = 1; }); }); }); Object.keys(b.med).forEach(function (x) { if (!a.med[x]) a.med[x] = b.med[x]; }); return a; }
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
    return { v: feito ? 1 : 0, n: 1, ok: !!feito };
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
  function top(title, back) {
    return '<div class="xctop"><button class="xcb xg" data-x="' + back + '">← ' + (back === 'exit' ? 'Voltar' : 'Pacotes') + '</button><h2>' + title + '</h2>' +
      '<span style="display:flex;gap:6px">' + (OPTS.projetor ? '<button class="xcb xg" data-x="full">⛶ Ecrã inteiro</button>' : '') + '<button class="xcb xg" data-x="mute">' + (muted ? '🔇 Som' : '🔊 Som') + '</button></span></div>';
  }
  function camCTA(big) {
    if (!OPTS.camLink || OPTS.projetor) return '';
    return big ? '<a class="xcam xbig" data-cam href="#" target="_blank" rel="noopener"><span>📷</span><b>Experimenta a realidade aumentada!</b><small>Abre a câmara, mostra o teu cubo e vê os planetas e os animais na tua mão.</small></a>'
      : '<a class="xcam" data-cam href="#" target="_blank" rel="noopener"><span>📷</span><b>Ver com a câmara</b><small>Realidade aumentada: mostra o teu cubo à câmara!</small></a>';
  }
  function ligaCam() { if (!OPTS.camLink || !ROOT) return; ROOT.querySelectorAll('[data-cam]').forEach(function (a) { var f = function () { try { a.href = OPTS.camLink(); } catch (e) { } }; f(); a.onclick = f; }); }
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
  function loadMan(id) { return MAN[id] ? Promise.resolve(MAN[id]) : getJSON(BASE + '/pacotes/' + id + '/manifest.json').then(function (m) { m._dir = BASE + '/pacotes/' + id + '/'; m.id = m.id || id; MAN[id] = m; return m; }); }
  function pack(id, jogo) {
    stopAR();
    if (id === '__galeria') return galeria();
    ROOT.innerHTML = top('A abrir…', 'menu') + '<p class="xmsg">A carregar o pacote…</p>';
    Promise.all([loadMan(id), PROG ? Promise.resolve(PROG) : progLoad()]).then(function (r) {
      var m = r[0], vis = {};
      var grupos = m.conjuntos.filter(function (c) { return c.modo !== 'separar'; }).map(function (c) {
        return { titulo: c.titulo, itens: c.faces.filter(function (k) { if (vis[k] || !m.itens[k]) return false; vis[k] = 1; return true; }) };
      }).filter(function (g) { return g.itens.length; });
      var jogos = m.conjuntos.filter(function (c) { return c.modo === 'separar'; });
      uso(m.titulo);
      if (jogo != null && jogos[jogo]) return startAR(m, jogos[jogo], { voltar: id });
      if (!grupos.length && jogos.length) return startAR(m, jogos[0], {});
      startAR(m, { titulo: m.titulo, faces: grupos[0].itens }, { grupos: grupos, jogos: jogos });
    }).catch(function () { ROOT.innerHTML = top('Pacote', 'menu') + '<p class="xmsg xbad">Não foi possível abrir este pacote agora. Verifica a ligação à internet.</p>'; });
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
    o = o || {}; var sep = conj.modo === 'separar', LG = !!o.grupos;
    var volta = sep ? '<button class="xcb xg" data-x="pack" data-id="' + esc(m.id) + '">← ' + esc(m.titulo) + '</button>' : '<button class="xcb xg" data-x="menu">← Pacotes</button>';
    ROOT.innerHTML = '<div class="xctop">' + volta + '<h2>' + esc(conj.titulo) + '</h2><span style="display:flex;gap:6px">' + (OPTS.projetor ? '<button class="xcb xg" data-x="full">⛶ Ecrã inteiro</button>' : '') + '<button class="xcb xg" data-x="mute">' + (muted ? '🔇 Som' : '🔊 Som') + '</button></span></div>' +
      camCTA(false) +
      '<div class="xlay' + (LG ? '' : ' xone') + '"><div class="xstage"><p class="xhint">A preparar…</p>' + (LG && !o.galeria || LG && conj.faces.length > 1 ? '<button class="xnav xprev" data-n="-1" aria-label="Anterior">◀</button><button class="xnav xnext" data-n="1" aria-label="Seguinte">▶</button>' : '') + '</div>' +
      (LG ? '<div class="xside"><div class="xtabs"><button class="on" data-tab="l">📋 Lista</button>' + (m.missoes && !OPTS.projetor ? '<button data-tab="m">🎯 Missões <span class="xmc"></span></button>' : '') + '</div><div class="xsbody"></div></div>' : '') + '</div>' +
      '<div class="xbar"><button class="xcb xw" data-v="cam"' + (OPTS.semCamara ? ' hidden' : '') + '>📷 Mudar câmara</button><button class="xcb xw" data-v="nocam"' + (OPTS.semCamara ? ' hidden' : '') + '>🖐️ Sem câmara</button>' + (m._dir ? '<button class="xcb xw" data-v="prep">⬇️ Guardar o pacote no aparelho</button>' : '') + '</div>' +
      '<div class="xinfo" hidden></div>';
    ligaCam();
    var stage = ROOT.querySelector('.xstage'), hint = ROOT.querySelector('.xhint'), info = ROOT.querySelector('.xinfo');
    if (!conj.faces.length && !sep) { hint.textContent = 'Escolhe um desenho teu na lista'; }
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

    function resize() { var r = stage.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); cam.aspect = DW / DH; cam.updateProjectionMatrix(); }
    resize(); on(window, 'resize', resize);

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
      } else if (it.tipo === 'desenho') {
        P = new Promise(function (res) {
          var img = new Image(); img.onload = function () {
            var tx = new THREE.Texture(img); tx.needsUpdate = true; tx.colorSpace = THREE.SRGBColorSpace; var a = img.width / img.height || 1, w = a >= 1 ? 1 : a, h = a >= 1 ? 1 / a : 1;
            var g = new THREE.Group(), frame = new THREE.Mesh(new THREE.BoxGeometry(w + .08, h + .08, .05), new THREE.MeshStandardMaterial({ color: '#ffffff' }));
            var pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tx })); pic.position.z = .026;
            var back = pic.clone(); back.rotation.y = Math.PI; back.position.z = -.026; frame.add(pic, back); frame.position.y = (h + .08) / 2; g.add(frame);
            if (it.imgs.length > 1) { var k = 0, ims = it.imgs.map(function (s) { var x = new Image(); x.src = s; return x; }); g.userData.anim = setInterval(function () { k = (k + 1) % ims.length; if (ims[k].complete) { tx.image = ims[k]; tx.needsUpdate = true; } }, 350); }
            res(norm(g, 1.2));
          }; img.onerror = function () { res(norm(pixelBot(), 1)); }; img.src = it.imgs[0];
        });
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
      if (!OPTS.projetor && m.id !== 'galeria' && !sep) { if (marca('vis', m.id, key)) { verMissoes(m, celebrar); refreshMis(); } }
      build(key).then(function (o) {
        if (!alive || wantKey !== key) return;
        if (shown) { shown.parent && shown.parent.remove(shown); var i = mixers.indexOf(shown.userData.mixer); if (i >= 0) mixers.splice(i, 1); }
        shown = o; shownKey = key; float.add(o); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0);
        if (o.userData.mixer) mixers.push(o.userData.mixer);
        pop = 0; showInfo(key); marcaLista(); semVerT = 0;
        if (autoLer && !sep) { var it = m.itens[key] || {}; if (it.legenda) falar(it.nome + '. ' + it.legenda, stage); }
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
      (opt.jogos || []).forEach(function (J, ji) { h += '<h4>Jogo</h4><button class="xit xjogo" data-j="' + ji + '"><span>🎮 ' + esc(J.titulo) + '<small>Usa as faces do cubo</small></span></button>'; });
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
        var b = e.target.closest('[data-k],[data-j],[data-ms]'); if (!b) return;
        if (b.dataset.j != null) return pack(m.id, +b.dataset.j);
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
      if (sep) return;
      var it = m.itens[key] || {}; info.hidden = false;
      var f = it.ficha ? '<div class="xficha">' + [['classe', 'Classe'], ['revestimento', 'Revestimento'], ['alimentacao', 'Alimentação'], ['locomocao', 'Locomoção'], ['reproducao', 'Reprodução'], ['habitat', 'Onde vive']]
        .filter(function (x) { return it.ficha[x[0]]; }).map(function (x) { return '<div><b>' + x[1] + '</b>' + esc(it.ficha[x[0]]) + '</div>'; }).join('') + '</div>' : '';
      info.innerHTML = '<h3>' + esc(it.nome) + '</h3>' + (it.categoria ? '<p class="xnote" style="margin:0 0 4px">' + esc(it.categoria) + '</p>' : '') + '<p>' + esc(it.legenda || '') + '</p>' +
        (it.nao ? '<p class="xnote">⚠️ ' + esc(it.nao) + '</p>' : '') + f +
        '<div class="xbar">' + (it.legenda ? '<button class="xcb xw" data-i="ouvir">🔊 Ouvir</button><button class="xcb xw' + (autoLer ? ' xon' : '') + '" data-i="auto">' + (autoLer ? '🗣️ Ler sozinho: sim' : '🗣️ Ler sozinho: não') + '</button>' : '') + (it.sabias ? '<button class="xcb xw" data-i="sab">💡 Sabias que…?</button>' : '') + (it.quiz && !OPTS.projetor ? '<button class="xcb" data-i="quiz">❓ Desafio</button>' : it.quiz ? '<button class="xcb" data-i="quiz">❓ Pergunta à turma</button>' : '') + '</div><p class="xsab" hidden></p>';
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
    });

    /* --- jogo da reciclagem: roda o cubo até ao ecoponto certo --- */
    var G = null;
    function sepNext() {
      if (!sep) return; G = G || { r: 0, ok: 0, order: conj.objetos.slice().sort(function () { return Math.random() - .5; }), t: 0, face: -1 };
      if (G.r >= Math.min(conj.rondas || 8, G.order.length)) {
        var p = Math.round(G.ok / G.r * 100); SCORE.n = G.r; SCORE.ok = G.ok; hint.style.display = ''; hint.textContent = '🏁 Acertaste ' + G.ok + ' de ' + G.r + '!'; info.hidden = false;
        info.innerHTML = '<h3>Fim do jogo</h3><p>Acertaste ' + G.ok + ' de ' + G.r + ' (' + p + '%).</p><div class="xbar"><button class="xcb" data-g="again">Jogar outra vez</button></div>'; G.end = true;
        (m.missoes || []).forEach(function (ms) { if (ms.t === 'jogo' && G.ok >= (ms.min || 0)) marca('m', m.id, ms.id); }); verMissoes(m, celebrar);
        return;
      }
      var key = G.order[G.r]; G.key = key; G.t = 0; G.lock = false; G.mov = false; G.block = faceNow; show(key); var it = m.itens[key];
      info.hidden = false; info.innerHTML = '<h3>' + (G.r + 1) + '. ' + esc(it.nome) + '</h3><p>' + esc(conj.instrucao || 'Roda o cubo até ao ecoponto certo.') + '</p><div class="xfaces">' +
        conj.faces.slice(0, 5).map(function (f, k) { return '<span><i style="background:' + FACE_COL[k] + '"></i>' + esc(m.itens[f].nome.split('·')[0]) + '</span>'; }).join('') + '</div>';
    }
    on(info, 'click', function (e) { if (e.target.closest('[data-g="again"]')) { G = null; sepNext(); } });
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
    on(stage, 'pointermove', function (e) { if (!drag || !virtCube) return; var dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY }; if (G && (Math.abs(dx) + Math.abs(dy) > 2)) G.mov = true; var q = new THREE.Quaternion().setFromEuler(new THREE.Euler(dy * .01, dx * .01, 0)); virtCube.quaternion.premultiply(q); });
    on(window, 'pointerup', function () { drag = null; });

    /* --- botões --- */
    var bar = ROOT.querySelector('.xbar');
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
        if (faceCnt >= (noCam ? 0 : 4) && f !== faceNow) { faceNow = f; if (!sep && !LG) show(conj.faces[f]); }
        if (hint.textContent.indexOf('Mostra') === 0 || hint.textContent.indexOf('💡') === 0) hint.style.display = 'none';
      } else {
        lostT += dt; if (lostT > .4) { sm.ok = false; }
        if (!noCam && src) {                                    // dicas: o cubo não é reconhecido há 8 s
          semVerT += dt; hint.style.display = '';
          if (semVerT > 8) { dicaT -= dt; if (dicaT <= 0) { dicaT = 4; hint.textContent = DICAS[dicaI++ % DICAS.length]; } }
          else if (lostT > .4) hint.textContent = 'Mostra o cubo à câmara 📦';
        }
      }
      if (sep) sepTick(got ? dt : 0, got ? faceNow : -1);
      var vis = sm.ok; float.visible = vis;
      if (vis) {
        float.position.copy(sm.p).add(new THREE.Vector3(0, .62, 0));
        var desenho = (m.itens[shownKey] || {}).tipo === 'desenho';
        if (sep) float.rotation.set(.12, (ts / 1000) * .6, 0);
        else { eu.setFromQuaternion(sm.q, 'YXZ'); float.rotation.set(0, eu.y + (desenho ? 0 : 0), 0); }
      }
      if (shown) { if (pop < 1) { pop = Math.min(1, pop + dt * 4); shown.scale.setScalar(.5 + .5 * pop); } else shown.scale.setScalar(1); if (shown.userData.spin) shown.userData.spin.rotation.y += dt * .4; }
      mixers.forEach(function (mx) { mx.update(dt); });
      renderer.render(scene, cam);
    }
    if (OPTS.semCamara) { goNoCam(); }
    else { hint.textContent = 'A ligar a câmara… (aceita o pedido de acesso)'; startCam().catch(function () { goNoCam(); hint.textContent = 'Sem câmara: arrasta o cubo com o dedo'; }); }
    if (sep) sepNext(); else if (conj.faces[0]) show(conj.faces[0]);
    requestAnimationFrame(frame);
    return {
      show: function (k) { show(k); }, get atual() { return shownKey; },
      stop: function () { alive = false; stopCam(); Lst.forEach(function (x) { x[0].removeEventListener(x[1], x[2], x[3]); }); Object.keys(cache).forEach(function (k) { cache[k].then(function (o) { if (o.userData.anim) clearInterval(o.userData.anim); }); }); urls.forEach(function (u) { try { URL.revokeObjectURL(u); } catch (e) { } }); try { renderer.dispose(); } catch (e) { } if (window.speechSynthesis) speechSynthesis.cancel(); },
      _test: { get face() { return faceNow; }, get pose() { return sm; }, detect: function () { return detect(); }, get shown() { return shownKey; }, cam: cam, THREE: THREE, get G() { return G; }, missao: missao, get prog() { return PROG; } }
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
    else if (x === 'full') { try { if (document.fullscreenElement) document.exitFullscreen(); else ROOT.requestFullscreen(); } catch (er) { } }
    else if (x === 'mute') { muted = !muted; lsSet('cpx_mudo2', muted); b.textContent = muted ? '🔇 Som' : '🔊 Som'; if (muted && window.speechSynthesis) speechSynthesis.cancel(); }
  }
  function mount(el, opts) {
    unmount(); addCss(); OPTS = opts || {}; BASE = (OPTS.base || DEF_BASE).replace(/\/$/, ''); ROOT = el; ROOT.classList.add('cpx'); ROOT.classList.toggle('xproj', !!OPTS.projetor);
    if (OPTS.projetor) { ROOT.style.background = '#dfeef2'; ROOT.style.padding = ROOT.style.padding || '10px'; }
    PROG = null; CAT = null; ROOT.addEventListener('click', onClick); menu();
  }
  function unmount() { stopAR(); clearTimeout(saveT); if (PROG && OPTS.progresso && OPTS.progresso.save && !OPTS.projetor) try { OPTS.progresso.save(PROG); } catch (e) { } if (ROOT) { ROOT.removeEventListener('click', onClick); ROOT.innerHTML = ''; ROOT.classList.remove('cpx', 'xproj'); } ROOT = null; }
  window.CuboPixel = { ver: VER, mount: mount, unmount: unmount, faceCanvas: faceCanvas, get cur() { return CUR; }, get progresso() { return PROG; } };
})();
