/* Globais injetadas pelo jsPDF (CDN) e pelo módulo de tradução */
interface Window {
  jspdf: { jsPDF: new (format?: string, unit?: string) => jsPDFInstance };
  AtelierCRMTranslations: { locale: string; t: (key: string) => string; };
  _toastTimeout?: ReturnType<typeof setTimeout>;
}

interface jsPDFInstance {
  addPage: () => void;
  text: (text: string, x: number, y: number, opts?: Record<string, unknown>) => void;
  addFont: (url: string, name: string, style: string) => void;
  setFont: (name: string) => void;
  setFontSize: (size: number) => void;
  setTextColor: (r: number, g: number, b: number) => void;
  addImage: (img: string, type: string, x: number, y: number, w: number, h: number) => void;
  output: (type: string) => string | Blob;
  save: (filename: string) => void;
  internal: { pageSize: { getWidth: () => number; getHeight: () => number; } };
  getNumberOfPages: () => number;
}

/* Estruturas de dados do CRM */
interface DadosCRM {
  schemaVersion?: number;
  obras: Obra[];
  clientes: Cliente[];
  vendas: Venda[];
  certificados: Certificado[];
  referencias: Referencia[];
  encomendas: Encomenda[];
  portais: PortalCliente[];
  exposicoes: Exposicao[];
  transacoes: Transacao[];
  materiais: Material[];
  fornecedores: Fornecedor[];
  consumos: Consumo[];
  contatosProfissionais: ContatoProf[];
  interacoes: Interacao[];
  eventos: EventoCRM[];
  entradasDiario: EntradaDiario[];
  etapasProcesso: EtapaProcesso[];
  config: ConfigCRM;
  // --- NOVOS: Core Art Business + CRM ---
  consignacoes: Consignacao[];
  logisticaEnvios: LogisticaEnvio[];
  leads: Lead[];
  oportunidades: Oportunidade[];
  automacoes: AutomacaoEmail[];
  fidelidade: FidelidadeCliente[];
  edicoes: Edicao[];
}

interface Obra {
  id: string;
  titulo: string;
  tecnica: string;
  dimensoes: { altura: number; largura: number; profundidade: number; };
  ano?: number;
  descricao: string;
  preco: number;
  status: string;
  imagem: string;
  imagens: string[];
  imagemDestacada: string;
  dataCadastro: string;
  criadoEm: string;
  serie: string;
  custoMateriais: number;
  horasTrabalho: number;
  historicoPrecos?: { preco: number; data: string; motivo: string; }[];
}

interface Cliente {
  id: string;
  nome: string;
  email: string;
  telefone: string;
  endereco: string;
  notas: string;
  tags: string[];
  aquisicoes: number;
  criadoEm: string;
}

interface Venda {
  id: string;
  numeroRecibo?: string;
  obraId: string;
  clienteId: string;
  precoFinal: number;
  valorTotal: number;
  data: string;
  dataVenda: string;
  formaPagamento: string;
  status: string;
  criadoEm: string;
  clienteNome?: string;
  obraTitulo?: string;
  comissaoPct?: number;
  comissaoNome?: string;
}

interface Certificado {
  id: string;
  numeroSerie: string;
  obraId: string;
  tituloObra: string;
  tecnica: string;
  dimensoesTexto: string;
  ano: number;
  edicaoTipo: string;
  edicaoAtual: number | null;
  edicaoTotal: number | null;
  local: string;
  dataEmissao: string;
  imagem: string;
  criadoEm: string;
  hashAutenticidade?: string;
  reemissoes?: number;
  ultimaReemissao?: string | null;
}

interface Edicao {
  id: string;
  obraId: string;
  numeroSerie: string;
  totalTiragem: number;
  numeroAtual: number;
  tipo: 'fine-art' | 'canvas' | 'paper' | 'metal' | 'outro';
  papel: string;
  assinatura: boolean;
  certificadoPdf?: string;
  proprietarioId?: string;
  vendidaEm?: string;
  precoVenda?: number;
  criadoEm: string;
}

interface Referencia {
  id: string;
  tipo: string;
  imagem: string;
  titulo: string;
  nota: string;
  url: string;
  tags: string[];
  categoria: string;
  obraVinculada: string;
  criadoEm: string;
}

interface Encomenda {
  id: string;
  clienteNome: string;
  clienteEmail: string;
  clienteTelefone: string;
  descricao: string;
  prazo: string;
  status: string;
  valor: number;
  sinal: number;
  pagamentos: { valor: number; data: string; forma: string; }[];
  atualizacoes: { data: string; status: string; mensagem: string; }[];
  imagens: string[];
  criadoEm: string;
}

interface PortalCliente {
  id: string;
  clienteId: string;
  encomendaId?: string;
  clienteNome: string;
  token: string;
  ativo: boolean;
  criadoEm: string;
  ultimoAcesso: string;
}
interface Exposicao { id: string; [key: string]: unknown; }
interface Transacao { id: string; tipo: string; descricao: string; valor: number; data: string; criadoEm: string; }
interface Material { id: string; nome: string; categoria: string; quantidade: number; [key: string]: unknown; }
interface Fornecedor { id: string; nome: string; [key: string]: unknown; }
interface Consumo { id: string; materialId: string; obraId: string; quantidade: number; data: string; [key: string]: unknown; }
interface ContatoProf { id: string; nome: string; [key: string]: unknown; }
interface Interacao { id: string; contatoId: string; data: string; tipo: string; resumo: string; [key: string]: unknown; }
interface EventoCRM { id: string; nome: string; tipo: string; [key: string]: unknown; }
interface EntradaDiario { id: string; data: string; humor: number; [key: string]: unknown; }
interface EtapaProcesso { id: string; obraId: string; etapas: { id: string; titulo: string; data: string; descricao: string; [key: string]: unknown; }[]; criadoEm: string; }
interface ConfigCRM { artista: { nome: string; email: string; telefone: string; assinatura: string; }; tema: string; contadorRecibos: Record<string, number>; contadorPropostas: Record<string, number>; contadorCertificados: Record<string, number>; textoGarantia: string; precificador: { valorHora: number; multiplicadorExperiencia: number; metaMensal: number; metaAnual: number; metaInicio: string; }; precificadorRegras: { id: string; nome: string; tecnica: string; larguraMin: number; larguraMax: number; alturaMin: number; complexidade: number; multiplicador: number; precoBase: number; }[]; moedaPadrao: string; taxasCambio: Record<string, number>; idioma: string; altoContraste: boolean; tamanhoFonte: string; pin: string; autoLock: boolean; tourCompleted: boolean; syncGoogleClientId: string; syncGoogleToken: string; syncWebDAVUrl: string; syncWebDAVUser: string; syncWebDAVPass: string; syncAutoBackup: boolean; syncAutoBackupInterval: number; syncLastBackup: string; supabaseUrl?: string; supabasePublishableKey?: string; syncSupabaseAccessToken?: string; syncSupabaseUserId?: string; }

/* ==========================================================================
   NOVOS TIPOS — Core Art Business + CRM + Analytics
   ========================================================================== */

interface Consignacao {
  id: string;
  galeriaId: string;
  galeriaNome: string;
  obraIds: string[];
  dataInicio: string;
  dataFim: string;
  percentualGaleria: number;
  status: 'em_galeria' | 'vendida' | 'devolvida' | 'vencida' | 'parcial';
  contratoUrl?: string;
  notas?: string;
  criadoEm: string;
  atualizadoEm: string;
}

interface LogisticaEnvio {
  id: string;
  vendaId?: string;
  encomendaId?: string;
  transportadora: 'correios' | 'melhor-envio' | 'jadlog' | 'sequoia' | 'manual';
  servico: string;
  codigoRastreio: string;
  valorFrete: number;
  valorSeguro: number;
  dataEnvio: string;
  dataEntregaPrevista?: string;
  dataEntregaReal?: string;
  status: 'preparando' | 'coletado' | 'em_transito' | 'entregue' | 'devolvido' | 'extraviado';
  etiquetaPdf?: string;
  dimensoesEmbalagem?: { altura: number; largura: number; profundidade: number; peso: number };
  webhookData?: any;
  criadoEm: string;
  atualizadoEm: string;
}

interface Lead {
  id: string;
  nome: string;
  email: string;
  telefone?: string;
  origem: 'site' | 'instagram' | 'feira' | 'indicacao' | 'galeria' | 'outro';
  status: 'novo' | 'qualificado' | 'proposta' | 'negociacao' | 'fechado' | 'perdido';
  valorEstimado: number;
  obraInteresseId?: string;
  responsavel?: string;
  tags: string[];
  observacoes?: string;
  dataPrimeiroContato: string;
  dataUltimaAtualizacao: string;
  criadoEm: string;
}

interface Oportunidade {
  id: string;
  leadId?: string;
  clienteId?: string;
  obraId?: string;
  titulo: string;
  valor: number;
  probabilidade: number;
  estagio: 'qualificacao' | 'proposta' | 'negociacao' | 'fechado_ganho' | 'fechado_perdido';
  proximaAcao?: string;
  dataProximaAcao?: string;
  perdidoMotivo?: string;
  perdidoDetalhes?: string;
  criadoEm: string;
  atualizadoEm: string;
  fechadoEm?: string;
}

interface AutomacaoEmail {
  id: string;
  nome: string;
  gatilho: 'novo_lead' | 'pos_venda' | 'aniversario' | 'reengajamento' | 'encomenda_atrasada' | 'consignacao_vencendo' | 'manual';
  template: string;
  assunto: string;
  delayDias: number;
  delayHoras: number;
  ativo: boolean;
  criadoEm: string;
  ultimaExecucao?: string;
}

interface FidelidadeCliente {
  clienteId: string;
  pontos: number;
  nivel: 'bronze' | 'prata' | 'ouro' | 'platina';
  historico: { data: string; tipo: 'compra' | 'indicacao' | 'compartilhamento' | 'aniversario' | 'ajuste'; pontos: number; descricao: string; }[];
  criadoEm: string;
  atualizadoEm: string;
}
