// Provas-alvo da Lu, por ordem de preferência (rank 1 = mais desejada; ENARE e ENAMED empatam).
// O planejamento de simulados prioriza sempre o rank mais alto.
// "anos" opcional: edições existentes, quando diferem das 5 de ANOS_PROVAS.
window.PROVAS = [
  { id: "psu-mg", nome: "PSU-MG", rank: 1, descricao: "Processo Seletivo Unificado de Minas Gerais" },
  { id: "enare", nome: "ENARE", rank: 2, descricao: "Exame Nacional de Residência" },
  { id: "enamed", nome: "ENAMED", rank: 2, descricao: "Exame Nacional de Avaliação da Formação Médica", anos: [2025, 2026] },
  { id: "scm-mg", nome: "Santa Casa MG", rank: 3, descricao: "Santa Casa de Belo Horizonte" },
  { id: "feluma", nome: "FELUMA", rank: 4, descricao: "Faculdade Ciências Médicas de Minas Gerais", anos: [2023, 2024, 2025, 2026, 2027] },
  { id: "ipsemg", nome: "IPSEMG", rank: 5, descricao: "Instituto de Previdência dos Servidores do Estado de MG", anos: [2020, 2021, 2024, 2025, 2026] },
  { id: "sus-sp", nome: "SUS-SP", rank: 6, descricao: "SUS-SP · Acesso Direto" },
];

// As 5 últimas edições de cada prova (base da análise de incidência).
window.ANOS_PROVAS = [2022, 2023, 2024, 2025, 2026];
window.anosDaProva = (p) => p.anos || ANOS_PROVAS;

// PDF de cada prova antiga, pela chave do simulado (prova-ano). ENARE: o ano é o do fim da edição (2021-2022 → 2022).
window.PDF_PROVAS = {
  "enamed-2025": "provas/enamed/2025/prova.pdf",
  "enamed-2026-reaplicacao": "provas/enamed/2026-reaplicacao/prova.pdf",
  "enamed-2026": "provas/enamed/2026/prova.pdf",
  "enare-2021": "provas/enare/2020-2021/prova.pdf",
  "enare-2022": "provas/enare/2021-2022/prova.pdf",
  "enare-2023": "provas/enare/2022-2023/prova.pdf",
  "enare-2024": "provas/enare/2023-2024/prova.pdf",
  "enare-2025": "provas/enare/2024-2025/prova.pdf",
  "enare-2026": "provas/enare/2025-2026/prova.pdf",
  "feluma-2023": "provas/feluma/2023/prova.pdf",
  "feluma-2024": "provas/feluma/2024/prova.pdf",
  "feluma-2025": "provas/feluma/2025/prova.pdf",
  "feluma-2026": "provas/feluma/2026/prova.pdf",
  "feluma-2027": "provas/feluma/2027/prova.pdf",
  "ipsemg-2020": "provas/ipsemg/2020/prova.pdf",
  "ipsemg-2021": "provas/ipsemg/2021/prova.pdf",
  "ipsemg-2024": "provas/ipsemg/2024/prova.pdf",
  "ipsemg-2025": "provas/ipsemg/2025/prova.pdf",
  "ipsemg-2026": "provas/ipsemg/2026/prova.pdf",
  "psu-mg-2022": "provas/psu-mg/2022/prova.pdf",
  "psu-mg-2023": "provas/psu-mg/2023/prova.pdf",
  "psu-mg-2024": "provas/psu-mg/2024/prova.pdf",
  "psu-mg-2025": "provas/psu-mg/2025/prova.pdf",
  "psu-mg-2026": "provas/psu-mg/2026/prova.pdf",
  "sus-sp-2022": "provas/sus-sp/2022/prova.pdf",
  "sus-sp-2023": "provas/sus-sp/2023/prova.pdf",
  "sus-sp-2024": "provas/sus-sp/2024/prova.pdf",
  "sus-sp-2025": "provas/sus-sp/2025/prova.pdf",
  "sus-sp-2026": "provas/sus-sp/2026/prova.pdf"
};

// Simulados Acesso Direto da plataforma MedCof.
window.SIMULADOS_MEDCOF = 9;

// Categorias da análise de incidência. ENARE e ENAMED são uma categoria só: as duas provas
// têm a mesma importância dentro dela (a % da categoria é a média simples das duas).
window.CATEGORIAS = [
  { id: "psu-mg", nome: "PSU-MG", provas: ["psu-mg"] },
  { id: "enare-enamed", nome: "ENARE / ENAMED", provas: ["enare", "enamed"] },
  { id: "scm-mg", nome: "Santa Casa MG", provas: ["scm-mg"] },
  { id: "feluma", nome: "FELUMA", provas: ["feluma"] },
  { id: "ipsemg", nome: "IPSEMG", provas: ["ipsemg"] },
  { id: "sus-sp", nome: "SUS-SP", provas: ["sus-sp"] },
];
window.categoriaDe = (provaId) => (window.CATEGORIAS.find((c) => c.provas.includes(provaId)) || { id: provaId }).id;

// Peso de cada categoria no ranking geral (soma 100). Enquanto a Santa Casa MG não tiver provas,
// o cálculo usa só as categorias com dados (os pesos são recalculados entre elas).
window.PESOS_PROVAS = { "psu-mg": 25, "enare-enamed": 40, "scm-mg": 13, feluma: 9, ipsemg: 8, "sus-sp": 5 };

// ---------------------------------------------------------------------------
// Dois rankings lado a lado, um para cada tema (as 384 aulas do cronograma):
//   1. CATEGÓRICO: a classificação MedCof (Diamante, Verde, Amarela, Vermelha,
//      Bônus), em js/data/aulas.js. Não muda.
//   2. NUMÉRICO: a incidência real nas provas-alvo, em js/data/incidencia.js
//      (INCIDENCIA, INCIDENCIA_ESPECIALIDADES, INCIDENCIA_TEMAS e ANALISE_PROVAS),
//      gerado por analise/scripts/estatisticas.js a partir das questões classificadas.
// ---------------------------------------------------------------------------
