/* ==== Cubo Pixel · motor de realidade aumentada ====
   Módulo da app Robô Pixel (São João da Madeira). Cria window.CuboPixel = { mount(el, opts), unmount() }.
   opts: { uid, name, base (pacotes), three (endereço do three.js), gallery: () => Promise<[{title,name,imgs}]>,
           onResult({th, an, p}), onExit(), pdf (link do cubo para imprimir), fake (canvas de teste) }
   Reconhece os 6 marcadores do cubo impresso (ArUco 4x4, ids 0–5) com js-aruco2 (MIT) e desenha com three.js. */
(function () {
  if (window.CuboPixel) return;
  var VER = 'cubo1';
  var DEF_BASE = 'https://cdn.jsdelivr.net/gh/socera/cubo-pixel@f63e709';
  var DEF_THREE = 'https://cdn.jsdelivr.net/npm/three@0.170.0';
  var AR = window.__CPX_LIB.AR, POS = window.__CPX_LIB.POS;
  AR.DICTIONARIES.CUBO_PIXEL = { nBits: 16, tau: 3, codeList: [[181, 50], [15, 154], [51, 45], [153, 70], [84, 158], [121, 205]] };
  var CODES = ['1011010100110010', '0000111110011010', '0011001100101101', '1001100101000110', '0101010010011110', '0111100111001101'];
  var FACE_COL = ['#1f70d1', '#f2c218', '#2ea64a', '#d9332b', '#7a4f2e', '#8c5cd6'];
  var FACE_NOME = ['azul', 'amarela', 'verde', 'vermelha', 'castanha', 'roxa'];
  var MK = 0.7; // marcador (4,2 cm) / lado do cubo (6 cm)

  /* ---------- estilo ---------- */
  var css = '.cpx{--or:#e8792b;--bl:#17323f;color:#17323f;font-family:Nunito,system-ui,sans-serif}.cpx *{box-sizing:border-box}' +
    '.cpx .xctop{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px}' +
    '.cpx .xctop h2{margin:0;font:800 clamp(24px,4vw,34px)/1.05 "Baloo 2",Nunito,sans-serif}.cpx .xctop h2 b{color:var(--or)}' +
    '.cpx .xcb{font:800 16px "Baloo 2",Nunito,sans-serif;border:0;border-radius:12px;padding:8px 16px;min-height:46px;cursor:pointer;background:var(--or);color:#fff}' +
    '.cpx .xcb.xg{background:#2f5870}.cpx .xcb.xw{background:#fff;color:#17323f;border:2px solid #d5e2e6}.cpx .xcb:disabled{opacity:.5}' +
    '.cpx .xcgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,200px),1fr));gap:12px}' +
    '.cpx .xcc{background:#fff;border:2px solid #d5e2e6;border-radius:18px;padding:14px;cursor:pointer;text-align:left;font:inherit;color:inherit;border-left:8px solid var(--c,#e8792b)}' +
    '.cpx .xcc:hover,.cpx .xcc:focus-visible{border-color:var(--or);outline:none}.cpx .xcc .xci{font-size:34px}.cpx .xcc h3{margin:4px 0 0;font:800 21px "Baloo 2",sans-serif}.cpx .xcc p{margin:2px 0 0;color:#4b6674;font-size:14px}' +
    '.cpx .xnote{color:#4b6674;font-size:14px;margin:8px 2px}.cpx .xmsg{padding:10px 14px;border-radius:12px;background:#eef4f5;margin:8px 0}.cpx .xmsg.xbad{background:#fde3df}' +
    '.cpx .xstage{position:relative;background:#0b1620;border-radius:16px;overflow:hidden;width:100%;touch-action:none;user-select:none}' +
    '.cpx .xstage video,.cpx .xstage canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.cpx .xstage.xmir video,.cpx .xstage.xmir canvas.xgl,.cpx .xstage.xmir canvas.xfk{transform:scaleX(-1)}' +
    '.cpx .xhint{position:absolute;left:50%;top:12px;transform:translateX(-50%);background:#17323fdd;color:#fff;border-radius:12px;padding:6px 14px;font-weight:800;font-size:15px;pointer-events:none;white-space:nowrap}' +
    '.cpx .xchip{position:absolute;right:10px;bottom:10px;border-radius:12px;padding:6px 12px;font-weight:800;color:#fff;pointer-events:none}' +
    '.cpx .xring{position:absolute;left:50%;top:50%;width:90px;height:90px;margin:-45px 0 0 -45px;border-radius:50%;pointer-events:none;background:conic-gradient(#ffd23f var(--p,0%),#ffffff33 0)}' +
    '.cpx .xbar{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.cpx .xinfo{background:#fff;border:2px solid #d5e2e6;border-radius:16px;padding:12px 14px;margin-top:8px}' +
    '.cpx .xinfo h3{margin:0 0 4px;font:800 22px "Baloo 2",sans-serif}.cpx .xinfo p{margin:0 0 6px}.cpx .xinfo .xsab{background:#fff7d6;border-radius:10px;padding:8px 10px;color:#5b4a00}' +
    '.cpx .xficha{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;margin-top:6px}.cpx .xficha div{background:#eef4f5;border-radius:10px;padding:6px 8px;font-size:14px}.cpx .xficha b{display:block;color:var(--or);font-size:12px;text-transform:uppercase}' +
    '.cpx .xmodal{position:absolute;inset:0;background:#0b1620cc;display:flex;align-items:center;justify-content:center;padding:14px}.cpx .xmodal>div{background:#fff;border-radius:18px;padding:16px;max-width:420px;width:100%}' +
    '.cpx .xmodal h3{margin:0 0 10px;font:800 21px "Baloo 2",sans-serif}.cpx .xmodal .xop{display:block;width:100%;margin:6px 0;text-align:left}.cpx .xmodal .xop.xok{background:#2fa66a}.cpx .xmodal .xop.xno{background:#e0533d}' +
    '.cpx .xfaces{display:flex;gap:6px;flex-wrap:wrap}.cpx .xfaces span{display:inline-flex;align-items:center;gap:4px;font-size:13px;background:#eef4f5;border-radius:8px;padding:3px 8px}.cpx .xfaces i{width:14px;height:14px;border-radius:4px;display:inline-block}';
  function addCss() { if (document.getElementById('cpxCss')) return; var s = document.createElement('style'); s.id = 'cpxCss'; s.textContent = css; document.head.appendChild(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- estado ---------- */
  var ROOT = null, OPTS = {}, BASE = DEF_BASE, T = null, CUR = null, CAT = null, MAN = {}, SCORE = null;
  var muted = false; try { muted = localStorage.getItem('cpx_mudo') === '1'; } catch (e) { }

  /* ---------- three.js, carregado só quando é preciso (fica em cache no navegador) ---------- */
  function loadThree() {
    if (T) return Promise.resolve(T);
    var p = OPTS.importThree ? OPTS.importThree() : Promise.all([
      import(/* @vite-ignore */ (OPTS.three || DEF_THREE) + '/+esm'),
      import((OPTS.three || DEF_THREE) + '/examples/jsm/loaders/GLTFLoader.js/+esm'),
      import((OPTS.three || DEF_THREE) + '/examples/jsm/libs/meshopt_decoder.module.js/+esm')
    ]).then(function (m) { return { THREE: m[0], GLTFLoader: m[1].GLTFLoader, MeshoptDecoder: m[2].MeshoptDecoder }; });
    return p.then(function (x) { T = x; return T; });
  }
  function getJSON(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }); }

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

  /* ---------- geometria do cubo: referencial de cada face (x, y no papel; n para fora) ---------- */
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

  /* ---------- menu principal ---------- */
  function top(title, back) {
    return '<div class="xctop"><button class="xcb xg" data-x="' + back + '">← ' + (back === 'exit' ? 'Voltar' : 'Pacotes') + '</button><h2>' + title + '</h2>' +
      '<button class="xcb xg" data-x="mute">' + (muted ? '🔇 Som' : '🔊 Som') + '</button></div>';
  }
  function menu() {
    stopAR(); ROOT.innerHTML = top('Cubo <b>Pixel</b>', 'exit') + '<p class="xmsg">A carregar os pacotes…</p>';
    (CAT ? Promise.resolve(CAT) : getJSON(BASE + '/pacotes/catalogo.json').then(function (c) { CAT = c; return c; })).then(function (c) {
      var h = top('Cubo <b>Pixel</b>', 'exit') + '<p class="xnote">Escolhe o que queres ver no teu cubo. Depois mostra o cubo à câmara!</p><div class="xcgrid">';
      c.pacotes.forEach(function (p) { h += '<button class="xcc" style="--c:' + esc(p.cor) + '" data-p="' + esc(p.id) + '"><span class="xci">' + esc(p.icone) + '</span><h3>' + esc(p.titulo) + '</h3><p>' + esc(p.descricao) + '</p></button>'; });
      h += '<button class="xcc" style="--c:#8c5cd6" data-p="__galeria"><span class="xci">🎨</span><h3>Desenhos da turma</h3><p>Os desenhos da galeria aparecem no teu cubo.</p></button></div>' +
        '<p class="xnote">Ainda não tens cubo? ' + (OPTS.pdf ? '<a href="' + esc(OPTS.pdf) + '" target="_blank" rel="noopener">Imprime o Cubo Pixel</a> ou ' : '') + 'escolhe um pacote e usa o modo <b>sem câmara</b>.</p>';
      ROOT.innerHTML = h;
    }).catch(function () { ROOT.innerHTML = top('Cubo <b>Pixel</b>', 'exit') + '<p class="xmsg xbad">Não foi possível abrir o Cubo Pixel: a ligação à internet está fraca. Tenta daqui a pouco.</p>'; });
  }
  function pack(id) {
    stopAR();
    if (id === '__galeria') return galeria();
    ROOT.innerHTML = top('A abrir…', 'menu') + '<p class="xmsg">A carregar o pacote…</p>';
    (MAN[id] ? Promise.resolve(MAN[id]) : getJSON(BASE + '/pacotes/' + id + '/manifest.json').then(function (m) { m._dir = BASE + '/pacotes/' + id + '/'; MAN[id] = m; return m; })).then(function (m) {
      var h = top(esc(m.icone) + ' ' + esc(m.titulo), 'menu') + '<p class="xnote">' + esc(m.descricao) + '</p><div class="xcgrid">';
      m.conjuntos.forEach(function (c, i) {
        var fl = c.faces.map(function (f, k) { var it = m.itens[f]; return '<span><i style="background:' + FACE_COL[k] + '"></i>' + esc(it ? it.nome : f) + '</span>'; }).join('');
        h += '<button class="xcc" style="--c:' + esc(m.cor) + '" data-c="' + i + '"><h3>' + esc(c.titulo) + '</h3>' + (c.instrucao ? '<p>' + esc(c.instrucao) + '</p>' : '') + '<div class="xfaces" style="margin-top:6px">' + fl + '</div></button>';
      });
      ROOT.innerHTML = h + '</div>';
      ROOT.querySelectorAll('[data-c]').forEach(function (b) { b.onclick = function () { startAR(m, m.conjuntos[+b.dataset.c]); }; });
    }).catch(function () { ROOT.innerHTML = top('Pacote', 'menu') + '<p class="xmsg xbad">Não foi possível abrir este pacote agora. Verifica a ligação à internet.</p>'; });
  }
  function galeria() {
    ROOT.innerHTML = top('🎨 Desenhos da turma', 'menu') + '<p class="xmsg">A carregar os desenhos…</p>';
    var g = OPTS.gallery ? OPTS.gallery() : Promise.resolve([]);
    g.then(function (list) {
      list = (list || []).filter(function (x) { return x && x.imgs && x.imgs.length; }).slice(0, 6);
      if (!list.length) { ROOT.innerHTML = top('🎨 Desenhos da turma', 'menu') + '<p class="xmsg">Ainda não há desenhos na galeria. Faz um desenho na secção «Desenho» e envia-o para a galeria!</p>'; return; }
      var m = { id: 'galeria', titulo: 'Desenhos da turma', icone: '🎨', cor: '#8c5cd6', _dir: '', itens: {} }, faces = [];
      list.forEach(function (d, i) { var k = 'd' + i; faces.push(k); m.itens[k] = { nome: d.title || 'Desenho', tipo: 'desenho', imgs: d.imgs, legenda: 'Desenho de ' + (d.name || 'um colega') + '.' }; });
      while (faces.length < 6) faces.push(faces[faces.length % list.length]);
      startAR(m, { titulo: 'Galeria da turma', faces: faces });
    }).catch(function () { ROOT.innerHTML = top('🎨 Desenhos da turma', 'menu') + '<p class="xmsg xbad">Não foi possível ler a galeria agora.</p>'; });
  }

  /* ---------- palco de realidade aumentada ---------- */
  function startAR(m, conj) {
    var sep = conj.modo === 'separar';
    ROOT.innerHTML = '<div class="xctop"><button class="xcb xg" data-x="pack" data-id="' + esc(m.id) + '">← ' + esc(m.titulo) + '</button><h2>' + esc(conj.titulo) + '</h2><button class="xcb xg" data-x="mute">' + (muted ? '🔇 Som' : '🔊 Som') + '</button></div>' +
      '<div class="xstage"><p class="xhint">A preparar…</p></div>' +
      '<div class="xbar"><button class="xcb xw" data-v="modo">' + (sep ? '' : '✋ Segurar') + '</button><button class="xcb xw" data-v="cam">📷 Mudar câmara</button><button class="xcb xw" data-v="nocam">🖐️ Sem câmara</button>' + (m._dir ? '<button class="xcb xw" data-v="prep">⬇️ Preparar pacote</button>' : '') + '</div>' +
      '<div class="xinfo" hidden></div>';
    if (sep) ROOT.querySelector('[data-v="modo"]').remove();
    var stage = ROOT.querySelector('.xstage'), hint = ROOT.querySelector('.xhint'), info = ROOT.querySelector('.xinfo');
    stage.style.aspectRatio = '4 / 3';
    loadThree().then(function (L) { if (!ROOT || !stage.isConnected) return; CUR = arSession(L, m, conj, stage, hint, info); })
      .catch(function () { hint.textContent = 'Sem ligação: não foi possível carregar o 3D.'; });
  }
  function stopAR() { if (CUR) { try { CUR.stop(); } catch (e) { } CUR = null; } reportScore(); }
  function reportScore() {
    if (SCORE && SCORE.n && OPTS.onResult) { try { OPTS.onResult({ th: 'Cubo Pixel · ' + SCORE.pack, an: SCORE.conj, p: Math.round(SCORE.ok / SCORE.n * 100) }); } catch (e) { } }
    SCORE = null;
  }

  function arSession(L, m, conj, stage, hint, info) {
    var THREE = L.THREE, alive = true, Lst = [];
    function on(t, ev, fn, o) { t.addEventListener(ev, fn, o); Lst.push([t, ev, fn, o]); }
    SCORE = { pack: m.titulo, conj: conj.titulo, ok: 0, n: 0 };
    var sep = conj.modo === 'separar';
    var DW = 320, DH = 240, F = DW * 0.9; // resolução de deteção e distância focal (em píxeis)
    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.domElement.className = 'xgl'; stage.appendChild(renderer.domElement);
    var scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(2 * Math.atan(DH / 2 / F) * 180 / Math.PI, DW / DH, .05, 200);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x667788, 2.2)); var dl = new THREE.DirectionalLight(0xffffff, 2); dl.position.set(2, 4, 3); scene.add(dl);
    var anchor = new THREE.Group(); anchor.matrixAutoUpdate = false; scene.add(anchor);       // segue o cubo (rotação completa)
    var float = new THREE.Group(); scene.add(float);                                           // flutua por cima do cubo, sempre direito
    var virtCube = null, mode = 'faces', faceNow = -1, faceCand = -1, faceCnt = 0, lostT = 0, seen = false;
    var loader = new L.GLTFLoader(); loader.setMeshoptDecoder(L.MeshoptDecoder);
    var cache = {}, mixers = [], clock = new THREE.Clock();
    var det = new AR.Detector({ dictionaryName: 'CUBO_PIXEL', maxHammingDistance: 3 }), posit = new POS.Posit(MK, F);
    var dc = document.createElement('canvas'); dc.width = DW; dc.height = DH; var dg = dc.getContext('2d', { willReadFrequently: true });
    var HW = 480, HH = 360, hc = document.createElement('canvas'); hc.width = HW; hc.height = HH; var hg = hc.getContext('2d', { willReadFrequently: true });
    var src = null, video = null, stream = null, facing = 'environment', noCam = false;
    var sm = { p: new THREE.Vector3(), q: new THREE.Quaternion(), ok: false };

    function resize() { var r = stage.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); }
    resize(); on(window, 'resize', resize);

    /* --- conteúdo de cada face --- */
    function norm(o, size) {
      var b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), k = size / Math.max(s.x, s.y, s.z || 1e-6);
      var g = new THREE.Group(); o.position.sub(c); o.position.y += s.y / 2; g.add(o); g.scale.setScalar(k);
      var w = new THREE.Group(); w.add(g); w.userData.h = s.y * k; return w;   // w: escala da animação de entrada; g: tamanho normalizado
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
    function build(key) {
      if (cache[key]) return cache[key];
      var it = m.itens[key] || {}, P;
      if (it.tipo === 'esfera') {
        P = new Promise(function (res) {
          new THREE.TextureLoader().load(m._dir + it.textura, function (tx) {
            tx.colorSpace = THREE.SRGBColorSpace; var g = new THREE.Group(), mat = it.brilho ? new THREE.MeshBasicMaterial({ map: tx }) : new THREE.MeshStandardMaterial({ map: tx, roughness: .9 });
            var sph = new THREE.Mesh(new THREE.SphereGeometry(.5, 40, 28), mat); sph.position.y = .5; g.add(sph); g.userData.spin = sph;
            if (it.inclinacao) sph.rotation.z = it.inclinacao * Math.PI / 180;
            if (it.aneis) new THREE.TextureLoader().load(m._dir + it.aneis, function (rt) {
              rt.colorSpace = THREE.SRGBColorSpace; var geo = new THREE.RingGeometry(.62, 1.05, 64, 1), pos = geo.attributes.position, uv = geo.attributes.uv, v = new THREE.Vector3();
              for (var i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); uv.setXY(i, (v.length() - .62) / .43, .5); }
              var ring = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: rt, transparent: true, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2 + .45; ring.position.y = .5; g.add(ring);
            });
            res(norm(g, it.aneis ? 1.3 : 1.05));
          }, undefined, function () { res(norm(pixelBot(), 1)); });
        });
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
        P = loader.loadAsync(m._dir + it.modelo).then(function (gl) {
          var g = norm(gl.scene, it.tipo === 'cena' ? 1.5 : 1.15);
          if (gl.animations && gl.animations.length) { var mx = new THREE.AnimationMixer(gl.scene); gl.animations.forEach(function (a) { mx.clipAction(a).play(); }); g.userData.mixer = mx; }
          return g;
        }).catch(function () { return norm(pixelBot(), 1); });
      } else P = Promise.resolve(norm(pixelBot(), 1));
      cache[key] = P; return P;
    }
    var shown = null, shownKey = null, wantKey = null;
    function show(key) {
      if (key === wantKey) return; wantKey = key;
      build(key).then(function (o) {
        if (!alive || wantKey !== key) return;
        if (shown) { shown.parent && shown.parent.remove(shown); var i = mixers.indexOf(shown.userData.mixer); if (i >= 0) mixers.splice(i, 1); }
        shown = o; shownKey = key; (mode === 'segurar' ? anchor : float).add(o); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0);
        if (o.userData.mixer) mixers.push(o.userData.mixer);
        o.scale.multiplyScalar(1); pop = 0; showInfo(key);
      });
    }
    var pop = 1;

    /* --- painel de informação --- */
    function showInfo(key) {
      if (sep) return;
      var it = m.itens[key] || {}; info.hidden = false;
      var f = it.ficha ? '<div class="xficha">' + [['classe', 'Classe'], ['revestimento', 'Revestimento'], ['alimentacao', 'Alimentação'], ['locomocao', 'Locomoção'], ['reproducao', 'Reprodução'], ['habitat', 'Onde vive']]
        .filter(function (x) { return it.ficha[x[0]]; }).map(function (x) { return '<div><b>' + x[1] + '</b>' + esc(it.ficha[x[0]]) + '</div>'; }).join('') + '</div>' : '';
      info.innerHTML = '<h3>' + esc(it.nome) + '</h3>' + (it.categoria ? '<p class="xnote" style="margin:0 0 4px">' + esc(it.categoria) + '</p>' : '') + '<p>' + esc(it.legenda || '') + '</p>' +
        (it.nao ? '<p class="xnote">⚠️ ' + esc(it.nao) + '</p>' : '') + f +
        '<div class="xbar">' + (it.legenda ? '<button class="xcb xw" data-i="ouvir">🔊 Ouvir</button>' : '') + (it.sabias ? '<button class="xcb xw" data-i="sab">💡 Sabias que…?</button>' : '') + (it.quiz ? '<button class="xcb" data-i="quiz">❓ Desafio</button>' : '') + '</div><p class="xsab" hidden></p>';
    }
    function say(t) {
      if (muted || !window.speechSynthesis) return; try {
        speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(t), vs = speechSynthesis.getVoices();
        u.voice = vs.filter(function (v) { return /^pt-PT/i.test(v.lang); })[0] || vs.filter(function (v) { return /^pt/i.test(v.lang); })[0] || null; u.lang = 'pt-PT'; u.rate = .95; speechSynthesis.speak(u);
      } catch (e) { }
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
      };
    }
    on(info, 'click', function (e) {
      var b = e.target.closest('[data-i]'); if (!b) return; var it = m.itens[shownKey] || {};
      if (b.dataset.i === 'ouvir') say(it.nome + '. ' + it.legenda);
      if (b.dataset.i === 'sab') { var p = info.querySelector('.xsab'); p.hidden = false; p.textContent = '💡 ' + it.sabias; say(it.sabias); }
      if (b.dataset.i === 'quiz') quiz(shownKey);
    });

    /* --- jogo da reciclagem: roda o cubo até ao ecoponto certo --- */
    var G = null;
    function sepNext() {
      if (!sep) return; G = G || { r: 0, ok: 0, order: conj.objetos.slice().sort(function () { return Math.random() - .5; }), t: 0, face: -1 };
      if (G.r >= Math.min(conj.rondas || 8, G.order.length)) {
        var p = Math.round(G.ok / G.r * 100); SCORE.n = G.r; SCORE.ok = G.ok; hint.textContent = '🏁 Acertaste ' + G.ok + ' de ' + G.r + '!'; info.hidden = false;
        info.innerHTML = '<h3>Fim do jogo</h3><p>Acertaste ' + G.ok + ' de ' + G.r + ' (' + p + '%).</p><div class="xbar"><button class="xcb" data-g="again">Jogar outra vez</button></div>'; G.end = true; return;
      }
      var key = G.order[G.r]; G.key = key; G.t = 0; G.lock = false; G.block = faceNow; show(key); var it = m.itens[key];
      info.hidden = false; info.innerHTML = '<h3>' + (G.r + 1) + '. ' + esc(it.nome) + '</h3><p>' + esc(conj.instrucao || 'Roda o cubo até ao ecoponto certo.') + '</p><div class="xfaces">' +
        conj.faces.slice(0, 5).map(function (f, k) { return '<span><i style="background:' + FACE_COL[k] + '"></i>' + esc(m.itens[f].nome.split('·')[0]) + '</span>'; }).join('') + '</div>';
    }
    on(info, 'click', function (e) { if (e.target.closest('[data-g="again"]')) { G = null; sepNext(); } });
    var ring = null, chip = null;
    function sepTick(dt, face) {
      if (!G || G.end || G.lock) return;
      if (face === G.block) { G.t = 0; setRing(0); setChip(face); return; }          // primeiro tem de rodar o cubo
      if (G.block !== -9) G.block = -9;
      if (face < 0 || face > 4) { G.t = 0; G.face = face; setRing(0); setChip(face); return; }
      if (face !== G.face) { G.face = face; G.t = 0; } G.t += dt; setChip(face); setRing(Math.min(1, G.t / (conj.tempo_confirmar_s || 1.5)));
      if (G.t >= (conj.tempo_confirmar_s || 1.5)) {
        G.lock = true; var it = m.itens[G.key], right = conj.faces[face] === it.destino; G.r++; if (right) G.ok++;
        setRing(0); right ? (beep(660, .1), setTimeout(function () { beep(990, .12); }, 90)) : beep(160, .25);
        var dest = m.itens[it.destino]; info.innerHTML = '<h3>' + (right ? '🎉 Certo!' : '🙈 Ups!') + '</h3><p>' + esc(it.nome) + ' → <b>' + esc(dest.nome) + '</b>. ' + esc(it.dica || '') + '</p>';
        say((right ? 'Certo! ' : 'Ups! ') + it.nome + ' vai para o ' + dest.nome.split('·')[0] + '. ' + (it.dica || ''));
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
      noCam = true; stopCam(); stage.classList.remove('xmir'); stage.style.background = 'radial-gradient(circle at 50% 40%,#2f5870,#0b1620)'; hint.textContent = 'Arrasta o cubo com o dedo para o rodar';
      if (!virtCube) {
        virtCube = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), [1, 3, 4, 5, 0, 2].map(function (i) { var t = new THREE.CanvasTexture(faceCanvas(i, 256)); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t }); }));
        virtCube.matrixAutoUpdate = true;
      }
      scene.add(virtCube); virtCube.position.set(0, -.55, -4.6); virtCube.rotation.set(.35, -.5, 0);
    }
    /* box: ordem dos materiais do three = +x,-x,+y,-y,+z,-z = faces 1(R),3(L),4(T),5(D),0(F),2(B); as texturas de T e D precisam de rodar */
    var drag = null;
    on(stage, 'pointerdown', function (e) { if (!noCam || e.target.closest('.xmodal')) return; drag = { x: e.clientX, y: e.clientY }; stage.setPointerCapture && stage.setPointerCapture(e.pointerId); });
    on(stage, 'pointermove', function (e) { if (!drag || !virtCube) return; var dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY }; var q = new THREE.Quaternion().setFromEuler(new THREE.Euler(dy * .01, dx * .01, 0)); virtCube.quaternion.premultiply(q); });
    on(window, 'pointerup', function () { drag = null; });

    /* --- botões --- */
    var bar = ROOT.querySelector('.xbar');
    on(bar, 'click', function (e) {
      var b = e.target.closest('[data-v]'); if (!b) return; var v = b.dataset.v;
      if (v === 'modo') { mode = mode === 'faces' ? 'segurar' : 'faces'; b.textContent = mode === 'faces' ? '✋ Segurar' : '🎲 Faces'; if (shown) { (mode === 'segurar' ? anchor : float).add(shown); shown.position.set(0, 0, 0); shown.rotation.set(0, 0, 0); } hint.textContent = mode === 'segurar' ? 'Roda o cubo para veres de todos os lados' : 'Roda o cubo: cada face mostra outra coisa'; }
      if (v === 'cam') { if (noCam) { noCam = false; stage.style.background = ''; if (virtCube) scene.remove(virtCube); } facing = facing === 'environment' ? 'user' : 'environment'; stopCam(); startCam().catch(function () { goNoCam(); }); }
      if (v === 'nocam') goNoCam();
      if (v === 'prep') { b.disabled = true; b.textContent = '⬇️ A preparar…'; Promise.all(Object.keys(m.itens).map(function (k) { return build(k).catch(function () { }); })).then(function () { b.textContent = '✅ Pacote pronto'; }); }
    });

    /* --- ciclo: deteção + desenho --- */
    var S3 = new THREE.Matrix4().makeScale(1, 1, -1), Mk = new THREE.Matrix4(), C = new THREE.Matrix4(), tmpP = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3();
    var faceV = FACES.map(function (f) { return new THREE.Vector3().fromArray(f.n); }), FI = faceMats(THREE);
    function detect() {
      var vw = src.videoWidth || src.width, vh = src.videoHeight || src.height; if (!vw || !vh) return null;
      // recorte com a mesma proporção 4:3 do palco (object-fit: cover)
      var sw = vw, sh = vw * 3 / 4; if (sh > vh) { sh = vh; sw = vh * 4 / 3; }
      dg.drawImage(src, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, DW, DH);
      var mk = det.detect(dg.getImageData(0, 0, DW, DH)), k0 = 1;
      // há candidatos mas nenhum se leu: o cubo está longe ou inclinado → tenta com mais resolução
      if (!mk.length && det.candidates.length) { hg.drawImage(src, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, HW, HH); mk = det.detect(hg.getImageData(0, 0, HW, HH)); k0 = DW / HW; }
      if (!mk.length) return null;
      if (k0 !== 1) mk.forEach(function (k) { k.corners.forEach(function (c) { c.x *= k0; c.y *= k0; }); });
      var best = null, ba = 0;
      mk.forEach(function (k) { if (k.id > 5) return; var c = k.corners, a = Math.abs((c[2].x - c[0].x) * (c[3].y - c[1].y) - (c[3].x - c[1].x) * (c[2].y - c[0].y)); if (a > ba) { ba = a; best = k; } });
      if (!best || ba < 120) return null;
      var pts = best.corners.map(function (c) { return { x: c.x - DW / 2, y: DH / 2 - c.y }; });
      var pose = posit.pose(pts), R = pose.bestRotation, t = pose.bestTranslation;
      Mk.set(R[0][0], R[0][1], R[0][2], t[0], R[1][0], R[1][1], R[1][2], t[1], R[2][0], R[2][1], R[2][2], t[2], 0, 0, 0, 1);
      Mk.premultiply(S3).multiply(S3);                       // referencial do POSIT (z para a frente) → three (z para trás)
      return C.copy(Mk).multiply(FI[best.id]);               // marcador → centro do cubo
    }
    function visibleFace(mat) {
      var q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(); mat.decompose(p, q, s); var toCam = p.clone().negate().normalize(), bi = -1, bd = -2;
      faceV.forEach(function (n, i) { var d = n.clone().applyQuaternion(q).dot(toCam); if (d > bd) { bd = d; bi = i; } }); return bi;
    }
    var last = 0;
    function frame(ts) {
      if (!alive) return; requestAnimationFrame(frame); var dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts;
      var got = null;
      if (noCam && virtCube) { virtCube.updateMatrix(); got = virtCube.matrix; }
      else if (src) { try { got = detect(); } catch (e) { got = null; } }
      if (got) {
        got.decompose(tmpP, tmpQ, tmpS);
        if (!sm.ok) { sm.p.copy(tmpP); sm.q.copy(tmpQ); sm.ok = true; } else { sm.p.lerp(tmpP, .55); sm.q.slerp(tmpQ, .55); }
        lostT = 0; seen = true; var f = visibleFace(got); if (f === faceCand) faceCnt++; else { faceCand = f; faceCnt = 0; }
        if (faceCnt >= (noCam ? 0 : 4) && f !== faceNow) { faceNow = f; if (!sep && mode === 'faces') show(conj.faces[f]); }
        if (mode === 'segurar' && !shown && !sep) show(conj.faces[faceNow < 0 ? 0 : faceNow]);
        if (hint.textContent.indexOf('Mostra') === 0) hint.style.display = 'none';
      } else { lostT += dt; if (lostT > .4) { sm.ok = false; if (!noCam) { hint.style.display = ''; hint.textContent = 'Mostra o cubo à câmara 📦'; } } }
      if (sep) sepTick(got ? dt : 0, got ? faceNow : -1);
      var vis = sm.ok; anchor.visible = float.visible = vis;
      if (vis) {
        anchor.matrix.compose(sm.p, sm.q, new THREE.Vector3(1, 1, 1));
        var cs = 1; float.position.copy(sm.p).add(new THREE.Vector3(0, .62 * cs, 0)); var desenho = (m.itens[shownKey] || {}).tipo === 'desenho'; float.rotation.set(.12, desenho ? Math.sin(ts / 1400) * .5 : (ts / 1000) * .6, 0);
        if (mode === 'segurar' && shown) { shown.position.set(0, -(shown.userData.h || 1) * .7, 0); }
      }
      if (shown) { var big = mode === 'segurar' ? 1.4 : 1; if (pop < 1) { pop = Math.min(1, pop + dt * 4); shown.scale.setScalar((.5 + .5 * pop) * big); } else shown.scale.setScalar(big); if (shown.userData.spin && mode === 'segurar') shown.userData.spin.rotation.y += dt * .5; }
      mixers.forEach(function (mx) { mx.update(dt); });
      renderer.render(scene, cam);
    }
    hint.textContent = 'A ligar a câmara… (aceita o pedido de acesso)';
    startCam().catch(function () { goNoCam(); hint.textContent = 'Sem câmara: arrasta o cubo com o dedo'; });
    if (sep) sepNext(); else show(conj.faces[0]);
    requestAnimationFrame(frame);
    return {
      stop: function () { alive = false; stopCam(); Lst.forEach(function (x) { x[0].removeEventListener(x[1], x[2], x[3]); }); Object.keys(cache).forEach(function (k) { cache[k].then(function (o) { if (o.userData.anim) clearInterval(o.userData.anim); }); }); try { renderer.dispose(); } catch (e) { } if (window.speechSynthesis) speechSynthesis.cancel(); },
      _test: { get face() { return faceNow; }, get pose() { return sm; }, detect: function () { return detect(); }, get shown() { return shownKey; }, cam: cam, THREE: THREE, get G() { return G; } }
    };
  }

  /* ---------- montar / desmontar ---------- */
  function onClick(e) {
    var b = e.target.closest('[data-x],[data-p]'); if (!b || !ROOT || !ROOT.contains(b)) return;
    if (b.dataset.p) return pack(b.dataset.p);
    var x = b.dataset.x;
    if (x === 'exit') { var f = OPTS.onExit; unmount(); if (f) f(); }
    else if (x === 'menu') menu();
    else if (x === 'pack') pack(b.dataset.id);
    else if (x === 'mute') { muted = !muted; try { localStorage.setItem('cpx_mudo', muted ? '1' : ''); } catch (er) { } b.textContent = muted ? '🔇 Som' : '🔊 Som'; }
  }
  function mount(el, opts) { unmount(); addCss(); OPTS = opts || {}; BASE = OPTS.base || DEF_BASE; ROOT = el; ROOT.classList.add('cpx'); ROOT.addEventListener('click', onClick); menu(); }
  function unmount() { stopAR(); if (ROOT) { ROOT.removeEventListener('click', onClick); ROOT.innerHTML = ''; ROOT.classList.remove('cpx'); } ROOT = null; }
  window.CuboPixel = { ver: VER, mount: mount, unmount: unmount, faceCanvas: faceCanvas, get cur() { return CUR; } };
})();
