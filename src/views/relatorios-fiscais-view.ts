// Relatórios Fiscais BR — DRE, DARF, Exportação Contábil
import { BaseView } from './base-view';

export class RelatoriosFiscaisView extends BaseView {
  constructor(dataStore, router) {
    super(dataStore, router);
    this.anoSelecionado = new Date().getFullYear();
    this.mesSelecionado = new Date().getMonth() + 1;
  }

  get vendas() { return this.dataStore.listar('vendas') || []; }
  get encomendas() { return this.dataStore.listar('encomendas') || []; }
  get transacoes() { return this.dataStore.listar('transacoes') || []; }
  get clientes() { return this.dataStore.listar('clientes') || []; }
  get obras() { return this.dataStore.listar('obras') || []; }
  get materiais() { return this.dataStore.listar('materiais') || []; }
  get consumos() { return this.dataStore.listar('consumos') || []; }

  render() {
    const anos = [...new Set([
      ...this.vendas.map(v => new Date(v.dataVenda || v.data).getFullYear()),
      ...this.transacoes.map(t => new Date(t.data).getFullYear()),
      new Date().getFullYear()
    ])].sort((a, b) => b - a);

    const kpis = this.calcularKPIsFiscais();

    return `
      <div class="view-cabecalho">
        <div>
          <h2><i data-lucide="file-text"></i> Relatórios Fiscais</h2>
          <p class="subtitulo">DRE, DARF, Exportação Contábil — Brasil</p>
        </div>
        <div class="fiscais-periodo">
          <select id="fiscaisAno" style="min-width:120px;">
            ${anos.map(a => `<option value="${a}" ${this.anoSelecionado === a ? 'selected' : ''}>${a}</option>`).join('')}
          </select>
          <select id="fiscaisMes" style="min-width:140px;">
            <option value="0" ${this.mesSelecionado === 0 ? 'selected' : ''}>Ano inteiro</option>
            ${[1,2,3,4,5,6,7,8,9,10,11,12].map(m => `<option value="${m}" ${this.mesSelecionado === m ? 'selected' : ''}>${new Date(2000,m-1).toLocaleDateString('pt-BR',{month:'long'})}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="kpi-grid fiscais-kpis stagger-in">
        <div class="kpi-card"><div class="kpi-icone"><i data-lucide="dollar-sign"></i></div><div class="kpi-conteudo"><div class="kpi-rotulo">Receita Bruta</div><div class="kpi-valor">${formatarMoeda(kpis.receitaBruta)}</div></div></div>
        <div class="kpi-card"><div class="kpi-icone"><i data-lucide="package"></i></div><div class="kpi-conteudo"><div class="kpi-rotulo">Custo Mercadorias (CMV)</div><div class="kpi-valor">${formatarMoeda(kpis.cmv)}</div></div></div>
        <div class="kpi-card"><div class="kpi-icone"><i data-lucide="trending-up"></i></div><div class="kpi-conteudo"><div class="kpi-rotulo">Lucro Bruto</div><div class="kpi-valor">${formatarMoeda(kpis.lucroBruto)}</div></div></div>
        <div class="kpi-card"><div class="kpi-icone"><i data-lucide="credit-card"></i></div><div class="kpi-conteudo"><div class="kpi-rotulo">Despesas Operacionais</div><div class="kpi-valor">${formatarMoeda(kpis.despesas)}</div></div></div>
        <div class="kpi-card"><div class="kpi-icone"><i data-lucide="target"></i></div><div class="kpi-conteudo"><div class="kpi-rotulo">Lucro Líquido</div><div class="kpi-valor" style="color:${kpis.lucroLiquido >= 0 ? 'var(--ok)' : 'var(--danger)'};">${formatarMoeda(kpis.lucroLiquido)}</div></div></div>
        <div class="kpi-card"><div class="kpi-icone"><i data-lucide="calculator"></i></div><div class="kpi-conteudo"><div class="kpi-rotulo">IRPF Estimado (Carnê-Leão)</div><div class="kpi-valor">${formatarMoeda(kpis.irpfEstimado)}</div></div></div>
      </div>

      <div class="fiscais-tabs" role="tablist">
        <button class="fiscais-tab ${this.abaAtiva === 'dre' ? 'ativo' : ''}" data-fiscais-tab="dre"><i data-lucide="layout-list"></i> DRE</button>
        <button class="fiscais-tab ${this.abaAtiva === 'darf' ? 'ativo' : ''}" data-fiscais-tab="darf"><i data-lucide="calculator"></i> DARF / Carnê-Leão</button>
        <button class="fiscais-tab ${this.abaAtiva === 'contabil' ? 'ativo' : ''}" data-fiscais-tab="contabil"><i data-lucide="download"></i> Exportação Contábil</button>
        <button class="fiscais-tab ${this.abaAtiva === 'nfe' ? 'ativo' : ''}" data-fiscais-tab="nfe"><i data-lucide="file-text"></i> NFe/NFSe</button>
      </div>

      <div class="fiscais-painel" id="fiscaisPainel">
        ${this.renderPainel()}
      </div>
    `;
  }

  aposRenderizar() {
    this.removerListeners();

    document.getElementById('fiscaisAno')?.addEventListener('change', (e) => {
      this.anoSelecionado = Number(e.target.value); this.rerenderizar();
    });
    document.getElementById('fiscaisMes')?.addEventListener('change', (e) => {
      this.mesSelecionado = Number(e.target.value); this.rerenderizar();
    });

    document.querySelectorAll('[data-fiscais-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.abaAtiva = btn.dataset.fiscaisTab;
        document.querySelectorAll('[data-fiscais-tab]').forEach(b => b.classList.toggle('ativo', b === btn));
        const painel = document.getElementById('fiscaisPainel');
        if (painel) painel.innerHTML = this.renderPainel();
      });
    });

    // Botões de exportação
    document.getElementById('btnExportDREPDF')?.addEventListener('click', () => this.exportarDREPDF());
    document.getElementById('btnExportDRECSV')?.addEventListener('click', () => this.exportarDRECSV());
    document.getElementById('btnGerarDARF')?.addEventListener('click', () => this.gerarDARF());
    document.getElementById('btnExportContabil')?.addEventListener('click', () => this.exportarContabil());
  }

  calcularKPIsFiscais() {
    const vendasFiltradas = this.vendas.filter(v => {
      const d = new Date(v.dataVenda || v.data);
      return d.getFullYear() === this.anoSelecionado && (this.mesSelecionado === 0 || d.getMonth() + 1 === this.mesSelecionado);
    });
    const transacoesFiltradas = this.transacoes.filter(t => {
      const d = new Date(t.data);
      return d.getFullYear() === this.anoSelecionado && (this.mesSelecionado === 0 || d.getMonth() + 1 === this.mesSelecionado);
    });
    const encomendasFiltradas = this.encomendas.filter(e => {
      const d = new Date(e.criadoEm);
      return d.getFullYear() === this.anoSelecionado && (this.mesSelecionado === 0 || d.getMonth() + 1 === this.mesSelecionado);
    });

    const receitaBruta = vendasFiltradas.reduce((s, v) => s + Number(v.valorTotal || v.valor || 0), 0);
    const sinalEncomendas = encomendasFiltradas.reduce((s, e) => s + Number(e.sinal || 0), 0);
    const receitaTotal = receitaBruta + sinalEncomendas;

    // CMV = custo materiais das obras vendidas + horas * valor hora (estimado)
    const cmv = vendasFiltradas.reduce((s, v) => {
      const obra = this.obras.find(o => o.id === v.obraId);
      return s + (obra?.custoMateriais || 0) + (obra?.horasTrabalho || 0) * (obra?.valorHora || 60);
    }, 0);

    const despesas = transacoesFiltradas
      .filter(t => t.tipo === 'saida')
      .reduce((s, t) => s + Number(t.valor || 0), 0);

    const lucroBruto = receitaTotal - cmv;
    const lucroLiquido = lucroBruto - despesas;

    // IRPF estimado (Carnê-Leão) - simplificado: 15% sobre lucro líquido acima de isenção
    const isencaoMensal = 1903.98; // 2024
    const mesesPeriodo = this.mesSelecionado === 0 ? 12 : 1;
    const isencaoPeriodo = isencaoMensal * mesesPeriodo;
    const baseCalculo = Math.max(0, lucroLiquido - isencaoPeriodo);
    const irpfEstimado = baseCalculo * 0.15; // 15% faixa inicial

    return { receitaBruta: receitaTotal, cmv, lucroBruto, despesas, lucroLiquido, irpfEstimado };
  }

  renderPainel() {
    switch (this.abaAtiva) {
      case 'dre': return this.renderDRE();
      case 'darf': return this.renderDARF();
      case 'contabil': return this.renderContabil();
      case 'nfe': return this.renderNFe();
      default: return this.renderDRE();
    }
  }

  // --- DRE ---
  renderDRE() {
    const kpis = this.calcularKPIsFiscais();
    const meses = this.mesSelecionado === 0 ? 12 : 1;
    const receitaMensal = kpis.receitaBruta / meses;
    const cmvMensal = kpis.cmv / meses;
    const lucroBrutoMensal = kpis.lucroBruto / meses;
    const despesasMensal = kpis.despesas / meses;
    const lucroLiquidoMensal = kpis.lucroLiquido / meses;

    return `
      <div class="analytics-card">
        <h3><i data-lucide="layout-list"></i> DRE — Demonstrativo de Resultado do Exercício</h3>
        <p class="analytics-subtitulo">Período: ${this.mesSelecionado === 0 ? 'Ano inteiro' : new Date(2000, this.mesSelecionado - 1).toLocaleDateString('pt-BR', { month: 'long' })} / ${this.anoSelecionado}</p>

        <div class="dre-tabela-wrapper">
          <table class="dre-tabela">
            <thead><tr><th>Conta</th><th>${meses === 1 ? 'Mês' : 'Acumulado'}</th><th>% Receita</th></tr></thead>
            <tbody>
              <tr class="dre-section"><td colspan="3"><strong>RECEITA OPERACIONAL</strong></td></tr>
              <tr><td>Vendas de Obras</td><td>${formatarMoeda(this.calcularReceitaVendas())}</td><td>${this.calcularPct(this.calcularReceitaVendas(), this.calcularReceitaTotal())}%</td></tr>
              <tr><td>Sinais de Encomendas</td><td>${formatarMoeda(this.calcularSinaisEncomendas())}</td><td>${this.calcularPct(this.calcularSinaisEncomendas(), this.calcularReceitaTotal())}%</td></tr>
              <tr class="dre-total"><td><strong>Receita Bruta Total</strong></td><td><strong>${formatarMoeda(this.calcularReceitaTotal())}</strong></td><td><strong>100.0%</strong></td></tr>

              <tr class="dre-section"><td colspan="3"><strong>(-) CUSTO DAS MERCADORIAS VENDIDAS (CMV)</strong></td></tr>
              <tr><td>Materiais das Obras Vendidas</td><td>${formatarMoeda(this.calcularCMVMateriais())}</td><td>${this.calcularPct(this.calcularCMVMateriais(), this.calcularReceitaTotal())}%</td></tr>
              <tr><td>Mão de Obra (horas × valor/hora)</td><td>${formatarMoeda(this.calcularCMVMaoObra())}</td><td>${this.calcularPct(this.calcularCMVMaoObra(), this.calcularReceitaTotal())}%</td></tr>
              <tr class="dre-total"><td><strong>Total CMV</strong></td><td><strong>${formatarMoeda(this.calcularCMVTotal())}</strong></td><td><strong>${this.calcularPct(this.calcularCMVTotal(), this.calcularReceitaTotal())}%</strong></td></tr>

              <tr class="dre-destaque"><td><strong>= LUCRO BRUTO</strong></td><td><strong>${formatarMoeda(this.calcularLucroBruto())}</strong></td><td><strong>${this.calcularPct(this.calcularLucroBruto(), this.calcularReceitaTotal())}%</strong></td></tr>

              <tr class="dre-section"><td colspan="3"><strong>(-) DESPESAS OPERACIONAIS</strong></td></tr>
              ${this.renderDespesasDRE()}
              <tr class="dre-total"><td><strong>Total Despesas Operacionais</strong></td><td><strong>${formatarMoeda(this.calcularDespesasTotal())}</strong></td><td><strong>${this.calcularPct(this.calcularDespesasTotal(), this.calcularReceitaTotal())}%</strong></td></tr>

              <tr class="dre-final"><td><strong>= LUCRO LÍQUIDO (ANTES DO IR)</strong></td><td><strong style="color:${this.calcularLucroLiquido() >= 0 ? 'var(--ok)' : 'var(--danger)'};">${formatarMoeda(this.calcularLucroLiquido())}</strong></td><td><strong>${this.calcularPct(this.calcularLucroLiquido(), this.calcularReceitaTotal())}%</strong></td></tr>
            </tbody>
          </table>
        </div>

        <div class="dre-acoes">
          <button class="btn-gradient" id="btnExportDREPDF"><i data-lucide="file-text"></i> Exportar DRE PDF</button>
          <button class="btn-secundario" id="btnExportDRECSV"><i data-lucide="download"></i> Exportar DRE CSV</button>
        </div>
      </div>
    `;
  }

  calcularReceitaVendas() { return this.vendas.filter(v => { const d = new Date(v.dataVenda || v.data); return d.getFullYear() === this.anoSelecionado && (this.mesSelecionado === 0 || d.getMonth() + 1 === this.mesSelecionado); }).reduce((s, v) => s + Number(v.valorTotal || v.valor || 0), 0); }
  calcularSinaisEncomendas() { return this.encomendas.filter(e => { const d = new Date(e.criadoEm); return d.getFullYear() === this.anoSelecionado && (this.mesSelecionado === 0 || d.getMonth() + 1 === this.mesSelecionado); }).reduce((s, e) => s + Number(e.sinal || 0), 0); }
  calcularReceitaTotal() { return this.calcularReceitaVendas() + this.calcularSinaisEncomendas(); }
  calcularCMVMateriais() { return this.vendas.filter(v => { const d = new Date(v.dataVenda || v.data); return d.getFullYear() === this.anoSelecionado && (this.mesSelecionado === 0 || d.getMonth() + 1 === this.mesSelecionado); }).reduce((s, v) => { const o = this.obras.find(x => x.id === v.obraId); return s + (o?.custoMateriais || 0); }, 0); }
  calcularCMVMaoObra() { return this.vendas.filter(v => { const d = new Date(v.dataVenda || v.data); return d.getFullYear() === this.anoSelecionado && (this.mesSelecionado === 0 || d.getMonth() + 1 === this.mesSelecionado); }).reduce((s, v) => { const o = this.obras.find(x => x.id === v.obraId); return s + (o?.horasTrabalho || 0) * (o?.valorHora || 60); }, 0); }
  calcularCMVTotal() { return this.calcularCMVMateriais() + this.calcularCMVMaoObra(); }
  calcularLucroBruto() { return this.calcularReceitaTotal() - this.calcularCMVTotal(); }
  calcularDespesasTotal() { const t = this.transacoes.filter(t => { const d = new Date(t.data); return d.getFullYear() === this.anoSelecionado && (this.mesSelecionado === 0 || d.getMonth() + 1 === this.mesSelecionado) && t.tipo === 'saida'; }).reduce((s, t) => s + Number(t.valor || 0), 0); return t; }
  calcularLucroLiquido() { return this.calcularLucroBruto() - this.calcularDespesasTotal(); }
  calcularPct(valor, base) { return base > 0 ? ((valor / base) * 100).toFixed(1) : '0.0'; }

  renderDespesasDRE() {
    const despesasPorCat = {};
    const transacoes = this.transacoes.filter(t => { const d = new Date(t.data); return d.getFullYear() === this.anoSelecionado && (this.mesSelecionado === 0 || d.getMonth() + 1 === this.mesSelecionado) && t.tipo === 'saida'; });
    transacoes.forEach(t => { despesasPorCat[t.categoria] = (despesasPorCat[t.categoria] || 0) + Number(t.valor || 0); });
    return Object.entries(despesasPorCat).sort((a, b) => b[1] - a[1]).map(([cat, val]) => `<tr><td>${sanitizarHTML(cat)}</td><td>${formatarMoeda(val)}</td><td>${this.calcularPct(val, this.calcularReceitaTotal())}%</td></tr>`).join('');
  }

  // --- DARF / Carnê-Leão ---
  renderDARF() {
    const kpis = this.calcularKPIsFiscais();
    const meses = this.mesSelecionado === 0 ? 12 : 1;
    const lucroMensal = kpis.lucroLiquido / meses;
    const isencaoMensal = 1903.98; // 2024
    const baseMensal = Math.max(0, lucroMensal - isencaoMensal);
    const irpfMensal = baseMensal * 0.15;
    const irpfTotal = irpfMensal * meses;

    return `
      <div class="analytics-card">
        <h3><i data-lucide="calculator"></i> DARF / Carnê-Leão — IRPF Estimado</h3>
        <p class="analytics-subtitulo">Cálculo simplificado baseado no Lucro Líquido do período. Consulte contador para declaração oficial.</p>

        <div class="kpi-grid darf-kpis stagger-in">
          <div class="kpi-card"><div class="kpi-rotulo">Lucro Líquido Período</div><div class="kpi-valor">${formatarMoeda(this.calcularLucroLiquido())}</div></div>
          <div class="kpi-card"><div class="kpi-rotulo">Isenção Período (R$ 1.903,98/mês)</div><div class="kpi-valor">${formatarMoeda(1903.98 * (this.mesSelecionado === 0 ? 12 : 1))}</div></div>
          <div class="kpi-card"><div class="kpi-rotulo">Base de Cálculo</div><div class="kpi-valor">${formatarMoeda(Math.max(0, this.calcularLucroLiquido() - 1903.98 * (this.mesSelecionado === 0 ? 12 : 1)))}</div></div>
          <div class="kpi-card"><div class="kpi-rotulo">IRPF Estimado (15%)</div><div class="kpi-valor" style="color:var(--danger);">${formatarMoeda(irpfTotal)}</div></div>
        </div>

        <div class="analytics-card">
          <h4><i data-lucide="calendar"></i> DARF Mensal (estimado)</h4>
          <div class="darf-tabela-wrapper">
            <table class="darf-tabela">
              <thead><tr><th>Mês</th><th>Lucro Mensal</th><th>Base Cálculo</th><th>IRPF (15%)</th><th>DARF Código</th></tr></thead>
              <tbody>
                ${this.renderDARFMensal()}
              </tbody>
            </table>
          </div>
          <button class="btn-gradient" id="btnGerarDARF"><i data-lucide="download"></i> Gerar DARFs (PDF)</button>
        </div>

        <div class="analytics-card">
          <h4><i data-lucide="alert-triangle"></i> Atenção</h4>
          <ul>
            <li>Cálculo simplificado — não considera deduções legais (dependentes, previdência, despesas médicas, educação)</li>
            <li>Alíquota fixa 15% — não aplica faixas progressivas (7,5% a 27,5%)</li>
            <li>Não considera compensação de prejuízos fiscais de anos anteriores</li>
            <li><strong>Consulte contador/contábil para emissão oficial dos DARFs</strong></li>
          </ul>
        </div>
      </div>
    `;
  }

  renderDARFMensal() {
    const kpis = this.calcularKPIsFiscais();
    const meses = this.mesSelecionado === 0 ? 12 : 1;
    const lucroMensal = kpis.lucroLiquido / meses;
    const isencaoMensal = 1903.98;
    const baseMensal = Math.max(0, lucroMensal - isencaoMensal);
    const irpfMensal = baseMensal * 0.15;
    const mesesNomes = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
    let html = '';
    for (let i = 0; i < meses; i++) {
      const mesIdx = this.mesSelecionado === 0 ? i : this.mesSelecionado - 1;
      html += `<tr><td>${mesesNomes[mesIdx]}/${this.anoSelecionado}</td><td>${formatarMoeda(lucroMensal)}</td><td>${formatarMoeda(baseMensal)}</td><td>${formatarMoeda(irpfMensal)}</td><td>0561</td></tr>`;
    }
    return html;
  }

  // --- Exportação Contábil ---
  renderContabil() {
    return `
      <div class="analytics-card">
        <h3><i data-lucide="download"></i> Exportação para Contabilidade</h3>
        <p class="analytics-subtitulo">Gere arquivos compatíveis com os principais sistemas contábeis brasileiros.</        </p>

        <div class="contabil-formatos">
          <div class="contabil-card" onclick="document.getElementById('btnExportQB').click()">
            <i data-lucide="file-spreadsheet"></i>
            <h4>QuickBooks / ContaAzul (CSV)</h4>
            <p>Lançamentos: receitas, despesas, CMV, clientes, fornecedores</p>
            <button class="btn-gradient" id="btnExportQB"><i data-lucide="download"></i> Baixar CSV</button>
          </div>
          <div class="contabil-card" onclick="document.getElementById('btnExportXero').click()">
            <i data-lucide="file-spreadsheet"></i>
            <h4>Xero / Nibo (CSV)</h4>
            <p>Formato compatível com importação bancária e contábil</p>
            <button class="btn-gradient" id="btnExportXero"><i data-lucide="download"></i> Baixar CSV</button>
          </div>
          <div class="contabil-card" onclick="document.getElementById('btnExportGeneric').click()">
            <i data-lucide="file-spreadsheet"></i>
            <h4>Genérico (CSV + JSON)</h4>
            <p>Todas as tabelas: vendas, despesas, clientes, obras, estoque</p>
            <button class="btn-gradient" id="btnExportGeneric"><i data-lucide="download"></i> Baixar ZIP</button>
          </div>
        </div>

        <div class="analytics-card">
          <h4>Mapeamento de Contas Contábeis (Sugerido)</h4>
          <div class="contabil-tabela-wrapper">
            <table class="contabil-tabela">
              <thead><tr><th>Categoria Atelier</th><th>Conta Contábil Sugerida</th><th>Tipo</th></tr></thead>
              <tbody>
                <tr><td>Venda de Obra</td><td>3.1.1.01 - Receita de Vendas</td><td>Receita</td></tr>
                <tr><td>Sinal de Encomenda</td><td>2.1.1.02 - Adiantamentos de Clientes</td><td>Passivo</td></tr>
                <tr><td>Material (CMV)</td><td>4.1.1.01 - CMV Mercadorias</td><td>Custo</td></tr>
                <tr><td>Mão de Obra (CMV)</td><td>4.1.1.02 - CMV Serviços</td><td>Custo</td></tr>
                <tr><td>Material (Estoque)</td><td>1.1.1.03 - Estoque de Materiais</td><td>Ativo</td></tr>
                <tr><td>Obra em Estoque</td><td>1.1.1.04 - Estoque de Produtos Acabados</td><td>Ativo</td></tr>
                <tr><td>Despesas Operacionais</td><td>4.2.1.xx - Despesas Administrativas</td><td>Despesa</td></tr>
                <tr><td>Comissão Galeria</td><td>4.3.1.01 - Comissões Passivas</td><td>Despesa</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="contabil-acoes">
          <button class="btn-gradient" id="btnExportContabilCSV"><i data-lucide="download"></i> Exportar Tudo (ZIP)</button>
          <button class="btn-secundario" id="btnExportContabilJSON"><i data-lucide="code"></i> JSON Completo</button>
        </div>
      </div>
    `;
  }

  // --- NFe/NFSe ---
  renderNFe() {
    return `
      <div class="analytics-card">
        <h3><i data-lucide="file-text"></i> NFe / NFSe — Emissão de Notas Fiscais</h3>
        <p class="analytics-subtitulo">Integração com provedores homologados (NFe.io, Focus, Bling). Requer credenciais configuradas.</p>

        <div class="nfe-status">
          <div class="kpi-card"><div class="kpi-rotulo">Status</div><div class="kpi-valor" style="color:var(--warn);">Não Configurado</div></div>
          <div class="kpi-card"><div class="kpi-rotulo">Provedor</div><div class="kpi-valor">—</div></div>
          <div class="kpi-card"><div class="kpi-rotulo">Certificado</div><div class="kpi-valor">—</div></div>
        </div>

        <div class="analytics-card">
          <h4>Configuração</h4>
          <form id="formNFeConfig">
            <div class="campo-form"><label>Provedor</label><select id="nfeProvedor"><option value="nfeio">NFe.io</option><option value="focus">Focus NFe</option><option value="bling">Bling</option></select></div>
            <div class="campo-form"><label>Token / API Key</label><input type="password" id="nfeToken" placeholder="Insira sua chave de API"></div>
            <div class="campo-form"><label>Certificado Digital (A1) — Base64</label><textarea id="nfeCert" rows="3" placeholder="Cole o conteúdo do .pfx em Base64"></textarea></div>
            <div class="campo-form"><label>Senha do Certificado</label><input type="password" id="nfeCertPass" placeholder="Senha do .pfx"></div>
            <div class="campo-form"><label>Ambiente</label><select id="nfeAmbiente"><option value="homologacao">Homologação</option><option value="producao">Produção</option></select></div>
            <div class="modal-acoes">
              <button type="button" class="btn-secundario" onclick="fecharModal()"><i data-lucide="x"></i> Cancelar</button>
              <button type="submit" class="btn-gradient"><i data-lucide="save"></i> Salvar Configuração</button>
            </div>
          </form>
        </div>

        <div class="analytics-card">
          <h4>Emissão Rápida (Venda → NFe)</h4>
          <p class="texto-ajuda">Após configurar, as vendas com status 'paga' terão botão 'Emitir NFe' automático.</p>
          <div class="nfe-tipos">
            <div class="nfe-tipo-card"><i data-lucide="file-text"></i><h5>NFe (Produto)</h5><p>Venda de obras físicas — CFOP 5.102 / 6.102</p></div>
            <div class="nfe-tipo-card"><i data-lucide="layout-grid"></i><h5>NFSe (Serviço)</h5><p>Encomendas, comissões, serviços artísticos — ISS</p></div>
          </div>
        </div>
      </div>
    `;
  }

  abaAtiva = 'dre';
}