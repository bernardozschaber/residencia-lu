Views.metas = {
  titulo: "Metas",
  render() {
    const s = Store.state, p = Plan.get(), hoje = p.hoje;
    const ws = D.weekStart(hoje);
    const qH = Plan.questoesNoPeriodo(hoje, hoje);
    const qS = Plan.questoesNoPeriodo(ws, D.add(ws, 6));
    const fim = D.add(s.dataProva, -1);
    const metaTotal = Object.values(p.metaDia).reduce((a, b) => a + b, 0);
    const feitasTot = s.questoes.reduce((t, q) => t + (Number(q.feitas) || 0), 0);
    const acertosTot = s.questoes.reduce((t, q) => t + (Number(q.acertos) || 0), 0);
    const ateHoje = Plan.questoesNoPeriodo(Plan.INICIO, hoje).meta;

    // Por área
    const porArea = Plan.AREAS.map((a) => {
      const meta = Object.values(p.info).filter((x) => x.aula.area === a).reduce((t, x) => t + x.meta, 0);
      const qs = s.questoes.filter((q) => q.area === a);
      const f = qs.reduce((t, q) => t + (Number(q.feitas) || 0), 0), ac = qs.reduce((t, q) => t + (Number(q.acertos) || 0), 0);
      return { a, meta, f, ac, fator: Plan.fatorArea(a) };
    });

    // Por semana
    const semanas = p.semanas.filter((w) => w.inicio < s.dataProva).map((w) => ({ w, ...Plan.questoesNoPeriodo(w.inicio, w.fim) }));

    const recentes = [...s.questoes].sort((a, b) => b.data.localeCompare(a.data)).slice(0, 12);
    const card = (rot, q, sub) => `<div class="card stat"><div class="label">${rot}</div><div class="value">${UI.fmt(q.feitas)}<small> / ${UI.fmt(q.meta)}</small></div><div style="margin:10px 0 6px">${UI.bar(q.feitas, q.meta)}</div><div class="sub">${sub}</div></div>`;

    return `<div class="page-head">
      <div><h1>Metas de questões</h1><p>Cada aula tem uma meta conforme a prioridade do tema, ajustada pelo peso da área nas provas principais (${INCIDENCIA.provasMeta.map((id) => UI.nomeProva(id)).join(" e ")}). A meta da semana é dividida igualmente de segunda a sexta. Depois do cronograma, a reta final tem ${s.metaRetaFinal} questões por dia útil.</p></div>
    </div>
    ${INCIDENCIA.status === "provisorio" ? `<div class="note" style="margin-bottom:16px"><b>Peso das áreas provisório:</b> por enquanto as 5 áreas valem o mesmo (20% cada). Quando terminarmos a análise das 5 últimas provas, os pesos reais entram aqui e as metas se ajustam sozinhas.</div>`
      : `<div class="note" style="margin-bottom:16px"><b>Peso real das áreas</b> nas provas principais (média das últimas edições): ${Plan.AREAS.map((a) => `${Plan.AREA[a].curto} ${UI.pctBr(Plan.fatorArea(a) * 20)}%`).join(" · ")}. Uma área com mais de 20% ganha meta maior; com menos de 20%, menor.</div>`}
    <div class="grid g4" style="margin-bottom:16px">
      ${card("Hoje", qH, qH.feitas ? `${UI.pct(qH.acertos, qH.feitas)}% de acerto` : "nenhuma questão registrada hoje")}
      ${card("Esta semana", qS, qS.feitas ? `${UI.pct(qS.acertos, qS.feitas)}% de acerto` : "&nbsp;")}
      <div class="card stat"><div class="label">Total até a prova</div><div class="value">${UI.fmt(feitasTot)}<small> / ${UI.fmt(metaTotal)}</small></div><div style="margin:10px 0 6px">${UI.bar(feitasTot, metaTotal)}</div><div class="sub">meta acumulada até hoje: ${UI.fmt(ateHoje)}</div></div>
      <div class="card accent stat"><div class="label">Acerto geral</div><div class="value">${feitasTot ? UI.pct(acertosTot, feitasTot) + "%" : "—"}</div><div class="sub">${UI.fmt(acertosTot)} acertos em ${UI.fmt(feitasTot)} questões</div></div>
    </div>

    <div class="grid g3">
      <div class="stack span2">
        <div class="card"><div class="card-title"><h3>Por grande área</h3><span class="muted">feitas / meta · % acerto</span></div>
          <div class="table-wrap"><table class="tbl"><thead><tr><th>Área</th><th>Peso</th><th>Meta</th><th style="width:35%">Progresso</th><th>Acerto</th></tr></thead><tbody>
          ${porArea.map((r) => `<tr><td>${UI.area(r.a, true)}</td><td class="num">${(r.fator * 20).toFixed(0)}%</td><td class="num">${UI.fmt(r.f)} / ${UI.fmt(r.meta)}</td><td>${UI.bar(r.f, r.meta, "thin")}</td><td class="num"><b>${r.f ? UI.pct(r.ac, r.f) + "%" : "—"}</b></td></tr>`).join("")}
          </tbody></table></div>
        </div>
        <div class="card"><div class="card-title"><h3>Semana a semana</h3></div>
          <div class="table-wrap" style="max-height:420px;overflow:auto"><table class="tbl"><thead><tr><th>Semana</th><th>Período</th><th>Fase</th><th>Meta</th><th>Feitas</th><th>Acerto</th></tr></thead><tbody>
          ${semanas.map(({ w, meta, feitas, acertos }) => `<tr class="clickable" data-w="${w.num}" style="${Plan.semanaDe(hoje) && Plan.semanaDe(hoje).num === w.num ? "background:var(--or-50)" : ""}">
            <td><b>${w.num}</b></td><td class="num">${D.intervalo(w.inicio, w.fim)}</td>
            <td>${w.pausa ? `<span class="chip">pausa</span>` : w.bloco ? `Bloco ${w.bloco}` : `<span class="chip or">reta final</span>`}</td>
            <td class="num">${UI.fmt(meta)}</td><td class="num">${feitas ? `<b style="color:${feitas >= meta ? "var(--ok)" : "inherit"}">${UI.fmt(feitas)}</b>` : `<span class="faint">—</span>`}</td>
            <td class="num">${feitas ? UI.pct(acertos, feitas) + "%" : ""}</td></tr>`).join("")}
          </tbody></table></div>
        </div>
      </div>

      <div class="stack">
        <div class="card"><div class="card-title"><h3>Registrar questões</h3></div>
          <div class="muted" style="font-size:12.5px;margin-bottom:10px">Para questões de uma aula, use os campos ao lado da aula em <a href="#/hoje">Hoje</a>. Aqui ficam as avulsas, como blocos de revisão e listas da reta final.</div>
          <form id="f-q" class="stack" style="gap:10px">
            <div class="row"><div class="field" style="flex:1"><label>Data</label><input type="date" class="input" name="data" value="${hoje}" required></div>
              <div class="field" style="flex:1"><label>Área</label><select class="input" name="area">${Plan.AREAS.map((a) => `<option value="${a}">${Plan.AREA[a].nome}</option>`).join("")}<option value="">Mista</option></select></div></div>
            <div class="row"><div class="field" style="flex:1"><label>Feitas</label><input type="number" min="1" class="input" name="feitas" required></div>
              <div class="field" style="flex:1"><label>Acertos</label><input type="number" min="0" class="input" name="acertos" required></div></div>
            <button class="btn primary" type="submit">Adicionar</button>
          </form>
        </div>
        <div class="card"><div class="card-title"><h3>Últimos registros</h3></div>
          <div class="items">${recentes.length ? recentes.map((q) => `<div class="item"><div class="body" style="cursor:default"><div class="t" style="font-size:13px">${q.aulaId ? UI.esc(Plan.AULA_POR_ID[q.aulaId].titulo) : "Questões avulsas"}</div>
            <div class="meta">${D.br(q.data)} ${q.area ? UI.area(q.area) : ""} · ${q.acertos}/${q.feitas} (${UI.pct(q.acertos, q.feitas)}%)</div></div>
            <button class="icon-btn" data-del="${q.id}" title="Apagar">✕</button></div>`).join("") : `<div class="empty">Nenhuma questão registrada ainda.</div>`}</div>
        </div>
        <div class="card soft"><div class="card-title"><h3>Meta por aula</h3><a class="btn ghost sm" href="#/ajustes">editar</a></div>
          ${Plan.TAGS.map((t) => `<div class="row" style="justify-content:space-between;margin:5px 0">${UI.tag(t)}<b class="num">${s.metaBase[t]} questões</b></div>`).join("")}
        </div>
      </div>
    </div>`;
  },
  bind(root) {
    root.querySelectorAll("[data-w]").forEach((tr) => tr.addEventListener("click", () => (location.hash = `#/cronograma?w=${tr.dataset.w}`)));
    root.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", () => Store.update((s) => (s.questoes = s.questoes.filter((q) => q.id !== b.dataset.del)))));
    root.querySelector("#f-q").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const feitas = Number(fd.get("feitas")), acertos = Math.min(feitas, Number(fd.get("acertos")));
      Store.update((s) => s.questoes.push({ id: Store.uid(), data: fd.get("data"), aulaId: null, area: fd.get("area") || null, feitas, acertos }));
      UI.toast("Questões registradas ✓");
    });
  },
};
