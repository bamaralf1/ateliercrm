// Comparador de Pintura — confronta a foto de uma referência com a foto da tela
// Análise local (canvas): valores, cor, contraste, paletas, mapa de diferenças e diagnóstico.
export class ComparadorView extends BaseView {
  constructor(dataStore, router) {
    super(dataStore, router);
    this.ref = null;
    this.pai = null;
    this.refUrl = '';
    this.paiUrl = '';
    this.modo = 'lado';
    this.grade = false;
    this.cortinaPct = 50;
    this.difUrl = '';
    this.analise = null;
    this.zoom = { s: 1, x: 0, y: 0 };
    this._arrasto = null;
    this._pontos = new Map();
    this._distAnterior = 0;
  }

  render() {
    return `
      <div class="view-cabecalho">
        <div>
          <h2>Comparador de Pintura</h2>
          <p class="subtitulo">Referência × sua tela · valores, cor, contraste e composição · tudo processado no navegador</p>
        </div>
        <div class="cmp-cabecalho-acoes">
          <button class="btn-secundario" id="cmpLimpar"><i data-lucide="rotate-ccw"></i> Limpar</button>
        </div>
      </div>

      <div class="cmp-layout">
        <section class="cmp-area">
          <div class="cmp-uploads">
            <label class="cmp-drop" id="cmpDropRef" tabindex="0">
              <img id="cmpThumbRef" alt="Prévia da referência">
              <span class="cmp-drop-texto"><b>Referência</b><small>Clique ou arraste a imagem</small></span>
              <input type="file" accept="image/*" hidden>
            </label>
            <label class="cmp-drop" id="cmpDropPai" tabindex="0">
              <img id="cmpThumbPai" alt="Prévia da sua pintura">
              <span class="cmp-drop-texto"><b>Sua pintura</b><small>Clique ou arraste a foto da tela</small></span>
              <input type="file" accept="image/*" hidden>
            </label>
          </div>

          <div class="cmp-barra">
            <div class="cmp-modos" id="cmpModos">
              <button type="button" data-cmp-modo="lado" class="ativo">Lado a lado</button>
              <button type="button" data-cmp-modo="cortina">Cortina</button>
              <button type="button" data-cmp-modo="valores">Valores</button>
              <button type="button" data-cmp-modo="dif">Diferenças</button>
            </div>
            <div class="cmp-ferramentas">
              <button type="button" id="cmpZoomOut" aria-label="Diminuir zoom">−</button>
              <span class="cmp-zoom-label" id="cmpZoomLabel">100%</span>
              <button type="button" id="cmpZoomIn" aria-label="Aumentar zoom">+</button>
              <button type="button" id="cmpAjustar">Ajustar</button>
              <button type="button" id="cmpGrade">Grade 3×3</button>
            </div>
          </div>

          <div class="cmp-cortina" id="cmpCortinaBarra" style="display:none">
            <span>Arraste a cortina:</span>
            <input type="range" id="cmpCortina" min="0" max="100" value="50">
          </div>

          <div class="cmp-view" id="cmpView">
            <div class="cmp-vazio">
              Carregue as duas imagens para começar.<br>
              Use a roda do mouse para zoom e arraste para mover; os dois lados andam juntos.
            </div>
          </div>

          <div class="cmp-legenda" id="cmpLegenda" style="display:none">
            <span><i style="background:#ff9628"></i>sua pintura mais clara</span>
            <span><i style="background:#3c8cff"></i>sua pintura mais escura</span>
            <span><i style="background:#c83cc8"></i>mesmo valor, cor diferente</span>
          </div>
        </section>

        <aside class="cmp-lateral" id="cmpResultado">
          <div class="painel cmp-card">
            <h3 class="cmp-card-titulo">Resultado</h3>
            <p class="cmp-texto-suave">A análise aparece aqui quando as duas imagens estiverem carregadas.</p>
            <ul class="cmp-passos">
              <li><span class="cmp-passo-num">1</span> Fotografe a tela sob luz uniforme, sem reflexo no verniz.</li>
              <li><span class="cmp-passo-num">2</span> Enquadre a foto igual à referência.</li>
              <li><span class="cmp-passo-num">3</span> Compare primeiro os valores (modo Valores) e só depois a cor.</li>
            </ul>
            <p class="cmp-privacidade"><i data-lucide="shield-check"></i> Nenhuma imagem sai do seu aparelho.</p>
          </div>
        </aside>
      </div>
    `;
  }

  aposRenderizar() {
    this.removerListeners();
    this._arrasto = null;
    this._pontos = new Map();
    this._distAnterior = 0;

    this._ligarDrop('cmpDropRef', 'ref');
    this._ligarDrop('cmpDropPai', 'pai');

    document.querySelectorAll('[data-cmp-modo]').forEach((btn) => {
      btn.addEventListener('click', () => this._definirModo(btn.dataset.cmpModo));
    });

    const zoomIn = document.getElementById('cmpZoomIn');
    const zoomOut = document.getElementById('cmpZoomOut');
    const ajustar = document.getElementById('cmpAjustar');
    const grade = document.getElementById('cmpGrade');
    const limpar = document.getElementById('cmpLimpar');
    const cortina = document.getElementById('cmpCortina');

    if (zoomIn) zoomIn.addEventListener('click', () => this._zoomCentro(1.4));
    if (zoomOut) zoomOut.addEventListener('click', () => this._zoomCentro(1 / 1.4));
    if (ajustar) ajustar.addEventListener('click', () => this._resetarZoom());
    if (grade) grade.addEventListener('click', () => {
      this.grade = !this.grade;
      grade.classList.toggle('ativo', this.grade);
      this._aplicarGrade();
    });
    if (limpar) limpar.addEventListener('click', () => this._limpar());
    if (cortina) cortina.addEventListener('input', (e) => {
      this.cortinaPct = Number(e.target.value);
      this._aplicarCortina();
    });

    const container = document.getElementById('cmpView');
    if (container) {
      container.addEventListener('wheel', (e) => this._aoRolar(e as WheelEvent), { passive: false });
      container.addEventListener('pointerdown', (e) => this._aoPressionar(e as PointerEvent));
      container.addEventListener('pointermove', (e) => this._aoMover(e as PointerEvent));
      container.addEventListener('pointerup', (e) => this._aoSoltar(e as PointerEvent));
      container.addEventListener('pointercancel', (e) => this._aoSoltar(e as PointerEvent));
      container.addEventListener('dblclick', (e) => this._aoDuploClique(e));
    }

    const resultado = document.getElementById('cmpResultado');
    if (resultado) {
      const handler = (e) => {
        const sw = e.target.closest('[data-cmp-hex]');
        if (!sw) return;
        this._copiarCor(sw.dataset.cmpHex);
      };
      resultado.addEventListener('click', handler);
      this._bindCache['cmpCores'] = { el: resultado, handler, type: 'click' };
    }

    this._renderizarVisor();
    this._renderizarResultados();
    this._atualizarThumbs();

    // PDF export listener
    document.getElementById('cmpExportPDF')?.addEventListener('click', () => this.exportarRelatorioPDF());
  }

  // ---------- Upload ----------
  _ligarDrop(id, alvo) {
    const drop = document.getElementById(id);
    if (!drop) return;
    const input = drop.querySelector('input[type="file"]');

    input.addEventListener('change', (e) => {
      const arquivo = e.target.files && e.target.files[0];
      if (arquivo) this._carregarArquivo(arquivo, alvo);
      e.target.value = '';
    });

    drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('over'));
    drop.addEventListener('drop', (e) => {
      e.preventDefault();
      drop.classList.remove('over');
      const arquivo = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (arquivo) this._carregarArquivo(arquivo, alvo);
    });
    drop.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); }
    });
  }

  _carregarArquivo(arquivo, alvo) {
    if (!arquivo.type || !arquivo.type.startsWith('image/')) {
      mostrarToast('Envie um arquivo de imagem.', 'aviso');
      return;
    }
    const leitor = new FileReader();
    leitor.onload = () => {
      const url = String(leitor.result || '');
      const img = new Image();
      img.onload = () => {
        if (!img.naturalWidth || !img.naturalHeight) {
          mostrarToast('Não foi possível ler a imagem.', 'erro');
          return;
        }
        if (alvo === 'ref') { this.ref = img; this.refUrl = url; }
        else { this.pai = img; this.paiUrl = url; }
        this._resetarZoom();
        this._analisar();
        this._renderizarVisor();
        this._renderizarResultados();
        this._atualizarThumbs();
      };
      img.onerror = () => mostrarToast('Formato de imagem não suportado.', 'erro');
      img.src = url;
    };
    leitor.readAsDataURL(arquivo);
  }

  _atualizarThumbs() {
    const mapa = [
      { drop: 'cmpDropRef', thumb: 'cmpThumbRef', url: this.refUrl },
      { drop: 'cmpDropPai', thumb: 'cmpThumbPai', url: this.paiUrl },
    ];
    mapa.forEach(({ drop, thumb, url }) => {
      const elDrop = document.getElementById(drop);
      const elThumb = document.getElementById(thumb) as HTMLImageElement | null;
      if (!elDrop || !elThumb) return;
      if (url) {
        elThumb.src = url;
        elDrop.classList.add('tem-imagem');
      } else {
        elThumb.removeAttribute('src');
        elDrop.classList.remove('tem-imagem');
      }
    });
  }

  _limpar() {
    this.ref = null;
    this.pai = null;
    this.refUrl = '';
    this.paiUrl = '';
    this.difUrl = '';
    this.analise = null;
    this.modo = 'lado';
    this.grade = false;
    this._resetarZoom();
    document.querySelectorAll('[data-cmp-modo]').forEach((b) => {
      b.classList.toggle('ativo', b.dataset.cmpModo === 'lado');
    });
    const grade = document.getElementById('cmpGrade');
    if (grade) grade.classList.remove('ativo');
    this._renderizarVisor();
    this._renderizarResultados();
    this._atualizarThumbs();
    mostrarToast('Comparador limpo.', 'info');
  }

  // ---------- Visor ----------
  _definirModo(modo) {
    if (!modo) return;
    this.modo = modo;
    document.querySelectorAll('[data-cmp-modo]').forEach((b) => {
      b.classList.toggle('ativo', b.dataset.cmpModo === modo);
    });
    this._renderizarVisor();
  }

  _pane(src, rotulo, lado) {
    const classeChip = lado === 'direita' ? ' cmp-chip-dir' : '';
    return `
      <div class="cmp-pane">
        <div class="cmp-inner"><img src="${src}" alt="${rotulo}"></div>
        <span class="cmp-chip${classeChip}">${rotulo}</span>
      </div>
    `;
  }

  _renderizarVisor() {
    const v = document.getElementById('cmpView');
    if (!v) return;

    const barra = document.getElementById('cmpCortinaBarra');
    if (barra) barra.style.display = this.modo === 'cortina' ? 'flex' : 'none';
    const legenda = document.getElementById('cmpLegenda');
    if (legenda) legenda.style.display = this.modo === 'dif' ? 'flex' : 'none';

    v.className = 'cmp-view';
    const duas = !!(this.ref && this.pai);

    if (!duas) {
      const tem = this.ref || this.pai;
      if (!tem) {
        v.innerHTML = `
          <div class="cmp-vazio">
            Carregue as duas imagens para começar.<br>
            Use a roda do mouse para zoom e arraste para mover; os dois lados andam juntos.
          </div>
        `;
      } else {
        const src = this.ref ? this.refUrl : this.paiUrl;
        const nome = this.ref ? 'Referência' : 'Sua pintura';
        const falta = this.ref ? 'sua pintura' : 'referência';
        v.classList.add('cmp-uma');
        v.innerHTML = this._pane(src, nome) + `
          <div class="cmp-aviso-falta"><i data-lucide="image-plus"></i> Falta carregar a ${falta}.</div>
        `;
      }
      this._aplicarZoom();
      return;
    }

    if (this.modo === 'lado' || this.modo === 'valores') {
      v.classList.add('cmp-duas');
      if (this.modo === 'valores') v.classList.add('cmp-cinza');
      v.innerHTML = this._pane(this.refUrl, 'Referência') + this._pane(this.paiUrl, 'Sua pintura');
    } else if (this.modo === 'cortina') {
      v.classList.add('cmp-empilhado');
      v.innerHTML = `
        ${this._pane(this.refUrl, 'Referência')}
        ${this._pane(this.paiUrl, 'Sua pintura', 'direita')}
        <div class="cmp-handle" id="cmpHandle"></div>
      `;
      this._aplicarCortina();
    } else {
      v.classList.add('cmp-empilhado');
      v.innerHTML = this._pane(this.difUrl || this.paiUrl, 'Diferenças');
    }

    this._aplicarGrade();
    this._aplicarZoom();
  }

  _aplicarCortina() {
    const topo = document.querySelector('#cmpView .cmp-pane:nth-child(2)') as HTMLElement | null;
    const handle = document.getElementById('cmpHandle');
    if (topo) topo.style.clipPath = `inset(0 0 0 ${this.cortinaPct}%)`;
    if (handle) handle.style.left = this.cortinaPct + '%';
  }

  _aplicarGrade() {
    document.querySelectorAll('#cmpView .cmp-pane').forEach((p) => {
      p.classList.toggle('cmp-grade', this.grade);
    });
  }

  _aplicarZoom() {
    document.querySelectorAll('#cmpView .cmp-inner').forEach((el) => {
      el.style.transform = `translate(${this.zoom.x}px, ${this.zoom.y}px) scale(${this.zoom.s})`;
    });
    const rotulo = document.getElementById('cmpZoomLabel');
    if (rotulo) rotulo.textContent = Math.round(this.zoom.s * 100) + '%';
  }

  _limitarZoom() {
    const pane = document.querySelector('#cmpView .cmp-pane') as HTMLElement | null;
    if (!pane) return;
    const r = pane.getBoundingClientRect();
    this.zoom.x = Math.min(0, Math.max(r.width * (1 - this.zoom.s), this.zoom.x));
    this.zoom.y = Math.min(0, Math.max(r.height * (1 - this.zoom.s), this.zoom.y));
  }

  _zoomEm(fator, cx, cy) {
    const novo = Math.min(16, Math.max(1, this.zoom.s * fator));
    const k = novo / this.zoom.s;
    this.zoom.x = cx - (cx - this.zoom.x) * k;
    this.zoom.y = cy - (cy - this.zoom.y) * k;
    this.zoom.s = novo;
    this._limitarZoom();
    this._aplicarZoom();
  }

  _zoomCentro(fator) {
    const pane = document.querySelector('#cmpView .cmp-pane') as HTMLElement | null;
    if (!pane) return;
    const r = pane.getBoundingClientRect();
    this._zoomEm(fator, r.width / 2, r.height / 2);
  }

  _resetarZoom() {
    this.zoom = { s: 1, x: 0, y: 0 };
    this._aplicarZoom();
  }

  _aoRolar(e) {
    const view = document.getElementById('cmpView');
    const pane = (e.target as HTMLElement).closest('.cmp-pane') || (view && view.querySelector('.cmp-pane'));
    if (!pane) return;
    e.preventDefault();
    const r = (pane as HTMLElement).getBoundingClientRect();
    this._zoomEm(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top);
  }

  _aoPressionar(e) {
    const view = document.getElementById('cmpView');
    if (!view) return;
    try { view.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
    this._pontos.set(e.pointerId, [e.clientX, e.clientY]);
    this._arrasto = [e.clientX, e.clientY];
    if (this._pontos.size === 2) {
      const a = [...this._pontos.values()];
      this._distAnterior = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]);
    }
  }

  _aoMover(e) {
    if (!this._pontos.has(e.pointerId)) return;
    this._pontos.set(e.pointerId, [e.clientX, e.clientY]);

    if (this._pontos.size === 2) {
      const a = [...this._pontos.values()];
      const d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]);
      if (this._distAnterior) this._zoomCentro(d / this._distAnterior);
      this._distAnterior = d;
      return;
    }

    if (!this._arrasto) return;
    this.zoom.x += e.clientX - this._arrasto[0];
    this.zoom.y += e.clientY - this._arrasto[1];
    this._arrasto = [e.clientX, e.clientY];
    this._limitarZoom();
    this._aplicarZoom();
  }

  _aoSoltar(e) {
    this._pontos.delete(e.pointerId);
    this._distAnterior = 0;
    const restante = [...this._pontos.values()][0];
    this._arrasto = restante ? [restante[0], restante[1]] : null;
  }

  _aoDuploClique(e) {
    if (this.zoom.s > 1) { this._resetarZoom(); return; }
    const pane = (e.target as HTMLElement).closest('.cmp-pane');
    if (!pane) return;
    const r = (pane as HTMLElement).getBoundingClientRect();
    this._zoomEm(3, e.clientX - r.left, e.clientY - r.top);
  }

  // ---------- Análise de cor ----------
  _hex(c) {
    return '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
  }

  _hexToRgb(hex) {
    const m = hex.match(/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i);
    return m ? { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) } : null;
  }

  _lum(r, g, b) {
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  }

  _hsl(c) {
    const r = c[0] / 255, g = c[1] / 255, b = c[2] / 255;
    const M = Math.max(r, g, b), n = Math.min(r, g, b);
    const l = (M + n) / 2, d = M - n;
    let h = 0, s = 0;
    if (d) {
      s = d / (1 - Math.abs(2 * l - 1));
      h = M === r ? ((g - b) / d) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h *= 60;
      if (h < 0) h += 360;
    }
    return [h, s, l];
  }

  _dist(a, b) {
    return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  }

  _pix(img, w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
    g.drawImage(img, 0, 0, w, h);
    return g.getImageData(0, 0, w, h).data;
  }

  _kmeans(d, k) {
    const P = [];
    for (let i = 0; i < d.length; i += 4) P.push([d[i], d[i + 1], d[i + 2]]);
    const s = [...P].sort((a, b) => this._lum(a[0], a[1], a[2]) - this._lum(b[0], b[1], b[2]));
    let C = Array.from({ length: k }, (_, i) => s[Math.floor((i + 0.5) * s.length / k)].slice());
    let cnt = new Array(k).fill(0);

    for (let it = 0; it < 9; it++) {
      const A = C.map(() => [0, 0, 0, 0]);
      P.forEach((p) => {
        let b = 0, bd = 1e9;
        C.forEach((c, i) => {
          const q = this._dist(p, c);
          if (q < bd) { bd = q; b = i; }
        });
        const a = A[b];
        a[0] += p[0]; a[1] += p[1]; a[2] += p[2]; a[3]++;
      });
      C = C.map((c, i) => A[i][3] ? [A[i][0] / A[i][3], A[i][1] / A[i][3], A[i][2] / A[i][3]] : c);
      cnt = A.map((a) => a[3]);
    }

    return C.map((c, i) => ({ c, p: cnt[i] / P.length }))
      .sort((a, b) => this._lum(a.c[0], a.c[1], a.c[2]) - this._lum(b.c[0], b.c[1], b.c[2]));
  }

  _stats(d) {
    const n = d.length / 4;
    let m = 0, m2 = 0, sa = 0, w = 0, dk = 0, lt = 0;
    const h = new Array(8).fill(0);

    for (let i = 0; i < d.length; i += 4) {
      const l = this._lum(d[i], d[i + 1], d[i + 2]);
      m += l;
      m2 += l * l;
      const H = this._hsl([d[i], d[i + 1], d[i + 2]]);
      sa += H[1];
      if (d[i] > d[i + 2]) w++;
      if (l < 0.25) dk++;
      if (l > 0.75) lt++;
      h[Math.min(7, Math.floor(l * 8))]++;
    }

    m /= n;
    return {
      m,
      sd: Math.sqrt(Math.max(0, m2 / n - m * m)),
      sa: sa / n,
      w: w / n,
      dk: dk / n,
      lt: lt / n,
      h: h.map((v) => v / n),
    };
  }

  _cl(v) {
    return Math.max(0, Math.min(100, Math.round(v)));
  }

  _conselho(a, b) {
    const A = this._hsl(a), B = this._hsl(b);
    const o = [], t = [];
    const dl = B[2] - A[2];
    if (dl > 0.08) { o.push('mais clara'); t.push('escureça com um escuro de baixa saturação (sombra queimada, ultramar), evitando preto puro'); }
    else if (dl < -0.08) { o.push('mais escura'); t.push('clareie com branco de titânio, cuidando para não esfriar demais'); }

    const ds = B[1] - A[1];
    if (ds > 0.12) { o.push('mais saturada'); t.push('quebre o croma com um toque da cor complementar'); }
    else if (ds < -0.12) { o.push('mais acinzentada'); t.push('avive com pigmento mais puro, talvez em veladura'); }

    const dw = ((b[0] - b[2]) - (a[0] - a[2])) / 255;
    if (dw > 0.12) { o.push('mais quente'); t.push('esfrie com ultramar ou cerúleo'); }
    else if (dw < -0.12) { o.push('mais fria'); t.push('esquente com ocre, siena queimada ou um vermelho'); }

    return {
      d: o.join(', ') || 'com matiz levemente diferente',
      t: t.slice(0, 2).join('; '),
    };
  }

  _analisar() {
    if (!this.ref || !this.pai) { this.analise = null; this.difUrl = ''; return; }

    const W = 120;
    const h = Math.max(40, Math.round(W * this.ref.naturalHeight / this.ref.naturalWidth));
    const R = this._pix(this.ref, W, h);
    const P = this._pix(this.pai, W, h);

    const ar = this.ref.naturalWidth / this.ref.naturalHeight;
    const ap = this.pai.naturalWidth / this.pai.naturalHeight;
    const avisoFormato = Math.abs(ar / ap - 1) > 0.08;

    const sr = this._stats(R);
    const sp = this._stats(P);

    const out = document.createElement('canvas');
    out.width = W;
    out.height = h;
    const og = out.getContext('2d') as CanvasRenderingContext2D;
    const oi = og.createImageData(W, h);
    const o = oi.data;

    const cells = Array.from({ length: 9 }, () => ({ dl: 0, dc: 0, n: 0 }));
    let adl = 0, adc = 0;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        const lr = this._lum(R[i], R[i + 1], R[i + 2]);
        const lp = this._lum(P[i], P[i + 1], P[i + 2]);
        const dl = lp - lr;
        const dc = this._dist([R[i], R[i + 1], R[i + 2]], [P[i], P[i + 1], P[i + 2]]) / 441;
        const cc = cells[Math.min(2, Math.floor(y * 3 / h)) * 3 + Math.min(2, Math.floor(x * 3 / W))];
        cc.dl += dl;
        cc.dc += dc;
        cc.n++;
        adl += Math.abs(dl);
        adc += dc;

        const grande = Math.abs(dl) > 0.07;
        const cor = dc > 0.2;
        let c, a;
        if (!grande && !cor) {
          const g = lr * 110 + 40;
          c = [g, g, g];
          a = 255;
        } else {
          c = grande ? (dl > 0 ? [255, 150, 40] : [60, 140, 255]) : [200, 60, 200];
          a = Math.min(1, (Math.abs(dl) + dc) * 2.6);
          const g = lr * 110 + 40;
          c = c.map((v) => v * a + g * (1 - a));
          a = 255;
        }
        o[i] = c[0]; o[i + 1] = c[1]; o[i + 2] = c[2]; o[i + 3] = a;
      }
    }

    og.putImageData(oi, 0, 0);
    const big = document.createElement('canvas');
    big.width = 640;
    big.height = Math.round(640 * h / W);
    const bg = big.getContext('2d') as CanvasRenderingContext2D;
    bg.imageSmoothingQuality = 'high';
    bg.drawImage(out, 0, 0, big.width, big.height);
    this.difUrl = big.toDataURL('image/png');

    const n = W * h;
    adl /= n;
    adc /= n;

    const kr = this._kmeans(R, 6);
    const kp = this._kmeans(P, 6);
    const match = kr.map((r) => {
      let b = kp[0], bd = 1e9;
      kp.forEach((p) => {
        const q = this._dist(r.c, p.c);
        if (q < bd) { bd = q; b = p; }
      });
      return { r, b, d: bd };
    });
    const pd = match.reduce((s, m) => s + m.d * m.r.p, 0);

    const sc = {
      Valores: this._cl(100 * (1 - adl / 0.28)),
      Cor: this._cl(100 * (1 - adc / 0.32)),
      Contraste: this._cl(100 - Math.abs(sr.sd - sp.sd) / 0.12 * 100),
      Paleta: this._cl(100 * (1 - pd / 110)),
    };
    const tot = Math.round(Object.values(sc).reduce((a, b) => a + b, 0) / 4);

    const NM = [
      'no canto superior esquerdo', 'no topo', 'no canto superior direito',
      'na lateral esquerda', 'no centro', 'na lateral direita',
      'no canto inferior esquerdo', 'na parte inferior', 'no canto inferior direito',
    ];
    const L = [];
    const add = (tipo, html) => L.push([tipo, html]);

    if (avisoFormato) add('dica', `Os formatos das imagens são diferentes (${ap.toFixed(2)} contra ${ar.toFixed(2)}). Enquadre a foto igual à referência para a comparação ficar precisa.`);

    const dm = sp.m - sr.m;
    if (dm > 0.05) add('erro', `<b>Valor geral:</b> sua pintura está cerca de ${Math.round(dm * 100)}% mais clara que a referência. Reveja os meios-tons e aprofunde as sombras.`);
    else if (dm < -0.05) add('erro', `<b>Valor geral:</b> sua pintura está cerca de ${Math.round(-dm * 100)}% mais escura. Abra luzes e meios-tons com cores mais claras e opacas.`);
    else add('acerto', '<b>Valor geral:</b> a luminosidade média está muito próxima da referência.');

    const dc = sp.sd - sr.sd;
    if (dc < -0.04) add('erro', '<b>Contraste baixo:</b> a imagem está “achatada”. Escureça as sombras mais profundas e reserve os claros mais brilhantes para o ponto focal.');
    else if (dc > 0.04) add('erro', '<b>Contraste excessivo:</b> suavize transições duras e eleve levemente as sombras com cores quebradas.');
    else add('acerto', '<b>Contraste:</b> a amplitude entre claros e escuros está coerente com a referência.');

    const dsa = sp.sa - sr.sa;
    if (dsa > 0.08) add('erro', '<b>Saturação:</b> as cores estão mais intensas que na referência. Use acinzentados cromáticos nas áreas de apoio para o foco respirar.');
    else if (dsa < -0.08) add('erro', '<b>Saturação:</b> a pintura está mais opaca e acinzentada. Aplique pigmento mais puro nas áreas de interesse ou use veladuras.');
    else add('acerto', '<b>Saturação:</b> o nível de croma está bem calibrado.');

    const dw = sp.w - sr.w;
    if (dw > 0.15) add('erro', '<b>Temperatura:</b> a tela está mais quente que a referência. Introduza cinzas frios ou azuis nas sombras e nos planos distantes.');
    else if (dw < -0.15) add('erro', '<b>Temperatura:</b> a tela está mais fria que a referência. Aqueça as luzes com ocres e amarelos e use quentes nos planos próximos.');
    else add('acerto', '<b>Temperatura:</b> o equilíbrio entre quentes e frios acompanha a referência.');

    const rk = cells.map((c, i) => ({ i, dl: c.dl / c.n, dc: c.dc / c.n, s: Math.abs(c.dl / c.n) * 1.5 + c.dc / c.n }))
      .sort((a, b) => b.s - a.s);

    rk.slice(0, 2).filter((c) => c.s > 0.1).forEach((c) => {
      add('erro', `<b>Região ${NM[c.i]}:</b> ${Math.abs(c.dl) > 0.05 ? 'está ' + (c.dl > 0 ? 'mais clara' : 'mais escura') + ' que a referência. ' : ''}${c.dc > 0.16 ? 'A cor diverge bastante, compare o matiz com a paleta ao lado.' : 'Ajuste os valores e confira no modo “Diferenças”.'}`);
    });
    rk.slice(-2).filter((c) => c.s < 0.09).forEach((c) => {
      add('acerto', `<b>Região ${NM[c.i]}:</b> muito fiel à referência, bom trabalho.`);
    });

    match.filter((m) => m.d > 65).slice(0, 3).forEach((m) => {
      const a = this._conselho(m.r.c, m.b.c);
      add('erro', `<b>Cor ${this._hex(m.r.c)}</b> (${Math.round(m.r.p * 100)}% da referência) não tem par na sua paleta. A mais próxima, ${this._hex(m.b.c)}, está ${a.d}${a.t ? '. Sugestão: ' + a.t + '.' : '.'}`);
    });
    match.filter((m) => m.d < 28 && m.r.p > 0.08).slice(0, 2).forEach((m) => {
      add('acerto', `<b>Cor ${this._hex(m.r.c)}:</b> bem resolvida, sua paleta tem um par quase idêntico.`);
    });

    if (sp.dk > sr.dk + 0.12) add('dica', 'Há mais área escura que na referência: verifique se as sombras não engoliram detalhes importantes.');
    if (sp.lt < sr.lt - 0.1) add('dica', 'As luzes mais claras da referência estão ausentes. Guarde o branco mais puro para os realces finais.');
    add('dica', 'Truque de ofício: semicerre os olhos ou use o modo “Valores”. Se os dois lados ficarem iguais em cinza, o desenho de valores está certo; refine só depois a cor.');

    this.analise = { tot, sc, kr, kp, sr, sp, cells, match, lista: L };
  }

  // ---------- Painel de resultados ----------
  _renderizarResultados() {
    const el = document.getElementById('cmpResultado');
    if (!el) return;

    if (!this.analise) {
      const faltam = !this.ref && !this.pai ? 'as duas imagens' : !this.ref ? 'a referência' : 'a foto da sua pintura';
      el.innerHTML = `
        <div class="painel cmp-card">
          <h3 class="cmp-card-titulo">Resultado</h3>
          <p class="cmp-texto-suave">Carregue ${faltam} para gerar a análise.</p>
          <ul class="cmp-passos">
            <li><span class="cmp-passo-num">1</span> Fotografe a tela sob luz uniforme, sem reflexo no verniz.</li>
            <li><span class="cmp-passo-num">2</span> Enquadre a foto igual à referência.</li>
            <li><span class="cmp-passo-num">3</span> Compare primeiro os valores (modo Valores) e só depois a cor.</li>
          </ul>
          <p class="cmp-privacidade"><i data-lucide="shield-check"></i> Nenhuma imagem sai do seu aparelho.</p>
        </div>
      `;
      return;
    }

    const a = this.analise;
    const texto = a.tot >= 85 ? 'Muito próxima da referência.' : a.tot >= 65 ? 'Boa base, com ajustes pontuais.' : 'Há diferenças importantes a corrigir.';

    const paleta = (k) => `
      <div class="cmp-pal">
        ${k.map((x) => `
          <button type="button" class="cmp-sw" data-cmp-hex="${this._hex(x.c)}" title="Clique para copiar">
            <span style="background:${this._hex(x.c)}"></span>
            <em>${this._hex(x.c)}<br>${Math.round(x.p * 100)}%</em>
          </button>
        `).join('')}
      </div>
    `;

    const hist = `
      <div class="cmp-hist">
        ${a.sr.h.map((v, i) => `
          <div class="cmp-hist-col">
            <i class="cmp-hist-ref" style="height:${Math.max(2, v * 260)}%"></i>
            <i class="cmp-hist-pai" style="height:${Math.max(2, a.sp.h[i] * 260)}%"></i>
          </div>
        `).join('')}
      </div>
    `;

    const cellsHtml = a.cells.map((c) => {
      const dl = c.dl / c.n;
      const t = Math.min(1, Math.abs(dl) * 5);
      const fundo = Math.abs(dl) < 0.04
        ? 'var(--text-muted)'
        : dl > 0
          ? `rgba(255,140,30,${(0.45 + t * 0.55).toFixed(2)})`
          : `rgba(50,120,255,${(0.45 + t * 0.55).toFixed(2)})`;
      return `<div class="cmp-celula" style="background:${fundo}">${dl > 0 ? '+' : ''}${Math.round(dl * 100)}</div>`;
    }).join('');

    el.innerHTML = `
      <div class="painel cmp-card">
        <div class="cmp-card-header">
          <h3 class="cmp-card-titulo">Resultado geral</h3>
          <button class="btn-miniatura cmp-export-pdf" id="cmpExportPDF" title="Exportar relatório PDF"><i data-lucide="file-text"></i> PDF</button>
        </div>
        <div class="cmp-score">
          <div class="cmp-score-num">${a.tot}</div>
          <div class="cmp-score-texto">de 100.<br>${texto}</div>
        </div>
        <div class="cmp-metricas">
          ${Object.entries(a.sc).map(([k, v]) => `
            <div class="cmp-metrica">
              <span>${k}</span>
              <div class="cmp-medidor"><i style="width:${v}%"></i></div>
              <span class="cmp-metrica-num">${v}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="painel cmp-card">
        <h3 class="cmp-card-titulo">Paletas</h3>
        <div class="cmp-rotulo-menor">Referência</div>
        ${paleta(a.kr)}
        <div class="cmp-rotulo-menor">Sua pintura</div>
        ${paleta(a.kp)}
        <div class="cmp-texto-suave">Do mais escuro ao mais claro, com a participação de cada cor. Clique para copiar o código.</div>
      </div>

      <div class="painel cmp-card">
        <h3 class="cmp-card-titulo">Distribuição de valores</h3>
        ${hist}
        <div class="cmp-texto-suave">Escuros à esquerda, claros à direita. Cinza: referência. Ouro: sua pintura.</div>
        <div class="cmp-rotulo-menor">Diferença de valor por região (pontos de luminosidade)</div>
        <div class="cmp-celulas">${cellsHtml}</div>
      </div>

      <div class="painel cmp-card">
        <h3 class="cmp-card-titulo">Erros, acertos e dicas</h3>
        <ul class="cmp-lista">
          ${a.lista.map((x) => `<li class="cmp-item cmp-${x[0]}">${x[1]}</li>`).join('')}
        </ul>
      </div>
    `;
  }

  _copiarCor(hex) {
    if (!hex) return;
    const copiar = async () => {
      try {
        await navigator.clipboard.writeText(hex);
        mostrarToast(`Cor ${hex} copiada.`, 'sucesso');
      } catch (_) {
        mostrarToast(`Cor ${hex} — copie manualmente.`, 'aviso');
      }
    };
    copiar();
  }

  exportarRelatorioPDF() {
    if (!this.analise || !this.ref || !this.pai) {
      mostrarToast('Carregue as duas imagens antes de exportar.', 'aviso');
      return;
    }
    mostrarToast('Gerando relatório PDF...', 'info');
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const margin = 15;
    let y = margin;

    // Título
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(30, 24, 16);
    doc.text('Relatório de Comparação — Referência × Tela', pageW / 2, y, { align: 'center' });
    y += 8;
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Gerado em ${new Date().toLocaleDateString('pt-BR')} · Atelier CRM`, pageW / 2, y, { align: 'center' });
    y += 12;

    // Score
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(this.analise.tot >= 85 ? 40 : this.analise.tot >= 65 ? 180 : 200, 40, 40);
    doc.text(`${this.analise.tot} / 100`, pageW / 2, y, { align: 'center' });
    y += 8;
    doc.setFontSize(10);
    doc.setTextColor(100);
    const texto = this.analise.tot >= 85 ? 'Muito próxima da referência.' : this.analise.tot >= 65 ? 'Boa base, com ajustes pontuais.' : 'Há diferenças importantes a corrigir.';
    doc.text(texto, pageW / 2, y, { align: 'center' });
    y += 14;

    // Métricas
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(30);
    doc.text('Métricas', margin, y);
    y += 6;
    Object.entries(this.analise.sc).forEach(([k, v]) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(60);
      doc.text(`${k}: ${v}/100`, margin + 5, y);
      y += 5;
    });
    y += 6;

    // Paletas
    const drawPaleta = (label, arr, startX) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(30);
      doc.text(label, startX, y);
      y += 5;
      arr.forEach((x, i) => {
        const c = this._hex(x.c);
        const rgb = this._hexToRgb(c);
        if (rgb) {
          doc.setFillColor(rgb.r, rgb.g, rgb.b);
          doc.rect(startX + i * 22, y, 18, 8, 'F');
          doc.setFontSize(8);
          doc.setTextColor(0);
          doc.text(c, startX + i * 22 + 1, y + 5);
          doc.setFontSize(7);
          doc.text(`${Math.round(x.p * 100)}%`, startX + i * 22 + 1, y + 12);
        }
      });
      y += 18;
    };
    drawPaleta('Paleta — Referência', this.analise.kr, margin);
    drawPaleta('Paleta — Sua pintura', this.analise.kp, margin);
    y += 4;

    // Histograma de valores (simplificado como tabela)
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(30);
    doc.text('Distribuição de valores (bins 0-255)', margin, y);
    y += 6;
    doc.setFontSize(9);
    this.analise.sr.h.forEach((v, i) => {
      if (i % 16 === 0) {
        if (i > 0) { y += 5; }
        doc.setFont('helvetica', 'bold');
        doc.text(`Bin ${i}-${i+15}:`, margin, y);
        y += 4;
        doc.setFont('helvetica', 'normal');
      }
    });
    y += 8;

    // Mapa de calor de diferenças (heatmap)
    if (this.difUrl) {
      if (y > pageH - 60) { doc.addPage(); y = margin; }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(30);
      doc.text('Mapa de Diferenças', margin, y);
      y += 6;
      doc.addImage(this.difUrl, 'PNG', margin, y, pageW - margin * 2, 45);
      y += 50;
      doc.setFontSize(8);
      doc.setTextColor(100);
      doc.text('Laranja: sua pintura mais clara  |  Azul: sua pintura mais escura  |  Magenta: mesmo valor, cor diferente', margin, y);
      y += 8;
    }

    // Erros, acertos, dicas
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(30);
    doc.text('Diagnóstico — Erros, Acentos, Dicas', margin, y);
    y += 6;
    this.analise.lista.forEach(([tipo, msg]) => {
      const icons = { erro: '✗', acerto: '✓', dica: '→' };
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(tipo === 'erro' ? 200 : tipo === 'acerto' ? 60 : 120);
      const lines = doc.splitTextToSize(`${icons[tipo] || '•'} ${msg}`, pageW - margin * 2 - 10);
      lines.forEach(l => {
        if (y > pageH - 15) { doc.addPage(); y = margin; }
        doc.text(l, margin + 5, y);
        y += 4.5;
      });
      y += 1;
    });

    // Salvar
    const nome = `comparacao-${new Date().toISOString().slice(0,10)}.pdf`;
    doc.save(nome);
    mostrarToast('Relatório PDF exportado!', 'sucesso');
  }
}
