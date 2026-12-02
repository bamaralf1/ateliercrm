// Utilitários gerais do CRM

export function formatarMoeda(valor) {
  return (valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatarData(isoStr) {
  if (!isoStr) return '-';
  const d = new Date(isoStr);
  return d.toLocaleDateString('pt-BR');
}

export function mostrarToast(mensagem, tipo) {
  const toast = document.getElementById('toast');
  const msgEl = document.getElementById('toastMsg');
  if (!toast || !msgEl) return;
  const icones = { sucesso: 'circle-check', erro: 'circle-x', aviso: 'triangle-alert', info: 'info' };
  const iconEl = document.getElementById('toastIcon');
  if (iconEl && tipo && icones[tipo]) { iconEl.setAttribute('data-lucide', icones[tipo]); }
  msgEl.textContent = mensagem;
  toast.className = 'toast' + (tipo && icones[tipo] ? ' ' + tipo : '');
  toast.classList.add('mostrar');
  clearTimeout(window._toastTimeout);
  window._toastTimeout = setTimeout(() => {
    toast.classList.add('saindo');
    setTimeout(() => { toast.classList.remove('mostrar', 'saindo'); }, 250);
  }, 2800);
}

export function skeletonHTML(tipo) {
  const mapas = {
    grafico: '<div class="skeleton skeleton-quadro"></div>',
    lista: '<div class="skeleton skeleton-linha"></div><div class="skeleton skeleton-linha w60"></div><div class="skeleton skeleton-linha"></div><div class="skeleton skeleton-linha w40"></div>',
    grid: '<div class="skeleton-grid">' + Array(4).fill('<div class="skeleton skeleton-card"></div>').join('') + '</div>',
    mapa: '<div class="skeleton skeleton-quadro" style="height:400px"></div>',
  };
  return mapas[tipo] || mapas.lista;
}

export function mostrarLoading(msg = 'Aguarde...') {
  document.getElementById('loadingTexto').textContent = msg;
  document.getElementById('loadingOverlay').classList.add('ativo');
}
export function esconderLoading() {
  document.getElementById('loadingOverlay').classList.remove('ativo');
}

export function abrirModal(htmlConteudo) {
  const caixa = document.getElementById('modalCaixa');
  const overlay = document.getElementById('modalOverlay');
  caixa.innerHTML = htmlConteudo;
  overlay.classList.add('aberto');
  const h3 = caixa.querySelector('h3');
  if (h3 && !h3.id) h3.id = 'modalTitulo_' + Date.now();
  if (h3) caixa.setAttribute('aria-labelledby', h3.id);
  document.body.style.overflow = 'hidden';
}

export function fecharModal() {
  const overlay = document.getElementById('modalOverlay');
  const caixa = document.getElementById('modalCaixa');
  overlay.classList.remove('aberto');
  caixa.removeAttribute('aria-labelledby');
  document.body.style.overflow = '';
  setTimeout(() => {
    if (!overlay.classList.contains('aberto')) {
      caixa.innerHTML = '';
    }
  }, 300);
}

export function classeStatus(status) {
  const mapa = {
    'disponível': 'disponivel',
    'vendida': 'vendida',
    'reservada': 'reservada',
    'em exposição': 'exposicao',
    'em exposicao': 'exposicao'
  };
  return mapa[status] || 'disponivel';
}

export function rotuloStatus(status) {
  const mapa = {
    'disponível': 'Disponível',
    'vendida': 'Vendida',
    'reservada': 'Reservada',
    'em exposição': 'Em Exposição',
    'em exposicao': 'Em Exposição'
  };
  return mapa[status] || 'Disponível';
}

export function gerarImagemPlaceholder(cor, semente = '') {
  // Lavagem pictórica determinística: manchas de tinta, véu de verniz e grão
  // de tela. Substitui o antigo emoji centralizado dos exemplos de catálogo.
  const hex = String(cor || '#8a6a48').replace('#', '');
  const full = hex.length === 3 ? hex.split('').map(c => c + c).join('') : hex.padEnd(6, '0').slice(0, 6);
  const canais = [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16) || 0);
  const misturar = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const rgb = c => `rgb(${c[0]},${c[1]},${c[2]})`;
  const claro = misturar(canais, [248, 240, 224], 0.62);
  const medio = misturar(canais, [255, 255, 255], 0.16);
  const escuro = misturar(canais, [24, 18, 12], 0.52);
  let h = 7;
  for (let i = 0; i < String(semente).length; i++) h = (h * 31 + String(semente).charCodeAt(i)) % 9973;
  const v = (n, passo) => ((h >> (passo % 8)) % (n * 2 + 1)) - n + (passo * 13 % 17);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="wash" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${rgb(claro)}"/>
        <stop offset="52%" stop-color="${rgb(medio)}"/>
        <stop offset="100%" stop-color="${rgb(escuro)}"/>
      </linearGradient>
      <radialGradient id="luza" cx="28%" cy="22%" r="72%">
        <stop offset="0" stop-color="${rgb(misturar(medio, [255, 250, 235], 0.55))}" stop-opacity="0.85"/>
        <stop offset="100%" stop-color="${rgb(medio)}" stop-opacity="0"/>
      </radialGradient>
      <filter id="pincel" x="-20%" y="-20%" width="140%" height="140%">
        <feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves="3" seed="${h % 53}" result="n"/>
        <feDisplacementMap in="SourceGraphic" in2="n" scale="26" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
      <filter id="grao">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="${(h * 3) % 97}"/>
        <feColorMatrix type="saturate" values="0"/>
      </filter>
    </defs>
    <rect width="800" height="600" fill="url(#wash)"/>
    <g filter="url(#pincel)">
      <path d="M${-80 + v(60,1)} ${420 + v(40,2)} C ${140 + v(50,3)} ${250 + v(60,4)}, ${300 + v(40,5)} ${470 + v(50,6)}, ${520 + v(60,7)} ${300 + v(40,8)} S ${760 + v(30,9)} ${180 + v(50,10)}, ${880 + v(40,11)} ${260 + v(40,12)} L 880 660 L -80 660 Z"
        fill="${rgb(escuro)}" opacity="0.5"/>
      <path d="M${-40 + v(70,13)} ${180 + v(50,14)} C ${180 + v(60,15)} ${60 + v(40,16)}, ${360 + v(50,17)} ${260 + v(60,18)}, ${560 + v(50,19)} ${120 + v(50,20)} S ${820 + v(40,21)} ${60 + v(40,22)}, ${860} ${140 + v(30,23)} L 860 -40 L -40 -40 Z"
        fill="${rgb(misturar(claro, [255, 255, 255], 0.28))}" opacity="0.55"/>
      <ellipse cx="${300 + v(80,24)}" cy="${300 + v(70,25)}" rx="${180 + v(40,26)}" ry="${110 + v(30,27)}"
        fill="${rgb(misturar(canais, [255, 255, 255], 0.1))}" opacity="0.42" transform="rotate(${-24 + v(20,28)} 400 300)"/>
    </g>
    <g opacity="0.5">
      <path d="M${90 + v(40,29)} ${470 + v(30,30)} C ${240 + v(60,31)} ${430 + v(40,32)}, ${420 + v(50,33)} ${500 + v(30,34)}, ${690 + v(40,35)} ${440 + v(30,36)}"
        fill="none" stroke="${rgb(misturar(canais, [255, 255, 255], 0.4))}" stroke-width="${3 + (h % 5)}" stroke-linecap="round" filter="url(#pincel)"/>
      <path d="M${60 + v(50,37)} ${330 + v(40,38)} C ${220 + v(40,39)} ${290 + v(50,40)}, ${470 + v(40,41)} ${350 + v(40,42)}, ${720 + v(50,43)} ${280 + v(40,44)}"
        fill="none" stroke="${rgb(escuro)}" stroke-width="${2 + (h % 4)}" stroke-linecap="round" opacity="0.6" filter="url(#pincel)"/>
    </g>
    <rect width="800" height="600" fill="url(#luza)"/>
    <rect width="800" height="600" filter="url(#grao)" opacity="0.12"/>
    <rect width="800" height="600" fill="none" stroke="rgba(20,14,8,0.28)" stroke-width="18"/>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function calcularObrasPorMes(obras) {
  const agora = new Date();
  const meses = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(agora.getFullYear(), agora.getMonth() - i, 1);
    meses.push({ ano: d.getFullYear(), mes: d.getMonth(), rotulo: d.toLocaleDateString('pt-BR', { month: 'short' }), total: 0 });
  }
  obras.forEach(obra => {
    const d = new Date(obra.dataCadastro || obra.criadoEm);
    const alvo = meses.find(m => m.ano === d.getFullYear() && m.mes === d.getMonth());
    if (alvo) alvo.total++;
  });
  return meses;
}

export function gerarGraficoSVG(dadosMeses) {
  const largura = 480;
  const altura = 180;
  const margemBase = 28;
  const margemTopo = 20;
  const larguraBarra = 36;
  const espacamento = (largura - margemBase) / dadosMeses.length;
  const maiorValor = Math.max(1, ...dadosMeses.map(m => m.total));
  const alturaUtil = altura - margemBase - margemTopo;

  let barrasSvg = '';
  dadosMeses.forEach((m, i) => {
    const alturaBarra = (m.total / maiorValor) * alturaUtil;
    const x = i * espacamento + (espacamento - larguraBarra) / 2;
    const y = altura - margemBase - alturaBarra;
    barrasSvg += `
      <rect class="barra-grafico" x="${x}" y="${y}" width="${larguraBarra}" height="${Math.max(alturaBarra, 2)}" rx="4"></rect>
      <text class="grafico-valor" x="${x + larguraBarra / 2}" y="${y - 6}" text-anchor="middle">${m.total}</text>
      <text class="grafico-label" x="${x + larguraBarra / 2}" y="${altura - 8}" text-anchor="middle">${m.rotulo}</text>
    `;
  });

  return `
    <svg class="grafico-svg" viewBox="0 0 ${largura} ${altura}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Gráfico de obras criadas por mês">
      <line x1="0" y1="${altura - margemBase}" x2="${largura}" y2="${altura - margemBase}" stroke="var(--border)" stroke-width="1"></line>
      ${barrasSvg}
    </svg>
  `;
}

export function calcularTecnicaMaisComum(obras) {
  if (!obras.length) return [];
  const contagem = {};
  obras.forEach(o => {
    if (o.tecnica) { contagem[o.tecnica] = (contagem[o.tecnica] || 0) + 1; }
  });
  const total = obras.length;
  return Object.entries(contagem)
    .map(([tecnica, quantidade]) => ({ tecnica, quantidade, porcentagem: (quantidade / total) * 100 }))
    .sort((a, b) => b.quantidade - a.quantidade)
    .slice(0, 5);
}

export function calcularCrescimentoMensal(obras) {
  if (!obras.length) return 0;
  const agora = new Date();
  const esteMes = agora.getMonth();
  const esteAno = agora.getFullYear();
  const mesAnterior = esteMes === 0 ? 11 : esteMes - 1;
  const anoAnterior = esteMes === 0 ? esteAno - 1 : esteAno;
  const obrasEsteMes = obras.filter(o => {
    const data = new Date(o.dataCadastro || o.criadoEm);
    return data.getMonth() === esteMes && data.getFullYear() === esteAno;
  }).length;
  const obrasMesAnterior = obras.filter(o => {
    const data = new Date(o.dataCadastro || o.criadoEm);
    return data.getMonth() === mesAnterior && data.getFullYear() === anoAnterior;
  }).length;
  if (obrasMesAnterior === 0) return obrasEsteMes > 0 ? 100 : 0;
  return ((obrasEsteMes - obrasMesAnterior) / obrasMesAnterior) * 100;
}

export function renderizarViewPlaceholder({ titulo, subtitulo, icone, colecao, dataStore, colunas, renderLinha, textoBotao }) {
  const itens = dataStore.listar(colecao);
  const tabelaHtml = itens.length ? `
    <div class="tabela-wrapper">
      <table>
        <caption class="sr-only">${titulo}</caption>
        <thead>
          <tr>${colunas.map(c => `<th>${c}</th>`).join('')}</tr>
        </thead>
        <tbody>
          ${itens.map(renderLinha).join('')}
        </tbody>
      </table>
    </div>
  ` : `
    <div class="tabela-wrapper">
      <div class="estado-vazio">
        <div class="icone-vazio">${icone}</div>
        <p>Nenhum registro em "${titulo}" ainda.</p>
      </div>
    </div>
  `;
  return `
    <div class="view-cabecalho">
      <div>
        <h2>${titulo}</h2>
        <p class="subtitulo">${subtitulo}</p>
      </div>
      <button class="btn-primario" data-abrir-modal="${colecao}">✚ ${textoBotao}</button>
    </div>
    ${tabelaHtml}
  `;
}

export function capitalizarTexto(texto) {
  if (!texto) return '-';
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function classeStatusVenda(status) {
  const mapa = { 'pendente': 'pendente', 'paga': 'paga', 'cancelada': 'cancelada', 'negociacao': 'negociacao', 'em negociação': 'negociacao', 'em negociações': 'negociacao' };
  return mapa[status] || 'pendente';
}

export function rotuloStatusVenda(status) {
  const mapa = { 'pendente': 'Pendente', 'paga': 'Paga', 'cancelada': 'Cancelada', 'negociacao': 'Negociação', 'em negociação': 'Em Negociação', 'em negociações': 'Em Negociação' };
  return mapa[status] || status;
}

export function gerarQRCodeDataUrl(texto) {
  const tamanho = 200;
  if (typeof qrcode === 'function') {
    try {
      const qr = qrcode(0, 'H');
      qr.addData(texto, 'Byte');
      qr.make();
      const modulos = qr.getModuleCount();
      const fator = Math.floor(tamanho / modulos) || 1;
      const canvas = document.createElement('canvas');
      canvas.width = modulos * fator;
      canvas.height = modulos * fator;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#000000';
      for (let x = 0; x < modulos; x++) {
        for (let y = 0; y < modulos; y++) {
          if (qr.isDark(x, y)) ctx.fillRect(x * fator, y * fator, fator, fator);
        }
      }
      return canvas.toDataURL('image/png');
    } catch (erro) {
      console.warn('QR Code falhou, usando placeholder:', erro);
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = tamanho;
  canvas.height = tamanho;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, tamanho, tamanho);
  ctx.fillStyle = 'black';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('QR', tamanho/2, tamanho/2 - 10);
  ctx.fillText(texto.length > 20 ? texto.slice(0,20)+'...' : texto, tamanho/2, tamanho/2 + 20);
  return canvas.toDataURL();
}

export function definicaoFormulario(colecao, dataStore) {
  const campos = {
    obras: [
      { tipo: 'text', nome: 'titulo', rotulo: 'Título *', obrigatorio: true },
      { tipo: 'select', nome: 'tecnica', rotulo: 'Técnica *', opcoes: ['óleo','aquarela','escultura','outra'], obrigatorio: true },
      { tipo: 'number', nome: 'ano', rotulo: 'Ano' },
      { tipo: 'dimensoes', nome: 'dimensoes', rotulo: 'Dimensões (cm)' },
      { tipo: 'textarea', nome: 'descricao', rotulo: 'Descrição' },
      { tipo: 'number', nome: 'preco', rotulo: 'Preço (R$) *', obrigatorio: true },
      { tipo: 'select', nome: 'status', rotulo: 'Status', opcoes: ['disponível','reservada','vendida','em exposição'] },
      { tipo: 'text', nome: 'serie', rotulo: 'Série' },
      { tipo: 'file', nome: 'imagem', rotulo: 'Imagem' }
    ],
    clientes: [
      { tipo: 'text', nome: 'nome', rotulo: 'Nome *', obrigatorio: true },
      { tipo: 'email', nome: 'email', rotulo: 'E-mail' },
      { tipo: 'tel', nome: 'telefone', rotulo: 'Telefone' },
      { tipo: 'text', nome: 'endereco', rotulo: 'Endereço' },
      { tipo: 'textarea', nome: 'notas', rotulo: 'Notas' }
    ],
    vendas: [
      { tipo: 'select', nome: 'obraId', rotulo: 'Obra *', opcoes: (dataStore.listar('obras')||[]).filter(o=>o.status!=='vendida').map(o=>({valor:o.id,rotulo:o.titulo})), obrigatorio: true },
      { tipo: 'select', nome: 'clienteId', rotulo: 'Cliente *', opcoes: (dataStore.listar('clientes')||[]).map(c=>({valor:c.id,rotulo:c.nome})), obrigatorio: true },
      { tipo: 'number', nome: 'valorTotal', rotulo: 'Valor Total *', obrigatorio: true },
      { tipo: 'select', nome: 'formaPagamento', rotulo: 'Forma de Pagamento', opcoes: ['à vista','cartão','boleto','pix','transferência','parcelado'] },
      { tipo: 'select', nome: 'status', rotulo: 'Status', opcoes: ['pendente','paga','cancelada','em negociação'] }
    ],
    certificados: [
      { tipo: 'select', nome: 'obraId', rotulo: 'Obra *', opcoes: (dataStore.listar('obras')||[]).map(o=>({valor:o.id,rotulo:o.titulo})), obrigatorio: true },
      { tipo: 'select', nome: 'edicaoTipo', rotulo: 'Tipo de Edição', opcoes: ['unica','edicao_limitada','prova_de_artista','reproducao'] },
      { tipo: 'text', nome: 'local', rotulo: 'Local de Criação' }
    ]
  };
  return campos[colecao] || [];
}

export function montarCampoHtml(campo) {
  const req = campo.obrigatorio ? ' required' : '';
  if (campo.tipo === 'select') {
    const opcoesHtml = (campo.opcoes || []).map(o => {
      const v = typeof o === 'object' ? o.valor : o;
      const r = typeof o === 'object' ? o.rotulo : o;
      return `<option value="${v}">${r}</option>`;
    }).join('');
    return `<div class="campo-form"><label>${campo.rotulo}</label><select id="campo_${campo.nome}" aria-label="${campo.rotulo}"${req}>${opcoesHtml}</select></div>`;
  }
  if (campo.tipo === 'textarea') {
    return `<div class="campo-form"><label>${campo.rotulo}</label><textarea id="campo_${campo.nome}" aria-label="${campo.rotulo}"${req}></textarea></div>`;
  }
  if (campo.tipo === 'dimensoes') {
    return `<div class="campo-form"><label>${campo.rotulo}</label><div class="form-linha">
      <input type="number" id="campoAltura" placeholder="Altura" aria-label="Altura">
      <input type="number" id="campoLargura" placeholder="Largura" aria-label="Largura">
      <input type="number" id="campoProfundidade" placeholder="Profundidade" aria-label="Profundidade">
    </div></div>`;
  }
  if (campo.tipo === 'file') {
    return `<div class="campo-form"><label>${campo.rotulo}</label><input type="file" id="campo_${campo.nome}" accept="image/*" aria-label="${campo.rotulo}"${req}></div>`;
  }
  return `<div class="campo-form"><label>${campo.rotulo}</label><input type="${campo.tipo}" id="campo_${campo.nome}" aria-label="${campo.rotulo}"${req}></div>`;
}

export function abrirModalNovoItem(colecao, dataStore, router) {
  const campos = definicaoFormulario(colecao, dataStore);
  abrirModal(`
    <h3>Novo ${colecao.charAt(0).toUpperCase() + colecao.slice(1)}</h3>
    <form id="formGenerico">
      ${campos.map(montarCampoHtml).join('')}
      <div class="modal-acoes">
        <button type="button" class="btn-secundario" id="btnCancelarGenerico">Cancelar</button>
        <button type="submit" class="btn-primario">Salvar</button>
      </div>
    </form>
  `);
  document.getElementById('btnCancelarGenerico').addEventListener('click', fecharModal);
  document.getElementById('formGenerico').addEventListener('submit', (e) => {
    e.preventDefault();
    const dados = {};
    campos.forEach(c => {
      if (c.tipo === 'dimensoes') {
        dados.altura = Number(document.getElementById('campoAltura')?.value) || 0;
        dados.largura = Number(document.getElementById('campoLargura')?.value) || 0;
        dados.profundidade = Number(document.getElementById('campoProfundidade')?.value) || 0;
      } else if (c.tipo === 'file') { /* file inputs handled separately */ } else {
        dados[c.nome] = document.getElementById('campo_' + c.nome)?.value || '';
      }
    });
    dataStore.adicionar(colecao, dados);
    mostrarToast(`${colecao.charAt(0).toUpperCase() + colecao.slice(1)} cadastrado com sucesso!`, 'sucesso');
    fecharModal();
    router.navegar(colecao);
  });
}

export function debounce(fn, delayMs = 250) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delayMs);
  };
}

// Contador animado para KPIs (respects prefers-reduced-motion)
export function animarContador(el, valorFinal, formatar) {
  if (!el) return;
  const preferReduzido = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const alvo = Number(valorFinal);
  if (preferReduzido || isNaN(alvo)) {
    el.textContent = formatar ? formatar(alvo) : String(valorFinal);
    return;
  }
  const duracao = 800;
  const inicio = performance.now();
  const passo = (agora) => {
    const t = Math.min((agora - inicio) / duracao, 1);
    const easing = 1 - Math.pow(1 - t, 3);
    const atual = alvo * easing;
    el.textContent = formatar ? formatar(atual) : Math.round(atual).toLocaleString('pt-BR');
    if (t < 1) requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
}

// Lê um token CSS do tema ativo em valor concreto. Canvas/Chart.js não
// entendem var(--x), então as cores precisam ser resolvidas antes.
export function tokenTema(nome, fallback) {
  if (typeof document === 'undefined') return fallback;
  const valor = getComputedStyle(document.body).getPropertyValue(nome).trim();
  return valor || fallback;
}

// Configuração premium global do Chart.js (tooltip, grids, font)
export function inicializarChartDefaults() {
  const Chart = (typeof window !== 'undefined' ? window.Chart : null);
  if (!Chart) return;
  const raiz = getComputedStyle(document.documentElement);
  const corpo = getComputedStyle(document.body);
  const fontPrincipal = corpo.getPropertyValue('--font-principal').trim() || raiz.getPropertyValue('--font-principal').trim() || "'EB Garamond', Georgia, serif";
  const textoMudo = tokenTema('--text-muted', '#a39b87');
  const linha = tokenTema('--border', 'rgba(128,128,128,0.12)');
  const carta = tokenTema('--card', '#14140d');
  const fundoBarra = tokenTema('--accent', '#c7a25c');

  Chart.defaults.font.family = fontPrincipal;
  Chart.defaults.font.size = 11;
  Chart.defaults.color = textoMudo;
  Chart.defaults.borderColor = linha;

  Chart.defaults.animation.duration = 700;
  Chart.defaults.animation.easing = 'easeOutQuart';

  Chart.defaults.plugins.tooltip.backgroundColor = carta;
  Chart.defaults.plugins.tooltip.titleColor = tokenTema('--text', '#ede6d6');
  Chart.defaults.plugins.tooltip.bodyColor = textoMudo;
  Chart.defaults.plugins.tooltip.borderColor = fundoBarra;
  Chart.defaults.plugins.tooltip.borderWidth = 1;
  Chart.defaults.plugins.tooltip.padding = 12;
  Chart.defaults.plugins.tooltip.cornerRadius = 2;
  Chart.defaults.plugins.tooltip.titleFont = { family: fontPrincipal, size: 12, weight: '600' };
  Chart.defaults.plugins.tooltip.bodyFont = { family: fontPrincipal, size: 12 };
  Chart.defaults.plugins.tooltip.boxPadding = 4;
  Chart.defaults.plugins.tooltip.usePointStyle = true;

  Chart.defaults.plugins.legend.labels.usePointStyle = true;
  Chart.defaults.plugins.legend.labels.boxWidth = 8;
  Chart.defaults.plugins.legend.labels.padding = 12;
  Chart.defaults.plugins.legend.labels.color = textoMudo;

  Chart.defaults.scales.linear.grid = { drawBorder: false, color: linha };
  Chart.defaults.scales.category.grid = { drawBorder: false, color: linha };
  Chart.defaults.scales.linear.ticks = { ...(Chart.defaults.scales.linear.ticks || {}), color: textoMudo };
  Chart.defaults.scales.category.ticks = { ...(Chart.defaults.scales.category.ticks || {}), color: textoMudo };
}


