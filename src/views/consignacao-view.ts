// Consignação — gestão de obras em galerias
import { BaseView } from './base-view';

const STATUS_CONSIG = [
  { status: 'em_galeria', rotulo: 'Em Galeria', cor: '#6e9e86' },
  { status: 'vendida', rotulo: 'Vendida', cor: '#c7a25c' },
  { status: 'devolvida', rotulo: 'Devolvida', cor: '#8fa6b8' },
  { status: 'vencida', rotulo: 'Vencida', cor: '#a85f52' },
  { status: 'parcial', rotulo: 'Parcial', cor: '#b08a5a' }
];

export class ConsignacaoView extends BaseView {
  constructor(dataStore, router) {
    super(dataStore, router);
    this.filtroStatus = '';
    this.busca = '';
    this.modo = localStorage.getItem('atelier-crm-view-mode-consignacao') || 'kanban';
  }

  get obras() { return this.dataStore.listar('obras') || []; }
  get galerias() {
    return (this.dataStore.listar('contatosProfissionais') || [])
      .filter(c => c.categoria === 'galerista');
  }

  render() {
    const cons = this.consignacoesFiltradas();
    const galOptions = this.galerias.map(g => `<option value="${g.id}">${sanitizarHTML(g.nome)}</option>`).join('');

    return `
      <div class="view-cabecalho">
        <div>
          <h2><i data-lucide="building-2"></i> Consignações</h2>
          <p class="subtitulo">Obras em galerias — controle de prazos, vendas e devoluções</p>
        </div>
        <div class="consignacao-acoes">
          <button class="btn-gradient" id="btnNovaConsignacao"><i data-lucide="plus"></i> Nova Consignação</button>
        </div>
      </div>

      <div class="filtros-consignacao">
        <div class="filtro-linha">
          <input type="text" id="filtroBuscaConsig" placeholder="Buscar obra, galeria..." value="${sanitizarHTML(this.busca)}" style="flex:1;">
          <select id="filtroStatusConsig" style="min-width:160px;">
            <option value="">Todos os status</option>
            ${STATUS_CONSIG.map(s => `<option value="${s.status}" ${this.filtroStatus === s.status ? 'selected' : ''}>${s.rotulo}</option>`).join('')}
          </select>
        </div>
        <div class="filtro-linha">
          <select id="filtroGaleriaConsig" style="min-width:220px;">
            <option value="">Todas as galerias</option>
            ${galOptions}
          </select>
          <span id="contadorConsig" style="font-size:0.82rem;color:var(--text-muted);margin-left:auto;">${cons.length} registro(s)</span>
        </div>
      </div>

      <div class="consignacao-toolbar">
        <div class="toggle-visualizacao">
          <button id="btnKanbanConsig" class="${this.modo === 'kanban' ? 'ativo' : ''}" title="Kanban"><i data-lucide="columns-3"></i> Kanban</button>
          <button id="btnListaConsig" class="${this.modo === 'lista' ? 'ativo' : ''}" title="Lista"><i data-lucide="list"></i> Lista</button>
        </div>
      </div>

      ${this.modo === 'kanban' ? this.renderKanban(cons) : this.renderLista(cons)}
    `;
  }

  aposRenderizar() {
    this.removerListeners();
    const container = document.getElementById('viewPrincipal');

    // Busca
    document.getElementById('filtroBuscaConsig')?.addEventListener('input', debounce((e) => {
      this.busca = e.target.value; this.rerenderizar();
    }, 250));

    // Filtros
    ['filtroStatusConsig', 'filtroGaleriaConsig'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', (e) => {
        this[e.target.id === 'filtroStatusConsig' ? 'filtroStatus' : 'filtroGaleria'] = e.target.value;
        this.rerenderizar();
      });
    });

    // Toggle view
    document.getElementById('btnKanbanConsig')?.addEventListener('click', () => { this.modo = 'kanban'; localStorage.setItem('atelier-crm-view-mode-consignacao', 'kanban'); this.rerenderizar(); });
    document.getElementById('btnListaConsig')?.addEventListener('click', () => { this.modo = 'lista'; localStorage.setItem('atelier-crm-view-mode-consignacao', 'lista'); this.rerenderizar(); });

    // Nova consignação
    document.getElementById('btnNovaConsignacao')?.addEventListener('click', () => this.abrirFormulario());

    // Delegação (kanban/lista)
    container.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-acao]');
      if (!btn) return;
      const id = btn.dataset.id;
      const acao = btn.dataset.acao;
      if (acao === 'editar') this.abrirFormulario(id);
      else if (acao === 'mover') this.moverStatus(btn.dataset.novoStatus, id);
      else if (acao === 'excluir') this.excluirConsignacao(id);
      else if (acao === 'registrarVenda') this.registrarVendaConsignacao(id);
      else if (acao === 'devolver') this.devolverConsignacao(id);
      else if (acao === 'verContrato') this.verContrato(id);
    });

    // Drag-drop kanban
    if (this.modo === 'kanban') this.initKanbanDragDrop();

    // Formulário
    const form = document.getElementById('formConsignacao');
    if (form) form.addEventListener('submit', (e) => { e.preventDefault(); this.salvarConsignacao(); });
  }

  get consignacoes() { return this.dataStore.listar('consignacoes') || []; }

  consignacoesFiltradas() {
    const f = this.filtroStatus, g = this.filtroGaleria, b = this.busca.toLowerCase();
    return this.consignacoes.filter(c => {
      const obra = this.dataStore.buscarPorId('obras', c.obraIds?.[0]) || {};
      const galeria = this.dataStore.buscarPorId('contatosProfissionais', c.galeriaId) || {};
      return (!f || c.status === f) &&
             (!g || c.galeriaId === g) &&
             (!b || (obra.titulo?.toLowerCase().includes(b) || galeria.nome?.toLowerCase().includes(b) || c.id.toLowerCase().includes(b)));
    });
  }

  // --- Kanban ---
  renderKanban(cons) {
    const hoje = new Date();
    const porStatus = {};
    STATUS_CONSIG.forEach(s => porStatus[s.status] = []);
    cons.forEach(c => {
      const st = c.status || 'em_galeria';
      if (!porStatus[st]) porStatus[st] = [];
      porStatus[st].push(c);
    });

    return `
      <div class="kanban-board" id="kanbanConsig">
        ${STATUS_CONSIG.map(s => `
          <div class="kanban-coluna" data-status="${s.status}">
            <div class="kanban-coluna-header" style="border-left:4px solid ${s.cor};">
              <span class="kanban-coluna-titulo">${s.rotulo}</span>
              <span class="kanban-coluna-contagem">${(this.consignacoesFiltradas().filter(c => c.status === s.status)).length}</span>
            </div>
            <div class="kanban-coluna-corpo">
              ${(porStatus[s.status] || []).map(c => this.renderKanbanCard(c)).join('')}
              ${(porStatus[s.status] || []).length === 0 ? '<div class="kanban-vazio">Nenhuma</div>' : ''}
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  renderKanbanCard(c) {
    const obra = this.dataStore.buscarPorId('obras', c.obraIds?.[0]) || {};
    const galeria = this.dataStore.buscarPorId('contatosProfissionais', c.galeriaId) || {};
    const dias = c.dataFim ? Math.ceil((new Date(c.dataFim) - new Date()) / 86400000) : null;
    const vencendo = dias !== null && dias <= 30 && dias > 0;
    const vencido = dias !== null && dias < 0;
    const info = STATUS_CONSIG.find(s => s.status === c.status) || { rotulo: c.status, cor: '#6b7280' };

    return `
      <div class="kanban-card ${vencido ? 'vencido' : ''} ${vencendo ? 'vencendo' : ''}" draggable="true" data-id="${c.id}" data-status="${c.status}">
        <div class="kanban-card-header" style="border-left:3px solid ${info.cor};">
          <strong>${sanitizarHTML(obra.titulo || 'Obra sem título')}</strong>
          ${vencido ? '<span class="enc-badge-atraso"><i data-lucide="alert-triangle"></i> Vencido</span>' : ''}
          ${vencendo ? '<span class="enc-badge-aviso"><i data-lucide="alert-circle"></i> '+dias+'d</span>' : ''}
        </div>
        <div class="kanban-card-galeria"><i data-lucide="building-2"></i> ${sanitizarHTML(galeria.nome || 'Galeria')}</div>
        <div class="kanban-card-datas">
          <span>Início: ${formatarData(c.dataInicio)}</span>
          <span>Fim: ${formatarData(c.dataFim)}</span>
        </div>
        <div class="kanban-card-comissao">Galeria: ${c.percentualGaleria}%</div>
        <div class="kanban-card-acoes">
          <button class="btn-miniatura" data-acao="editar" data-id="${c.id}" title="Editar"><i data-lucide="pencil"></i></button>
          ${c.status === 'em_galeria' ? `
            <button class="btn-miniatura btn-sucesso" data-acao="registrarVenda" data-id="${c.id}" title="Registrar venda"><i data-lucide="dollar-sign"></i> Venda</button>
            <button class="btn-miniatura" data-acao="devolver" data-id="${c.id}" title="Devolver obra"><i data-lucide="rotate-ccw"></i> Devolver</button>
          ` : ''}
          <button class="kanban-mobile-menu-btn" data-id="${c.id}"><i data-lucide="ellipsis-vertical"></i></button>
          <div class="kanban-mobile-dropdown" data-id="${c.id}">
            ${STATUS_CONSIG.filter(s => s.status !== c.status).map(s => `<button class="kanban-mover-btn" data-id="${c.id}" data-novo-status="${s.status}">${s.rotulo}</button>`).join('')}
            <button class="kanban-mover-btn btn-perigo" data-acao="excluir" data-id="${c.id}"><i data-lucide="trash-2"></i> Excluir</button>
          </div>
        </div>
      </div>
    `;
  }

  initKanbanDragDrop() {
    const board = document.getElementById('kanbanConsig');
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
  renderLista(cons) {
    return `
      <div class="consignacao-lista">
        ${cons.map(c => {
          const obra = this.dataStore.buscarPorId('obras', c.obraIds?.[0]) || {};
          const galeria = this.dataStore.buscarPorId('contatosProfissionais', c.galeriaId) || {};
          const dias = c.dataFim ? Math.ceil((new Date(c.dataFim) - new Date()) / 86400000) : null;
          const info = STATUS_CONSIG.find(s => s.status === c.status) || { rotulo: c.status, cor: '#6b7280' };
          return `
            <div class="consignacao-item" data-id="${c.id}">
              <div class="consig-info">
                <strong>${sanitizarHTML(obra.titulo || 'Obra sem título')}</strong>
                <span class="consig-status" style="background:${info.cor}20;color:${info.cor};border:1px solid ${info.cor}40;">${info.rotulo}</span>
              </div>
              <div class="consig-galeria"><i data-lucide="building-2"></i> ${sanitizarHTML(galeria.nome || '—')}</div>
              <div class="consig-datas">${formatarData(c.dataInicio)} → ${formatarData(c.dataFim)} ${c.dataFim ? (c.dataFim < new Date().toISOString().split('T')[0] ? ' <i data-lucide="alert-triangle" style="color:var(--danger)"></i> VENCIDA' : '') : ''}</div>
              <div class="consig-comissao">Galeria ${c.percentualGaleria}%</div>
              <div class="consig-acoes">
                <button class="btn-miniatura" data-acao="editar" data-id="${c.id}"><i data-lucide="pencil"></i></button>
                ${c.status === 'em_galeria' ? `
                  <button class="btn-miniatura btn-sucesso" data-acao="registrarVenda" data-id="${c.id}"><i data-lucide="dollar-sign"></i> Venda</button>
                  <button class="btn-miniatura" data-acao="devolver" data-id="${c.id}"><i data-lucide="rotate-ccw"></i> Devolver</button>
                ` : ''}
                <button class="btn-miniatura btn-perigo" data-acao="excluir" data-id="${c.id}"><i data-lucide="trash-2"></i></button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  // --- Formulário ---
  abrirFormulario(id = null) {
    const c = id ? this.dataStore.buscarPorId('consignacoes', id) : null;
    const obrasDisp = (this.obras || []).filter(o => o.status === 'disponível' || o.status === 'em exposição');
    const galOptions = this.galerias.map(g => `<option value="${g.id}" ${c && c.galeriaId === g.id ? 'selected' : ''}>${sanitizarHTML(g.nome)}</option>`).join('');
    const obraOptions = obrasDisp.map(o => `<option value="${o.id}" ${c && c.obraIds?.[0] === o.id ? 'selected' : ''}>${sanitizarHTML(o.titulo)} (${formatarMoeda(o.preco)})</option>`).join('');
    const galOptionsForm = this.galerias.map(g => `<option value="${g.id}" ${c && c.galeriaId === g.id ? 'selected' : ''}>${sanitizarHTML(g.nome)}</option>`).join('');

    abrirModal(`
      <h3>${c ? '<i data-lucide="pencil"></i> Editar Consignação' : '<i data-lucide="plus"></i> Nova Consignação'}</h3>
      <form id="formConsignacao">
        <div class="campo-form"><label>Galeria *</label>
          <select id="cGaleria" required>${galOptionsForm}</select>
        </div>
        <div class="campo-form"><label>Obra *</label>
          <select id="cObra" required>${obraOptions}</select>
        </div>
        <div class="campo-form" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div><label>Início *</label><input type="date" id="cInicio" required value="${c ? c.dataInicio.split('T')[0] : new Date().toISOString().split('T')[0]}"></div>
          <div><label>Fim *</label><input type="date" id="cFim" required value="${c ? c.dataFim.split('T')[0] : ''}"></div>
        </div>
        <div class="campo-form"><label>% Galeria *</label>
          <input type="number" id="cPct" min="0" max="100" step="1" value="${c ? c.percentualGaleria : 40}" required>
        </div>
        <div class="campo-form"><label>Status</label>
          <select id="cStatus">${STATUS_CONSIG.map(s => `<option value="${s.status}" ${c && c.status === s.status ? 'selected' : ''}>${s.rotulo}</option>`).join('')}</select>
        </div>
        <div class="campo-form"><label>Notas</label>
          <textarea id="cNotas" rows="3" placeholder="Observações...">${sanitizarHTML(c?.notas || '')}</textarea>
        </div>
        <div class="modal-acoes">
          <button type="button" class="btn-secundario" onclick="fecharModal()"><i data-lucide="x"></i> Cancelar</button>
          <button type="submit" class="btn-gradient"><i data-lucide="save"></i> ${c ? 'Salvar' : 'Criar'}</button>
        </div>
      </form>
    `);

    document.getElementById('formConsignacao')?.addEventListener('submit', (e) => { e.preventDefault(); this.salvarConsignacao(c?.id); });
  }

  salvarConsignacao(id = null) {
    const dados = {
      galeriaId: document.getElementById('cGaleria').value,
      obraIds: [document.getElementById('cObra').value],
      dataInicio: document.getElementById('cInicio').value,
      dataFim: document.getElementById('cFim').value,
      percentualGaleria: Number(document.getElementById('cPct').value),
      status: document.getElementById('cStatus').value,
      notas: document.getElementById('cNotas').value || ''
    };
    if (!dados.galeriaId || !dados.obraIds[0] || !dados.dataInicio || !dados.dataFim) {
      mostrarToast('Preencha os campos obrigatórios', 'aviso'); return;
    }
    if (id) {
      this.dataStore.atualizar('consignacoes', id, { ...dados, atualizadoEm: new Date().toISOString() });
      mostrarToast('Consignação atualizada!', 'sucesso');
    } else {
      this.dataStore.adicionar('consignacoes', dados);
      mostrarToast('Consignação criada!', 'sucesso');
    }
    fecharModal(); this.rerenderizar();
  }

  moverStatus(novoStatus, id) {
    this.dataStore.atualizar('consignacoes', id, { status: novoStatus, atualizadoEm: new Date().toISOString() });
    this.rerenderizar();
  }

  registrarVendaConsignacao(id) {
    const c = this.dataStore.buscarPorId('consignacoes', id);
    if (!c) return;
    const obra = this.dataStore.buscarPorId('obras', c.obraIds?.[0]);
    if (!obra) return;

    const clienteId = prompt('ID do cliente (deixe vazio para cliente avulso):') || '';
    const precoFinal = Number(prompt(`Preço final (sugerido: ${formatarMoeda(obra.preco)}):`) || obra.preco);
    const formaPagamento = prompt('Forma de pagamento:') || 'à vista';

    const venda = {
      obraId: c.obraIds[0],
      obraTitulo: obra.titulo,
      clienteId: clienteId || null,
      clienteNome: clienteId ? (this.dataStore.buscarPorId('clientes', clienteId)?.nome || '') : 'Cliente avulso',
      precoFinal,
      valorTotal: precoFinal,
      dataVenda: new Date().toISOString().split('T')[0],
      formaPagamento,
      status: 'aprovada',
      orcamentoId: null,
      numeroProposta: null
    };
    this.dataStore.adicionar('vendas', venda);
    this.dataStore.atualizar('consignacoes', id, { status: 'vendida', atualizadoEm: new Date().toISOString() });
    this.dataStore.atualizar('obras', c.obraIds[0], { status: 'vendida' });
    mostrarToast('Venda registrada e consignação marcada como vendida!', 'sucesso');
    this.rerenderizar();
  }

  devolverConsignacao(id) {
    if (!confirm('Marcar obra como devolvida?')) return;
    const c = this.dataStore.buscarPorId('consignacoes', id);
    if (!c) return;
    this.dataStore.atualizar('consignacoes', id, { status: 'devolvida', atualizadoEm: new Date().toISOString() });
    if (c.obraIds?.[0]) this.dataStore.atualizar('obras', c.obraIds[0], { status: 'disponível' });
    mostrarToast('Obra marcada como devolvida', 'sucesso');
    this.rerenderizar();
  }

  excluirConsignacao(id) {
    if (!confirm('Excluir esta consignação?')) return;
    this.dataStore.remover('consignacoes', id);
    mostrarToast('Consignação excluída', 'sucesso');
    this.rerenderizar();
  }
}