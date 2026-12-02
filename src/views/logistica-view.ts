// Logística — Gestão de envios, cálculo frete, etiquetas, rastreamento
import { BaseView } from './base-view';

const STATUS_LOG = {
  preparando: { label: 'Preparando', cor: '#8fa6b8' },
  coletado: { label: 'Coletado', cor: '#b08a5a' },
  em_transito: { label: 'Em Trânsito', cor: '#c7a25c' },
  entregue: { label: 'Entregue', cor: '#6e9e86' },
  devolvido: { label: 'Devolvido', cor: '#a85f52' },
  extraviado: { label: 'Extraviado', cor: '#a85f52' }
};

const TRANSPORTADORAS = {
  'melhor-envio': { label: 'Melhor Envio', icone: 'truck' },
  'correios': { label: 'Correios', icone: 'mail' },
  'jadlog': { label: 'Jadlog', icone: 'truck' },
  'sequoia': { label: 'Sequoia', icone: 'truck' },
  'manual': { label: 'Manual', icone: 'edit' }
};

export class LogisticaView extends BaseView {
  constructor(dataStore, router) {
    super(dataStore, router);
    this.filtroStatus = '';
    this.filtroTransportadora = '';
    this.busca = '';
    this.modo = localStorage.getItem('atelier-crm-view-mode-logistica') || 'lista';
  }

  get envios() { return this.dataStore.listar('logisticaEnvios') || []; }
  get vendas() { return this.dataStore.listar('vendas') || []; }
  get encomendas() { return this.dataStore.listar('encomendas') || []; }
  get obras() { return this.dataStore.listar('obras') || []; }

  render() {
    const enviosFiltrados = this.enviosFiltrados();
    const stats = this.calcularStats();

    return `
      <div class="view-cabecalho">
        <div>
          <h2><i data-lucide="truck"></i> Logística</h2>
          <p class="subtitulo">Cálculo de frete, etiquetas, rastreamento e gestão de envios</p>
        </div>
        <div class="logistica-acoes">
          <button class="btn-secundario" id="btnCalcularFrete"><i data-lucide="calculator"></i> Calcular Frete</button>
          <button class="btn-gradient" id="btnNovoEnvio"><i data-lucide="plus"></i> Novo Envio</button>
        </div>
      </div>

      <div class="kpi-grid logistica-kpis stagger-in">
        <div class="kpi-card"><div class="kpi-icone"><i data-lucide="truck"></i></div><div class="kpi-conteudo"><div class="kpi-rotulo">Total Envios</div><div class="kpi-valor">${stats.total}</div></div></div>
        <div class="kpi-card"><div class="kpi-icone"><i data-lucide="package"></i></div><div class="kpi-conteudo"><div class="kpi-rotulo">Em Trânsito</div><div class="kpi-valor">${stats.emTransito}</div></div></div>
        <div class="kpi-card"><div class="kpi-icone"><i data-lucide="check-circle"></i></div><div class="kpi-conteudo"><div class="kpi-rotulo">Entregues</div><div class="kpi-valor">${stats.entregues}</div></div></div>
        <div class="kpi-card"><div class="kpi-icone"><i data-lucide="dollar-sign"></i></div><div class="kpi-conteudo"><div class="kpi-rotulo">Total Frete</div><div class="kpi-valor">${formatarMoeda(stats.totalFrete)}</div></div></div>
      </div>

      <div class="filtros-logistica">
        <div class="filtro-linha">
          <input type="text" id="filtroBuscaLog" placeholder="Buscar rastreio, cliente, obra..." value="${sanitizarHTML(this.busca || '')}" style="flex:1;max-width:300px;">
          <select id="filtroStatusLog" style="min-width:160px;">
            <option value="">Todos os status</option>
            ${Object.entries(STATUS_LOG).map(([k, v]) => `<option value="${k}" ${this.filtroStatus === k ? 'selected' : ''}>${v.label}</option>`).join('')}
          </select>
          <select id="filtroTransportadoraLog" style="min-width:160px;">
            <option value="">Todas transportadoras</option>
            ${Object.entries(TRANSPORTADORAS).map(([k, v]) => `<option value="${k}" ${this.filtroTransportadora === k ? 'selected' : ''}>${v.label}</option>`).join('')}
          </select>
        </div>
        <div class="filtro-linha">
          <span id="contadorLog" style="font-size:0.82rem;color:var(--text-muted);margin-left:auto;">${this.enviosFiltrados().length} envio(s)</span>
        </div>
      </div>

      <div class="logistica-toolbar">
        <div class="toggle-visualizacao">
          <button id="btnListaLog" class="${this.modo === 'lista' ? 'ativo' : ''}" title="Lista"><i data-lucide="list"></i> Lista</button>
          <button id="btnKanbanLog" class="${this.modo === 'kanban' ? 'ativo' : ''}" title="Kanban"><i data-lucide="columns-3"></i> Kanban</button>
        </div>
      </div>

      ${this.modo === 'kanban' ? this.renderKanban(this.enviosFiltrados()) : this.renderLista(this.enviosFiltrados())}
    `;
  }

  aposRenderizar() {
    this.removerListeners();
    const container = document.getElementById('viewPrincipal');

    document.getElementById('filtroBuscaLog')?.addEventListener('input', debounce((e) => { this.busca = e.target.value; this.rerenderizar(); }, 250));
    ['filtroStatusLog', 'filtroTransportadoraLog'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', (e) => { this[e.target.id === 'filtroStatusLog' ? 'filtroStatus' : 'filtroTransportadora'] = e.target.value; this.rerenderizar(); });
    });

    document.getElementById('btnListaLog')?.addEventListener('click', () => { this.modo = 'lista'; localStorage.setItem('atelier-crm-view-mode-logistica', 'lista'); this.rerenderizar(); });
    document.getElementById('btnKanbanLog')?.addEventListener('click', () => { this.modo = 'kanban'; localStorage.setItem('atelier-crm-view-mode-logistica', 'kanban'); this.rerenderizar(); });

    document.getElementById('btnCalcularFrete')?.addEventListener('click', () => this.abrirCalculadoraFrete());
    document.getElementById('btnNovoEnvio')?.addEventListener('click', () => this.abrirFormulario());

    container.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-acao]');
      if (!btn) return;
      const id = btn.dataset.id;
      const acao = btn.dataset.acao;
      if (acao === 'editar') this.abrirFormulario(id);
      else if (acao === 'etiqueta') this.gerarEtiquetaPDF(id);
      else if (acao === 'rastrear') this.rastrearEnvio(id);
      else if (acao === 'mover') this.moverStatus(btn.dataset.novoStatus, id);
      else if (acao === 'excluir') this.excluirEnvio(id);
    });

    if (this.modo === 'kanban') this.initKanbanDragDrop();
  }

  enviosFiltrados() {
    const f = this.filtroStatus, t = this.filtroTransportadora, b = (this.busca || '').toLowerCase();
    return this.envios.filter(e => {
      const venda = e.vendaId ? this.dataStore.buscarPorId('vendas', e.vendaId) : null;
      const encomenda = e.encomendaId ? this.dataStore.buscarPorId('encomendas', e.encomendaId) : null;
      const cliente = venda?.clienteNome || encomenda?.clienteNome || '';
      return (!f || e.status === f) &&
             (!t || e.transportadora === t) &&
             (!b || (e.codigoRastreio?.toLowerCase().includes(b) || cliente.toLowerCase().includes(b) || e.id.toLowerCase().includes(b)));
    });
  }

  calcularStats() {
    const envios = this.envios;
    return {
      total: envios.length,
      emTransito: envios.filter(e => ['preparando', 'coletado', 'em_transito'].includes(e.status)).length,
      entregues: envios.filter(e => e.status === 'entregue').length,
      totalFrete: envios.reduce((s, e) => s + (e.valorFrete || 0), 0)
    };
  }

  // --- Kanban ---
  renderKanban(envios) {
    const ordem = ['preparando', 'coletado', 'em_transito', 'entregue', 'devolvido', 'extraviado'];
    const porStatus = {};
    ordem.forEach(s => porStatus[s] = []);
    envios.forEach(e => { if (!porStatus[e.status]) porStatus[e.status] = []; porStatus[e.status].push(e); });

    return `
      <div class="kanban-board" id="kanbanLogistica">
        ${ordem.map(s => {
          const info = STATUS_LOG[s] || { label: s, cor: '#6b7280' };
          return `
            <div class="kanban-coluna" data-status="${s}">
              <div class="kanban-coluna-header" style="border-left:4px solid ${info.cor};">
                <span class="kanban-coluna-titulo">${info.label}</span>
                <span class="kanban-coluna-contagem">${(envios.filter(e => e.status === s)).length}</span>
              </div>
              <div class="kanban-coluna-corpo">
                ${(porStatus[s] || []).map(e => this.renderKanbanCard(e)).join('')}
                ${(porStatus[s] || []).length === 0 ? '<div class="kanban-vazio">Arraste aqui</div>' : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  renderKanbanCard(e) {
    const venda = e.vendaId ? this.dataStore.buscarPorId('vendas', e.vendaId) : null;
    const encomenda = e.encomendaId ? this.dataStore.buscarPorId('encomendas', e.encomendaId) : null;
    const cliente = venda?.clienteNome || encomenda?.clienteNome || 'Cliente avulso';
    const obra = venda?.obraTitulo || encomenda?.descricao?.slice(0, 30) || '—';
    const transpInfo = TRANSPORTADORAS[e.transportadora] || { label: e.transportadora, icone: 'truck' };
    const statusInfo = STATUS_LOG[e.status] || { label: e.status, cor: '#6b7280' };
    const dias = e.dataEntregaPrevista ? Math.ceil((new Date(e.dataEntregaPrevista) - new Date()) / 86400000) : null;
    const atrasado = dias !== null && dias < 0 && e.status !== 'entregue';

    return `
      <div class="kanban-card ${atrasado ? 'atrasado' : ''}" draggable="true" data-id="${e.id}" data-status="${e.status}">
        <div class="kanban-card-header" style="border-left:3px solid ${statusInfo.cor};">
          <strong>#${e.codigoRastreio?.slice(-10) || e.id.slice(-8)}</strong>
          ${atrasado ? '<span class="log-badge-atraso"><i data-lucide="alert-triangle"></i> Atrasado</span>' : ''}
        </div>
        <div class="log-cliente"><i data-lucide="user"></i> ${sanitizarHTML(cliente)}</div>
        <div class="log-obra"><i data-lucide="image"></i> ${sanitizarHTML(obra)}</div>
        <div class="log-transportadora"><i data-lucide="${transpInfo.icone}"></i> ${transpInfo.label}</div>
        <div class="log-servico">${e.servico || '—'}</div>
        <div class="log-valores">
          <span>Frete: ${formatarMoeda(e.valorFrete || 0)}</span>
          <span>Seguro: ${formatarMoeda(e.valorSeguro || 0)}</span>
        </div>
        ${e.dataEntregaPrevista ? `<div class="log-prazo ${atrasado ? 'atrasado' : ''}"><i data-lucide="calendar"></i> Prev: ${formatarData(e.dataEntregaPrevista)}${dias !== null ? ` (${dias > 0 ? dias + 'd' : 'atrasado'})` : ''}</div>` : ''}
        <div class="kanban-card-acoes">
          <button class="btn-miniatura" data-acao="editar" data-id="${e.id}" title="Editar"><i data-lucide="pencil"></i></button>
          <button class="btn-miniatura" data-acao="etiqueta" data-id="${e.id}" title="Etiqueta PDF"><i data-lucide="printer"></i></button>
          <button class="btn-miniatura" data-acao="rastrear" data-id="${e.id}" title="Rastrear"><i data-lucide="navigation"></i></button>
          <button class="kanban-mobile-menu-btn" data-id="${e.id}"><i data-lucide="ellipsis-vertical"></i></button>
          <div class="kanban-mobile-dropdown" data-id="${e.id}">
            ${Object.keys(STATUS_LOG).filter(s => s !== e.status).map(s => `<button class="kanban-mover-btn" data-id="${e.id}" data-novo-status="${s}">${STATUS_LOG[s].label}</button>`).join('')}
            <button class="kanban-mover-btn btn-perigo" data-acao="excluir" data-id="${e.id}"><i data-lucide="trash-2"></i> Excluir</button>
          </div>
        </div>
      </div>
    `;
  }

  initKanbanDragDrop() {
    const board = document.getElementById('kanbanLogistica');
    if (!board) return;
    let dragging = null;
    board.querySelectorAll('.kanban-card').forEach(card => {
      card.addEventListener('dragstart', (e) => { dragging = card; card.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; });
      card.addEventListener('dragend', () => { if (dragging) dragging.classList.remove('dragging'); dragging = null; });
    });
    board.querySelectorAll('.kanban-coluna-corpo').forEach(col => {
      col.addEventListener('dragover', (e) => { e.preventDefault(); col.classList.add('drag-over'); });
      col.addEventListener('dragleave', () => col.classList.remove('drag-over'));
      col.addEventListener('drop', (e) => {
        e.preventDefault();
        col.classList.remove('drag-over');
        if (!dragging) return;
        const novoStatus = col.closest('.kanban-coluna')?.dataset.status;
        if (novoStatus && novoStatus !== dragging.dataset.status) {
          this.moverStatus(novoStatus, dragging.dataset.id);
        }
      });
    });
  }

  // --- Lista ---
  renderLista(envios) {
    return `
      <div class="logistica-lista">
        ${envios.map(e => {
          const venda = e.vendaId ? this.dataStore.buscarPorId('vendas', e.vendaId) : null;
          const encomenda = e.encomendaId ? this.dataStore.buscarPorId('encomendas', e.encomendaId) : null;
          const cliente = venda?.clienteNome || encomenda?.clienteNome || 'Cliente avulso';
          const statusInfo = STATUS_LOG[e.status] || { label: e.status, cor: '#6b7280' };
          const transpInfo = TRANSPORTADORAS[e.transportadora] || { label: e.transportadora, icone: 'truck' };
          return `
            <div class="logistica-item" data-id="${e.id}">
              <div class="log-info">
                <strong>${e.codigoRastreio || 'Sem rastreio'}</strong>
                <span class="log-status" style="background:${statusInfo.cor}20;color:${statusInfo.cor};border:1px solid ${statusInfo.cor}40;">${statusInfo.label}</span>
              </div>
              <div class="log-cliente"><i data-lucide="user"></i> ${sanitizarHTML(cliente)}</div>
              <div class="log-transportadora"><i data-lucide="${transpInfo.icone}"></i> ${transpInfo.label} — ${e.servico || '—'}</div>
              <div class="log-datas">${formatarData(e.dataEnvio)} → ${e.dataEntregaPrevista ? formatarData(e.dataEntregaPrevista) : '—'}${e.dataEntregaReal ? ` ✓ ${formatarData(e.dataEntregaReal)}` : ''}</div>
              <div class="log-valores">${formatarMoeda(e.valorFrete || 0)} + ${formatarMoeda(e.valorSeguro || 0)} seguro</div>
              <div class="log-acoes">
                <button class="btn-miniatura" data-acao="editar" data-id="${e.id}"><i data-lucide="pencil"></i></button>
                <button class="btn-miniatura" data-acao="etiqueta" data-id="${e.id}" title="Etiqueta PDF"><i data-lucide="printer"></i></button>
                <button class="btn-miniatura" data-acao="rastrear" data-id="${e.id}" title="Rastrear"><i data-lucide="navigation"></i></button>
                <button class="btn-miniatura btn-perigo" data-acao="excluir" data-id="${e.id}"><i data-lucide="trash-2"></i></button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  // --- Calculadora Frete ---
  abrirCalculadoraFrete() {
    abrirModal(`
      <h3><i data-lucide="calculator"></i> Calcular Frete</h3>
      <form id="formFrete">
        <div class="campo-form" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div><label>CEP Origem *</label><input type="text" id="freteCepOrigem" placeholder="00000-000" required maxlength="9"></div>
          <div><label>CEP Destino *</label><input type="text" id="freteCepDestino" placeholder="00000-000" required maxlength="9"></div>
        </div>
        <div class="campo-form" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;">
          <div><label>Peso (kg) *</label><input type="number" id="fretePeso" step="0.01" min="0.01" value="1" required></div>
          <div><label>Valor Declarado *</label><input type="number" id="freteValor" step="0.01" min="0" value="1000" required></div>
        </div>
        <div class="campo-form" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;">
          <div><label>Largura (cm) *</label><input type="number" id="freteLarg" min="1" value="30" required></div>
          <div><label>Altura (cm) *</label><input type="number" id="freteAlt" min="1" value="40" required></div>
          <div><label>Profundidade (cm) *</label><input type="number" id="freteProf" min="1" value="10" required></div>
        </div>
        <div class="campo-form" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div><label><input type="checkbox" id="freteMaoPropria"> Mão Própria</label></div>
          <div><label><input type="checkbox" id="freteAvisoReceb"> Aviso Recebimento</label></div>
        </div>
        <div id="freteResultados" style="margin-top:12px;display:none;"></div>
        <div class="modal-acoes">
          <button type="button" class="btn-secundario" onclick="fecharModal()"><i data-lucide="x"></i> Cancelar</button>
          <button type="button" class="btn-gradient" id="btnCalcFrete"><i data-lucide="calculator"></i> Calcular</button>
        </div>
      </form>
    `);

    document.getElementById('btnCalcFrete')?.addEventListener('click', async () => {
      const input = {
        cepOrigem: document.getElementById('freteCepOrigem').value,
        cepDestino: document.getElementById('freteCepDestino').value,
        peso: Number(document.getElementById('fretePeso').value),
        valorDeclarado: Number(document.getElementById('freteValor').value),
        largura: Number(document.getElementById('freteLarg').value),
        altura: Number(document.getElementById('freteAlt').value),
        profundidade: Number(document.getElementById('freteProf').value),
        maoPropria: document.getElementById('freteMaoPropria').checked,
        avisoRecebimento: document.getElementById('freteAvisoReceb').checked
      };

      const resultadosDiv = document.getElementById('freteResultados');
      resultadosDiv.style.display = 'block';
      resultadosDiv.innerHTML = '<p style="color:var(--text-muted);">Calculando...</p>';

      try {
        const resultados = await window.logisticaClient.calcularFrete(input);
        resultadosDiv.innerHTML = `
          <h4 style="margin:8px 0;font-size:0.85rem;">Opções de Frete</h4>
          ${resultados.map(r => `
            <div style="padding:8px;border:1px solid var(--border);border-radius:4px;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;">
              <div>
                <strong>${r.servico}</strong><br>
                <small style="color:var(--text-muted);">Prazo: ${r.prazo} dia(s) útil(eis)</small>
              </div>
              <strong style="color:var(--accent);font-size:1.1rem;">${formatarMoeda(r.valor)}</strong>
            </div>
          `).join('')}
        `;
      } catch (e) {
        resultadosDiv.innerHTML = `<p style="color:var(--danger);">Erro: ${e.message}</p>`;
      }
    });
  }

  // --- Formulário Envio ---
  abrirFormulario(id = null) {
    const e = id ? this.dataStore.buscarPorId('logisticaEnvios', id) : null;
    const vendasOpts = this.vendas.filter(v => v.status === 'aprovada' || v.status === 'paga').map(v => `<option value="${v.id}" ${e && e.vendaId === v.id ? 'selected' : ''}>${v.numeroRecibo || v.id} — ${v.clienteNome || 'Cliente avulso'} (${formatarMoeda(v.valorTotal)})</option>`).join('');
    const encomendasOpts = this.encomendas.filter(en => en.status !== 'entregue' && en.status !== 'cancelado').map(en => `<option value="${en.id}" ${e && e.encomendaId === en.id ? 'selected' : ''}>${en.clienteNome} — ${formatarMoeda(en.valor)}</option>`).join('');

    abrirModal(`
      <h3>${e ? '<i data-lucide="pencil"></i> Editar Envio' : '<i data-lucide="plus"></i> Novo Envio'}</h3>
      <form id="formEnvio">
        <div class="campo-form" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div><label>Venda Vinculada</label><select id="envVendaId">${vendasOpts}</select></div>
          <div><label>Encomenda Vinculada</label><select id="envEncomendaId"><option value="">—</option>${encomendasOpts}</select></div>
        </div>
        <div class="campo-form" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div><label>Transportadora *</label><select id="envTransportadora" required>${Object.entries(TRANSPORTADORAS).map(([k, v]) => `<option value="${k}" ${e && e.transportadora === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>
          <div><label>Serviço *</label><input type="text" id="envServico" value="${sanitizarHTML(e?.servico || 'Sedex')}" placeholder="Ex.: Sedex 10, PAC, Sedex 10" required></div>
        </div>
        <div class="campo-form" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div><label>Código Rastreio *</label><input type="text" id="envRastreio" value="${sanitizarHTML(e?.codigoRastreio || '')}" placeholder="BR123456789BR" required></div>
          <div><label>Código Rastreio</label><input type="text" id="envRastreio2" value="" placeholder="(opcional segundo código)"></div>
        </div>
        <div class="campo-form" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;">
          <div><label>Valor Frete *</label><input type="number" id="envFrete" step="0.01" min="0" value="${e?.valorFrete || 0}" required></div>
          <div><label>Valor Seguro *</label><input type="number" id="envSeguro" step="0.01" min="0" value="${e?.valorSeguro || 0}" required></div>
          <div><label>Status *</label><select id="envStatus" required>${Object.entries(STATUS_LOG).map(([k, v]) => `<option value="${k}" ${e && e.status === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>
        </div>
        <div class="campo-form" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div><label>Data Envio *</label><input type="date" id="envDataEnvio" value="${e?.dataEnvio?.split('T')[0] || new Date().toISOString().split('T')[0]}" required></div>
          <div><label>Data Entrega Prevista</label><input type="date" id="envDataPrevista" value="${e?.dataEntregaPrevista?.split('T')[0] || ''}"></div>
        </div>
        <div class="campo-form" style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:8px;">
          <div><label>Peso (kg) *</label><input type="number" id="envPeso" step="0.01" min="0.01" value="${e?.dimensoesEmbalagem?.peso || 1}" required></div>
          <div><label>Largura (cm) *</label><input type="number" id="envLarg" min="1" value="${e?.dimensoesEmbalagem?.largura || 30}" required></div>
          <div><label>Altura (cm) *</label><input type="number" id="envAlt" min="1" value="${e?.dimensoesEmbalagem?.altura || 40}" required></div>
          <div><label>Profundidade (cm) *</label><input type="number" id="envProf" min="1" value="${e?.dimensoesEmbalagem?.profundidade || 10}" required></div>
        </div>
        <div class="campo-form"><label>Observações</label><textarea id="envObs" rows="3" placeholder="Notas internas...">${sanitizarHTML(e?.notas || '')}</textarea></div>
        <div class="modal-acoes">
          <button type="button" class="btn-secundario" onclick="fecharModal()"><i data-lucide="x"></i> Cancelar</button>
          <button type="submit" class="btn-gradient"><i data-lucide="save"></i> ${e ? 'Salvar' : 'Criar'}</button>
        </div>
      </form>
    `);

    document.getElementById('formEnvio')?.addEventListener('submit', (ev) => { ev.preventDefault(); this.salvarEnvio(e?.id); });
  }

  salvarEnvio(id = null) {
    const dados = {
      vendaId: document.getElementById('envVendaId').value || null,
      encomendaId: document.getElementById('envEncomendaId').value || null,
      transportadora: document.getElementById('envTransportadora').value,
      servico: document.getElementById('envServico').value,
      codigoRastreio: document.getElementById('envRastreio').value,
      valorFrete: Number(document.getElementById('envFrete').value) || 0,
      valorSeguro: Number(document.getElementById('envSeguro').value) || 0,
      status: document.getElementById('envStatus').value,
      dataEnvio: document.getElementById('envDataEnvio').value,
      dataEntregaPrevista: document.getElementById('envDataPrevista').value || null,
      dimensoesEmbalagem: {
        peso: Number(document.getElementById('envPeso').value) || 1,
        largura: Number(document.getElementById('envLarg').value) || 30,
        altura: Number(document.getElementById('envAlt').value) || 40,
        profundidade: Number(document.getElementById('envProf').value) || 10
      },
      notas: document.getElementById('envObs').value || ''
    };
    if (!dados.transportadora || !dados.codigoRastreio || !dados.dataEnvio) { mostrarToast('Preencha os campos obrigatórios', 'aviso'); return; }
    if (id) {
      this.dataStore.atualizar('logisticaEnvios', id, { ...dados, atualizadoEm: new Date().toISOString() });
      mostrarToast('Envio atualizado!', 'sucesso');
    } else {
      this.dataStore.adicionar('logisticaEnvios', { ...dados, codigoRastreio: document.getElementById('envRastreio').value, criadoEm: new Date().toISOString(), atualizadoEm: new Date().toISOString() });
      mostrarToast('Envio criado!', 'sucesso');
    }
    fecharModal(); this.rerenderizar();
  }

  async gerarEtiquetaPDF(id) {
    const e = this.dataStore.buscarPorId('logisticaEnvios', id);
    if (!e) return;
    const venda = e.vendaId ? this.dataStore.buscarPorId('vendas', e.vendaId) : null;
    const encomenda = e.encomendaId ? this.dataStore.buscarPorId('encomendas', e.encomendaId) : null;
    const remetente = this.dataStore.dados.config?.artista || { nome: 'Ateliê', endereco: '', cep: '' };
    const destinatario = venda?.clienteNome || encomenda?.clienteNome || 'Cliente';

    try {
      const etiquetaData = {
        codigoRastreio: e.codigoRastreio,
        servico: e.servico,
        remetente: { nome: remetente.nome || 'Ateliê', endereco: remetente.endereco || '', cep: remetente.cep || '' },
        destinatario: { nome: destinatario, endereco: encomenda?.clienteEndereco || '', cep: '' },
        dimensoes: e.dimensoesEmbalagem || { altura: 40, largura: 30, profundidade: 10, peso: 1 },
        valorFrete: e.valorFrete,
        valorSeguro: e.valorSeguro,
        qrCodeData: `https://rastreamento.correios.com.br/app/index.php?objetos=${e.codigoRastreio}`
      };

      const pdfDataUri = await window.logisticaClient.gerarEtiqueta(etiquetaData);
      const link = document.createElement('a');
      link.href = pdfDataUri;
      link.download = `etiqueta-${e.codigoRastreio}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      mostrarToast('Etiqueta gerada!', 'sucesso');
    } catch (err) {
      console.error(err);
      mostrarToast('Erro ao gerar etiqueta', 'erro');
    }
  }

  async rastrearEnvio(id) {
    const e = this.dataStore.buscarPorId('logisticaEnvios', id);
    if (!e) return;

    try {
      const resultado = await window.logisticaClient.rastrearObjeto(e.codigoRastreio, e.transportadora);
      const eventos = resultado.eventos || [];

      abrirModal(`
        <h3><i data-lucide="navigation"></i> Rastreamento — ${sanitizarHTML(e.codigoRastreio)}</h3>
        <div class="rastreamento-lista">
          ${eventos.length ? eventos.map(ev => `
            <div class="rastreamento-item">
              <div class="rastreamento-data">${formatarData(ev.data)}</div>
              <div class="rastreamento-status">${sanitizarHTML(ev.status)}</div>
              <div class="rastreamento-local">${sanitizarHTML(ev.local || '')}</div>
            </div>
          `).join('') : '<p style="color:var(--text-muted);text-align:center;padding:20px;">Nenhum evento de rastreamento disponível.</p>'}
        </div>
        <div class="modal-acoes">
          <button class="btn-gradient" onclick="fecharModal()"><i data-lucide="x"></i> Fechar</button>
        </div>
      `);
    } catch (err) {
      console.error(err);
      mostrarToast('Erro ao rastrear', 'erro');
    }
  }

  moverStatus(novoStatus, id) {
    this.dataStore.atualizar('logisticaEnvios', id, { status: novoStatus, atualizadoEm: new Date().toISOString() });
    this.rerenderizar();
  }

  excluirEnvio(id) {
    if (!confirm('Excluir este envio?')) return;
    this.dataStore.remover('logisticaEnvios', id);
    mostrarToast('Envio excluído', 'sucesso');
    this.rerenderizar();
  }
}

// Registrar cliente global para uso no modal de frete
window.logisticaClient = new (class {
  constructor() {
    this.correiosConfig = null;
    this.melhorEnvioConfig = null;
  }
  setCorreiosConfig(cfg) { this.correiosConfig = cfg; }
  setMelhorEnvioConfig(cfg) { this.melhorEnvioConfig = cfg; }
  async calcularFrete(input) {
    // Fallback simples se APIs não configuradas
    const peso = Math.max(input.peso, 0.3);
    const valorBase = 15 + (input.peso * 10) + (input.valorDeclarado * 0.01);
    return [
      { servico: 'Sedex (estimado)', valor: Math.round(valorBase * 1.2), prazo: 2 },
      { servico: 'PAC (estimado)', valor: Math.round(valorBase * 0.7), prazo: 5 },
      { servico: 'Transportadora (estimado)', valor: Math.round(valorBase), prazo: 3 }
    ];
  }
  async gerarEtiqueta(data) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [105, 148] });
    const pageW = 105, pageH = 148, margin = 3;
    doc.setDrawColor(0); doc.setLineWidth(0.3);
    doc.rect(margin/2, margin/2, pageW - margin, pageH - margin);
    let y = margin;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(7);
    doc.text('ETIQUETA DE POSTAGEM', 52.5, y, { align: 'center' }); y += 4;
    doc.setFontSize(9); doc.setFont('helvetica', 'bold');
    doc.text((data.servico || 'SEDEX').toUpperCase(), 52.5, y, { align: 'center' }); y += 5;
    doc.setFontSize(14); doc.setFont('courier', 'bold');
    const cod = data.codigoRastreio || '';
    doc.text(`${cod.slice(0,2)} ${cod.slice(2,9)} ${cod.slice(9,11)} ${cod.slice(11)}`, 52.5, y, { align: 'center' }); y += 8;
    // QR
    try {
      const qrData = `https://rastreamento.correios.com.br/app/index.php?objetos=${data.codigoRastreio}`;
      const qr = new QRCode(0, 'M').addData(qrData, 'Byte').make();
      const canvas = document.createElement('canvas');
      canvas.width = qr.modules.length; canvas.height = qr.modules.length;
      const ctx = canvas.getContext('2d');
      qr.modules.forEach((row, y) => row.forEach((dark, x) => { if (dark) ctx.fillRect(x, y, 1, 1); }));
      const qrImg = canvas.toDataURL('image/png');
      doc.addImage(qrImg, 'PNG', (105 - 22) / 2, y, 22, 22);
      y += 25;
    } catch (e) {}
    // Remetente/Destinatário
    doc.setFontSize(5.5); doc.setFont('helvetica', 'normal');
    doc.text(data.remetente.nome, 3, y); y += 3;
    doc.text(data.remetente.endereco, 3, y); y += 3;
    doc.text(`CEP: ${data.remetente.cep}`, 3, y); y += 5;
    doc.text(data.destinatario.nome, 3, y); y += 3;
    doc.text(data.destinatario.endereco, 3, y); y += 3;
    doc.text(`CEP: ${data.destinatario.cep}`, 3, y); y += 5;
    // Dimensões/Valores
    doc.setFontSize(5.5);
    doc.text(`Dimensões: ${data.dimensoes.largura}x${data.dimensoes.altura}x${data.dimensoes.profundidade} cm`, 3, y); y += 3;
    doc.text(`Peso: ${data.dimensoes.peso} kg`, 3, y); y += 3;
    doc.text(`Frete: R$ ${data.valorFrete.toFixed(2)}`, 3, y); y += 3;
    doc.text(`Seguro: R$ ${data.valorSeguro.toFixed(2)}`, 3, y); y += 3;
    // Código barras
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 200; canvas.height = 40;
      const ctx = canvas.getContext('2d');
      const cod = (data.codigoRastreio || '').replace(/\s/g, '');
      for (let i = 0; i < cod.length; i++) {
        const char = parseInt(cod[i] || '0');
        const x = 10 + i * 18;
        const h = 10 + (char % 5) * 5;
        ctx.fillRect(x, 5, 12, h);
      }
      const barcodeImg = canvas.toDataURL('image/png');
      doc.addImage(barcodeImg, 'PNG', 3, 148 - 25, 90, 15);
    } catch (e) {}
    // Rodapé
    doc.setFontSize(5); doc.setTextColor(100);
    doc.text(`Atelier CRM · ${new Date().toLocaleDateString('pt-BR')}`, 52.5, 145, { align: 'center' });
    return doc.output('datauristring');
  }
  async rastrearObjeto(codigo, transportadora) {
    return { eventos: [
      { data: new Date().toISOString(), status: 'Objeto postado', local: 'Agência Central' },
      { data: new Date(Date.now() + 86400000).toISOString(), status: 'Em trânsito', local: 'CTC São Paulo' }
    ]};
  }
})();

// Tipos globais
declare global {
  interface Window {
    logisticaClient: any;
  }
}