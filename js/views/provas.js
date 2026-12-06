Views.provas = {
  titulo: "Análise de Provas",
  render() {
    const s = Store.state;
    const analisadas = (id) => ANALISE_PROVAS[id] || {};
    const cards = PROVAS.map((pr) => {
      const an = analisadas(pr.id);
      const anosP = anosDaProva(pr);
      const anos = anosP.map((ano) => {
        const ok = !!an[ano];
        const r = s.simResultados[`${pr.id}-${ano}`];
        const pc = r && r.total ? UI.pct(r.acertos, r.total) : null;
        return `<div class="year ${ok ? "ok" : ""}" title="${ok ? "analisada" : "análise pendente"}">${ano}${pc !== null ? ` · <span style="color:var(--or-700)">você: ${pc}%</span>` : ""}</div>`;
      }).join("");
      // Distribuição média por área nas edições analisadas
      const eds = Object.values(an).filter((e) => e.areas);
      let dist = "";
      if (eds.length) {
        const media = Plan.AREAS.map((a) => ({ a, v: eds.reduce((t, e) => t + (e.areas[a] || 0), 0) / eds.length }));
        const tot = media.reduce((t, x) => t + x.v, 0) || 1;
        dist = `<div class="stacked" style="margin-top:12px">${media.map((x) => `<i style="width:${(x.v / tot) * 100}%;background:var(--a-${x.a})" title="${Plan.AREA[x.a].nome}: ${Math.round((x.v / tot) * 100)}%"></i>`).join("")}</div>
          <div class="legend">${media.map((x) => `<span>${UI.area(x.a)} ${Math.round((x.v / tot) * 100)}%</span>`).join("")}</div>`;
      }
      const nAn = Object.keys(an).length;
      return `<div class="card">
        <div class="row" style="align-items:flex-start;gap:12px">
          <span class="rank ${pr.rank === 1 ? "r1" : ""}">${pr.rank}</span>
          <div style="flex:1"><h3 style="font-size:17px">${UI.esc(pr.nome)}</h3><div class="muted" style="font-size:13px">${UI.esc(pr.descricao)}</div></div>
          <span class="chip ${nAn === anosP.length ? "ok" : ""}">${nAn}/${anosP.length} analisadas</span>
        </div>
        <div class="day-sec" style="margin:14px 0 6px">${anosP.length === ANOS_PROVAS.length ? "Últimas 5 edições" : `Edições disponíveis (${anosP.length})`}</div>
        <div class="years">${anos}</div>
        ${dist || `<div class="muted" style="font-size:13px;margin-top:12px">A distribuição por área e os temas mais cobrados aparecem aqui depois da análise.</div>`}
      </div>`;
    }).join("");

    return `<div class="page-head">
      <div><h1>Análise de provas</h1><p>As últimas provas de cada concurso, analisadas na íntegra, para saber o que mais cai e o que cai pouco em cada uma. As provas seguem a sua ordem de preferência.</p></div>
    </div>
    <div class="note" style="margin-bottom:16px"><b>Próxima etapa:</b> vamos analisar questão por questão as ${PROVAS.reduce((t, p) => t + anosDaProva(p).length, 0)} provas dos ${PROVAS.length} concursos (as 5 últimas edições de cada um; o ENAMED só tem edições desde 2025). Os resultados alimentam automaticamente o <a href="#/guia">Guia estatístico</a> e as <a href="#/metas">Metas de questões</a>. A sua nota em cada prova feita como simulado já aparece abaixo.</div>
    <div class="grid g2">${cards}</div>
    <div class="card soft" style="margin-top:16px">
      <div class="card-title"><h3>O que vamos levantar em cada prova</h3></div>
      <div class="grid g3" style="gap:10px">
        ${["Número de questões por grande área", "Temas cobrados e frequência em 5 anos", "Temas que se repetem todo ano (fundamentais)", "Temas que nunca ou quase nunca caem (puláveis)", "Tipo de abordagem: diagnóstico, conduta, fisiopatologia", "Comparação entre as provas-alvo"].map((t) => `<div class="row" style="gap:8px;font-size:13.5px"><span style="color:var(--or-500)">●</span>${t}</div>`).join("")}
      </div>
    </div>`;
  },
  bind() {},
};
