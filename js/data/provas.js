// Provas-alvo da Lu, por ordem de preferência (rank 1 = mais desejada; ENARE e ENAMED empatam).
// O planejamento de simulados prioriza sempre o rank mais alto.
// "anos" opcional: edições existentes, quando a prova tem menos que as 5 de ANOS_PROVAS.
window.PROVAS = [
  { id: "psu-mg", nome: "PSU-MG", rank: 1, descricao: "Processo Seletivo Unificado de Minas Gerais" },
  { id: "enare", nome: "ENARE", rank: 2, descricao: "Exame Nacional de Residência" },
  { id: "enamed", nome: "ENAMED", rank: 2, descricao: "Exame Nacional de Avaliação da Formação Médica", anos: [2025, 2026] },
  { id: "scm-mg", nome: "Santa Casa MG", rank: 3, descricao: "Santa Casa de Belo Horizonte" },
  { id: "feluma", nome: "FELUMA", rank: 4, descricao: "Faculdade Ciências Médicas de Minas Gerais" },
  { id: "ipsemg", nome: "IPSEMG", rank: 5, descricao: "Instituto de Previdência dos Servidores do Estado de MG" },
  { id: "sus-sp", nome: "SUS-SP", rank: 6, descricao: "SUS-SP · Acesso Direto" },
];

// As 5 últimas edições de cada prova (base da análise de incidência).
window.ANOS_PROVAS = [2022, 2023, 2024, 2025, 2026];
window.anosDaProva = (p) => p.anos || ANOS_PROVAS;

// Simulados Acesso Direto da plataforma MedCof.
window.SIMULADOS_MEDCOF = 9;

// Peso de cada prova no ranking geral (soma 100). ENARE e ENAMED valem o mesmo. Sugestão, a confirmar.
window.PESOS_PROVAS = { "psu-mg": 25, enare: 20, enamed: 20, "scm-mg": 13, feluma: 9, ipsemg: 8, "sus-sp": 5 };

// ---------------------------------------------------------------------------
// Dois rankings lado a lado, um para cada tema (as 384 aulas do cronograma):
//   1. CATEGÓRICO: a classificação MedCof (Diamante, Verde, Amarela, Vermelha,
//      Bônus), em js/data/aulas.js. Não muda.
//   2. NUMÉRICO: a incidência real nas provas-alvo, calculada pela nossa análise.
//
// Incidência de um tema numa prova = questões válidas do tema ÷ questões válidas
// da prova × 100, com média das edições disponíveis (até 5). A incidência geral é a média
// ponderada por PESOS_PROVAS. Questões anuladas ficam de fora.
// ---------------------------------------------------------------------------

// Por grande área (% das questões). PROVISÓRIO: 20% cada até a análise.
window.INCIDENCIA = {
  status: "provisorio", // "provisorio" | "analisado"
  // Provas usadas para ajustar a meta de questões (as 3 principais: PSU-MG, ENARE e ENAMED).
  provasMeta: ["psu-mg", "enare", "enamed"],
  areas: {
    "psu-mg": { CM: 20, CIR: 20, GO: 20, PED: 20, PREV: 20 },
    "enare":  { CM: 20, CIR: 20, GO: 20, PED: 20, PREV: 20 },
    "enamed": { CM: 20, CIR: 20, GO: 20, PED: 20, PREV: 20 },
    "scm-mg": { CM: 20, CIR: 20, GO: 20, PED: 20, PREV: 20 },
    "feluma": { CM: 20, CIR: 20, GO: 20, PED: 20, PREV: 20 },
    "ipsemg": { CM: 20, CIR: 20, GO: 20, PED: 20, PREV: 20 },
    "sus-sp": { CM: 20, CIR: 20, GO: 20, PED: 20, PREV: 20 },
  },
};

// Por tema (aula), gerado pela análise. Formato:
// "cm-15-3": {
//   pct: 2.4,                                  // incidência geral ponderada (%)
//   porProva: { "psu-mg": 3.1, "enare": 2.0 }, // incidência em cada prova (%)
//   questoes: 14,                              // nº de questões em todas as provas analisadas
//   anos: 5,                                   // em quantas edições caiu (recorrência)
// }
window.INCIDENCIA_TEMAS = {};

// Análise na íntegra de cada prova/edição, gerada a partir das questões classificadas. Formato:
// "psu-mg": { 2026: { questoes: 100, anuladas: 2, areas: { CM: 22, ... }, temas: [{ aulaId: "cm-15-3", n: 4 }] } }
window.ANALISE_PROVAS = {};
