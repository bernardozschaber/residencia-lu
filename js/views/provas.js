Views.provas = {
  titulo: "Análise de Provas",
  aberta: null, // prova com a lista completa de temas aberta
  render() {
    const s = Store.state;
    const T = INCIDENCIA.totais;
    const cards = CATEGORIAS.map((cat) => {
      const membros = cat.provas.map((id) => PROVAS.find((p) => p.id === id));
      const pr = { id: cat.id, nome: cat.nome, rank: Math.min(...membros.map((p) => p.rank)), descricao: membros.map((p) => p.descricao).join(" · ") };
      const eds = cat.provas.flatMap((pid) => Object.keys(ANALISE_PROVAS[pid] || {}).sort().map((ch) => ({ pid, ch, e: ANALISE_PROVAS[pid][ch] })));
      const chaves = eds;
      const anos = eds.map(({ pid, ch, e }) => {
        const r = s.simResultados[`${pid}-${ch}`];
        const pc = r && r.total ? UI.pct(r.acertos, r.total) : null;
        return `<div class="year ok" title="${e.questoes} questões, ${e.anuladas} anuladas${e.mesmaProvaQue ? " · mesmo caderno do ENAMED 2025" : ""}">${cat.provas.length > 1 ? UI.esc(UI.nomeProva(pid)) + " " : ""}${UI.esc(e.rotulo)}${pc !== null ? ` · <span style="color:var(--or-700)">você: ${pc}%</span>` : ""}</div>`;
      }).join("");

      if (!chaves.length) {
        return `<div class="card">
          <div class="row" style="align-items:flex-start;gap:12px">
            <span class="rank ${pr.rank === 1 ? "r1" : ""}">${pr.rank}</span>
            <div style="flex:1"><h3 style="font-size:17px">${UI.esc(pr.nome)}</h3><div class="muted" style="font-size:13px">${UI.esc(pr.descricao)}</div></div>
            <span class="chip bad">sem provas</span>
          </div>
          <div class="muted" style="font-size:13px;margin-top:12px">As provas ainda não foram encontradas. Quando entrarem, a análise é refeita automaticamente.</div>
        </div>`;
      }

      const areas = INCIDENCIA.areas[pr.id];
      const dist = `<div class="stacked" style="margin-top:12px">${Plan.AREAS.map((a) => `<i style="width:${areas[a]}%;background:var(--a-${a})" title="${Plan.AREA[a].nome}: ${UI.pctBr(areas[a])}%"></i>`).join("")}</div>
        <div class="legend">${Plan.AREAS.map((a) => `<span>${UI.area(a)} ${UI.pctBr(areas[a])}%</span>`).join("")}</div>`;

      // Temas mais cobrados nesta prova
      const temas = Object.entries(INCIDENCIA_TEMAS).filter(([, t]) => t.porProva[pr.id])
        .sort((a, b) => b[1].porProva[pr.id] - a[1].porProva[pr.id] || b[1].pct - a[1].pct);
      const nEd = T.edicoesPorProva[pr.id];
      const aberta = this.aberta === pr.id;
      const linhas = (aberta ? temas : temas.slice(0, 10)).map(([id, t], i) => {
        const a = Plan.AULA_POR_ID[id];
        return `<tr data-open="${id}"><td class="n muted">${i + 1}</td><td>${a ? UI.esc(a.titulo) : id} ${UI.area(id.split("-")[0].toUpperCase())}</td><td>${a ? UI.tag(a.tag) : ""}</td><td class="n"><b>${UI.pctBr(t.porProva[pr.id])}%</b></td><td class="n muted">${t.recorrencia[pr.id]}/${nEd}</td></tr>`;
      }).join("");

      return `<div class="card">
        <div class="row" style="align-items:flex-start;gap:12px">
          <span class="rank ${pr.rank === 1 ? "r1" : ""}">${pr.rank}</span>
          <div style="flex:1"><h3 style="font-size:17px">${UI.esc(pr.nome)}</h3><div class="muted" style="font-size:13px">${UI.esc(pr.descricao)}</div></div>
          <span class="chip ok">${chaves.length} edições</span>
        </div>
        <div class="day-sec" style="margin:14px 0 6px">Edições analisadas</div>
        <div class="years">${anos}</div>
        ${dist}
        <div class="day-sec" style="margin:16px 0 4px">Temas que mais caem</div>
        <table class="rank-table"><thead><tr><th></th><th>Tema</th><th>MedCof</th><th style="text-align:right">% da prova</th><th style="text-align:right">Edições</th></tr></thead><tbody>${linhas}</tbody></table>
        ${temas.length > 10 ? `<button class="btn sm" data-toggle="${pr.id}" style="margin-top:8px">${aberta ? "Mostrar só os 10 primeiros" : `Ver todos os ${temas.length} temas`}</button>` : ""}
      </div>`;
    }).join("");

    return `<div class="page-head">
      <div><h1>Análise de provas</h1><p>As últimas provas de cada concurso, analisadas questão por questão: ${T.cadernos} provas, ${UI.fmt(T.questoesValidas)} questões válidas (${T.anuladas} anuladas ficaram de fora). Cada questão foi ligada à aula do cronograma que ela cobra. Clique num tema para ver como ele caiu.</p></div>
    </div>
    <div class="note" style="margin-bottom:16px"><b>Como ler:</b> "% da prova" é a fatia média das questões da prova sobre o tema; "Edições" é em quantas das edições analisadas ele caiu. As provas seguem a sua ordem de preferência. ENARE e ENAMED formam uma categoria só, com o mesmo peso para as duas provas; o ENARE 2025/2026 usou o mesmo caderno do ENAMED 2025.</div>
    <div class="grid g2">${cards}</div>`;
  },
  bind(root) {
    root.querySelectorAll("[data-open]").forEach((el) => el.addEventListener("click", () => UI.abrirAula(el.dataset.open)));
    root.querySelectorAll("[data-toggle]").forEach((b) => b.addEventListener("click", () => { this.aberta = this.aberta === b.dataset.toggle ? null : b.dataset.toggle; App.render(); }));
  },
};
