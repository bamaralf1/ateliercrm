// Analytics & BI — Dashboard Executivo com MRR, LTV, CAC, Churn, Cohort, Portfolio
import { BaseView } from './base-view';

export class AnalyticsView extends BaseView {
  constructor(dataStore, router) {
    super(dataStore, router);
    this.periodo = localStorage.getItem('atelier-crm-analytics-periodo') || '12m';
    this.metricaSelecionada = 'mrr';
  }

  get vendas() { return this.dataStore.listar('vendas') || []; }
  get clientes() { return this.dataStore.listar('clientes') || []; }
  get encomendas() { return this.dataStore.listar('encomendas') || []; }
  get obras() { return this.dataStore.listar('obras') || []; }
  get oportunidades() { return this.dataStore.listar('oportunidades') || []; }

  render() {
    const kpis = this.calcularKPIs();
    const cohorts = this.calcularCohorts();
    const portfolio = this.calcularPortfolio();

    return `
      <div class="view-cabecalho">
        <div>
          <h2><i data-lucide="chart-bar"></i> Analytics & BI</h2>
          <p class="subtitulo">Métricas de negócio — MRR, LTV, CAC, Churn, Cohort e Portfolio</p>
        </div>
        <div class="analytics-periodo">
          <select id="analyticsPeriodo" style="min-width:140px;">
            <option value="3m" ${this.periodo === '3m' ? 'selected' : ''}>3 meses</option>
            <option value="6m" ${this.periodo === '6m' ? 'selected' : ''}>6 meses</option>
            <option value="12m" ${this.periodo === '12m' ? 'selected' : ''}>12 meses</option>
            <option value="24m" ${this.periodo === '24m' ? 'selected' : ''}>24 meses</option>
            <option value="all" ${this.periodo === 'all' ? 'selected' : ''}>Todo período</option>
          </select>
        </div>
      </div>

      <div class="kpi-grid analytics-kpis stagger-in">
        <div class="kpi-card"><div class="kpi-icone"><i data-lucide="dollar-sign"></i></div><div class="kpi-conteudo"><div class="kpi-rotulo">MRR</div><div class="kpi-valor">${formatarMoeda(kpis.mrr)}</div><div class="kpi-sub">Receita Recorrente Mensal</div></div></div>
        <div class="kpi-card"><div class="kpi-icone"><i data-lucide="calendar"></i></div><div class="kpi-conteudo"><div class="kpi-rotulo">ARR</div><div class="kpi-valor">${formatarMoeda(kpis.arr)}</div><div class="kpi-sub">Receita Recorrente Anual</div></div></div>
        <div class="kpi-card"><div class="kpi-icone"><i data-lucide="users"></i></div><div class="kpi-conteudo"><div class="kpi-rotulo">LTV</div><div class="kpi-valor">${formatarMoeda(kpis.ltv)}</div><div class="kpi-sub">Lifetime Value médio</div></div></div>
        <div class="kpi-card"><div class="kpi-icone"><i data-lucide="trending-up"></i></div><div class="kpi-conteudo"><div class="kpi-rotulo">CAC</div><div class="kpi-valor">${formatarMoeda(kpis.cac)}</div><div class="kpi-sub">Custo de Aquisição</div></div></div>
        <div class="kpi-card"><div class="kpi-icone"><i data-lucide="user-minus"></i></div><div class="kpi-conteudo"><div class="kpi-rotulo">Churn Rate</div><div class="kpi-valor">${kpis.churnRate.toFixed(1)}%</div><div class="kpi-sub">Taxa de perda mensal</div></div></div>
        <div class="kpi-card"><div class="kpi-icone"><i data-lucide="ratio"></i></div><div class="kpi-conteudo"><div class="kpi-rotulo">LTV/CAC</div><div class="kpi-valor">${kpis.cac > 0 ? (kpis.ltv / kpis.cac).toFixed(1) + 'x' : '—'}</div><div class="kpi-sub">Razão de eficiência</div></div></div>
      </div>

      <div class="analytics-tabs" role="tablist">
        <button class="analytics-tab ${this.metricaSelecionada === 'mrr' ? 'ativo' : ''}" data-analytics-tab="mrr"><i data-lucide="chart-line"></i> MRR/ARR</button>
        <button class="analytics-tab ${this.metricaSelecionada === 'cohort' ? 'ativo' : ''}" data-analytics-tab="cohort"><i data-lucide="users"></i> Cohort</button>
        <button class="analytics-tab ${this.metricaSelecionada === 'portfolio' ? 'ativo' : ''}" data-analytics-tab="portfolio"><i data-lucide="package"></i> Portfolio</button>
        <button class="analytics-tab ${this.metricaSelecionada === 'funil' ? 'ativo' : ''}" data-analytics-tab="funil"><i data-lucide="funnel"></i> Funil</button>
        <button class="analytics-tab ${this.metricaSelecionada === 'canais' ? 'ativo' : ''}" data-analytics-tab="canais"><i data-lucide="pie-chart"></i> Canais</button>
      </div>

      <div class="analytics-painel" id="analyticsPainel">
        ${this.renderPainel(this.metricaSelecionada, kpis, cohorts, portfolio)}
      </div>
    `;
  }

  aposRenderizar() {
    this.removerListeners();

    document.getElementById('analyticsPeriodo')?.addEventListener('change', (e) => {
      this.periodo = e.target.value;
      localStorage.setItem('atelier-crm-analytics-periodo', this.periodo);
      this.rerenderizar();
    });

    document.querySelectorAll('[data-analytics-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.metricaSelecionada = btn.dataset.analyticsTab;
        document.querySelectorAll('[data-analytics-tab]').forEach(b => b.classList.toggle('ativo', b === btn));
        const painel = document.getElementById('analyticsPainel');
        if (painel) painel.innerHTML = this.renderPainel(this.metricaSelecionada, this.calcularKPIs(), this.calcularCohorts(), this.calcularPortfolio());
      });
    });
  }

  calcularKPIs() {
    const meses = this.obterMesesPeriodo();
    const vendasFiltradas = this.vendas.filter(v => {
      const d = new Date(v.dataVenda || v.data || v.criadoEm);
      return this.periodo === 'all' || meses.some(m => m.ano === d.getFullYear() && m.mes === d.getMonth());
    });
    const encomendasFiltradas = this.encomendas.filter(e => {
      const d = new Date(e.criadoEm);
      return this.periodo === 'all' || meses.some(m => m.ano === d.getFullYear() && m.mes === d.getMonth());
    });

    // Receita por mês
    const receitaPorMes = {};
    vendasFiltradas.forEach(v => {
      const d = new Date(v.dataVenda || v.data || v.criadoEm);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      receitaPorMes[key] = (receitaPorMes[key] || 0) + Number(v.valorTotal || v.valor || 0);
    });
    const encomendasPorMes = {};
    encomendasFiltradas.forEach(e => {
      const d = new Date(e.criadoEm);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      encomendasPorMes[key] = (encomendasPorMes[key] || 0) + Number(e.valor || 0);
    });

    // MRR = média de receita mensal (vendas + sinal encomendas)
    const totaisMes = meses.map(m => {
      const key = `${m.ano}-${String(m.mes + 1).padStart(2, '0')}`;
      return (receitaPorMes[key] || 0) + (encomendasPorMes[key] || 0);
    }).filter(t => t > 0);
    const mrr = totaisMes.length ? totaisMes.reduce((s, v) => s + v, 0) / totaisMes.length : 0;
    const arr = mrr * 12;

    // LTV = ticket médio * frequência de compra * vida útil do cliente (meses)
    const clientesComCompra = this.clientes.filter(c => c.aquisicoes > 0);
    const ticketMedio = vendasFiltradas.length ? vendasFiltradas.reduce((s, v) => s + Number(v.valorTotal || v.valor || 0), 0) / vendasFiltradas.length : 0;
    const freqCompra = clientesComCompra.length ? clientesComCompra.reduce((s, c) => s + c.aquisicoes, 0) / clientesComCompra.length : 0;
    const vidaUtilMeses = 24; // estimativa conservadora 2 anos
    const ltv = ticketMedio * freqCompra * vidaUtilMeses;

    // CAC = investimento em marketing/vendas / novos clientes no período
    // Estimativa: soma de valores de encomendas "sinal" como proxy de investimento em aquisição
    const investimentoAquisicao = encomendasFiltradas.reduce((s, e) => s + Number(e.sinal || 0), 0);
    const novosClientes = this.clientes.filter(c => {
      const d = new Date(c.criadoEm);
      return this.periodo === 'all' || meses.some(m => m.ano === d.getFullYear() && m.mes === d.getMonth());
    }).length;
    const cac = novosClientes > 0 ? investimentoAquisicao / novosClientes : 0;

    // Churn Rate = clientes que não compram há 12+ meses / total clientes ativos
    const agora = new Date();
    const clientesAtivos = this.clientes.filter(c => c.aquisicoes > 0);
    const clientesChurned = clientesAtivos.filter(c => {
      const ultimaCompra = this.vendas.filter(v => v.clienteId === c.id).sort((a, b) => new Date(b.dataVenda) - new Date(a.dataVenda))[0];
      if (!ultimaCompra) return true;
      const mesesSemCompra = (agora - new Date(ultimaCompra.dataVenda)) / 2629746000; // ms/mês
      return mesesSemCompra >= 12;
    });
    const churnRate = clientesAtivos.length ? (clientesChurned.length / clientesAtivos.length) * 100 : 0;

    return { mrr, arr, ltv, cac, churnRate };
  }

  obterMesesPeriodo() {
    const agora = new Date();
    const meses = [];
    let limiteMeses = 12;
    if (this.periodo === '3m') limiteMeses = 3;
    else if (this.periodo === '6m') limiteMeses = 6;
    else if (this.periodo === '24m') limiteMeses = 24;
    else if (this.periodo === 'all') limiteMeses = 120;
    for (let i = limiteMeses - 1; i >= 0; i--) {
      const d = new Date(agora.getFullYear(), agora.getMonth() - i, 1);
      meses.push({ ano: d.getFullYear(), mes: d.getMonth(), rotulo: d.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }) });
    }
    return meses;
  }

  calcularCohorts() {
    // Cohort: linhas = mês de primeira compra, colunas = meses subsequentes
    const clientesComCompra = this.clientes.filter(c => c.aquisicoes > 0);
    const cohorts = {};
    const mesAtual = new Date().getMonth();
    const anoAtual = new Date().getFullYear();

    clientesComCompra.forEach(c => {
      const primeiraVenda = this.vendas.filter(v => v.clienteId === c.id).sort((a, b) => new Date(a.dataVenda) - new Date(b.dataVenda))[0];
      if (!primeiraVenda) return;
      const d = new Date(primeiraVenda.dataVenda);
      const cohortKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (!cohorts[cohortKey]) cohorts[cohortKey] = { clientes: [], compras: {} };
      cohorts[cohortKey].clientes.push(c.id);
      // Agrupar compras por mês relativo
      this.vendas.filter(v => v.clienteId === c.id).forEach(v => {
        const dv = new Date(v.dataVenda);
        const mesRel = (dv.getFullYear() - d.getFullYear()) * 12 + (dv.getMonth() - d.getMonth());
        cohorts[cohortKey].compras[mesRel] = (cohorts[cohortKey].compras[mesRel] || 0) + 1;
      });
    });

    // Converter para matriz de retenção
    const cohortKeys = Object.keys(cohorts).sort();
    const maxMesRel = 12;
    const matriz = cohortKeys.map(key => {
      const c = cohorts[key];
      const totalClientes = c.clientes.length;
      const retencao = [];
      for (let m = 0; m <= maxMesRel; m++) {
        const ativos = Object.keys(c.compras).filter(k => parseInt(k) === m).length > 0 ? c.compras[m] : 0;
        // Aproximação: % de clientes que compraram naquele mês relativo
        const unicosNoMes = new Set();
        clientesComCompra.filter(cl => cl.id.startsWith(key.replace('-', ''))).forEach(cl => {
          this.vendas.filter(v => v.clienteId === cl.id).forEach(v => {
            const dv = new Date(v.dataVenda);
            const mesRel = (dv.getFullYear() - parseInt(key.split('-')[0])) * 12 + (dv.getMonth() - parseInt(key.split('-')[1]));
            if (mesRel === m) unicosNoMes.add(cl.id);
          });
        });
        retencao.push(totalClientes > 0 ? Math.round((unicosNoMes.size / totalClientes) * 100) : 0);
      }
      return { key, totalClientes, retencao };
    });

    return { cohortKeys, matriz, maxMesRel };
  }

  calcularPortfolio() {
    // Obras paradas > 365 dias, valorização por série, giro de estoque
    const agora = new Date();
    const obrasDisponiveis = this.obras.filter(o => o.status === 'disponível' || o.status === 'em exposição');
    const obrasVendidas = this.obras.filter(o => o.status === 'vendida');

    const paradas = obrasDisponiveis.filter(o => {
      const d = new Date(o.dataCadastro || o.criadoEm);
      return (agora - d) / 86400000 > 365;
    });

    // Valorização por série (média histórico)
    const series = {};
    this.obras.forEach(o => {
      if (o.serie && o.historicoPrecos && o.historicoPrecos.length >= 2) {
        if (!series[o.serie]) series[o.serie] = { precos: [], obras: 0 };
        series[o.serie].precos.push(...o.historicoPrecos.map(h => h.preco));
        series[o.serie].obras++;
      }
    });
    const valorizacaoSeries = Object.entries(series).map(([nome, data]) => {
      const precos = data.precos.sort((a, b) => a - b);
      const primeira = precos[0];
      const ultima = precos[precos.length - 1];
      const valorizacao = primeira > 0 ? ((ultima - primeira) / primeira) * 100 : 0;
      return { nome, obras: data.obras, valorizacao: valorizacao.toFixed(1), precoMedio: Math.round(precos.reduce((a, b) => a + b, 0) / precos.length) };
    }).sort((a, b) => b.valorizacao - a.valorizacao);

    // Giro de estoque: dias médio para vender
    const diasParaVender = this.vendas.map(v => {
      const obra = this.obras.find(o => o.id === v.obraId);
      if (!obra || !obra.dataCadastro) return null;
      return (new Date(v.dataVenda) - new Date(obra.dataCadastro)) / 86400000;
    }).filter(d => d !== null);
    const giroMedio = diasParaVender.length ? Math.round(diasParaVender.reduce((a, b) => a + b, 0) / diasParaVender.length) : 0;

    return { paradas: paradas.length, valorParadas: paradas.reduce((s, o) => s + o.preco, 0), series: valorizacaoSeries, giroMedio, totalObras: this.obras.length, disponiveis: obrasDisponiveis.length, vendidas: obrasVendidas.length };
  }

  renderPainel(metrica, kpis, cohorts, portfolio) {
    switch (metrica) {
      case 'mrr':
        return this.renderMRR(kpis);
      case 'cohort':
        return this.renderCohort(cohorts);
      case 'portfolio':
        return this.renderPortfolio(portfolio);
      case 'funil':
        return this.renderFunil();
      case 'canais':
        return this.renderCanais();
      default:
        return '<p>Selecione uma aba.</p>';
    }
  }

  renderMRR(kpis) {
    const meses = this.obterMesesPeriodo();
    const receitaPorMes = {};
    const encomendasPorMes = {};
    const vendasFiltradas = this.vendas.filter(v => {
      const d = new Date(v.dataVenda || v.data || v.criadoEm);
      return this.periodo === 'all' || meses.some(m => m.ano === d.getFullYear() && m.mes === d.getMonth());
    });
    const encomendasFiltradas = this.encomendas.filter(e => {
      const d = new Date(e.criadoEm);
      return this.periodo === 'all' || meses.some(m => m.ano === d.getFullYear() && m.mes === d.getMonth());
    });
    vendasFiltradas.forEach(v => {
      const d = new Date(v.dataVenda || v.data || v.criadoEm);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      receitaPorMes[key] = (receitaPorMes[key] || 0) + Number(v.valorTotal || v.valor || 0);
    });
    encomendasFiltradas.forEach(e => {
      const d = new Date(e.criadoEm);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      encomendasPorMes[key] = (encomendasPorMes[key] || 0) + Number(e.valor || 0);
    });

    const dadosGrafico = meses.map(m => {
      const key = `${m.ano}-${String(m.mes + 1).padStart(2, '0')}`;
      return { mes: m.rotulo, vendas: receitaPorMes[key] || 0, encomendas: encomendasPorMes[key] || 0, total: (receitaPorMes[key] || 0) + (encomendasPorMes[key] || 0) };
    });

    return `
      <div class="analytics-card">
        <h3><i data-lucide="chart-line"></i> Evolução MRR (${this.periodo === 'all' ? 'Todo período' : this.periodo})</h3>
        <div class="analytics-grafico" id="graficoMRR" style="height:300px;"></div>
        <div class="analytics-metricas-grid">
          <div class="metrica-card"><div class="metrica-valor">${formatarMoeda(kpis.mrr)}</div><div class="metrica-rotulo">MRR Atual</div></div>
          <div class="metrica-card"><div class="metrica-valor">${formatarMoeda(kpis.arr)}</div><div class="metrica-rotulo">ARR Projetado</div></div>
          <div class="metrica-card"><div class="metrica-valor">${dadosGrafico.length ? ((dadosGrafico[dadosGrafico.length - 1].total - (dadosGrafico[dadosGrafico.length - 2]?.total || 0)) / (dadosGrafico[dadosGrafico.length - 2]?.total || 1) * 100).toFixed(1) : 0}%</div><div class="metrica-rotulo">Crescimento MoM</div></div>
          <div class="metrica-card"><div class="metrica-valor">${dadosGrafico.reduce((s, d) => s + d.total, 0) > 0 ? (dadosGrafico.reduce((s, d) => s + d.vendas, 0) / dadosGrafico.reduce((s, d) => s + d.total, 0) * 100).toFixed(1) : 0}%</div><div class="metrica-rotulo">% Vendas Diretas</div></div>
        </div>
      </div>
    `;
  }

  renderCohort(cohorts) {
    if (!cohorts.matriz.length) return '<div class="estado-vazio"><p>Dados insuficientes para análise de cohort. Necessário histórico de compras por cliente.</p></div>';

    return `
      <div class="analytics-card">
        <h3><i data-lucide="users"></i> Análise de Cohort — Retenção de Clientes</h3>
        <p class="analytics-subtitulo">Linhas = coorte (mês da 1ª compra), Colunas = meses subsequentes. Valores = % de clientes ativos.</p>
        <div class="cohort-table-wrapper">
          <table class="cohort-table">
            <thead>
              <tr>
                <th>Coorte</th>
                <th>Clientes</th>
                ${Array.from({ length: cohorts.maxMesRel + 1 }, (_, i) => i === 0 ? '<th>Mês 0</th>' : `<th>Mês ${i}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${cohorts.matriz.map(c => `
                <tr>
                  <td><strong>${c.key}</strong></td>
                  <td>${c.totalClientes}</td>
                  ${c.retencao.map((pct, i) => `
                    <td class="${pct >= 50 ? 'retencao-alta' : pct >= 25 ? 'retencao-media' : 'retencao-baixa'}" title="${pct}% retenção">
                      ${i === 0 ? c.totalClientes : (pct > 0 ? pct + '%' : '—')}
                    </td>
                  `).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        <div class="cohort-insights">
          <h4>Insights</h4>
          <ul>
            <li>Retenção no Mês 1 média: ${cohorts.matriz.length ? (cohorts.matriz.reduce((s, c) => s + (c.retencao[1] || 0), 0) / cohorts.matriz.length).toFixed(1) : 0}%</li>
            <li>Retenção no Mês 3 média: ${cohorts.matriz.length ? (cohorts.matriz.reduce((s, c) => s + (c.retencao[3] || 0), 0) / cohorts.matriz.length).toFixed(1) : 0}%</li>
            <li>Melhor coorte: ${cohorts.matriz.length ? cohorts.matriz.reduce((a, b) => (b.retencao[1] || 0) > (a.retencao[1] || 0) ? b : a).key : '—'}</li>
          </ul>
        </div>
      </div>
    `;
  }

  renderPortfolio(portfolio) {
    return `
      <div class="analytics-card">
        <h3><i data-lucide="package"></i> Análise de Portfolio</h3>
        <div class="portfolio-kpis">
          <div class="kpi-card"><div class="kpi-rotulo">Obras Paradas (>365d)</div><div class="kpi-valor" style="color:var(--danger);">${portfolio.paradas}</div><div class="kpi-sub">${formatarMoeda(portfolio.valorParadas)} em estoque parado</div></div>
          <div class="kpi-card"><div class="kpi-rotulo">Giro Médio</div><div class="kpi-valor">${portfolio.giroMedio} dias</div><div class="kpi-sub">Tempo médio cadastro → venda</div></div>
          <div class="kpi-card"><div class="kpi-rotulo">Total Obras</div><div class="kpi-valor">${portfolio.totalObras}</div><div class="kpi-sub">${portfolio.disponiveis} disp. · ${portfolio.vendidas} vendidas</div></div>
        </div>

        <div class="analytics-card">
          <h4><i data-lucide="trending-up"></i> Valorização por Série</h4>
          ${portfolio.series.length ? `
            <div class="series-table-wrapper">
              <table class="series-table">
                <thead><tr><th>Série</th><th>Obras</th><th>Preço Médio</th><th>Valorização</th></tr></thead>
                <tbody>
                  ${portfolio.series.map(s => `
                    <tr>
                      <td><strong>${sanitizarHTML(s.nome)}</strong></td>
                      <td>${s.obras}</td>
                      <td>${formatarMoeda(s.precoMedio)}</td>
                      <td class="${s.valorizacao >= 0 ? 'valorizacao-pos' : 'valorizacao-neg'}">${s.valorizacao >= 0 ? '+' : ''}${s.valorizacao}%</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          ` : '<p class="texto-ajuda">Nenhuma série com histórico de preços suficiente para calcular valorização.</p>'}
        </div>

        <div class="analytics-card">
          <h4><i data-lucide="alert-triangle"></i> Ações Recomendadas</h4>
          <ul class="portfolio-acoes">
            ${portfolio.paradas > 0 ? `<li><strong>${portfolio.paradas} obras paradas</strong> — Considere promoção, reprecificação ou devolução ao ateliê.</li>` : '<li class="sucesso">Nenhuma obra parada > 365 dias.</li>'}
            ${portfolio.giroMedio > 180 ? `<li><strong>Giro lento (${portfolio.giroMedio} dias)</strong> — Revise precificação ou estratégia de divulgação.</li>` : `<li class="sucesso">Giro saudável (${portfolio.giroMedio} dias).</li>`}
            ${portfolio.series.filter(s => s.valorizacao < -10).length > 0 ? `<li><strong>${portfolio.series.filter(s => s.valorizacao < -10).length} séries desvalorizando</strong> — Reavalie custos ou posicionamento.</li>` : ''}
          </ul>
        </div>
      </div>
    `;
  }

  renderFunil() {
    // Usar dados do pipeline se disponível
    const ops = this.dataStore.listar('oportunidades') || [];
    const funil = [
      { key: 'qualificacao', rotulo: 'Qualificação', cor: '#8fa6b8' },
      { key: 'proposta', rotulo: 'Proposta', cor: '#b08a5a' },
      { key: 'negociacao', rotulo: 'Negociação', cor: '#c7a25c' },
      { key: 'fechado_ganho', rotulo: 'Fechado ✓', cor: '#6e9e86' },
      { key: 'fechado_perdido', rotulo: 'Perdido ✗', cor: '#a85f52' }
    ];

    const funilData = funil.map(f => {
      const stageOps = ops.filter(o => o.estagio === f.key);
      const count = stageOps.length;
      const valor = stageOps.reduce((s, o) => s + o.valor * (o.probabilidade / 100), 0);
      const conversion = f.key === 'qualificacao' ? 100 : ops.length ? Math.round((ops.filter(o => ['proposta','negociacao','fechado_ganho','fechado_perdido'].includes(o.estagio)).length / ops.filter(o => ['qualificacao','proposta','negociacao','fechado_ganho','fechado_perdido'].includes(o.estagio)).length) * 100) : 0;
      return { ...f, count, valor, conversion };
    });

    return `
      <div class="analytics-card">
        <h3><i data-lucide="funnel"></i> Funil de Vendas</h3>
        <div class="funil-visual">
          ${funilData.map((f, i) => `
            <div class="funil-etapa" style="--width:${f.count > 0 ? Math.max(20, (f.count / Math.max(...funilData.map(d => d.count), 1)) * 100) : 10}%;">
              <div class="funil-header" style="background:${f.cor};"><span class="funil-nome">${f.rotulo}</span><span class="funil-count">${f.count}</span></div>
              <div class="funil-corpo"><div class="funil-valor">${formatarMoeda(f.valor)}</div><div class="funil-conversao">Conv: ${f.conversion}%</div></div>
            </div>
          `).join('')}
        </div>
        <div class="funil-insights">
          <p><strong>Taxa de conversão geral:</strong> ${ops.length ? Math.round(ops.filter(o => o.estagio === 'fechado_ganho').length / ops.filter(o => o.estagio !== 'qualificacao').length * 100) : 0}%</p>
          <p><strong>Ticket médio ganho:</strong> ${ops.filter(o => o.estagio === 'fechado_ganho').length ? formatarMoeda(ops.filter(o => o.estagio === 'fechado_ganho').reduce((s, o) => s + o.valor, 0) / ops.filter(o => o.estagio === 'fechado_ganho').length) : '—'}</p>
        </div>
      </div>
    `;
  }

  renderCanais() {
    // Análise por origem do lead
    const leads = this.dataStore.listar('leads') || [];
    const oportunidades = this.dataStore.listar('oportunidades') || [];
    const canais = {};

    leads.forEach(l => {
      if (!canais[l.origem]) canais[l.origem] = { leads: 0, qualificados: 0, oportunidades: 0, valor: 0, ganhos: 0 };
      canais[l.origem].leads++;
      if (l.status === 'qualificado' || l.status === 'proposta') canais[l.origem].qualificados++;
    });

    oportunidades.forEach(o => {
      const lead = o.leadId ? this.dataStore.buscarPorId('leads', o.leadId) : null;
      const canal = lead?.origem || 'direto';
      if (!canais[canal]) canais[canal] = { leads: 0, qualificados: 0, oportunidades: 0, valor: 0, ganhos: 0 };
      canais[canal].oportunidades++;
      canais[canal].valor += o.valor * (o.probabilidade / 100);
      if (o.estagio === 'fechado_ganho') { canais[canal].ganhos++; canais[canal].valor += o.valor * (1 - o.probabilidade / 100); }
    });

    const canaisOrdenados = Object.entries(canais).sort((a, b) => b[1].valor - a[1].valor);

    return `
      <div class="analytics-card">
        <h3><i data-lucide="pie-chart"></i> Análise por Canal de Aquisição</h3>
        <div class="canais-table-wrapper">
          <table class="canais-table">
            <thead><tr><th>Canal</th><th>Leads</th><th>Qualificados</th><th>Oportunidades</th><th>Valor Pond.</th><th>Fechados</th><th>Conv. Lead→Ganho</th></tr></thead>
            <tbody>
              ${canaisOrdenados.map(([canal, d]) => `
                <tr>
                  <td><strong>${canal.charAt(0).toUpperCase() + canal.slice(1)}</strong></td>
                  <td>${d.leads}</td>
                  <td>${d.qualificados}</td>
                  <td>${d.oportunidades}</td>
                  <td>${formatarMoeda(d.valor)}</td>
                  <td>${d.ganhos}</td>
                  <td>${d.leads ? ((d.ganhos / d.leads) * 100).toFixed(1) + '%' : '—'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        <div class="canais-insights">
          <h4>Top Insights</h4>
          <ul>
            ${canaisOrdenados.length ? `
              <li><strong>Melhor canal por valor:</strong> ${canaisOrdenados[0][0]} (${formatarMoeda(canaisOrdenados[0][1].valor)})</li>
              <li><strong>Maior conversão:</strong> ${canaisOrdenados.reduce((a, b) => (a[1].leads && a[1].ganhos / a[1].leads > b[1].ganhos / b[1].leads ? a : b))[0]} (${((canaisOrdenados.reduce((a, b) => (a[1].leads && a[1].ganhos / a[1].leads > b[1].ganhos / b[1].leads ? a : b))[1].ganhos / canaisOrdenados.reduce((a, b) => (a[1].leads && a[1].ganhos / a[1].leads > b[1].ganhos / b[1].leads ? a : b))[1].leads) * 100).toFixed(1)}%)</li>
              <li><strong>Canal com mais leads:</strong> ${canaisOrdenados.reduce((a, b) => a[1].leads > b[1].leads ? a : b)[0]} (${canaisOrdenados.reduce((a, b) => a[1].leads > b[1].leads ? a : b)[1].leads})</li>
            ` : '<li>Dados insuficientes.</li>'}
          </ul>
        </div>
      </div>
    `;
  }
}