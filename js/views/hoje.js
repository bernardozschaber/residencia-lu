window.Views = window.Views || {};
Views.hoje = {
  titulo: "Hoje",
  render() {
    const s = Store.state, p = Plan.get(), hoje = p.hoje;
    const h = new Date().getHours();
    const saud = h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
    const faltamProva = D.diff(hoje, s.dataProva);
    const dia = p.dias[hoje] || { aulas: [], revs: [], sim: null };
    const revsHoje = dia.revs.map((r) => ({ aulaId: r.aulaId, ...p.info[r.aulaId].revs[r.n - 1] })).filter((r) => !r.projetada);
    const qHoje = Plan.questoesNoPeriodo(hoje, hoje);
    const ws = D.weekStart(hoje), sem = Plan.semanaDe(hoje);
    const qSem = Plan.questoesNoPeriodo(ws, D.add(ws, 6));
    const atrasoN = p.atrasadas.length;
    const proxSim = p.simulados.find((x) => x.data >= hoje);
    const antesDoInicio = hoje < Plan.INICIO;

    const strip = [0, 1, 2, 3, 4, 5, 6].map((k) => {
      const d = D.add(ws, k), dd = p.dias[d] || { aulas: [] };
      const tot = dd.aulas.length, ok = dd.aulas.filter((id) => p.info[id].feita).length;
      const sub = dd.sim ? "simulado" : tot ? `${ok}/${tot}` : "—";
      return `<a href="#/cronograma?d=${d}" class="${d === hoje ? "today" : ""} ${tot && ok === tot ? "full" : ""}"><div class="d">${D.diaSemana(d)}</div><div class="n">${D.p(d).getUTCDate()}</div><div class="f">${sub}</div></a>`;
    }).join("");

    const ritmo = antesDoInicio
      ? `<div class="value">—</div><div class="sub">começa em ${D.br(Plan.INICIO)}</div>`
      : atrasoN === 0
        ? `<div class="value">Em dia</div><div class="sub">${p.feitas >= p.planejadasAteHoje ? "tudo certo até hoje ✓" : ""}</div>`
        : `<div class="value">${atrasoN} <small>${atrasoN === 1 ? "aula" : "aulas"}</small></div><div class="sub">atrasadas · ~${Math.ceil(atrasoN / 15)} sem. de folga usada</div>`;

    const folgaSemanas = p.fimCronograma ? Math.floor(D.diff(p.fimCronograma, s.dataProva) / 7) : 0;

    return `
    <div class="hello">
      <div><div class="muted" style="font-weight:600">${D.longo(hoje).replace(/^./, (c) => c.toUpperCase())}</div><h1>${saud}, <span>${UI.esc(s.nome)}</span></h1></div>
      <div class="row">
        <div class="card soft" style="padding:10px 16px"><div class="stat"><div class="label">Faltam para a prova</div><div class="value" style="font-size:22px">${UI.fmt(faltamProva)} <small>dias</small></div></div></div>
        <div class="card soft" style="padding:10px 16px"><div class="stat"><div class="label">Folga no plano</div><div class="value" style="font-size:22px">${folgaSemanas} <small>semanas</small></div></div></div>
      </div>
    </div>

    ${antesDoInicio ? `<div class="card accent" style="margin-bottom:16px"><div class="row"><div><div style="font-size:18px;font-weight:800">O cronograma começa ${D.longo(Plan.INICIO)} 🧡</div><div class="muted">Faltam ${D.diff(hoje, Plan.INICIO)} dias. Dá uma olhada na primeira semana e nos simulados planejados.</div></div><span class="spacer"></span><a class="btn" href="#/cronograma?w=1" style="color:var(--or-700)">Ver semana 1 →</a></div></div>` : ""}

    <div class="grid g4" style="margin-bottom:16px">
      <div class="card stat"><div class="label">Aulas concluídas</div><div class="value">${p.feitas}<small> / ${p.total}</small></div><div style="margin-top:10px">${UI.bar(p.feitas, p.total)}</div></div>
      <div class="card stat"><div class="label">Ritmo</div>${ritmo}</div>
      <div class="card stat"><div class="label">Questões hoje</div><div class="value">${qHoje.feitas}<small> / ${qHoje.meta}</small></div><div style="margin-top:10px">${UI.bar(qHoje.feitas, qHoje.meta)}</div></div>
      <div class="card stat"><div class="label">Questões na semana</div><div class="value">${qSem.feitas}<small> / ${qSem.meta}</small></div><div class="sub">${qSem.feitas ? `${UI.pct(qSem.acertos, qSem.feitas)}% de acerto` : sem && sem.bloco ? `semana ${sem.num} · bloco ${sem.bloco}` : sem ? `semana ${sem.num}` : ""}</div></div>
    </div>

    <div class="card" style="margin-bottom:16px">
      <div class="card-title"><h3>Esta semana</h3><a class="btn ghost sm" href="#/cronograma?d=${hoje}">Abrir cronograma →</a></div>
      <div class="week-strip">${strip}</div>
    </div>

    <div class="grid g2">
      <div class="card">
        <div class="card-title"><h3>Aulas de hoje</h3><span class="muted">${UI.plural(dia.aulas.length, "aula")}</span></div>
        <div class="items" id="aulas-hoje">
          ${dia.aulas.length ? dia.aulas.map((id) => UI.itemAula(id)).join("") : `<div class="empty">${D.dow(hoje) === 0 ? "Domingo é folga 🌿 — ou dia de colocar atrasos em dia." : D.dow(hoje) === 6 ? "Sábado é dia de simulado." : "Nenhuma aula planejada para hoje."}</div>`}
        </div>
        ${atrasoN ? `<div class="day-sec" style="margin:14px 0 4px">Atrasadas · ${atrasoN}</div><div class="items">${p.atrasadas.slice(0, 8).map((x) => UI.itemAula(x.aula.id, { atraso: true })).join("")}</div>${atrasoN > 8 ? `<div class="muted" style="font-size:12.5px;margin-top:8px">+ ${atrasoN - 8} no cronograma</div>` : ""}` : ""}
        <div class="muted" style="font-size:12px;margin-top:10px">Os campos à direita são <b>questões feitas / acertos</b> (o número cinza é a meta da aula).</div>
      </div>

      <div class="stack">
        ${dia.sim ? `<div class="card accent"><div class="stat"><div class="label">Simulado de hoje</div><div class="value" style="font-size:22px">${UI.esc(dia.sim.rotulo)}</div><div class="sub">${dia.sim.resultado ? `Feito · ${UI.pct(dia.sim.resultado.acertos, dia.sim.resultado.total)}%` : "Registre a nota em Simulados depois de corrigir."}</div></div><a class="btn" style="margin-top:12px;color:var(--or-700)" href="#/simulados">Lançar resultado →</a></div>` : ""}
        <div class="card">
          <div class="card-title"><h3>Revisões de hoje</h3><span class="muted">flashcards MedCof · 7-14-28</span></div>
          <div class="items">
            ${revsHoje.length ? revsHoje.map((r) => UI.itemRevisao(r)).join("") : `<div class="empty">Nenhuma revisão para hoje.</div>`}
          </div>
          ${p.revsAtrasadas.length ? `<div class="day-sec" style="margin:14px 0 4px">Revisões atrasadas · ${p.revsAtrasadas.length}</div><div class="items">${p.revsAtrasadas.slice(0, 8).map((r) => UI.itemRevisao(r)).join("")}</div>` : ""}
        </div>
        ${!dia.sim && proxSim ? `<div class="card"><div class="card-title"><h3>Próximo simulado</h3><span class="chip or">${D.diaSemana(proxSim.data)} ${D.br(proxSim.data)}</span></div><div style="font-weight:700">${UI.esc(proxSim.rotulo)}</div><div class="muted" style="font-size:13px">${proxSim.tipo === "medcof" ? "Plataforma MedCof" : "Prova antiga na íntegra"}</div></div>` : ""}
      </div>
    </div>`;
  },
  bind(root) { UI.bindItens(root); },
};
