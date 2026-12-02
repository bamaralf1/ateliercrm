// Misturador de Tintas a Óleo — receita de mistura a partir de uma cor-alvo
// Modelo Kubelka-Munk simplificado; catálogo de pigmentos, calibração, paleta da foto e receitas salvas.

// nome | pigmento | massa-tom | força de tingimento | poder de cobertura | básica
const PIGMENTOS_BASE = `Branco de Titânio|PW6|#f3f1ea|1|8|1
Amarelo Limão|PY3|#f2dc2a|0.8|1.6|0
Amarelo de Cádmio Claro|PY35|#f0bd00|1.1|3|1
Amarelo de Cádmio Médio|PY37|#ee9f00|1.1|3|0
Ocre Amarelo|PY43|#c8902c|0.7|2.6|1
Laranja de Cádmio|PO20|#e55a1b|1.1|3|0
Vermelho de Cádmio|PR108|#c4201b|1.1|3|1
Vermelho Indiano|PR101|#97301f|0.9|3|0
Alizarina|PR83|#6f1224|1.2|0.8|1
Quinacridona Magenta|PV19|#8a1a47|1.3|0.8|0
Siena Natural|PBr7|#b6722f|0.7|2.5|0
Siena Queimada|PBr7|#8a3d1c|0.8|2.5|1
Sombra Natural|PBr7|#5d4730|0.9|2.5|0
Sombra Queimada|PBr7|#47301f|0.9|2.5|1
Azul Ultramar|PB29|#1f2b8c|1.1|1|1
Azul Cobalto|PB28|#2160a8|0.7|2|0
Azul Cerúleo|PB35|#1e86b8|0.6|2.5|0
Azul da Prússia|PB27|#0b2340|1.5|1|0
Azul Ftalo|PB15|#06235e|3|0.8|0
Verde Ftalo|PG7|#03503a|3|0.8|0
Verde Óxido de Cromo|PG17|#3f6c3a|0.9|3|0
Violeta Dioxazina|PV23|#3a1a6b|2.5|0.8|0
Preto de Marfim|PBk9|#1c1b1a|1.2|1.5|1
Branco de Zinco|PW4|#eeede7|0.55|4|0
Branco de Chumbo|PW1|#f2efe5|0.8|6|0
Amarelo Hansa|PY74|#f1d11c|0.9|2|0
Amarelo de Nápoles|PY41|#e9c45c|0.6|4|0
Amarelo de Cádmio Escuro|PY35|#e48a00|1.1|3|0
Amarelo Dourado Transparente|PY150|#c9901a|0.8|0.9|0
Laranja Pirrol|PO73|#e0401a|1.2|2.5|0
Vermelho Pirrol|PR254|#c2221d|1.2|2.5|0
Vermelho de Cádmio Escuro|PR108|#9e1519|1.1|3|0
Vermelho Veneziano|PR101|#a3361f|0.9|3|0
Rosa Quinacridona|PV19|#c2335f|1.2|1|0
Violeta de Cobalto|PV14|#6a3d8c|0.7|2|0
Violeta Ultramar|PV15|#4a3a8e|0.9|1|0
Azul Cobalto Escuro|PB73|#173a8a|0.9|1.5|0
Azul Cobalto Turquesa|PB36|#1b7f9a|0.8|2|0
Azul Manganês|PB33|#1f9fc9|0.7|2|0
Azul Índigo|PB60|#14213f|1.4|1|0
Verde Cobalto|PG50|#2a8a6c|0.7|2|0
Verde Viridiana|PG18|#0d6b50|0.9|1|0
Verde Permanente Claro|PG7+PY3|#6aa82a|1.2|2|0
Verde Hooker|PG7+PY110|#3d7a2e|1.2|2|0
Verde Sap|PG36+PY|#587a1e|1|1.2|0
Terra Verde|PG23|#6b7a5a|0.6|2.5|0
Ocre Dourado|PY42|#c99a30|0.7|2.5|0
Vermelho Inglês|PR101|#9a3a2a|0.8|3|0
Sombra Verde|PBr7|#4c4a2c|0.9|2.5|0
Cinza de Payne|PB29+PBk|#2f3a4a|1.2|1.2|0
Preto de Marte|PBk11|#1a1918|1.5|3|0
Cinza Quente|PW6+PBk9|#8a857c|0.5|4|0`;

export class MisturadorView extends BaseView {
  constructor(dataStore, router) {
    super(dataStore, router);
    this.pigmentos = [];
    this.selecionados = new Set();
    this.overrides = {};
    this.proprias = [];
    this.salvas = [];
    this.receitas = [];
    this.alvo = '#7a8f5a';
    this.busca = '';
    this.original = null;
    this.fotoUrl = '';
    this._carregarEstado();
  }

  // ---------- Persistência ----------
  _lerLocal(chave, padrao) {
    try {
      const bruto = localStorage.getItem('ateliercrm.' + chave);
      if (bruto === null) return padrao;
      return JSON.parse(bruto);
    } catch (_) {
      return padrao;
    }
  }

  _salvarLocal(chave, valor) {
    try {
      localStorage.setItem('ateliercrm.' + chave, JSON.stringify(valor));
    } catch (_) { /* cota cheia: ignora */ }
  }

  // ---------- Estado dos pigmentos ----------
  _carregarEstado() {
    this.overrides = this._lerLocal('misturador:calibracao', {}) || {};
    this.proprias = this._lerLocal('misturador:proprias', []) || [];
    this.salvas = this._lerLocal('misturador:receitas', []) || [];
    this.pigmentos = [];

    PIGMENTOS_BASE.trim().split('\n').forEach((linha, i) => {
      const [n, c, h, t, s, b] = linha.split('|');
      const p = this._criarPigmento(i, n, c, h, Number(t), Number(s), b === '1');
      const ov = this.overrides[p.id];
      if (Array.isArray(ov) && ov.length === 2) {
        p.t = Number(ov[0]);
        p.S = Number(ov[1]);
        this._calcK(p);
      }
      this.pigmentos.push(p);
    });

    this.proprias.forEach((c) => this._adicionarPigmento(c.n, c.h, c.t, c.S, false));

    const guardados = this._lerLocal('misturador:paleta', null);
    if (Array.isArray(guardados)) {
      this.selecionados = new Set(guardados.filter((id) => this.pigmentos.some((p) => p.id === id)));
    } else {
      this.selecionados = new Set(this.pigmentos.filter((p) => p.b).map((p) => p.id));
    }
  }

  _criarPigmento(id, n, c, h, t, S, b) {
    const R = this._hex2(h).map((v) => Math.min(0.97, Math.max(0.004, this._lin(v))));
    const p = { id, n, c, h, t, S: Math.max(0.01, S), b, t0: t, S0: Math.max(0.01, S), R, K: [0, 0, 0] };
    this._calcK(p);
    return p;
  }

  _calcK(p) {
    p.K = p.R.map((r) => p.S * (1 - r) * (1 - r) / (2 * r));
  }

  _adicionarPigmento(nome, hex, t, S, salvar) {
    const id = this.pigmentos.length;
    const p = this._criarPigmento(id, nome, 'própria', hex, Number(t) || 1, Number(S) || 2.5, false);
    this.pigmentos.push(p);
    if (salvar) {
      this.proprias.push({ n: nome, h: hex, t: Number(t) || 1, S: Number(S) || 2.5 });
      this._salvarLocal('misturador:proprias', this.proprias);
    }
    return p;
  }

  // ---------- Conversões de cor ----------
  _lin(c) {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  }

  _srgb(l) {
    const v = Math.min(1, Math.max(0, l));
    return Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055));
  }

  _hex2(h) {
    return [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16));
  }

  _toHex(a) {
    return '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  }

  _lab(r) {
    const [R, G, B] = r;
    let x = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047;
    let y = 0.2126 * R + 0.7152 * G + 0.0722 * B;
    let z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883;
    const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    x = f(x); y = f(y); z = f(z);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  }

  _dE(a, b) {
    return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  }

  _mdc(a, b) {
    return b ? this._mdc(b, a % b) : a;
  }

  // ---------- Modelo de mistura ----------
  _misturar(itens) {
    const K = [0, 0, 0], S = [0, 0, 0];
    for (const [p, partes] of itens) {
      const w = partes * p.t;
      for (let i = 0; i < 3; i++) {
        K[i] += w * p.K[i];
        S[i] += w * p.S;
      }
    }
    return K.map((k, i) => {
      const q = S[i] ? k / S[i] : 0;
      return 1 + q - Math.sqrt(q * q + 2 * q);
    });
  }

  _resolver(pigs, alvo255, maxN) {
    const alvoLab = this._lab(alvo255.map((v) => this._lin(v)));
    const LAD = [1, 2, 3, 4, 6, 9, 14];
    const res = [];
    let pushes = 0;
    const testar = (lista) => {
      const rgb = this._misturar(lista);
      const d = this._dE(this._lab(rgb), alvoLab);
      res.push({ lista, d, score: d + 0.6 * (lista.length - 1), rgb });
      // Mantém a lista de resultados limitada (buscas com a paleta inteira geram muitos testes).
      if (++pushes % 40000 === 0) {
        res.sort((a, b) => a.score - b.score);
        res.length = Math.min(res.length, 400);
      }
    };

    for (const a of pigs) testar([[a, 1]]);

    for (let i = 0; i < pigs.length; i++) {
      for (let j = i + 1; j < pigs.length; j++) {
        for (const x of LAD) {
          for (const y of LAD) {
            if (this._mdc(x, y) > 1) continue;
            testar([[pigs[i], x], [pigs[j], y]]);
          }
        }
      }
    }

    if (maxN > 2) {
      // Limita a busca tripla aos pigmentos mais próximos do alvo em Lab (desempenho).
      let base = pigs;
      if (pigs.length > 16) {
        const dist = (p) => this._dE(this._lab(p.R), alvoLab);
        base = [...pigs].sort((a, b) => dist(a) - dist(b)).slice(0, 16);
      }
      for (let i = 0; i < base.length; i++) {
        for (let j = i + 1; j < base.length; j++) {
          for (let k = j + 1; k < base.length; k++) {
            for (const x of LAD) {
              for (const y of LAD) {
                for (const z of LAD) {
                  testar([[base[i], x], [base[j], y], [base[k], z]]);
                }
              }
            }
          }
        }
      }
    }

    res.sort((a, b) => a.score - b.score);
    const vistos = new Set();
    const out = [];
    for (const r of res) {
      const chave = r.lista.map((e) => e[0].id).sort((a, b) => a - b).join(',');
      if (vistos.has(chave)) continue;
      vistos.add(chave);
      out.push(r);
      if (out.length === 3) break;
    }
    return out;
  }

  // ---------- Render ----------
  render() {
    const nSel = this.selecionados.size;

    return `
      <div class="view-cabecalho">
        <div>
          <h2>Misturador de Tintas</h2>
          <p class="subtitulo">Escolha uma cor numa foto de referência e receba a receita de mistura com as tintas que você tem</p>
        </div>
        <div class="mx-cabecalho-acoes">
          <button class="btn-secundario" id="mxExportarBib" title="Exportar biblioteca JSON"><i data-lucide="download"></i> Exportar biblioteca</button>
          <button class="btn-secundario" id="mxImportarBib" title="Importar biblioteca JSON"><i data-lucide="upload"></i> Importar biblioteca</button>
        </div>
      </div>

      <div class="mx-layout">
        <div class="mx-coluna">
          <section class="painel mx-card">
            <div class="mx-card-cabecalho"><span class="mx-romano">I</span><h3>Cor-alvo</h3></div>
            <label class="mx-drop" id="mxDrop">
              Toque para enviar uma foto de referência
              <input id="mxFile" type="file" accept="image/*" hidden>
            </label>
            <div class="mx-stage" id="mxStage" style="display:none">
              <canvas id="mxCanvas"></canvas>
              <span class="mx-mark" id="mxMark"></span>
            </div>
            <div class="mx-linha">
              <input type="color" id="mxCor" value="${this.alvo}" aria-label="Cor-alvo">
              <input type="text" id="mxHex" value="${this.alvo}" maxlength="7" aria-label="Código hexadecimal">
              <span class="mx-dica">ou clique na foto</span>
            </div>
            <div class="mx-linha mx-ferramentas-foto" id="mxFerramentas" style="display:none">
              <button type="button" class="btn-secundario" id="mxExtrair">Extrair paleta da foto</button>
              <label class="mx-inline">Estudo de valores:
                <select id="mxValores">
                  <option value="0">Cores</option>
                  <option value="3">3 tons</option>
                  <option value="5">5 tons</option>
                  <option value="9">9 tons</option>
                </select>
              </label>
              <button type="button" class="mx-mini-btn" id="mxNovaFoto">Outra foto</button>
            </div>
            <div class="mx-amostras" id="mxAmostras"></div>
          </section>

          <section class="painel mx-card">
            <div class="mx-card-cabecalho"><span class="mx-romano">II</span><h3>Suas tintas</h3></div>
            <input type="text" class="mx-busca" id="mxBusca" placeholder="Buscar tinta ou código (ex.: PB29, cádmio, verde)">
            <div class="mx-linha mx-linha-botoes">
              <button type="button" class="mx-mini-btn" id="mxBasica">Paleta básica</button>
              <button type="button" class="mx-mini-btn" id="mxTodas">Todas</button>
              <button type="button" class="mx-mini-btn" id="mxNenhuma">Limpar</button>
            </div>
            <div class="mx-paleta" id="mxPaleta"></div>
            <details class="mx-calibrar">
              <summary>Calibrar e adicionar tintas</summary>
              <div class="mx-linha">
                <select id="mxCalPig" aria-label="Pigmento para calibrar"></select>
              </div>
              <div class="mx-linha mx-slider">
                <label>Força <input type="range" id="mxCalForca" min="0.2" max="4" step="0.1"> <b id="mxCalForcaV"></b></label>
              </div>
              <div class="mx-linha mx-slider">
                <label>Cobertura <input type="range" id="mxCalCob" min="0.3" max="10" step="0.1"> <b id="mxCalCobV"></b></label>
              </div>
              <div class="mx-linha">
                <button type="button" class="mx-mini-btn" id="mxCalRestaurar">Restaurar esta tinta</button>
              </div>
              <p class="mx-dica">Força: quanto a tinta domina a mistura. Cobertura: opacidade e poder de clarear.</p>
              <div class="mx-linha mx-nova-tinta">
                <input type="text" id="mxNovaNome" placeholder="Tinta própria" aria-label="Nome da tinta própria">
                <input type="color" id="mxNovaCor" value="#8a5a2b" aria-label="Cor da tinta própria">
                <button type="button" class="mx-mini-btn" id="mxAdicionarTinta">Adicionar</button>
              </div>
            </details>
          </section>
        </div>

        <div class="mx-coluna mx-coluna-lateral">
          <section class="painel mx-card mx-card-receita">
            <div class="mx-card-cabecalho"><span class="mx-romano">III</span><h3>Receita</h3></div>
            <div class="mx-linha mx-controles-receita">
              <label class="mx-inline">Máx. de tintas:
                <select id="mxMax">
                  <option value="2">2</option>
                  <option value="3" selected>3</option>
                </select>
              </label>
              <label class="mx-inline">Total:
                <input type="number" id="mxQtd" value="10" min="1" step="1"> ml
              </label>
              <button type="button" class="btn-primario" id="mxCalcular"><i data-lucide="flask-conical"></i> Calcular receita</button>
            </div>
            <div class="mx-ajustes">
              <span class="mx-dica">Ajustar alvo:</span>
              <button type="button" class="mx-mini-btn" data-mx-ajuste="l">Mais claro</button>
              <button type="button" class="mx-mini-btn" data-mx-ajuste="d">Mais escuro</button>
              <button type="button" class="mx-mini-btn" data-mx-ajuste="m">Mais neutro</button>
              <button type="button" class="mx-mini-btn" data-mx-ajuste="v">Mais vivo</button>
            </div>
            <div class="mx-saida" id="mxSaida">
              <p class="mx-dica">Escolha a cor e as tintas e clique em calcular.</p>
            </div>
          </section>

          <section class="painel mx-card">
            <div class="mx-card-cabecalho"><span class="mx-romano">IV</span><h3>Receitas salvas</h3></div>
            <div id="mxSalvas"></div>
          </section>

          <p class="mx-nota">As cores das tintas são aproximações de massa-tom e a tela nunca iguala a tinta real. Use a receita como ponto de partida, teste na paleta e ajuste com pequenas adições.</p>
        </div>
      </div>
    `;
  }

  aposRenderizar() {
    this.removerListeners();

    // Cor-alvo
    const cor = document.getElementById('mxCor') as HTMLInputElement | null;
    const hex = document.getElementById('mxHex') as HTMLInputElement | null;
    if (cor) cor.addEventListener('input', () => this._definirCor(cor.value));
    if (hex) hex.addEventListener('input', () => {
      if (/^#[0-9a-f]{6}$/i.test(hex.value)) {
        this.alvo = hex.value;
        if (cor) cor.value = hex.value;
      }
    });

    // Foto de referência
    const file = document.getElementById('mxFile') as HTMLInputElement | null;
    if (file) file.addEventListener('change', (e) => {
      const alvo = e.target as HTMLInputElement;
      const arquivo = alvo.files && alvo.files[0];
      if (arquivo) this._carregarFoto(arquivo);
      alvo.value = '';
    });
    const novaFoto = document.getElementById('mxNovaFoto');
    if (novaFoto) novaFoto.addEventListener('click', () => { if (file) file.click(); });

    const stage = document.getElementById('mxStage');
    if (stage) stage.addEventListener('click', (e) => this._amostrar(e));

    const extrair = document.getElementById('mxExtrair');
    if (extrair) extrair.addEventListener('click', () => this._extrairPaleta());
    const valores = document.getElementById('mxValores') as HTMLSelectElement | null;
    if (valores) valores.addEventListener('change', () => this._aplicarEstudo(Number(valores.value)));
    const amostras = document.getElementById('mxAmostras');
    if (amostras) {
      const handler = (e) => {
        const alvo = (e.target as HTMLElement).closest('[data-mx-cor]') as HTMLElement | null;
        if (!alvo) return;
        this._definirCor(alvo.dataset.mxCor);
        this._calcularReceita();
      };
      amostras.addEventListener('click', handler);
      this._bindCache['mxAmostras'] = { el: amostras, handler, type: 'click' };
    }

    // Paleta
    const busca = document.getElementById('mxBusca') as HTMLInputElement | null;
    if (busca) busca.addEventListener('input', () => { this.busca = busca.value; this._desenharPaleta(); });

    const basica = document.getElementById('mxBasica');
    if (basica) basica.addEventListener('click', () => {
      this.selecionados = new Set(this.pigmentos.filter((p) => p.b).map((p) => p.id));
      this._salvarPaleta();
      this._desenharPaleta();
    });
    const todas = document.getElementById('mxTodas');
    if (todas) todas.addEventListener('click', () => {
      this.selecionados = new Set(this.pigmentos.map((p) => p.id));
      this._salvarPaleta();
      this._desenharPaleta();
    });
    const nenhuma = document.getElementById('mxNenhuma');
    if (nenhuma) nenhuma.addEventListener('click', () => {
      this.selecionados = new Set();
      this._salvarPaleta();
      this._desenharPaleta();
    });

    const paleta = document.getElementById('mxPaleta');
    if (paleta) {
      const handler = (e) => {
        const input = (e.target as HTMLElement).closest('input[data-mx-pig]') as HTMLInputElement | null;
        if (!input) return;
        const id = Number(input.dataset.mxPig);
        if (input.checked) this.selecionados.add(id);
        else this.selecionados.delete(id);
        this._salvarPaleta();
      };
      paleta.addEventListener('change', handler);
      this._bindCache['mxPaleta'] = { el: paleta, handler, type: 'change' };
    }

    // Calibração
    const calPig = document.getElementById('mxCalPig') as HTMLSelectElement | null;
    if (calPig) calPig.addEventListener('change', () => this._mostrarCalibracao());
    const calForca = document.getElementById('mxCalForca') as HTMLInputElement | null;
    if (calForca) calForca.addEventListener('input', () => this._atualizarCalibracao());
    const calCob = document.getElementById('mxCalCob') as HTMLInputElement | null;
    if (calCob) calCob.addEventListener('input', () => this._atualizarCalibracao());
    const calRestaurar = document.getElementById('mxCalRestaurar');
    if (calRestaurar) calRestaurar.addEventListener('click', () => this._restaurarCalibracao());

    const addTinta = document.getElementById('mxAdicionarTinta');
    if (addTinta) addTinta.addEventListener('click', () => this._adicionarTintaPropria());

    // Receita
    const calcular = document.getElementById('mxCalcular');
    if (calcular) calcular.addEventListener('click', () => this._calcularReceita());

    document.querySelectorAll('[data-mx-ajuste]').forEach((btn) => {
      btn.addEventListener('click', () => this._ajustarAlvo((btn as HTMLElement).dataset.mxAjuste));
    });

    const saida = document.getElementById('mxSaida');
    if (saida) {
      const handler = (e) => {
        const alvo = (e.target as HTMLElement).closest('[data-mx-salvar]') as HTMLElement | null;
        if (alvo) this._salvarReceita(Number(alvo.dataset.mxSalvar));
      };
      saida.addEventListener('click', handler);
      this._bindCache['mxSaida'] = { el: saida, handler, type: 'click' };
    }

    const salvas = document.getElementById('mxSalvas');
    if (salvas) {
      const handler = (e) => {
        const alvo = e.target as HTMLElement;
        const copiar = alvo.closest('[data-mx-copiar]') as HTMLElement | null;
        const remover = alvo.closest('[data-mx-remover]') as HTMLElement | null;
        if (copiar) this._copiarReceita(Number(copiar.dataset.mxCopiar));
        if (remover) this._removerReceita(Number(remover.dataset.mxRemover));
      };
      salvas.addEventListener('click', handler);
      this._bindCache['mxSalvas'] = { el: salvas, handler, type: 'click' };
    }

    // Export/Import biblioteca
    document.getElementById('mxExportarBib')?.addEventListener('click', () => this._exportarBiblioteca());
    document.getElementById('mxImportarBib')?.addEventListener('click', () => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json';
      input.onchange = (e) => {
        const file = e.target.files?.[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = () => this._importarBiblioteca(reader.result);
          reader.readAsText(file);
        }
      };
      input.click();
    });

    this._preencherCalibracao(0);
    this._desenharPaleta();
    this._renderizarSalvas();
    if (this.receitas.length) this._renderizarReceitas();
    if (this.fotoUrl) this._restaurarFoto();
  }

  // ---------- Cor-alvo ----------
  _definirCor(hexCor) {
    if (!/^#[0-9a-f]{6}$/i.test(hexCor)) return;
    this.alvo = hexCor.toLowerCase();
    const cor = document.getElementById('mxCor') as HTMLInputElement | null;
    const hex = document.getElementById('mxHex') as HTMLInputElement | null;
    if (cor) cor.value = this.alvo;
    if (hex) hex.value = this.alvo;
  }

  _ajustarAlvo(tipo) {
    const c = this._hex2(this.alvo);
    const g = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
    const f = {
      l: (v) => v + (255 - v) * 0.12,
      d: (v) => v * 0.88,
      m: (v) => v + (g - v) * 0.2,
      v: (v) => v + (v - g) * 0.2,
    };
    const fn = f[tipo];
    if (!fn) return;
    this._definirCor(this._toHex(c.map((v) => Math.min(255, Math.max(0, fn(v))))));
    this._calcularReceita();
  }

  // ---------- Foto ----------
  _carregarFoto(arquivo) {
    if (!arquivo.type || !arquivo.type.startsWith('image/')) {
      mostrarToast('Envie um arquivo de imagem.', 'aviso');
      return;
    }
    const leitor = new FileReader();
    leitor.onload = () => {
      this.fotoUrl = String(leitor.result || '');
      this.original = null;
      this.receitas = [];
      this._renderizarReceitas();
      this._desenharFoto(this.fotoUrl);
    };
    leitor.readAsDataURL(arquivo);
  }

  _desenharFoto(url) {
    const img = new Image();
    img.onload = () => {
      const cv = document.getElementById('mxCanvas') as HTMLCanvasElement | null;
      if (!cv) return;
      const escala = Math.min(1, 1000 / img.width);
      cv.width = Math.max(1, Math.round(img.width * escala));
      cv.height = Math.max(1, Math.round(img.height * escala));
      const ctx = cv.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
      ctx.drawImage(img, 0, 0, cv.width, cv.height);
      const stage = document.getElementById('mxStage');
      const drop = document.getElementById('mxDrop');
      const ferramentas = document.getElementById('mxFerramentas');
      const valores = document.getElementById('mxValores') as HTMLSelectElement | null;
      if (stage) stage.style.display = 'block';
      if (drop) (drop as HTMLElement).style.display = 'none';
      if (ferramentas) ferramentas.style.display = 'flex';
      if (valores) valores.value = '0';
      const amostras = document.getElementById('mxAmostras');
      if (amostras) amostras.innerHTML = '';
      this.original = null;
    };
    img.src = url;
  }

  _restaurarFoto() {
    this._desenharFoto(this.fotoUrl);
    const drop = document.getElementById('mxDrop');
    if (drop) (drop as HTMLElement).style.display = 'none';
    const ferramentas = document.getElementById('mxFerramentas');
    if (ferramentas) ferramentas.style.display = 'flex';
  }

  _amostrar(e) {
    const cv = document.getElementById('mxCanvas') as HTMLCanvasElement | null;
    if (!cv || !cv.width) return;
    const r = cv.getBoundingClientRect();
    const x = Math.round((e.clientX - r.left) * cv.width / r.width);
    const y = Math.round((e.clientY - r.top) * cv.height / r.height);
    const ctx = cv.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
    let dados;
    try {
      dados = ctx.getImageData(Math.max(0, x - 3), Math.max(0, y - 3), 6, 6).data;
    } catch (_) {
      return;
    }
    const soma = [0, 0, 0];
    let n = 0;
    for (let i = 0; i < dados.length; i += 4) {
      soma[0] += dados[i]; soma[1] += dados[i + 1]; soma[2] += dados[i + 2];
      n++;
    }
    if (!n) return;
    this._definirCor(this._toHex(soma.map((v) => v / n)));

    const stage = document.getElementById('mxStage');
    const mark = document.getElementById('mxMark');
    if (stage && mark) {
      const sr = (stage as HTMLElement).getBoundingClientRect();
      mark.style.display = 'block';
      mark.style.left = (e.clientX - sr.left) + 'px';
      mark.style.top = (e.clientY - sr.top) + 'px';
    }
  }

  _aplicarEstudo(valor) {
    const cv = document.getElementById('mxCanvas') as HTMLCanvasElement | null;
    if (!cv || !cv.width) return;
    const ctx = cv.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
    if (!this.original) this.original = ctx.getImageData(0, 0, cv.width, cv.height);
    if (!valor) {
      ctx.putImageData(this.original, 0, 0);
      return;
    }

    const im = new ImageData(new Uint8ClampedArray(this.original.data), this.original.width, this.original.height);
    const d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      const L = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const q = Math.min(valor - 1, Math.floor(L / 256 * valor));
      const v = Math.round(q / (valor - 1) * 255);
      d[i] = d[i + 1] = d[i + 2] = v;
    }
    ctx.putImageData(im, 0, 0);
  }

  _extrairPaleta() {
    const cv = document.getElementById('mxCanvas') as HTMLCanvasElement | null;
    if (!cv || !cv.width) return;
    const valores = document.getElementById('mxValores') as HTMLSelectElement | null;
    if (valores && valores.value !== '0') {
      valores.value = '0';
      this._aplicarEstudo(0);
    }
    const ctx = cv.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
    if (!this.original) this.original = ctx.getImageData(0, 0, cv.width, cv.height);

    const cores = this._kmeansFoto(this.original.data, 6);
    const alvo = document.getElementById('mxAmostras');
    if (!alvo) return;
    alvo.innerHTML = cores.map((h) => `<button type="button" class="mx-amostra" data-mx-cor="${h}" title="${h}" style="background:${h}"></button>`).join('');
    mostrarToast('Paleta extraída da foto.', 'sucesso');
  }

  _kmeansFoto(data, k) {
    const pts = [];
    const total = Math.floor(data.length / 4);
    const passo = Math.max(1, Math.floor(total / 6000));
    for (let i = 0; i < total; i += passo) {
      const base = i * 4;
      pts.push([data[base], data[base + 1], data[base + 2]]);
    }

    const lum = (p) => 0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2];
    const dist2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

    // Semeadura "farthest-first": os centros começam espalhados pelo gamut da
    // foto, então uma imagem de cor chapada não colapsa todos os clusters na
    // mesma cor dominante (era o que gerava paletas com 5 tons idênticos).
    const nC = Math.min(k, pts.length);
    if (!nC) return [];
    let c = [pts[Math.floor(pts.length / 2)].slice()];
    while (c.length < nC) {
      let melhor = pts[0];
      let maior = -1;
      for (const p of pts) {
        let min = Infinity;
        for (const q of c) {
          const dd = dist2(p, q);
          if (dd < min) min = dd;
        }
        if (min > maior) { maior = min; melhor = p; }
      }
      c.push(melhor.slice());
    }

    for (let it = 0; it < 12; it++) {
      const s = c.map(() => [0, 0, 0, 0]);
      for (const p of pts) {
        let b = 0, bd = 1e9;
        c.forEach((q, j) => {
          const dd = dist2(p, q);
          if (dd < bd) { bd = dd; b = j; }
        });
        const a = s[b];
        a[0] += p[0]; a[1] += p[1]; a[2] += p[2]; a[3]++;
      }
      c = c.map((q, j) => s[j][3] ? [0, 1, 2].map((i) => Math.round(s[j][i] / s[j][3])) : q);
    }

    const vistas = new Set();
    return c
      .sort((a, b) => lum(a) - lum(b))
      .map((p) => this._toHex(p))
      .filter((h) => (vistas.has(h) ? false : (vistas.add(h), true)));
  }

  // ---------- Paleta de tintas ----------
  _salvarPaleta() {
    this._salvarLocal('misturador:paleta', [...this.selecionados]);
    this._atualizarResumo();
  }

  _atualizarResumo() {
    const pig = document.getElementById('mxNumPigmentos');
    const sel = document.getElementById('mxNumPaleta');
    const rec = document.getElementById('mxNumReceitas');
    if (pig) pig.textContent = String(this.pigmentos.length);
    if (sel) sel.textContent = String(this.selecionados.size);
    if (rec) rec.textContent = String(this.salvas.length);
  }

  _desenharPaleta() {
    const alvo = document.getElementById('mxPaleta');
    this._atualizarResumo();
    if (!alvo) return;
    const q = (this.busca || '').toLowerCase();
    const lista = this.pigmentos.filter((p) => !q || (p.n + ' ' + p.c).toLowerCase().includes(q));

    if (!lista.length) {
      alvo.innerHTML = '<p class="mx-dica">Nenhuma tinta encontrada.</p>';
      return;
    }

    alvo.innerHTML = lista.map((p) => `
      <label class="mx-pg">
        <input type="checkbox" data-mx-pig="${p.id}" ${this.selecionados.has(p.id) ? 'checked' : ''}>
        <span class="mx-dot" style="background:${p.h}"></span>
        <span class="mx-pg-nome">${sanitizarHTML(p.n)}<small>${sanitizarHTML(p.c)}</small></span>
      </label>
    `).join('');
  }

  _preencherCalibracao(manter) {
    const sel = document.getElementById('mxCalPig') as HTMLSelectElement | null;
    if (!sel) return;
    sel.innerHTML = this.pigmentos.map((p) => `<option value="${p.id}">${sanitizarHTML(p.n)} (${sanitizarHTML(p.c)})</option>`).join('');
    if (manter !== null && manter !== undefined) sel.value = String(manter);
    this._mostrarCalibracao();
  }

  _pigmentoCalibrado() {
    const sel = document.getElementById('mxCalPig') as HTMLSelectElement | null;
    if (!sel) return null;
    return this.pigmentos.find((p) => p.id === Number(sel.value)) || null;
  }

  _mostrarCalibracao() {
    const p = this._pigmentoCalibrado();
    if (!p) return;
    const forca = document.getElementById('mxCalForca') as HTMLInputElement | null;
    const cob = document.getElementById('mxCalCob') as HTMLInputElement | null;
    const forcaV = document.getElementById('mxCalForcaV');
    const cobV = document.getElementById('mxCalCobV');
    if (forca) forca.value = String(p.t);
    if (cob) cob.value = String(p.S);
    if (forcaV) forcaV.textContent = p.t.toFixed(1);
    if (cobV) cobV.textContent = p.S.toFixed(1);
  }

  _atualizarCalibracao() {
    const p = this._pigmentoCalibrado();
    if (!p) return;
    const forca = document.getElementById('mxCalForca') as HTMLInputElement | null;
    const cob = document.getElementById('mxCalCob') as HTMLInputElement | null;
    const forcaV = document.getElementById('mxCalForcaV');
    const cobV = document.getElementById('mxCalCobV');
    if (forca) p.t = Number(forca.value);
    if (cob) p.S = Number(cob.value);
    this._calcK(p);
    this.overrides[p.id] = [p.t, p.S];
    this._salvarLocal('misturador:calibracao', this.overrides);
    if (forcaV) forcaV.textContent = p.t.toFixed(1);
    if (cobV) cobV.textContent = p.S.toFixed(1);
  }

  _restaurarCalibracao() {
    const p = this._pigmentoCalibrado();
    if (!p) return;
    p.t = p.t0;
    p.S = p.S0;
    this._calcK(p);
    delete this.overrides[p.id];
    this._salvarLocal('misturador:calibracao', this.overrides);
    this._mostrarCalibracao();
    mostrarToast('Tinta restaurada ao padrão.', 'info');
  }

  _adicionarTintaPropria() {
    const nome = (document.getElementById('mxNovaNome') as HTMLInputElement | null)?.value.trim();
    const hex = (document.getElementById('mxNovaCor') as HTMLInputElement | null)?.value || '#8a5a2b';
    if (!nome) { mostrarToast('Dê um nome à tinta própria.', 'aviso'); return; }
    if (!/^#[0-9a-f]{6}$/i.test(hex)) { mostrarToast('Cor inválida.', 'aviso'); return; }

    const p = this._adicionarPigmento(nome, hex, 1, 2.5, true);
    this.selecionados.add(p.id);
    this._salvarPaleta();
    this._desenharPaleta();
    this._preencherCalibracao(p.id);
    const campo = document.getElementById('mxNovaNome') as HTMLInputElement | null;
    if (campo) campo.value = '';
    mostrarToast('Tinta própria adicionada.', 'sucesso');
  }

  // ---------- Receita ----------
  _calcularReceita() {
    const saida = document.getElementById('mxSaida');
    if (!saida) return;
    const pigs = this.pigmentos.filter((p) => this.selecionados.has(p.id));
    if (pigs.length < 2) {
      saida.innerHTML = '<p class="mx-dica">Selecione pelo menos 2 tintas.</p>';
      return;
    }

    const maxEl = document.getElementById('mxMax') as HTMLSelectElement | null;
    const maxN = maxEl ? Number(maxEl.value) : 3;
    const alvo = this._hex2(this.alvo);
    const qtdEl = document.getElementById('mxQtd') as HTMLInputElement | null;
    const qtd = Math.max(1, Number(qtdEl?.value) || 10);

    saida.innerHTML = '<p class="mx-dica">Calculando…</p>';
    window.setTimeout(() => {
      this.receitas = this._resolver(pigs, alvo, maxN);
      const branco = pigs.some((p) => p.c === 'PW6');
      const lum = this._lab(alvo.map((v) => this._lin(v)))[0];
      let dica = '';
      if (lum > 75 && !branco) dica = '<p class="mx-dica">Dica: cor clara e você não selecionou branco.</p>';
      this._renderizarReceitas(dica, qtd);
    }, 30);
  }

  _renderizarReceitas(dica = '', qtd) {
    const saida = document.getElementById('mxSaida');
    if (!saida) return;
    qtd = qtd || Math.max(1, Number((document.getElementById('mxQtd') as HTMLInputElement | null)?.value) || 10);
    if (!this.receitas.length) {
      saida.innerHTML = '<p class="mx-dica">Nenhuma receita encontrada.</p>';
      return;
    }

    saida.innerHTML = this.receitas.map((r, k) => {
      const total = r.lista.reduce((a, e) => a + e[1], 0);
      const hexMistura = this._toHex(r.rgb.map((v) => this._srgb(v)));
      const qualidade = r.d < 3 ? 'Praticamente idêntica' : r.d < 6 ? 'Muito próxima' : r.d < 12 ? 'Boa base, ajuste fino na paleta' : 'Aproximada: faltam tintas na sua paleta';
      const linhas = r.lista.slice().sort((a, b) => b[1] - a[1]).map(([p, n]) => {
        const pc = Math.round(100 * n / total);
        return `
          <div class="mx-ing">
            <span class="mx-dot" style="background:${p.h}"></span>
            <div class="mx-ing-info">
              <span>${sanitizarHTML(p.n)} <small>${sanitizarHTML(p.c)}</small></span>
              <div class="mx-barra"><i style="width:${pc}%"></i></div>
            </div>
            <b>${pc}%<small>${(n / total * qtd).toFixed(1)} ml</small></b>
          </div>
        `;
      }).join('');

      return `
        <div class="mx-rec">
          <div class="mx-rec-topo"><b>Opção ${k + 1}</b><span class="mx-de">ΔE ${r.d.toFixed(1)}</span></div>
          <div class="mx-sw">
            <div style="background:${this.alvo}">alvo</div>
            <div style="background:${hexMistura}">mistura</div>
          </div>
          ${linhas}
          <div class="mx-rec-rodape">
            <span>${qualidade}</span>
            <button type="button" class="mx-mini-btn" data-mx-salvar="${k}"><i data-lucide="bookmark-plus"></i> Salvar</button>
          </div>
        </div>
      `;
    }).join('') + dica;
  }

  // ---------- Receitas salvas ----------
  _salvarReceita(k) {
    const r = this.receitas[k];
    if (!r) return;
    const total = r.lista.reduce((a, e) => a + e[1], 0);
    const qtd = Math.max(1, Number((document.getElementById('mxQtd') as HTMLInputElement | null)?.value) || 10);
    this.salvas.unshift({
      t: this.alvo,
      m: this._toHex(r.rgb.map((v) => this._srgb(v))),
      d: r.d.toFixed(1),
      q: qtd,
      it: r.lista.map(([p, n]) => ({ n: p.n, pc: Math.round(100 * n / total) })),
    });
    this.salvas = this.salvas.slice(0, 30);
    this._salvarLocal('misturador:receitas', this.salvas);
    this._renderizarSalvas();
    mostrarToast('Receita salva.', 'sucesso');
  }

  _renderizarSalvas() {
    const alvo = document.getElementById('mxSalvas');
    this._atualizarResumo();
    if (!alvo) return;
    if (!this.salvas.length) {
      alvo.innerHTML = '<p class="mx-dica">Nada salvo ainda.</p>';
      return;
    }
    alvo.innerHTML = this.salvas.map((s, i) => `
      <div class="mx-salva">
        <div class="mx-sw mx-sw-mini">
          <div style="background:${s.t}"></div>
          <div style="background:${s.m}"></div>
        </div>
        <div class="mx-salva-info">
          ${s.it.map((e) => `${e.pc}% ${sanitizarHTML(e.n)}`).join(' + ')}
          <span>${s.q} ml · ΔE ${s.d}</span>
        </div>
        <button type="button" class="mx-mini-btn" data-mx-copiar="${i}">Copiar</button>
        <button type="button" class="mx-mini-btn mx-mini-perigo" data-mx-remover="${i}" aria-label="Remover receita"><i data-lucide="x"></i></button>
      </div>
    `).join('');
  }

  _copiarReceita(i) {
    const s = this.salvas[i];
    if (!s) return;
    const texto = `Cor ${s.t} (${s.q} ml): ` + s.it.map((e) => `${e.pc}% ${e.n}`).join(' + ');
    const copiar = async () => {
      try {
        await navigator.clipboard.writeText(texto);
        mostrarToast('Receita copiada.', 'sucesso');
      } catch (_) {
        mostrarToast('Não foi possível copiar automaticamente.', 'aviso');
      }
    };
    copiar();
  }

  _exportarBiblioteca() {
    const biblioteca = {
      versao: 1,
      exportadoEm: new Date().toISOString(),
      tintasProprias: this.proprias,
      receitas: this.salvas,
      calibracao: this.overrides,
      paleta: Array.from(this.selecionados),
    };
    const blob = new Blob([JSON.stringify(biblioteca, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `misturador-biblioteca-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    mostrarToast('Biblioteca exportada!', 'sucesso');
  }

  _importarBiblioteca(texto) {
    try {
      const data = JSON.parse(texto);
      if (!data || data.versao !== 1) throw new Error('Formato inválido');
      if (Array.isArray(data.tintasProprias)) {
        this.proprias = data.tintasProprias;
        this._salvarLocal('misturador:proprias', this.proprias);
      }
      if (Array.isArray(data.receitas)) {
        // Merge receitas, deduplicar por id
        const existentes = new Map(this.salvas.map((r, i) => [r.id || `r${i}`, i]));
        data.receitas.forEach(r => {
          const key = r.id || `r${Date.now()}-${Math.random().toString(36).slice(2)}`;
          if (!existentes.has(key)) {
            this.salvas.push({ ...r, id: key });
          } else {
            this.salvas[existentes.get(key)] = { ...this.salvas[existentes.get(key)], ...r };
          }
        });
        this._salvarLocal('misturador:receitas', this.salvas);
      }
      if (data.calibracao && typeof data.calibracao === 'object') {
        this.overrides = { ...this.overrides, ...data.calibracao };
        this._salvarLocal('misturador:calibracao', this.overrides);
      }
      if (Array.isArray(data.paleta)) {
        this.selecionados = new Set(data.paleta);
        this._salvarPaleta();
      }
      this._renderizarSalvas();
      this._desenharPaleta();
      this._atualizarResumo();
      mostrarToast('Biblioteca importada com sucesso!', 'sucesso');
    } catch (e) {
      console.error(e);
      mostrarToast('Erro ao importar: arquivo JSON inválido ou corrompido.', 'erro');
    }
  }

  _removerReceita(i) {
    if (!this.salvas[i]) return;
    this.salvas.splice(i, 1);
    this._salvarLocal('misturador:receitas', this.salvas);
    this._renderizarSalvas();
  }
}
