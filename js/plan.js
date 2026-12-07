// Motor de planejamento: transforma as aulas + o estado da Lu em um calendário dia a dia.
window.Plan = (() => {
  const INICIO = "2027-01-04"; // segunda-feira, Bloco 1
  const TOTAL_BLOCOS = 26;
  const REV_DIAS = [7, 14, 28];
  const DIAS_ESTUDO = 5; // aulas de segunda a sexta; sábado = simulado; domingo = folga/atrasos

  const AREAS = ["CM", "CIR", "GO", "PED", "PREV"];
  const AREA = {
    CM: { nome: "Clínica Médica", curto: "Clínica" },
    CIR: { nome: "Cirurgia", curto: "Cirurgia" },
    GO: { nome: "Ginecologia e Obstetrícia", curto: "GO" },
    PED: { nome: "Pediatria", curto: "Pediatria" },
    PREV: { nome: "Preventiva", curto: "Preventiva" },
  };
  const TAGS = ["diamante", "verde", "amarela", "vermelha", "bonus"];
  const TAG = {
    diamante: { nome: "Diamante", nivel: "Fundamental", dica: "Cai muito. Não pode faltar." },
    verde: { nome: "Verde", nivel: "Importante", dica: "Cai com frequência. Prioridade alta." },
    amarela: { nome: "Amarela", nivel: "Moderado", dica: "Cai às vezes. Estude, mas sem se aprofundar demais." },
    vermelha: { nome: "Vermelha", nivel: "Baixa prioridade", dica: "Cai pouco. Pode ser pulada se estiver atrasada." },
    bonus: { nome: "Bônus", nivel: "Opcional", dica: "Extra. Só se sobrar tempo." },
  };

  const AULA_POR_ID = Object.fromEntries(window.AULAS.map((a) => [a.id, a]));

  // ---------- Simulados ----------
  const chaveProva = (provaId, ano) => `${provaId}-${ano}`;
  function rotuloProva(chave) {
    if (chave.startsWith("medcof-")) return `Simulado Acesso Direto ${chave.split("-")[1]}`;
    const ano = chave.slice(-4), id = chave.slice(0, -5);
    const p = PROVAS.find((x) => x.id === id);
    return `${p ? p.nome : id} ${ano}`;
  }
  const tipoProva = (chave) => (chave.startsWith("medcof-") ? "medcof" : "antiga");
  const provaDaChave = (chave) => (chave.startsWith("medcof-") ? null : chave.slice(0, -5));

  function sabadosSimulado(dataProva) {
    const out = [];
    const fimAdaptacao = D.add(INICIO, 28); // primeiro mês: 1 sábado sim, 1 não
    const ultimo = D.add(dataProva, -7);    // não fazer simulado na véspera da prova
    let alterna = true;
    for (let d = D.add(INICIO, 5); d <= ultimo; d = D.add(d, 7)) {
      if (d < fimAdaptacao) { if (alterna) out.push({ data: d, adaptacao: true }); alterna = !alterna; }
      else out.push({ data: d, adaptacao: false });
    }
    return out;
  }

  // Ordem automática: MedCof 1–9 espalhados; provas antigas escolhidas por preferência
  // (rank) e feitas da mais antiga para a mais recente, terminando na prova mais desejada.
  function ordemAutomatica(nSlots) {
    const nMed = Math.min(SIMULADOS_MEDCOF, nSlots);
    const slots = new Array(nSlots).fill(null);
    for (let i = 0; i < nMed; i++) slots[Math.round((i * nSlots) / SIMULADOS_MEDCOF)] = `medcof-${i + 1}`;
    const candidatas = [];
    [...PROVAS].sort((a, b) => a.rank - b.rank).forEach((p) =>
      [...anosDaProva(p)].sort((a, b) => b - a).forEach((ano) => candidatas.push({ p, ano })));
    const livres = slots.filter((x) => !x).length;
    const escolhidas = candidatas.slice(0, livres)
      .sort((a, b) => a.ano - b.ano || b.p.rank - a.p.rank)
      .map((c) => chaveProva(c.p.id, c.ano));
    let j = 0;
    return slots.map((s) => s || escolhidas[j++] || null);
  }

  function todasAsProvas() {
    const out = [];
    for (let i = 1; i <= SIMULADOS_MEDCOF; i++) out.push(`medcof-${i}`);
    [...PROVAS].sort((a, b) => a.rank - b.rank).forEach((p) =>
      [...anosDaProva(p)].sort((a, b) => b - a).forEach((ano) => out.push(chaveProva(p.id, ano))));
    return out;
  }

  // ---------- Metas ----------
  function fatorArea(area) {
    if (INCIDENCIA.meta) return (INCIDENCIA.meta[area] || 20) / 20; // peso real das categorias principais
    const provas = INCIDENCIA.provasMeta.filter((id) => INCIDENCIA.areas[id]);
    if (!provas.length) return 1;
    const media = provas.reduce((s, id) => s + (INCIDENCIA.areas[id][area] || 0), 0) / provas.length;
    return media / 20; // 20% = peso neutro (5 áreas)
  }
  const metaAula = (s, a) => Math.round((s.metaBase[a.tag] || 0) * fatorArea(a.area));

  // ---------- Montagem ----------
  function build(s) {
    const hoje = D.today();
    const aulas = AULAS.filter((a) => s.incluirBonus || a.tag !== "bonus");
    const porBloco = {};
    aulas.forEach((a) => (porBloco[a.bloco] = porBloco[a.bloco] || []).push(a));

    // Semanas: do início até a semana da prova (ou até caber o cronograma inteiro).
    const semanaProva = D.weekStart(s.dataProva);
    const pausas = new Set(s.pausas);
    const semanas = [];
    let bloco = 1;
    for (let w = 0; w < 120; w++) {
      const inicio = D.add(INICIO, 7 * w);
      if (inicio > semanaProva && bloco > TOTAL_BLOCOS) break;
      const sem = { idx: w, num: w + 1, inicio, fim: D.add(inicio, 6), pausa: pausas.has(inicio), bloco: null, aulas: [] };
      if (!sem.pausa && bloco <= TOTAL_BLOCOS) sem.bloco = bloco++;
      semanas.push(sem);
    }
    const fimCronograma = semanas.filter((w) => w.bloco === TOTAL_BLOCOS)[0];

    // Distribuição: intercala as áreas (CM, CIR, GO, PED, PREV, CM, ...) e reparte de seg a sex.
    const info = {};
    const dias = {}; // data -> { aulas: [ids planejadas], revs: [{aulaId,n}], sim }
    const dia = (d) => (dias[d] = dias[d] || { aulas: [], revs: [], sim: null });
    semanas.forEach((w) => {
      if (!w.bloco) return;
      const filas = AREAS.map((ar) => (porBloco[w.bloco] || []).filter((a) => a.area === ar));
      const seq = [];
      while (filas.some((f) => f.length)) filas.forEach((f) => f.length && seq.push(f.shift()));
      seq.forEach((a, i) => {
        const planejada = D.add(w.inicio, Math.floor((i * DIAS_ESTUDO) / seq.length));
        const feita = (s.aulas[a.id] || {}).feita || null;
        const base = feita || planejada;
        const revs = REV_DIAS.map((dd, k) => {
          const n = k + 1;
          return { n, dias: dd, data: D.add(base, dd), feita: s.revisoes[`${a.id}:${n}`] || null, projetada: !feita };
        });
        info[a.id] = { aula: a, semana: w.num, planejada, feita, revs, meta: metaAula(s, a) };
        w.aulas.push(a.id);
        dia(planejada).aulas.push(a.id);
        revs.forEach((r) => dia(r.data).revs.push({ aulaId: a.id, n: r.n }));
      });
    });

    // Simulados
    const sabados = sabadosSimulado(s.dataProva);
    const auto = ordemAutomatica(sabados.length);
    const ordem = (s.simOrdem && s.simOrdem.length === sabados.length) ? s.simOrdem : auto;
    const simulados = sabados.map((sb, i) => {
      const chave = ordem[i];
      const sim = { i, data: sb.data, adaptacao: sb.adaptacao, chave, rotulo: chave ? rotuloProva(chave) : "Livre", tipo: chave ? tipoProva(chave) : "livre", resultado: chave ? s.simResultados[chave] || null : null };
      dia(sb.data).sim = sim;
      return sim;
    });
    const usadas = new Set(ordem.filter(Boolean));
    const reserva = todasAsProvas().filter((k) => !usadas.has(k));

    // Metas de questões
    // Meta da semana = soma das metas das aulas do bloco, dividida igualmente de seg a sex.
    const metaDia = {};
    semanas.forEach((w) => {
      if (!w.bloco) return;
      w.meta = w.aulas.reduce((t, id) => t + info[id].meta, 0);
      const base = Math.floor(w.meta / DIAS_ESTUDO), resto = w.meta % DIAS_ESTUDO;
      for (let k = 0; k < DIAS_ESTUDO; k++) metaDia[D.add(w.inicio, k)] = base + (k < resto ? 1 : 0);
    });
    const inicioRetaFinal = fimCronograma ? D.add(fimCronograma.inicio, 7) : null;
    if (inicioRetaFinal) {
      for (let d = inicioRetaFinal; d < s.dataProva; d = D.add(d, 1)) {
        const wd = D.dow(d);
        if (wd >= 1 && wd <= 5) metaDia[d] = (metaDia[d] || 0) + s.metaRetaFinal;
      }
    }
    const feitasDia = {};
    s.questoes.forEach((q) => {
      const f = (feitasDia[q.data] = feitasDia[q.data] || { feitas: 0, acertos: 0 });
      f.feitas += Number(q.feitas) || 0; f.acertos += Number(q.acertos) || 0;
    });

    // Progresso / ritmo
    const todas = Object.values(info);
    const ateHoje = todas.filter((x) => x.planejada <= hoje);
    const feitas = todas.filter((x) => x.feita);
    const atrasadas = todas.filter((x) => !x.feita && x.planejada < hoje).sort((a, b) => a.planejada.localeCompare(b.planejada));
    const revsAtrasadas = [];
    feitas.forEach((x) => x.revs.forEach((r) => { if (!r.feita && r.data < hoje) revsAtrasadas.push({ aulaId: x.aula.id, ...r }); }));
    revsAtrasadas.sort((a, b) => a.data.localeCompare(b.data));

    return {
      hoje, semanas, info, dias, simulados, reserva, metaDia, feitasDia, inicioRetaFinal,
      fimCronograma: fimCronograma ? fimCronograma.fim : null,
      total: todas.length, planejadasAteHoje: ateHoje.length, feitas: feitas.length,
      atrasadas, revsAtrasadas,
    };
  }

  let cache = null, chave = null;
  function get() {
    const k = Store.version + "|" + D.today();
    if (k !== chave) { cache = build(Store.state); chave = k; }
    return cache;
  }

  const semanaDe = (data) => get().semanas.find((w) => w.inicio <= data && data <= w.fim) || null;

  // Soma meta e feitas num intervalo [a, b]
  function questoesNoPeriodo(a, b) {
    const p = get();
    let meta = 0, feitas = 0, acertos = 0;
    for (let d = a; d <= b; d = D.add(d, 1)) {
      meta += p.metaDia[d] || 0;
      const f = p.feitasDia[d]; if (f) { feitas += f.feitas; acertos += f.acertos; }
    }
    return { meta, feitas, acertos };
  }

  return {
    INICIO, TOTAL_BLOCOS, REV_DIAS, AREAS, AREA, TAGS, TAG, AULA_POR_ID,
    get, semanaDe, questoesNoPeriodo, rotuloProva, tipoProva, provaDaChave, ordemAutomatica, todasAsProvas, fatorArea, metaAula,
  };
})();
