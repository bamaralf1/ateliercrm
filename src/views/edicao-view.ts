// Edições/Reproduções — Gestão de tiragens e certificados
import { BaseView } from './base-view';

const TIPO_EDICAO = {
  'fine-art': { label: 'Fine Art', icone: 'image' },
  'canvas': { label: 'Canvas', icone: 'square' },
  'paper': { label: 'Papel Fine Art', icone: 'file-text' },
  'metal': { label: 'Metal', icone: 'cube' },
  'outro': { label: 'Outro', icone: 'help-circle' }
};

export class EdicaoView extends BaseView {
  constructor(dataStore, router) {
    super(dataStore, router);
    this.filtroObra = '';
    this.filtroTipo = '';
    this.busca = '';
    this.modo = localStorage.getItem('atelier-crm-view-mode-edicao') || 'lista';
  }

  get obras() { return this.dataStore.listar('obras') || []; }
  get edicoes() { return this.dataStore.listar('edicoes') || []; }
  get vendas() { return this.dataStore.listar('vendas') || []; }

  getTipoInfo(tipo) {
    return TIPO_EDICAO[tipo] || { label: tipo || 'desconhecido', icone: 'help-circle' };
  }

  getTipoCor(tipo) {
    const cores = { 'fine-art': '#6e9e86', 'canvas': '#b08a5a', 'paper': '#8fa6b8', 'metal': '#a85f52', 'outro': '#6b7280' };
    return cores[tipo] || '#6b7280';
  }

  render() {
    const edicoesFiltradas = this.edicoesFiltradas();
    const obrasOpts = this.obras.filter(o => o.status === 'disponível' || o.status === 'em exposição').map(o => `<option value="${o.id}">${sanitizarHTML(o.titulo)}</option>`).join('');

    return `
      <div class="view-cabecalho">
        <div>
          <h2><i data-lucide="copy"></i> Edições/Reproduções</h2>
          <p class="subtitulo">Gestão de tiragens limitadas, certificados de autenticidade e provenance</p>
        </div>
        <div class="edicao-acoes">
          <button class="btn-gradient" id="btnNovaEdicao"><i data-lucide="plus"></i> Nova Edição</button>
        </div>
      </div>

      <div class="filtros-edicao">
        <div class="filtro-linha">
          <select id="filtroObraEdicao" style="min-width:240px;">
            <option value="">Todas as obras</option>
            ${obrasOpts}
          </select>
          <select id="filtroTipoEdicao" style="min-width:160px;">
            <option value="">Todos os tipos</option>
            ${Object.entries(TIPO_EDICAO).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}
          </select>
          <input type="text" id="filtroBuscaEdicao" placeholder="Buscar número de série, obra..." value="${sanitizarHTML(this.busca || '')}" style="flex:1;max-width:300px;">
        </div>
        <div class="filtro-linha">
          <span id="contadorEdicao" style="font-size:0.82rem;color:var(--text-muted);margin-left:auto;">${this.edicoesFiltradas().length} edição(ões)</span>
        </div>
      </div>

      <div class="edicao-toolbar">
        <div class="toggle-visualizacao">
          <button id="btnListaEdicao" class="${this.modo === 'lista' ? 'ativo' : ''}" title="Lista"><i data-lucide="list"></i> Lista</button>
          <button id="btnGridEdicao" class="${this.modo === 'grid' ? 'ativo' : ''}" title="Grade"><i data-lucide="layout-grid"></i> Grade</button>
        </div>
      </div>

      ${this.modo === 'grid' ? this.renderGrid(this.edicoesFiltradas()) : this.renderLista(this.edicoesFiltradas())}
    `;
  }

  aposRenderizar() {
    this.removerListeners();
    const container = document.getElementById('viewPrincipal');

    document.getElementById('filtroObraEdicao')?.addEventListener('change', (e) => { this.filtroObra = e.target.value; this.rerenderizar(); });
    document.getElementById('filtroTipoEdicao')?.addEventListener('change', (e) => { this.filtroTipo = e.target.value; this.rerenderizar(); });
    document.getElementById('filtroBuscaEdicao')?.addEventListener('input', debounce((e) => { this.busca = e.target.value; this.rerenderizar(); }, 250));

    document.getElementById('btnListaEdicao')?.addEventListener('click', () => { this.modo = 'lista'; localStorage.setItem('atelier-crm-view-mode-edicao', 'lista'); this.rerenderizar(); });
    document.getElementById('btnGridEdicao')?.addEventListener('click', () => { this.modo = 'grid'; localStorage.setItem('atelier-crm-view-mode-edicao', 'grid'); this.rerenderizar(); });

    document.getElementById('btnNovaEdicao')?.addEventListener('click', () => this.abrirFormulario());

    container.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-acao]');
      if (!btn) return;
      const id = btn.dataset.id;
      const acao = btn.dataset.acao;
      if (acao === 'editar') this.abrirFormulario(id);
      else if (acao === 'certificado') this.gerarCertificadoPDF(id);
      else if (acao === 'vender') this.venderEdicao(id);
      else if (acao === 'provenance') this.verProvenance(id);
      else if (acao === 'excluir') this.excluirEdicao(id);
    });
  }

  edicoesFiltradas() {
    const f = this.filtroObra, t = this.filtroTipo, b = (this.busca || '').toLowerCase();
    return this.edicoes.filter(e => {
      const obra = this.dataStore.buscarPorId('obras', e.obraId) || {};
      return (!f || e.obraId === f) &&
             (!t || e.tipo === t) &&
             (!b || (obra.titulo?.toLowerCase().includes(b) || e.numeroSerie?.toLowerCase().includes(b) || e.id.toLowerCase().includes(b)));
    });
  }

  // --- Grid ---
  renderGrid(edicoes) {
    return `
      <div class="edicao-grid stagger-in">
        ${edicoes.map(e => this.renderGridCard(e)).join('')}
        ${edicoes.length === 0 ? '<div class="estado-vazio"><p>Nenhuma edição encontrada.</p></div>' : ''}
      </div>
    `;
  }

  renderGridCard(e) {
    const obra = this.dataStore.buscarPorId('obras', e.obraId) || {};
    const vendida = e.vendidaEm;
    const disponivel = e.numeroAtual <= e.totalTiragem && !vendida;
    const tipoInfo = this.getTipoInfo(e.tipo);

    return `
      <div class="edicao-card ${vendida ? 'vendida' : ''} ${!disponivel ? 'esgotada' : ''}" data-id="${e.id}">
        <div class="edicao-card-imagem">
          ${obra.imagemDestacada ? `<img src="${obra.imagemDestacada}" alt="${sanitizarHTML(obra.titulo)}" loading="lazy">` : '<div class="placeholder"><i data-lucide="image"></i></div>'}
          ${vendida ? '<span class="badge-vendida"><i data-lucide="check-circle"></i> Vendida</span>' : ''}
          ${!disponivel && !vendida ? '<span class="badge-esgotada"><i data-lucide="alert-triangle"></i> Esgotada</span>' : ''}
        </div>
        <div class="edicao-card-conteudo">
          <div class="edicao-card-header">
            <span class="edicao-tipo"><i data-lucide="${tipoInfo.icone}"></i> ${tipoInfo.label}</span>
            <span class="edicao-serie">${sanitizarHTML(e.numeroSerie)}</span>
          </div>
          <div class="edicao-obra"><i data-lucide="image"></i> ${sanitizarHTML(obra.titulo || 'Obra sem título')}</div>
          <div class="edicao-detalhes">
            <span><i data-lucide="hash"></i> ${e.numeroAtual}/${e.totalTiragem}</span>
            <span><i data-lucide="file-text"></i> ${sanitizarHTML(e.papel)}</span>
            ${e.assinatura ? '<span><i data-lucide="pen-tool"></i> Assinada</span>' : ''}
          </div>
          <div class="edicao-preco">${formatarMoeda(e.precoVenda)}</div>
          <div class="edicao-acoes">
            <button class="btn-miniatura" data-acao="editar" data-id="${e.id}" title="Editar"><i data-lucide="pencil"></i></button>
            <button class="btn-miniatura" data-acao="certificado" data-id="${e.id}" title="Certificado PDF"><i data-lucide="file-text"></i></button>
            ${disponivel ? `<button class="btn-miniatura btn-sucesso" data-acao="vender" data-id="${e.id}" title="Registrar venda"><i data-lucide="shopping-bag"></i> Vender</button>` : ''}
            <button class="btn-miniatura" data-acao="provenance" data-id="${e.id}" title="Provenance"><i data-lucide="git-branch"></i></button>
            <button class="btn-miniatura btn-perigo" data-acao="excluir" data-id="${e.id}"><i data-lucide="trash-2"></i></button>
          </div>
        </div>
      </div>
    `;
  }

  renderLista(edicoes) {
    return `
      <div class="edicao-lista">
        ${edicoes.map(e => {
          const obra = this.dataStore.buscarPorId('obras', e.obraId) || {};
          const vendida = e.vendidaEm;
          const disponivel = e.numeroAtual <= e.totalTiragem && !vendida;
          const tipoInfo = this.getTipoInfo(e.tipo);
          return `
            <div class="edicao-item" data-id="${e.id}">
              <div class="edicao-info">
                <strong>${sanitizarHTML(obra.titulo || 'Obra sem título')}</strong>
                <span class="edicao-serie">${sanitizarHTML(e.numeroSerie)}</span>
                <span class="edicao-tipo-badge" style="background:${this.getTipoCor(e.tipo)}20;color:${this.getTipoCor(e.tipo)};border:1px solid ${this.getTipoCor(e.tipo)}40;">${tipoInfo.label}</span>
              </div>
              <div class="edicao-numero">${e.numeroAtual}/${e.totalTiragem}</div>
              <div class="edicao-tipo"><i data-lucide="${tipoInfo.icone}"></i> ${sanitizarHTML(e.papel)}</div>
              <div class="edicao-status">${vendida ? '<span class="badge-vendida"><i data-lucide="check-circle"></i> Vendida</span>' : (disponivel ? '<span class="badge-disponivel"><i data-lucide="check"></i> Disponível</span>' : '<span class="badge-esgotada"><i data-lucide="alert-triangle"></i> Esgotada</span>')}</div>
              <div class="edicao-preco">${formatarMoeda(e.precoVenda)}</div>
              <div class="edicao-acoes">
                <button class="btn-miniatura" data-acao="editar" data-id="${e.id}" title="Editar"><i data-lucide="pencil"></i></button>
                <button class="btn-miniatura" data-acao="certificado" data-id="${e.id}" title="Certificado PDF"><i data-lucide="file-text"></i></button>
                ${disponivel ? `<button class="btn-miniatura btn-sucesso" data-acao="vender" data-id="${e.id}" title="Registrar venda"><i data-lucide="shopping-bag"></i> Vender</button>` : ''}
                <button class="btn-miniatura" data-acao="provenance" data-id="${e.id}" title="Provenance"><i data-lucide="git-branch"></i></button>
                <button class="btn-miniatura btn-perigo" data-acao="excluir" data-id="${e.id}"><i data-lucide="trash-2"></i></button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  getTipoInfo(tipo) {
    return TIPO_EDICAO[tipo] || { label: tipo || 'desconhecido', icone: 'help-circle' };
  }

  getTipoCor(tipo) {
    const cores = { 'fine-art': '#6e9e86', 'canvas': '#b08a5a', 'paper': '#8fa6b8', 'metal': '#a85f52', 'outro': '#6b7280' };
    return cores[tipo] || '#6b7280';
  }

  // --- Formulário ---
  abrirFormulario(id = null) {
    const e = id ? this.dataStore.buscarPorId('edicoes', id) : null;
    const obrasOpts = this.obras.filter(o => o.status === 'disponível' || o.status === 'em exposição').map(o => `<option value="${o.id}" ${e && e.obraId === o.id ? 'selected' : ''}>${sanitizarHTML(o.titulo)}</option>`).join('');

    abrirModal(`
      <h3>${e ? '<i data-lucide="pencil"></i> Editar Edição' : '<i data-lucide="plus"></i> Nova Edição'}</h3>
      <form id="formEdicao">
        <div class="campo-form"><label>Obra *</label>
          <select id="eObra" required>${this.obras.filter(o => o.status === 'disponível' || o.status === 'em exposição').map(o => `<option value="${o.id}" ${e && e.obraId === o.id ? 'selected' : ''}>${sanitizarHTML(o.titulo)}</option>`).join('')}</select>
        </div>
        <div class="campo-form" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div><label>Total da Tiragem *</label><input type="number" id="eTotal" min="1" value="${e?.totalTiragem || 1}" required></div>
          <div><label>Número Atual *</label><input type="number" id="eAtual" min="1" value="${e?.numeroAtual || 1}" required></div>
        </div>
        <div class="campo-form" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div><label>Tipo *</label><select id="eTipo" required>${Object.entries(TIPO_EDICAO).map(([k, v]) => `<option value="${k}" ${e && e.tipo === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>
          <div><label>Papel/Substrato *</label><input type="text" id="ePapel" value="${sanitizarHTML(e?.papel || '')}" placeholder="Ex.: Hahnemühle Photo Rag 308g" required></div>
        </div>
        <div class="campo-form" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div><label>Assinatura</label><select id="eAssinatura" style="width:100%;"><option value="true" ${e?.assinatura !== false ? 'selected' : ''}>Sim</option><option value="false" ${e?.assinatura === false ? 'selected' : ''}>Não</option></select></div>
          <div><label>Preço de Venda</label><input type="number" id="ePreco" step="0.01" value="${e?.precoVenda || ''}" placeholder="0.00"></div>
        </div>
        <div class="campo-form"><label>Número da Série (auto se vazio)</label><input type="text" id="eSerie" value="${sanitizarHTML(e?.numeroSerie || '')}" placeholder="ART-2024-obra_ex_1-001"></div>
        <div class="modal-acoes">
          <button type="button" class="btn-secundario" onclick="fecharModal()"><i data-lucide="x"></i> Cancelar</button>
          <button type="submit" class="btn-gradient"><i data-lucide="save"></i> ${e ? 'Salvar' : 'Criar'}</button>
        </div>
      </form>
    `);

    document.getElementById('formEdicao')?.addEventListener('submit', (ev) => { ev.preventDefault(); this.salvarEdicao(e?.id); });
  }

  salvarEdicao(id = null) {
    const obraId = document.getElementById('eObra').value;
    const obra = this.dataStore.buscarPorId('obras', obraId);
    if (!obraId || !obra) { mostrarToast('Selecione uma obra válida', 'aviso'); return; }

    const numeroSerie = document.getElementById('eSerie').value.trim() || `ART-${new Date().getFullYear()}-${obraId}-${String((this.edicoes.filter(e => e.obraId === obraId).length) + 1).padStart(3, '0')}`;

    const dados = {
      obraId,
      numeroSerie,
      totalTiragem: Number(document.getElementById('eTotal').value) || 1,
      numeroAtual: Number(document.getElementById('eAtual').value) || 1,
      tipo: document.getElementById('eTipo').value,
      papel: document.getElementById('ePapel').value,
      assinatura: document.getElementById('eAssinatura').value === 'true',
      precoVenda: Number(document.getElementById('ePreco').value) || 0
    };
    if (!dados.totalTiragem || !dados.numeroAtual || !dados.papel) { mostrarToast('Preencha os campos obrigatórios', 'aviso'); return; }
    if (dados.numeroAtual > dados.totalTiragem) { mostrarToast('Número atual não pode exceder total da tiragem', 'aviso'); return; }
    if (id) {
      this.dataStore.atualizar('edicoes', id, { ...dados, numeroSerie });
      mostrarToast('Edição atualizada!', 'sucesso');
    } else {
      this.dataStore.adicionar('edicoes', { ...dados, numeroSerie, criadoEm: new Date().toISOString() });
      mostrarToast('Edição criada!', 'sucesso');
    }
    fecharModal(); this.rerenderizar();
  }

  gerarCertificadoPDF(id) {
    const e = this.dataStore.buscarPorId('edicoes', id);
    if (!e) return;
    const obra = this.dataStore.buscarPorId('obras', e.obraId);
    if (!obra) return;

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const margin = 20;
    let y = margin;

    doc.setDrawColor(201, 162, 92);
    doc.setLineWidth(0.5);
    doc.rect(margin/2, margin/2, pageW - margin, pageH - margin);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(21, 18, 10);
    doc.text('CERTIFICADO DE AUTENTICIDADE', pageW / 2, y, { align: 'center' });
    y += 12;

    doc.setFontSize(14);
    doc.setTextColor(168, 130, 72);
    doc.text(e.numeroSerie, pageW / 2, y, { align: 'center' });
    y += 16;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(12);
    doc.setTextColor(30, 24, 10);
    doc.text('Obra:', margin, y);
    doc.setFont('helvetica', 'bold');
    doc.text(obra.titulo, margin + 25, y);
    y += 8;
    doc.setFont('helvetica', 'normal');
    doc.text(`Técnica: ${obra.tecnica}`, margin, y);
    y += 6;
    doc.text(`Dimensões: ${obra.dimensoes?.largura || 0} x ${obra.dimensoes?.altura || 0} cm`, margin, y);
    y += 6;
    doc.text(`Ano: ${obra.ano || '—'}`, margin, y);
    y += 12;

    doc.setFont('helvetica', 'bold');
    doc.text('Edição:', margin, y);
    doc.setFont('helvetica', 'normal');
    const tipoInfo = this.getTipoInfo(e.tipo);
    doc.text(`${e.numeroAtual}/${e.totalTiragem} — ${tipoInfo.label} — ${e.papel}`, margin + 25, y);
    if (e.assinatura) {
      y += 6;
      doc.setFont('helvetica', 'bold');
      doc.text('Assinada pelo artista', margin, y);
    }
    y += 16;

    doc.setFont('helvetica', 'bold');
    doc.text('Provenance:', margin, y);
    y += 8;
    doc.setFont('helvetica', 'normal');
    doc.text('1ª aquisição: Ateliê do artista', margin, y);
    if (e.vendidaEm) {
      y += 6;
      doc.text(`Vendida em ${formatarData(e.vendidaEm)}`, margin, y);
    }
    y += 16;

    const qrData = `${window.location.origin}${window.location.pathname}#verificar?cert=${e.id}`;
    const qrSize = 30;
    try {
      const qr = new QRCode(0, 'M').addData(qrData, 'Byte').make();
      const canvas = document.createElement('canvas');
      canvas.width = qr.modules.length; canvas.height = qr.modules.length;
      const ctx = canvas.getContext('2d');
      qr.modules.forEach((row, y) => row.forEach((dark, x) => { if (dark) ctx.fillRect(x, y, 1, 1); }));
      const qrImg = canvas.toDataURL('image/png');
      doc.addImage(qrImg, 'PNG', pageW - margin - qrSize, margin, qrSize, qrSize);
    } catch (e) {}

    y = pageH - margin - 20;
    doc.setFontSize(8);
    doc.setTextColor(100);
    doc.text(`Emitido em ${new Date().toLocaleDateString('pt-BR')} · Atelier CRM`, pageW / 2, y, { align: 'center' });
    y += 5;
    doc.text('Este certificado garante a autenticidade da edição descrita acima.', pageW / 2, y, { align: 'center' });

    const nomeArquivo = `certificado-${e.numeroSerie.replace(/[^a-z0-9]/gi, '-')}.pdf`;
    doc.save(nomeArquivo);
    mostrarToast('Certificado gerado!', 'sucesso');
  }

  verProvenance(id) {
    const e = this.dataStore.buscarPorId('edicoes', id);
    if (!e) return;
    const vendas = this.vendas.filter(v => v.edicaoId === id || (v.obraId === e.obraId && v.edicaoId === id));
    const provenance = vendas.map((v, i) => `${i + 1}. ${v.clienteNome || 'Cliente avulso'} — ${formatarData(v.dataVenda)} — ${formatarMoeda(v.precoFinal)}`).join('\n') || 'Nenhuma transferência registrada.';

    abrirModal(`
      <h3><i data-lucide="git-branch"></i> Provenance — ${sanitizarHTML(e.numeroSerie)}</h3>
      <div style="white-space:pre-wrap;font-family:monospace;font-size:0.85rem;line-height:1.8;color:var(--text);">${provenance}</div>
      <div class="modal-acoes">
        <button class="btn-gradient" onclick="fecharModal()"><i data-lucide="x"></i> Fechar</button>
      </div>
    `);
  }

  venderEdicao(id) {
    const e = this.dataStore.buscarPorId('edicoes', id);
    if (!e) return;
    if (e.vendidaEm) { mostrarToast('Edição já vendida', 'aviso'); return; }

    const obra = this.dataStore.buscarPorId('obras', e.obraId);
    const precoSugerido = e.precoVenda || obra?.preco || 0;
    const precoFinal = Number(prompt(`Preço final (sugerido: ${formatarMoeda(precoSugerido)}):`) || precoSugerido);
    if (!precoFinal) return;
    const clienteId = prompt('ID do cliente (vazio para avulso):') || '';
    const formaPagamento = prompt('Forma de pagamento:') || 'à vista';

    const venda = {
      obraId: e.obraId,
      edicaoId: e.id,
      obraTitulo: obra?.titulo,
      edicaoNumeroSerie: e.numeroSerie,
      clienteId: clienteId || null,
      clienteNome: clienteId ? (this.dataStore.buscarPorId('clientes', clienteId)?.nome || '') : 'Cliente avulso',
      precoFinal,
      valorTotal: precoFinal,
      dataVenda: new Date().toISOString().split('T')[0],
      formaPagamento,
      status: 'aprovada'
    };
    this.dataStore.adicionar('vendas', venda);
    this.dataStore.atualizar('edicoes', id, { vendidaEm: new Date().toISOString().split('T')[0], precoVenda: precoFinal, atualizadoEm: new Date().toISOString() });
    this.dataStore.atualizar('obras', e.obraId, { status: 'vendida' });
    mostrarToast('Venda registrada e certificado gerado!', 'sucesso');
    this.gerarCertificadoPDF(id);
    this.rerenderizar();
  }

  excluirEdicao(id) {
    if (!confirm('Excluir esta edição?')) return;
    this.dataStore.remover('edicoes', id);
    mostrarToast('Edição excluída', 'sucesso');
    this.rerenderizar();
  }
}