export class ClientesView extends BaseView {
  constructor(dataStore, router) {
    super(dataStore, router);
    this.busca = '';
    this.modo = 'lista';
    this.selecionados = new Set();
    this._escutarEvento('abrir-novo-cliente', () => this.abrirFormulario());
  }

  clientesFiltrados() {
    let clientes = clienteStore().items;
    if (this.busca) {
      const termo = this.busca.toLowerCase();
      clientes = clientes.filter(c =>
        (c.nome || '').toLowerCase().includes(termo) ||
        (c.email || '').toLowerCase().includes(termo) ||
        (c.tags || []).some(t => t.toLowerCase().includes(termo))
      );
    }
    return [...clientes].sort((a, b) => (a.nome || '').localeCompare(b.nome || ''));
  }

  comprasDoCliente(clienteId) {
    return vendaStore().items
      .filter(v => v.clienteId === clienteId)
      .sort((a, b) => new Date(b.data) - new Date(a.data));
  }

  gastoDoCliente(clienteId) {
    return vendaStore().items
      .filter(v => v.clienteId === clienteId)
      .reduce((s, v) => s + Number(v.precoFinal || 0), 0);
  }

  segCliente(c) {
    const compras = c.aquisicoes || 0;
    if (compras >= 3) return { rotulo: 'Colecionador', cor: '#c9a227', icone: '<i data-lucide="crown"></i>' };
    if (compras >= 1) return { rotulo: 'Comprador', cor: '#0891b2', icone: '<i data-lucide="gem"></i>' };
    const ultimo = c.ultimoContato || c.criadoEm;
    if (ultimo && new Date(ultimo) && (Date.now() - new Date(ultimo)) > 180 * 86400000) return { rotulo: 'Inativo', cor: '#6b7280', icone: '<i data-lucide="moon"></i>' };
    if (c.criadoEm && (Date.now() - new Date(c.criadoEm)) < 30 * 86400000) return { rotulo: 'Novo', cor: '#16a34a', icone: '<i data-lucide="sparkles"></i>' };
    return { rotulo: 'Prospect', cor: '#8b5cf6', icone: '<i data-lucide="user-plus"></i>' };
  }

  avatarCor(nome) {
    let h = 0;
    for (let i = 0; i < nome.length; i++) h = (h * 31 + nome.charCodeAt(i)) % 360;
    return `hsl(${h}, 55%, 42%)`;
  }

  render() {
    const clientes = this.clientesFiltrados();
    const conteudo = clientes.length
      ? (this.modo === 'lista' ? this.renderTabela(clientes) : this.renderCards(clientes))
      : `<div class="tabela-wrapper"><div class="estado-vazio"><div class="icone-vazio"><i data-lucide="user"></i></div><p>Nenhum cliente encontrado.</p></div></div>`;

    const totalCompras = clientes.reduce((s, c) => s + (c.aquisicoes || 0), 0);
    const todos = clienteStore().items;
    const ativos = todos.filter(c => {
      const ref = c.ultimoContato || c.criadoEm;
      return ref && (Date.now() - new Date(ref)) <= 180 * 86400000;
    }).length;
    const colecionadores = todos.filter(c => (c.aquisicoes || 0) >= 2).length;
    const gastoTotal = todos.reduce((s, c) => s + this.gastoDoCliente(c.id), 0);
    const gastoMedio = todos.length ? gastoTotal / todos.length : 0;
    const kpis = `
      <div class="kpi-grid cert-kpis stagger-in">
        <div class="kpi-card"><div class="kpi-icone"><i data-lucide="users"></i></div><div class="kpi-conteudo"><div class="kpi-rotulo">Clientes</div><div class="kpi-valor">${todos.length}</div><div class="kpi-sub">${ativos} ativo${ativos === 1 ? '' : 's'} (90d)</div></div></div>
        <div class="kpi-card"><div class="kpi-icone"><i data-lucide="crown"></i></div><div class="kpi-conteudo"><div class="kpi-rotulo">Colecionadores</div><div class="kpi-valor">${colecionadores}</div><div class="kpi-sub">2+ aquisições</div></div></div>
        <div class="kpi-card"><div class="kpi-icone"><i data-lucide="repeat"></i></div><div class="kpi-conteudo"><div class="kpi-rotulo">Recompra</div><div class="kpi-valor">${totalCompras}</div><div class="kpi-sub">aquisições no total</div></div></div>
        <div class="kpi-card"><div class="kpi-icone"><i data-lucide="chart-pie"></i></div><div class="kpi-conteudo"><div class="kpi-rotulo">Gasto médio</div><div class="kpi-valor">${formatarMoeda(gastoMedio)}</div><div class="kpi-sub">total ${formatarMoeda(gastoTotal)}</div></div></div>
      </div>`;
    return `
      <div class="view-cabecalho">
        <div>
          <h2>Clientes</h2>
          <p class="subtitulo">${clientes.length} cliente${clientes.length === 1 ? '' : 's'} · ${totalCompras} aquisição${totalCompras === 1 ? '' : 'ões'} no total</p>
        </div>
        <div class="catalogo-acoes">
          <div class="selecao-bulk">
            <input type="checkbox" id="selectAllCli" aria-label="Selecionar todos os clientes" ${this.selecionados.size === clientes.length && clientes.length > 0 ? 'checked' : ''}>
            <label for="selectAllCli">Todos</label>
          </div>
          <div class="toggle-visualizacao">
            <button id="btnListaCli" class="${this.modo === 'lista' ? 'ativo' : ''}" title="Tabela"><i data-lucide="list"></i> Lista</button>
            <button id="btnGridCli" class="${this.modo === 'grid' ? 'ativo' : ''}" title="Cards"><i data-lucide="layout-grid"></i> Cards</button>
          </div>
          <button class="btn-gradient" id="btnNovoCliente"><i data-lucide="plus"></i> Novo Cliente</button>
        </div>
      </div>
      ${kpis}
      ${this.selecionados.size > 0 ? this.renderBarraBulk() : ''}
      <div class="catalogo-filtros">
        <div class="campo-filtro busca">
          <label>Buscar</label>
          <input type="text" id="buscaClientes" placeholder="Nome, e-mail ou tag..." value="${this.busca}">
        </div>
      </div>
      ${conteudo}
    `;
  }

  renderBarraBulk() {
    return `
      <div class="bulk-actions-bar">
        <span class="bulk-info">${this.selecionados.size} cliente${this.selecionados.size === 1 ? '' : 's'} selecionado${this.selecionados.size === 1 ? '' : 's'}</span>
        <div class="bulk-buttons">
          <button class="btn-secundario" id="bulkExportCli"><i data-lucide="file-text"></i> Exportar</button>
          <button class="btn-secundario btn-danger" id="bulkExcluirCli"><i data-lucide="trash-2"></i> Excluir</button>
          <button class="btn-secundario" id="bulkCancelarCli"><i data-lucide="x"></i> Cancelar</button>
        </div>
      </div>
    `;
  }

  renderTabela(clientes) {
    const linhas = clientes.map(c => `
      <tr class="${this.selecionados.has(c.id) ? 'linha-selecionada' : ''}">
        <td onclick="event.stopPropagation()">
          <input type="checkbox" class="checkbox-item-cli" data-id="${c.id}" aria-label="Selecionar ${sanitizarHTML(c.nome)}" ${this.selecionados.has(c.id) ? 'checked' : ''}>
        </td>
        <td data-abrir-ficha-cliente="${c.id}" style="cursor:pointer;"><strong>${sanitizarHTML(c.nome)}</strong> <span class="badge-seg" style="background:${this.segCliente(c).cor}22;color:${this.segCliente(c).cor};">${this.segCliente(c).icone} ${this.segCliente(c).rotulo}</span></td>
        <td data-abrir-ficha-cliente="${c.id}" style="cursor:pointer;">${sanitizarHTML(c.email) || '-'}</td>
        <td>${sanitizarHTML(c.telefone) || '-'}</td>
        <td>${c.aquisicoes || 0}</td>
        <td style="font-variant-numeric:tabular-nums;"><strong>${formatarMoeda(this.gastoDoCliente(c.id))}</strong></td>
        <td>${(c.tags || []).map(t => `<span class="badge-tag">${sanitizarHTML(t)}</span>`).join('') || '-'}</td>
        <td class="acoes-linha-tabela" onclick="event.stopPropagation()">
          <button class="btn-icone-tabela" data-editar-cliente="${c.id}" title="Editar" aria-label="Editar ${sanitizarHTML(c.nome)}"><i data-lucide="pen"></i></button>
          <button class="btn-icone-tabela" data-excluir-cliente="${c.id}" title="Excluir" aria-label="Excluir ${c.nome}"><i data-lucide="trash-2"></i></button>
        </td>
      </tr>
    `).join('');
    return `
      <div class="tabela-wrapper">
        <table>
          <caption class="sr-only">Lista de clientes</caption>
          <thead><tr><th style="width:36px;"></th><th>Nome</th><th>E-mail</th><th>Telefone</th><th>Aquisições</th><th>Gasto total</th><th>Tags</th><th></th></tr></thead>
          <tbody>${linhas}</tbody>
        </table>
      </div>
    `;
  }

  renderCards(clientes) {
    return `
      <div class="grid-clientes stagger-in">
        ${clientes.map(c => `
          <div class="card-cliente ${this.selecionados.has(c.id) ? 'selecionada' : ''}">
            <div class="checkbox-bulk">
              <input type="checkbox" class="checkbox-item-cli" data-id="${c.id}" aria-label="Selecionar ${sanitizarHTML(c.nome)}" ${this.selecionados.has(c.id) ? 'checked' : ''}>
            </div>
            <div class="cc-avatar" style="background:${this.avatarCor(c.nome || '?')};">${sanitizarHTML((c.nome || '?').charAt(0).toUpperCase())}</div>
            <div class="cc-info" data-abrir-ficha-cliente="${c.id}">
              <div class="cc-nome">${sanitizarHTML(c.nome)} <span class="badge-seg" style="background:${this.segCliente(c).cor}22;color:${this.segCliente(c).cor};">${this.segCliente(c).icone} ${this.segCliente(c).rotulo}</span></div>
              <div class="cc-meta">${sanitizarHTML(c.email) || 'sem email'}</div>
            </div>
            <div class="cc-footer">
              <span class="cc-aquisicoes">${c.aquisicoes || 0} compra${(c.aquisicoes || 0) === 1 ? '' : 's'}</span>
              <span class="cc-aquisicoes" style="font-variant-numeric:tabular-nums;">${formatarMoeda(this.gastoDoCliente(c.id))}</span>
              <div class="cc-tags">${(c.tags || []).slice(0, 2).map(t => `<span class="badge-tag">${sanitizarHTML(t)}</span>`).join('')}</div>
            </div>
            <div class="cc-acoes">
              <button data-editar-cliente="${c.id}" title="Editar" aria-label="Editar ${sanitizarHTML(c.nome)}"><i data-lucide="pen"></i></button>
              <button data-excluir-cliente="${c.id}" title="Excluir" aria-label="Excluir ${sanitizarHTML(c.nome)}"><i data-lucide="trash-2"></i></button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  aposRenderizar() {
    this.removerListeners();
    const container = document.getElementById('viewPrincipal');

    document.getElementById('btnListaCli')?.addEventListener('click', () => { this.modo = 'lista'; this.rerenderizar(); });
    document.getElementById('btnGridCli')?.addEventListener('click', () => { this.modo = 'grid'; this.rerenderizar(); });
    document.getElementById('btnNovoCliente')?.addEventListener('click', () => this.abrirFormulario());

    const campoBusca = document.getElementById('buscaClientes');
    if (campoBusca) campoBusca.addEventListener('input', debounce((e) => { this.busca = e.target.value; this.rerenderizar(true); }, 250));

    const selectAll = document.getElementById('selectAllCli');
    if (selectAll) {
      selectAll.addEventListener('change', (e) => {
        const clientes = this.clientesFiltrados();
        if (e.target.checked) { clientes.forEach(c => this.selecionados.add(c.id)); }
        else { this.selecionados.clear(); }
        this.rerenderizar();
      });
    }

    const changeHandler = (e) => {
      if (e.target.classList.contains('checkbox-item-cli')) {
        const id = e.target.dataset.id;
        if (e.target.checked) { this.selecionados.add(id); }
        else { this.selecionados.delete(id); }
        this.rerenderizar();
      }
    };
    container.addEventListener('change', changeHandler);
    this._bindCache['changeClientes'] = { el: container, handler: changeHandler, type: 'change' };

    document.getElementById('bulkExportCli')?.addEventListener('click', () => this.bulkAcao('exportar'));
    document.getElementById('bulkExcluirCli')?.addEventListener('click', () => this.bulkAcao('excluir'));
    document.getElementById('bulkCancelarCli')?.addEventListener('click', () => { this.selecionados.clear(); this.rerenderizar(); });

    const delegHandler = (e) => {
      const alvoEditar = e.target.closest('[data-editar-cliente]');
      const alvoExcluir = e.target.closest('[data-excluir-cliente]');
      const alvoFicha = e.target.closest('[data-abrir-ficha-cliente]');
      if (alvoEditar) { this.abrirFormulario(alvoEditar.dataset.editarCliente); return; }
      if (alvoExcluir) { this.excluirCliente(alvoExcluir.dataset.excluirCliente); return; }
      if (alvoFicha) { this.abrirFicha(alvoFicha.dataset.abrirFichaCliente); return; }
    };
    container.addEventListener('click', delegHandler);
    this._bindCache['delegClientes'] = { el: container, handler: delegHandler, type: 'click' };
  }

  rerenderizar(manterFoco = false) {
    const container = document.getElementById('viewPrincipal');
    const idFoco = manterFoco ? document.activeElement.id : null;
    this.removerListeners();
    container.innerHTML = this.render();
    this.aposRenderizar();
    if (idFoco) { const el = document.getElementById(idFoco); if (el) { el.focus(); const v = el.value; el.value = ''; el.value = v; } }
  }

  bulkAcao(acao) {
    const ids = Array.from(this.selecionados);
    if (ids.length === 0) return;
    switch (acao) {
      case 'exportar': {
        const clientes = ids.map(id => clienteStore().porId(id)).filter(Boolean);
        const csv = [['nome', 'email', 'telefone', 'aquisicoes', 'tags'].join(','),
          ...clientes.map(c => [c.nome, c.email || '', c.telefone || '', c.aquisicoes || 0, (c.tags || []).join(';')].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
        ].join('\n');
        const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
        a.download = `clientes-${new Date().toISOString().slice(0, 10)}.csv`;
        a.click(); URL.revokeObjectURL(a.href);
        mostrarToast(`${clientes.length} cliente(s) exportado(s)`, 'sucesso');
        break;
      }
      case 'excluir': {
        ids.forEach(id => {
          const c = clienteStore().porId(id);
          if (c && !vendaStore().items.some(v => v.clienteId === id)) {
            clienteStore().remover(id);
          }
        });
        mostrarToast(`${ids.length} cliente(s) excluído(s) (com vendas preservados)`, 'sucesso');
        break;
      }
    }
    this.selecionados.clear();
    this.rerenderizar();
  }

  abrirFormulario(id = null) {
    const existente = id ? clienteStore().porId(id) : null;
    abrirModal(`
      <h3>${existente ? 'Editar Cliente' : 'Novo Cliente'}</h3>
      <form id="formCliente">
        <div class="campo-form">
          <label>Nome completo *</label>
          <input type="text" id="campoNomeCliente" value="${existente ? existente.nome : ''}" required>
        </div>
        <div class="form-linha">
          <div class="campo-form">
            <label>E-mail</label>
            <input type="email" id="campoEmailCliente" value="${existente ? (existente.email || '') : ''}">
          </div>
          <div class="campo-form">
            <label>Telefone</label>
            <input type="text" id="campoTelefoneCliente" value="${existente ? (existente.telefone || '') : ''}" placeholder="(00) 00000-0000">
          </div>
        </div>
        <div class="campo-form">
          <label>Endereço</label>
          <input type="text" id="campoEnderecoCliente" value="${existente ? (existente.endereco || '') : ''}">
        </div>
        <div class="campo-form">
          <label>Tags (separadas por vírgula)</label>
          <input type="text" id="campoTagsCliente" value="${existente ? (existente.tags || []).join(', ') : ''}" placeholder="Ex: colecionador, aquarela">
        </div>
        <div class="campo-form">
          <label>Notas</label>
          <textarea id="campoNotasCliente">${existente ? (existente.notas || '') : ''}</textarea>
        </div>
        <div class="modal-acoes">
          <button type="button" class="btn-secundario" id="btnCancelarCliente">Cancelar</button>
          <button type="submit" class="btn-primario">Salvar Cliente</button>
        </div>
      </form>
    `);
    document.getElementById('btnCancelarCliente').addEventListener('click', fecharModal);
    document.getElementById('formCliente').addEventListener('submit', (e) => {
      e.preventDefault();
      const nome = document.getElementById('campoNomeCliente').value.trim();
      if (!nome) { mostrarToast('O nome do cliente é obrigatório.', 'aviso'); return; }
      const tags = document.getElementById('campoTagsCliente').value.split(',').map(t => t.trim()).filter(Boolean);
      const dados = {
        nome,
        email: document.getElementById('campoEmailCliente').value.trim(),
        telefone: document.getElementById('campoTelefoneCliente').value.trim(),
        endereco: document.getElementById('campoEnderecoCliente').value.trim(),
        notas: document.getElementById('campoNotasCliente').value.trim(),
        tags
      };
      if (existente) {
        clienteStore().atualizar(existente.id, dados);
        mostrarToast('Cliente atualizado com sucesso!', 'sucesso');
      } else {
        dados.aquisicoes = 0;
        clienteStore().adicionar(dados);
        mostrarToast('Cliente cadastrado com sucesso!', 'sucesso');
      }
      fecharModal();
      this.router.navegar('clientes');
    });
  }

  async excluirCliente(id) {
    const cliente = clienteStore().porId(id);
    if (!cliente) return;
    const temVendas = vendaStore().items.some(v => v.clienteId === id);
    if (temVendas) { mostrarToast('Este cliente possui vendas registradas e não pode ser excluído.', 'aviso'); return; }
    if (!await confirmarAcao(`Excluir o cliente "${cliente.nome}"?`)) return;
    clienteStore().remover(id);
    mostrarToastComDesfazer('Cliente excluído.', () => { clienteStore().items.unshift(cliente); clienteStore()._persistir(); });
    this.rerenderizar();
  }

  abrirFicha(id) {
    const c = clienteStore().porId(id);
    if (!c) return;
    const compras = this.comprasDoCliente(id);
    const obras = obraStore().items;
    const timelineHtml = compras.length ? compras.map(v => {
      const obra = obras.find(o => o.id === v.obraId);
      return `
        <li class="timeline-item">
          <div class="timeline-data">${formatarData(v.data)}</div>
          <div class="timeline-conteudo">
            <strong>${obra ? sanitizarHTML(obra.titulo) : 'Obra removida'}</strong>
            ${formatarMoeda(v.precoFinal)} · <span class="tag-status ${classeStatusVenda(v.status)}">${rotuloStatusVenda(v.status)}</span>
          </div>
        </li>
      `;
    }).join('') : '<p style="font-size:0.85rem;color:var(--text-muted);">Nenhuma compra registrada ainda.</p>';

    abrirModal(`
      <h3>${sanitizarHTML(c.nome)}</h3>
      <p style="font-size:0.85rem;color:var(--text-muted);margin-bottom:10px;">${sanitizarHTML(c.email) || 'sem e-mail'} · ${sanitizarHTML(c.telefone) || 'sem telefone'}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px;">
        ${(c.tags || []).map(t => `<span class="badge-tag">${sanitizarHTML(t)}</span>`).join('')}
        <span class="badge-seg" style="background:${this.segCliente(c).cor}22;color:${this.segCliente(c).cor};">${this.segCliente(c).icone} ${this.segCliente(c).rotulo}</span>
      </div>
      <div class="kpi-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:14px;">
        <div class="kpi-card"><div class="kpi-conteudo"><div class="kpi-rotulo">Total gasto</div><div class="kpi-valor" style="font-size:1rem;">${formatarMoeda(compras.reduce((s, v) => s + Number(v.precoFinal || 0), 0))}</div></div></div>
        <div class="kpi-card"><div class="kpi-conteudo"><div class="kpi-rotulo">Compras</div><div class="kpi-valor" style="font-size:1rem;">${compras.length}</div></div></div>
        <div class="kpi-card"><div class="kpi-conteudo"><div class="kpi-rotulo">Ticket médio</div><div class="kpi-valor" style="font-size:1rem;">${compras.length ? formatarMoeda(compras.reduce((s, v) => s + Number(v.precoFinal || 0), 0) / compras.length) : '-'}</div></div></div>
      </div>
      ${c.endereco ? `<p style="font-size:0.82rem;margin-top:8px;"><strong>Endereço:</strong> ${sanitizarHTML(c.endereco)}</p>` : ''}
      ${c.notas ? `<p style="font-size:0.82rem;margin-top:6px;"><strong>Notas:</strong> ${sanitizarHTML(c.notas)}</p>` : ''}
      <h3 style="margin-top:16px;font-size:0.95rem;">Histórico de compras</h3>
      <ul class="timeline-cliente">${timelineHtml}</ul>
      <div class="modal-acoes">
        <button class="btn-secundario" id="btnFecharFichaCliente">Fechar</button>
        <button class="btn-primario" id="btnEditarFichaCliente"><i data-lucide="pen"></i> Editar</button>
      </div>
    `);
    document.getElementById('btnFecharFichaCliente').addEventListener('click', fecharModal);
    document.getElementById('btnEditarFichaCliente').addEventListener('click', () => { fecharModal(); this.abrirFormulario(c.id); });
  }
}
