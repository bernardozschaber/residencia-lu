// Estado da Lu, salvo no navegador (localStorage). Backup via Ajustes → Exportar.
window.Store = (() => {
  const KEY = "residencia-lu:v1";

  const defaults = () => ({
    nome: "Lu",
    dataProva: "2027-09-05",       // início das provas (ajustável)
    incluirBonus: true,             // aulas Bônus entram no cronograma?
    pausas: [],                     // segundas-feiras de semanas sem estudo (empurram o cronograma)
    aulas: {},                      // { [aulaId]: { feita: "AAAA-MM-DD" } }
    revisoes: {},                   // { "aulaId:1|2|3": "AAAA-MM-DD" (feita em) }
    questoes: [],                   // [{ id, data, aulaId|null, area, feitas, acertos }]
    simOrdem: null,                 // ordem personalizada dos simulados (null = automática)
    simResultados: {},              // { [chaveProva]: { data, acertos, total, obs } }
    erros: [],                      // caderno de erros
    metaBase: { diamante: 40, verde: 25, amarela: 15, vermelha: 10, bonus: 5 }, // questões por aula
    metaRetaFinal: 80,              // questões/dia útil depois do fim do cronograma
  });

  // Aulas que mudaram de id: o progresso salvo acompanha a aula.
  const RENOMEADAS = { "cm-18-3": "go-18-2" }; // Câncer de Colo de Útero passou para GO
  const migrar = (st) => {
    for (const [de, para] of Object.entries(RENOMEADAS)) {
      if (st.aulas[de]) { st.aulas[para] = st.aulas[de]; delete st.aulas[de]; }
      for (const k of Object.keys(st.revisoes)) if (k.startsWith(de + ":")) { st.revisoes[para + k.slice(de.length)] = st.revisoes[k]; delete st.revisoes[k]; }
      st.questoes.forEach((q) => { if (q.aulaId === de) { q.aulaId = para; q.area = "GO"; } });
      st.erros.forEach((x) => { if (x.aulaId === de) { x.aulaId = para; x.area = "GO"; } });
    }
    return st;
  };

  let state = defaults();
  let version = 0;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = migrar(Object.assign(defaults(), JSON.parse(raw)));
  } catch (e) { console.warn("Não foi possível ler os dados salvos", e); }

  const listeners = [];
  const save = (silencioso) => {
    version++;
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.warn(e); }
    if (!silencioso) listeners.forEach((fn) => fn());
  };

  return {
    get state() { return state; },
    get version() { return version; },
    update(fn, opts = {}) { fn(state); save(opts.silencioso); },
    onChange(fn) { listeners.push(fn); },
    uid: () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    exportar() { return JSON.stringify({ app: "residencia-lu", versao: 1, exportadoEm: new Date().toISOString(), dados: state }, null, 2); },
    importar(texto) {
      const obj = JSON.parse(texto);
      const dados = obj && obj.dados ? obj.dados : obj;
      if (!dados || typeof dados !== "object" || !("aulas" in dados)) throw new Error("Arquivo de backup inválido");
      state = migrar(Object.assign(defaults(), dados));
      save();
    },
    resetar() { state = defaults(); save(); },
  };
})();
