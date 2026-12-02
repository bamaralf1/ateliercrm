// Pipeline de Vendas — Lead → Qualificado → Proposta → Negociação → Fechado
import { BaseView } from './base-view';

const ESTAGIOS_PIPELINE = [
  { key: 'qualificacao', rotulo: 'Qualificação', cor: '#8fa6b8', prob: 10 },
  { key: 'proposta', rotulo: 'Proposta', cor: '#b08a5a', prob: 30 },
  { key: 'negociacao', rotulo: 'Negociação', cor: '#c7a25c', prob: 60 },
  { key: 'fechado_ganho', rotulo: 'Fechado ✓', cor: '#6e9e86', prob: 100 },
  { key: 'fechado_perdido', rotulo: 'Perdido ✗', cor: '#a85f52', prob: 0 }
];

export class PipelineView extends BaseView {
  constructor(dataStore, router) {
    super(dataStore, router);
    this.filtroEstagio = '';
    this.filtroResponsavel = '';
    this.modo = localStorage.getItem('atelier-crm-view-mode-pipeline') || 'kanban';
  }

  get leads() { return this.dataStore.listar('leads') || []; }
  get oportunidades() { return this.dataStore.listar('oportunidades') || []; }
  get obras() { return this.dataStore.listar('obras') || []; }
  get clientes() { return this.dataStore.listar('clientes') || []; }

  render() {
    const ops = this.oportunidadesFiltradas();
    const valorPipeline = ops.reduce((s, o) => s + o.valor * (o.probabilidade / 100), 0);
    const valorFechado = ops.filter(o => o.estagio === 'fechado_ganho').reduce((s, o) => s + o.valor, 0);

    return `
      <div class="view-cabecalho">
        <div>
          <h2><i data-lucide="target"></i> Pipeline de Vendas</h2>
          <p class="subtitulo">Acompanhe oportunidades do lead ao fechamento</p>
        </div>
        <div class="pipeline-kpis">
          <div class="kpi-card"><div class="kpi-icone"><i data-lucide="target"></i></div><div class="kpi-conteudo"><div class="kpi-rotulo">Pipeline Ponderado</div><div class="kpi-valor">${formatarMoeda(valorPipeline)}</div></div></div>
          <div class="kpi-card"><div class="kpi-icone"><i data-lucide="check-circle"></i></div><div class="kpi-conteudo"><div class="kpi-rotulo">Fechado (Ganho)</div><div class="kpi-valor">${formatarMoeda(valorFechado)}</div></div></div>
          <div class="kpi-card"><div class="kpi-icone"><i data-lucide="users"></i></div><div class="kpi-conteudo"><div class="kpi-rotulo">Oportunidades</div><div class="kpi-valor">${ops.length}</div></div></div>
          <div class="kpi-card"><div class="kpi-icone"><i data-lucide="user-plus"></i></div><div class="kpi-conteudo"><div class="kpi-rotulo">Leads Ativos</div><div class="kpi-valor">${this.leads.filter(l => !['fechado', 'perdido'].includes(l.status)).length}</div></div></div>
        </div>
        <div class="pipeline-acoes">
          <button class="btn-gradient" id="btnNovaOportunidade"><i data-lucide="plus"></i> Nova Oportunidade</button>
          <button class="btn-secundario" id="btnNovoLead"><i data-lucide="user-plus"></i> Novo Lead</button>
        </div>
      </div>

      <div class="filtros-pipeline">
        <select id="filtroEstagioPipeline" style="min-width:160px;">
          <option value="">Todos os estágios</option>
          ${ESTAGIOS_PIPELINE.map(e => `<option value="${e.key}" ${this.filtroEstagio === e.key ? 'selected' : ''}>${e.rotulo}</option>`).join('')}
        </select>
        <input type="text" id="filtroBuscaPipeline" placeholder="Buscar cliente, obra, lead..." value="${sanitizarHTML(this.busca || '')}" style="flex:1;max-width:300px;">
        <span id="contadorPipeline" style="font-size:0.82rem;color:var(--text-muted);">${ops.length} oportunidade(s)</span>
      </div>

      <div class="pipeline-toolbar">
        <div class="toggle-visualizacao">
          <button id="btnKanbanPipeline" class="${this.modo === 'kanban' ? 'ativo' : ''}" title="Kanban"><i data-lucide="columns-3"></i> Kanban</button>
          <button id="btnListaPipeline" class="${this.modo === 'lista' ? 'ativo' : ''}" title="Lista"><i data-lucide="list"></i> Lista</button>
          <button id="btnFunilPipeline" class="${this.modo === 'funil' ? 'ativo' : ''}" title="Funil"><i data-lucide="funnel"></i> Funil</button>
        </div>
      </div>

      ${this.modo === 'kanban' ? this.renderKanban(ops) : this.modo === 'funil' ? this.renderFunil(ops) : this.renderLista(ops)}
    `;
  }

  aposRenderizar() {
    this.removerListeners();
    const container = document.getElementById('viewPrincipal');

    // Busca
    document.getElementById('filtroBuscaPipeline')?.addEventListener('input', debounce((e) => {
      this.busca = e.target.value; this.rerenderizar();
    }, 250));

    // Filtros
    document.getElementById('filtroEstagioPipeline')?.addEventListener('change', (e) => {
      this.filtroEstagio = e.target.value; this.rerenderizar();
    });

    // Toggle view
    document.getElementById('btnKanbanPipeline')?.addEventListener('click', () => { this.modo = 'kanban'; localStorage.setItem('atelier-crm-view-mode-pipeline', 'kanban'); this.rerenderizar(); });
    document.getElementById('btnListaPipeline')?.addEventListener('click', () => { this.modo = 'lista'; localStorage.setItem('atelier-crm-view-mode-pipeline', 'lista'); this.rerenderizar(); });
    document.getElementById('btnFunilPipeline')?.addEventListener('click', () => { this.modo = 'funil'; localStorage.setItem('atelier-crm-view-mode-pipeline', 'funil'); this.rerenderizar(); });

    // Botões
    document.getElementById('btnNovaOportunidade')?.addEventListener('click', () => this.abrirFormularioOportunidade());
    document.getElementById('btnNovoLead')?.addEventListener('click', () => this.abrirFormularioLead());

    // Delegação
    container.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-acao]');
      if (!btn) return;
      const id = btn.dataset.id;
      const acao = btn.dataset.acao;
      if (acao === 'editarOpp') this.abrirFormularioOportunidade(id);
      else if (acao === 'editarLead') this.abrirFormularioLead(id);
      else if (acao === 'mover') this.moverOportunidade(btn.dataset.novoEstagio, id);
      else if (acao === 'converterLead') this.converterLead(id);
      else if (acao === 'fecharGanho') this.fecharOportunidade(id, 'ganho');
      else if (acao === 'fecharPerdido') this.fecharOportunidade(id, 'perdido');
      else if (acao === 'excluirOpp') this.excluirOportunidade(id);
      else if (acao === 'excluirLead') this.excluirLead(id);
    });

    // Drag-drop kanban
    if (this.modo === 'kanban') this.initKanbanDragDrop();
  }

  get oportunidades() { return this.dataStore.listar('oportunidades') || []; }
  get leads() { return this.dataStore.listar('leads') || []; }

  oportunidadesFiltradas() {
    const f = this.filtroEstagio, b = (this.busca || '').toLowerCase();
    return this.oportunidades.filter(o => {
      const lead = o.leadId ? this.dataStore.buscarPorId('leads', o.leadId) : null;
      const cliente = o.clienteId ? this.dataStore.buscarPorId('clientes', o.clienteId) : null;
      const obra = o.obraId ? this.dataStore.buscarPorId('obras', o.obraId) : null;
      return (!f || o.estagio === f) &&
             (!b || (o.titulo?.toLowerCase().includes(b) || lead?.nome?.toLowerCase().includes(b) || cliente?.nome?.toLowerCase().includes(b) || obra?.titulo?.toLowerCase().includes(b)));
    });
  }

  // --- Kanban ---
  renderKanban(ops) {
    const porEstagio = {};
    ESTAGIOS_PIPELINE.forEach(e => porEstagio[e.key] = []);
    ops.forEach(o => { if (!porEstagio[o.estagio]) porEstagio[o.estagio] = []; porEstagio[o.estagio].push(o); });

    return `
      <div class="kanban-board" id="kanbanPipeline">
        ${ESTAGIOS_PIPELINE.map(e => `
          <div class="kanban-coluna" data-estagio="${e.key}">
            <div class="kanban-coluna-header" style="border-left:4px solid ${e.cor};">
              <span class="kanban-coluna-titulo">${e.rotulo}</span>
              <span class="kanban-coluna-contagem">${(ops.filter(o => o.estagio === e.key)).length}</span>
              <span class="kanban-coluna-valor">${formatarMoeda(ops.filter(o => o.estagio === e.key).reduce((s, o) => s + o.valor * (o.probabilidade / 100), 0))}</span>
            </div>
            <div class="kanban-coluna-corpo">
              ${(porEstagio[e.key] || []).map(o => this.renderKanbanCard(o)).join('')}
              ${(porEstagio[e.key] || []).length === 0 ? '<div class="kanban-vazio">Arraste aqui</div>' : ''}
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  renderKanbanCard(o) {
    const lead = o.leadId ? this.dataStore.buscarPorId('leads', o.leadId) : null;
    const cliente = o.clienteId ? this.dataStore.buscarPorId('clientes', o.clienteId) : null;
    const obra = o.obraId ? this.dataStore.buscarPorId('obras', o.obraId) : null;
    const estagioInfo = ESTAGIOS_PIPELINE.find(e => e.key === o.estagio) || { rotulo: o.estagio, cor: '#6b7280' };
    const valorPond = o.valor * (o.probabilidade / 100);
    const diasParado = o.atualizadoEm ? Math.floor((new Date() - new Date(o.atualizadoEm)) / 86400000) : 0;

    return `
      <div class="kanban-card ${diasParado > 30 ? 'estagnado' : ''}" draggable="true" data-id="${o.id}" data-estagio="${o.estagio}">
        <div class="kanban-card-header" style="border-left:3px solid ${estagioInfo.cor};">
          <strong>${sanitizarHTML(o.titulo)}</strong>
          ${diasParado > 30 ? `<span class="opp-badge-estagnado"><i data-lucide="clock"></i> ${diasParado}d</span>` : ''}
        </div>
        <div class="opp-cliente"><i data-lucide="user"></i> ${sanitizarHTML(lead?.nome || cliente?.nome || 'Cliente avulso')}</div>
        ${obra ? `<div class="opp-obra"><i data-lucide="image"></i> ${sanitizarHTML(obra.titulo)}</div>` : ''}
        <div class="opp-valores">
          <span class="opp-valor-total">${formatarMoeda(o.valor)}</span>
          <span class="opp-valor-pond" style="color:${estagioInfo.cor};">${formatarMoeda(Math.round(o.valor * (o.probabilidade / 100)))} (${o.probabilidade}%)</span>
        </div>
        ${o.proximaAcao ? `<div class="opp-proxima-acao"><i data-lucide="calendar"></i> ${sanitizarHTML(o.proximaAcao)} ${o.dataProximaAcao ? '· ' + formatarData(o.dataProximaAcao) : ''}</div>` : ''}
        <div class="kanban-card-acoes">
          <button class="btn-miniatura" data-acao="editarOpp" data-id="${o.id}" title="Editar"><i data-lucide="pencil"></i></button>
          <button class="kanban-mobile-menu-btn" data-id="${o.id}"><i data-lucide="ellipsis-vertical"></i></button>
          <div class="kanban-mobile-dropdown" data-id="${o.id}">
            ${ESTAGIOS_PIPELINE.filter(e => e.key !== o.estagio).map(e => `<button class="kanban-mover-btn" data-id="${o.id}" data-novo-estagio="${e.key}">${e.rotulo}</button>`).join('')}
            ${o.estagio !== 'fechado_ganho' ? `<button class="kanban-mover-btn btn-sucesso" data-acao="fecharGanho" data-id="${o.id}"><i data-lucide="check-circle"></i> Ganho</button>` : ''}
            ${o.estagio !== 'fechado_perdido' ? `<button class="kanban-mover-btn btn-perigo" data-acao="fecharPerdido" data-id="${o.id}"><i data-lucide="x-circle"></i> Perdido</button>` : ''}
            <button class="kanban-mover-btn btn-perigo" data-acao="excluirOpp" data-id="${o.id}"><i data-lucide="trash-2"></i> Excluir</button>
          </div>
        </div>
      </div>
    `;
  }

  initKanbanDragDrop() {
    const board = document.getElementById('kanbanPipeline');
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
        const novoEstagio = col.closest('.kanban-coluna')?.dataset.estagio;
        if (novoEstagio && novoEstagio !== dragging.dataset.estagio) {
          this.moverOportunidade(novoEstagio, dragging.dataset.id);
        }
      });
    });
  }

  // --- Lista ---
  renderLista(ops) {
    return `
      <div class="pipeline-lista">
        ${ops.map(o => {
          const lead = o.leadId ? this.dataStore.buscarPorId('leads', o.leadId) : null;
          const cliente = o.clienteId ? this.dataStore.buscarPorId('clientes', o.clienteId) : null;
          const obra = o.obraId ? this.dataStore.buscarPorId('obras', o.obraId) : null;
          const estagioInfo = ESTAGIOS_PIPELINE.find(e => e.key === o.estagio) || { rotulo: o.estagio, cor: '#6b7280' };
          const valorPond = Math.round(o.valor * (o.probabilidade / 100));
          return `
            <div class="pipeline-item" data-id="${o.id}">
              <div class="opp-info">
                <strong>${sanitizarHTML(o.titulo)}</strong>
                <span class="opp-status" style="background:${estagioInfo.cor}20;color:${estagioInfo.cor};border:1px solid ${estagioInfo.cor}40;">${estagioInfo.rotulo}</span>
              </div>
              <div class="opp-cliente"><i data-lucide="user"></i> ${sanitizarHTML(o.leadId ? (this.dataStore.buscarPorId('leads', o.leadId)?.nome || '') : (this.dataStore.buscarPorId('clientes', o.clienteId)?.nome || 'Cliente avulso'))}</div>
              <div class="opp-obra">${obra ? `<i data-lucide="image"></i> ${sanitizarHTML(obra.titulo)}` : ''}</div>
              <div class="opp-valores">
                <span>${formatarMoeda(o.valor)}</span>
                <span style="color:${estagioInfo.cor};">${formatarMoeda(Math.round(o.valor * (o.probabilidade / 100)))} (${o.probabilidade}%)</span>
              </div>
              <div class="opp-prob">${o.probabilidade}%</div>
              <div class="opp-acoes">
                <button class="btn-miniatura" data-acao="editarOpp" data-id="${o.id}"><i data-lucide="pencil"></i></button>
                <button class="btn-miniatura" data-acao="mover" data-novo-estagio="${o.estagio === 'fechado_ganho' ? 'fechado_perdido' : (o.estagio === 'fechado_perdido' ? 'qualificacao' : ESTAGIOS_PIPELINE[ESTAGIOS_PIPELINE.findIndex(e => e.key === o.estagio) + 1]?.key || o.estagio)}" title="Avançar"><i data-lucide="chevron-right"></i></button>
                ${o.estagio !== 'fechado_ganho' ? `<button class="btn-miniatura btn-sucesso" data-acao="fecharGanho" data-id="${o.id}"><i data-lucide="check-circle"></i></button>` : ''}
                ${o.estagio !== 'fechado_perdido' ? `<button class="btn-miniatura btn-perigo" data-acao="fecharPerdido" data-id="${o.id}"><i data-lucide="x-circle"></i></button>` : ''}
                <button class="btn-miniatura btn-perigo" data-acao="excluirOpp" data-id="${o.id}"><i data-lucide="trash-2"></i></button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  // --- Funil ---
  renderFunil(ops) {
    const funil = ESTAGIOS_PIPELINE.map(e => {
      const stageOps = ops.filter(o => o.estagio === e.key);
      const count = stageOps.length;
      const valor = stageOps.reduce((s, o) => s + o.valor * (o.probabilidade / 100), 0);
      const conversion = e.key === 'qualificacao' ? 100 : (ops.filter(o => ESTAGIOS_PIPELINE.findIndex(x => x.key === o.estagio) >= ESTAGIOS_PIPELINE.findIndex(x => x.key === e.key)).length / (ops.filter(o => ESTAGIOS_PIPELINE.findIndex(x => x.key === o.estagio) >= ESTAGIOS_PIPELINE.findIndex(x => x.key === ESTAGIOS_PIPELINE[ESTAGIOS_PIPELINE.findIndex(x => x.key === e.key) - 1]?.key || 'qualificacao')).length) * 100) || 0;
      return { ...e, count, valor, conversion: Math.round(conversion) };
    });

    const maxCount = Math.max(...funil.map(f => f.count), 1);

    return `
      <div class="pipeline-funil">
        ${funil.map((f, i) => `
          <div class="funil-etapa" style="--width:${(f.count / maxCount * 100)}%;">
            <div class="funil-header" style="background:${f.cor};">
              <span class="funil-nome">${f.rotulo}</span>
              <span class="funil-count">${f.count}</span>
            </div>
            <div class="funil-corpo">
              <div class="funil-valor">${formatarMoeda(f.valor)}</div>
              <div class="funil-conversao">Conv: ${f.conversion}%</div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  // --- Formulários ---
  abrirFormularioOportunidade(id = null) {
    const o = id ? this.dataStore.buscarPorId('oportunidades', id) : null;
    const leads = this.leads.filter(l => !['fechado', 'perdido'].includes(l.status));
    const clientes = this.clientes;
    const obras = this.obras.filter(ob => ob.status === 'disponível' || ob.status === 'em exposição');
    const leadOptions = leads.map(l => `<option value="${l.id}" ${o && o.leadId === l.id ? 'selected' : ''}>${sanitizarHTML(l.nome)} (${sanitizarHTML(l.email)})</option>`).join('');
    const clienteOptions = clientes.map(c => `<option value="${c.id}" ${o && o.clienteId === c.id ? 'selected' : ''}>${sanitizarHTML(c.nome)}</option>`).join('');
    const obraOptions = obras.map(ob => `<option value="${ob.id}" ${o && o.obraId === ob.id ? 'selected' : ''}>${sanitizarHTML(ob.titulo)} (${formatarMoeda(ob.preco)})</option>`).join('');

    abrirModal(`
      <h3>${o ? '<i data-lucide="pencil"></i> Editar Oportunidade' : '<i data-lucide="plus"></i> Nova Oportunidade'}</h3>
      <form id="formOportunidade">
        <div class="campo-form"><label>Título *</label><input type="text" id="oppTitulo" value="${sanitizarHTML(o?.titulo || '')}" required placeholder="Ex.: Ipê Amarelo - Juliana"></div>
        <div class="campo-form" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div><label>Lead</label><select id="oppLeadId">${leads.map(l => `<option value="${l.id}" ${o && o.leadId === l.id ? 'selected' : ''}>${sanitizarHTML(l.nome)}</option>`).join('')}</select></div>
          <div><label>Cliente (se não houver lead)</label><select id="oppClienteId"><option value="">—</option>${clienteOptions}</select></div>
        </div>
        <div class="campo-form"><label>Obra de Interesse</label><select id="oppObraId"><option value="">—</option>${obraOptions}</select></div>
        <div class="campo-form" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;">
          <div><label>Valor (R$) *</label><input type="number" id="oppValor" step="0.01" value="${o?.valor || ''}" required></div>
          <div><label>Probabilidade (%) *</label><input type="number" id="oppProb" min="0" max="100" value="${o?.probabilidade || 10}" required></div>
          <div><label>Estágio *</label><select id="oppEstagio" required>${ESTAGIOS_PIPELINE.map(e => `<option value="${e.key}" ${o && o.estagio === e.key ? 'selected' : ''}>${e.rotulo}</option>`).join('')}</select></div>
        </div>
        <div class="campo-form"><label>Próxima Ação</label><input type="text" id="oppProximaAcao" value="${sanitizarHTML(o?.proximaAcao || '')}" placeholder="Ex.: Enviar proposta formal"></div>
        <div class="campo-form" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div><label>Data Próxima Ação</label><input type="date" id="oppDataProxima" value="${o?.dataProximaAcao?.split('T')[0] || ''}"></div>
        </div>
        <div class="campo-form"><label>Observações</label><textarea id="oppObs" rows="3" placeholder="Notas internas...">${sanitizarHTML(o?.perdidoDetalhes || '')}</textarea></div>
        <div class="modal-acoes">
          <button type="button" class="btn-secundario" onclick="fecharModal()"><i data-lucide="x"></i> Cancelar</button>
          <button type="submit" class="btn-gradient"><i data-lucide="save"></i> ${o ? 'Salvar' : 'Criar'}</button>
        </div>
      </form>
    `);

    document.getElementById('formOportunidade')?.addEventListener('submit', (e) => { e.preventDefault(); this.salvarOportunidade(o?.id); });
  }

  salvarOportunidade(id = null) {
    const dados = {
      leadId: document.getElementById('oppLeadId').value || null,
      clienteId: document.getElementById('oppClienteId').value || null,
      obraId: document.getElementById('oppObraId').value || null,
      titulo: document.getElementById('oppTitulo').value,
      valor: Number(document.getElementById('oppValor').value),
      probabilidade: Number(document.getElementById('oppProb').value),
      estagio: document.getElementById('oppEstagio').value,
      proximaAcao: document.getElementById('oppProximaAcao').value || null,
      dataProximaAcao: document.getElementById('oppDataProxima').value || null,
      perdidoDetalhes: document.getElementById('oppObs').value || null
    };
    if (!dados.titulo || !dados.valor) { mostrarToast('Preencha título e valor', 'aviso'); return; }
    if (id) {
      this.dataStore.atualizar('oportunidades', id, { ...dados, atualizadoEm: new Date().toISOString() });
      mostrarToast('Oportunidade atualizada!', 'sucesso');
    } else {
      this.dataStore.adicionar('oportunidades', dados);
      mostrarToast('Oportunidade criada!', 'sucesso');
    }
    fecharModal(); this.rerenderizar();
  }

  abrirFormularioLead(id = null) {
    const l = id ? this.dataStore.buscarPorId('leads', id) : null;
    abrirModal(`
      <h3>${l ? '<i data-lucide="pencil"></i> Editar Lead' : '<i data-lucide="user-plus"></i> Novo Lead'}</h3>
      <form id="formLead">
        <div class="campo-form" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div><label>Nome *</label><input type="text" id="leadNome" value="${sanitizarHTML(l?.nome || '')}" required></div>
          <div><label>Email *</label><input type="email" id="leadEmail" value="${sanitizarHTML(l?.email || '')}" required></div>
        </div>
        <div class="campo-form" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div><label>Telefone</label><input type="tel" id="leadTel" value="${sanitizarHTML(l?.telefone || '')}"></div>
          <div><label>Origem *</label><select id="leadOrigem" required>${['site','instagram','feira','indicacao','galeria','outro'].map(o => `<option value="${o}" ${l && l.origem === o ? 'selected' : ''}>${o.charAt(0).toUpperCase()+o.slice(1)}</option>`).join('')}</select></div>
        </div>
        <div class="campo-form" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div><label>Valor Estimado</label><input type="number" id="leadValorEst" step="0.01" value="${l?.valorEstimado || ''}"></div>
          <div><label>Obra Interesse</label><select id="leadObraId"><option value="">—</option>${this.obras.filter(ob => ob.status === 'disponível' || ob.status === 'em exposição').map(ob => `<option value="${ob.id}" ${l && l.obraInteresseId === ob.id ? 'selected' : ''}>${sanitizarHTML(ob.titulo)}</option>`).join('')}</select></div>
        </div>
        <div class="campo-form"><label>Tags</label><input type="text" id="leadTags" value="${(l?.tags || []).join(', ')}" placeholder="colecionadora, aquarela, feira"></div>
        <div class="campo-form"><label>Observações</label><textarea id="leadObs" rows="3" placeholder="Notas...">${sanitizarHTML(l?.observacoes || '')}</textarea></div>
        <div class="modal-acoes">
          <button type="button" class="btn-secundario" onclick="fecharModal()"><i data-lucide="x"></i> Cancelar</button>
          <button type="submit" class="btn-gradient"><i data-lucide="save"></i> ${l ? 'Salvar' : 'Criar'}</button>
        </div>
      </form>
    `);
    document.getElementById('formLead')?.addEventListener('submit', (e) => { e.preventDefault(); this.salvarLead(l?.id); });
  }

  salvarLead(id = null) {
    const dados = {
      nome: document.getElementById('leadNome').value,
      email: document.getElementById('leadEmail').value,
      telefone: document.getElementById('leadTel').value || '',
      origem: document.getElementById('leadOrigem').value,
      valorEstimado: Number(document.getElementById('leadValorEst').value) || 0,
      obraInteresseId: document.getElementById('leadObraId').value || null,
      tags: document.getElementById('leadTags').value.split(',').map(t => t.trim()).filter(Boolean),
      observacoes: document.getElementById('leadObs').value || ''
    };
    if (!dados.nome || !dados.email) { mostrarToast('Nome e email são obrigatórios', 'aviso'); return; }
    if (id) {
      this.dataStore.atualizar('leads', id, { ...dados, dataUltimaAtualizacao: new Date().toISOString() });
      mostrarToast('Lead atualizado!', 'sucesso');
    } else {
      this.dataStore.adicionar('leads', { ...dados, status: 'novo', dataPrimeiroContato: new Date().toISOString(), dataUltimaAtualizacao: new Date().toISOString(), responsavel: 'Ateliê', criadoEm: new Date().toISOString() });
      mostrarToast('Lead criado!', 'sucesso');
    }
    fecharModal(); this.rerenderizar();
  }

  // --- Actions ---
  moverOportunidade(novoEstagio, id) {
    const o = this.dataStore.buscarPorId('oportunidades', id);
    if (!o) return;
    const updates = { estagio: novoEstagio, atualizadoEm: new Date().toISOString() };
    if (novoEstagio === 'fechado_ganho') { updates.fechadoEm = new Date().toISOString(); updates.probabilidade = 100; }
    if (novoEstagio === 'fechado_perdido') { updates.fechadoEm = new Date().toISOString(); updates.probabilidade = 0; }
    this.dataStore.atualizar('oportunidades', id, updates);
    this.rerenderizar();
  }

  fecharOportunidade(id, tipo) {
    const o = this.dataStore.buscarPorId('oportunidades', id);
    if (!o) return;
    if (tipo === 'ganho') {
      this.moverOportunidade('fechado_ganho', id);
      // Criar venda se houver obra
      if (o.obraId) {
        const obra = this.dataStore.buscarPorId('obras', o.obraId);
        if (obra) {
          const venda = {
            obraId: o.obraId, obraTitulo: obra.titulo,
            clienteId: o.clienteId || o.leadId ? (this.dataStore.buscarPorId('leads', o.leadId)?.clienteId || null) : null,
            clienteNome: o.clienteId ? (this.dataStore.buscarPorId('clientes', o.clienteId)?.nome || '') : (this.dataStore.buscarPorId('leads', o.leadId)?.nome || 'Cliente avulso'),
            precoFinal: o.valor, valorTotal: o.valor,
            dataVenda: new Date().toISOString().split('T')[0],
            formaPagamento: 'a combinar', status: 'aprovada'
          };
          this.dataStore.adicionar('vendas', venda);
          this.dataStore.atualizar('obras', o.obraId, { status: 'vendida' });
        }
      }
      mostrarToast('Oportunidade fechada como GANHA!', 'sucesso');
    } else {
      const motivo = prompt('Motivo da perda:');
      if (!motivo) return;
      this.dataStore.atualizar('oportunidades', id, { estagio: 'fechado_perdido', fechadoEm: new Date().toISOString(), probabilidade: 0, perdidoMotivo: motivo, atualizadoEm: new Date().toISOString() });
      mostrarToast('Oportunidade marcada como PERDIDA', 'aviso');
    }
    this.rerenderizar();
  }

  converterLead(id) {
    const l = this.dataStore.buscarPorId('leads', id);
    if (!l) return;
    const dados = {
      leadId: l.id,
      titulo: l.obraInteresseId ? (this.dataStore.buscarPorId('obras', l.obraInteresseId)?.titulo + ' - ' + l.nome) : l.nome,
      valor: l.valorEstimado,
      probabilidade: 10,
      estagio: 'qualificacao',
      proximaAcao: 'Primeiro contato e qualificação',
      dataProximaAcao: new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0]
    };
    this.dataStore.adicionar('oportunidades', dados);
    this.dataStore.atualizar('leads', id, { status: 'qualificado', dataUltimaAtualizacao: new Date().toISOString() });
    mostrarToast('Lead convertido em oportunidade!', 'sucesso');
    this.rerenderizar();
  }

  excluirOportunidade(id) {
    if (!confirm('Excluir esta oportunidade?')) return;
    this.dataStore.remover('oportunidades', id);
    mostrarToast('Oportunidade excluída', 'sucesso');
    this.rerenderizar();
  }

  excluirLead(id) {
    if (!confirm('Excluir este lead?')) return;
    this.dataStore.remover('leads', id);
    mostrarToast('Lead excluído', 'sucesso');
    this.rerenderizar();
  }
}