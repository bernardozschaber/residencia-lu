// Provas-alvo da Lu, por ordem de preferência (rank 1 = mais desejada).
// O planejamento de simulados prioriza sempre o rank mais alto.
window.PROVAS = [
  { id: "psu-mg", nome: "PSU-MG", rank: 1, descricao: "Processo Seletivo Unificado de Minas Gerais" },
  { id: "enare", nome: "ENAMED / ENARE", rank: 2, descricao: "Exame nacional (ENARE; ENAMED a partir de 2025)" },
  { id: "scm-mg", nome: "Santa Casa MG", rank: 3, descricao: "Santa Casa de Belo Horizonte" },
  { id: "feluma", nome: "FELUMA", rank: 4, descricao: "Faculdade Ciências Médicas de Minas Gerais" },
  { id: "ipsemg", nome: "IPSEMG", rank: 5, descricao: "Hospital Governador Israel Pinheiro" },
  { id: "sus-sp", nome: "SUS-SP", rank: 6, descricao: "Processo seletivo SUS São Paulo" },
];

// As 5 últimas edições de cada prova (base da análise de incidência).
window.ANOS_PROVAS = [2022, 2023, 2024, 2025, 2026];

// Simulados Acesso Direto da plataforma MedCof.
window.SIMULADOS_MEDCOF = 9;

// Incidência por grande área (% das questões). PROVISÓRIO: distribuição igual (20% cada)
// até concluirmos a análise das 5 últimas provas. Quando os números reais entrarem aqui,
// as metas de questões e o guia estatístico se ajustam sozinhos.
window.INCIDENCIA = {
  status: "provisorio", // "provisorio" | "analisado"
  // Provas usadas para ajustar a meta de questões (as 3 principais).
  provasMeta: ["psu-mg", "enare", "scm-mg"],
  areas: {
    "psu-mg": { CM: 20, CIR: 20, GO: 20, PED: 20, PREV: 20 },
    "enare":  { CM: 20, CIR: 20, GO: 20, PED: 20, PREV: 20 },
    "scm-mg": { CM: 20, CIR: 20, GO: 20, PED: 20, PREV: 20 },
    "feluma": { CM: 20, CIR: 20, GO: 20, PED: 20, PREV: 20 },
    "ipsemg": { CM: 20, CIR: 20, GO: 20, PED: 20, PREV: 20 },
    "sus-sp": { CM: 20, CIR: 20, GO: 20, PED: 20, PREV: 20 },
  },
};

// Análise na íntegra de cada prova/ano — será preenchida na próxima etapa.
// Formato esperado por edição:
// "psu-mg": { 2026: { questoes: 100, areas: { CM: 22, ... }, temas: [{ tema: "Sepse", area: "CM", n: 4 }], obs: "" } }
window.ANALISE_PROVAS = {};
