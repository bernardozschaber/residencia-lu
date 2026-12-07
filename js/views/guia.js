Views.guia = {
  titulo: "Guia Estatístico",
  filtro: { area: "", busca: "" },
  render() {
    const f = this.filtro;
    let aulas = AULAS;
    if (f.area) aulas = aulas.filter((a) => a.area === f.area);
    if (f.busca) { const b = f.busca.toLowerCase(); aulas = aulas.filter((a) => a.titulo.toLowerCase().includes(b)); }

    // Distribuição de prioridade por área
    const dist = Plan.AREAS.map((ar) => {
      const da = AULAS.filter((a) => a.area === ar);
      return { ar, n: da.length, c: Object.fromEntries(Plan.TAGS.map((t) => [t, da.filter((a) => a.tag === t).length])) };
    });

    // Temas mais cobrados (incidência geral ponderada, js/data/incidencia.js)
    const T = INCIDENCIA.totais;
    const ranking = Object.entries(INCIDENCIA_TEMAS)
      .filter(([id]) => Plan.AULA_POR_ID[id] && (!f.area || Plan.AULA_POR_ID[id].area === f.area))
      .sort((a, b) => b[1].pct - a[1].pct).slice(0, 30);
    const esps = Object.entries(INCIDENCIA_ESPECIALIDADES)
      .filter(([, v]) => v.questoes && (!f.area || v.area === f.area))
      .sort((a, b) => b[1].pct - a[1].pct).slice(0, f.area ? 40 : 20);
    const pctTema = (id) => (INCIDENCIA_TEMAS[id] ? INCIDENCIA_TEMAS[id].pct : 0);

    const grupos = Plan.TAGS.map((t) => {
      const lista = aulas.filter((a) => a.tag === t).sort((a, b) => pctTema(b.id) - pctTema(a.id));
      if (!lista.length) return "";
      return `<div class="topic-group"><h4>${UI.tag(t)} <span>${Plan.TAG[t].nivel}</span> <span class="muted" style="font-weight:500">· ${lista.length} temas · ${Plan.TAG[t].dica}</span></h4>
        <div class="topic-list">${lista.map((a) => `<span class="topic" style="--ac:var(--a-${a.area});cursor:pointer" data-open="${a.id}" title="${Plan.AREA[a.area].nome} · bloco ${a.bloco} · ${INCIDENCIA_TEMAS[a.id] ? `${INCIDENCIA_TEMAS[a.id].questoes} questões nas provas-alvo` : "não caiu nas provas-alvo"}">${UI.esc(a.titulo)}<span class="p">${UI.pctBr(pctTema(a.id))}%</span></span>`).join("")}</div></div>`;
    }).join("");

    return `<div class="page-head">
      <div><h1>Guia estatístico</h1><p>O que é fundamental e o que pode ser pulado se apertar. Dois rankings lado a lado: a prioridade da MedCof (Diamante, Verde…) e a incidência real nas suas provas-alvo, calculada em ${T.cadernos} provas e ${UI.fmt(T.questoesValidas)} questões. A % ao lado de cada tema é a fatia das questões sobre ele, com mais peso para as provas que você mais quer (${CATEGORIAS.filter((c) => T.edicoesPorProva[c.id]).map((c) => `${c.nome} ${PESOS_PROVAS[c.id]}`).join(", ")}; ENARE e ENAMED valem o mesmo dentro da categoria).</p></div>
    </div>

    <div class="grid g3" style="margin-bottom:16px">
      <div class="card span2"><div class="card-title"><h3>Prioridade dos temas por área</h3><span class="muted">nº de aulas</span></div>
        ${dist.map((d) => `<div class="hbar" style="grid-template-columns:200px 1fr 40px"><span>${UI.area(d.ar, true)}</span>
          <div class="stacked">${Plan.TAGS.map((t) => `<i style="width:${(d.c[t] / d.n) * 100}%;background:var(--t-${t})" title="${Plan.TAG[t].nome}: ${d.c[t]}"></i>`).join("")}</div><b class="num">${d.n}</b></div>`).join("")}
        <div class="legend">${Plan.TAGS.map((t) => `<span><i style="background:var(--t-${t})"></i>${Plan.TAG[t].nome} · ${Plan.TAG[t].nivel}</span>`).join("")}</div>
      </div>
      <div class="card soft"><div class="card-title"><h3>Como usar</h3></div>
        <div class="stack" style="gap:8px;font-size:13.5px">
          <div>${UI.tag("diamante")} <b>Não pode faltar.</b> Revisão e questões sempre.</div>
          <div>${UI.tag("verde")} <b>Prioridade alta.</b> Mantenha em dia.</div>
          <div>${UI.tag("amarela")} <b>Estude o essencial.</b> Sem se aprofundar demais.</div>
          <div>${UI.tag("vermelha")} <b>Pode pular</b> se estiver atrasada.</div>
          <div>${UI.tag("bonus")} <b>Opcional.</b> Só se sobrar tempo.</div>
        </div>
      </div>
    </div>

    <div class="grid g2" style="margin-bottom:16px">
      <div class="card"><div class="card-title"><h3>Temas que mais caem</h3><span class="muted">top 30${f.area ? " · " + Plan.AREA[f.area].curto : ""}</span></div>
        <table class="rank-table"><thead><tr><th></th><th>Tema</th><th>MedCof</th><th style="text-align:right">%</th><th style="text-align:right">Provas</th></tr></thead><tbody>
        ${ranking.map(([id, t], i) => { const a = Plan.AULA_POR_ID[id]; return `<tr data-open="${id}"><td class="n muted">${i + 1}</td><td>${UI.esc(a.titulo)} ${UI.area(a.area)}</td><td>${UI.tag(a.tag)}</td><td class="n"><b>${UI.pctBr(t.pct)}%</b></td><td class="n muted">${t.edicoes}/${T.cadernos}</td></tr>`; }).join("")}
        </tbody></table>
      </div>
      <div class="card"><div class="card-title"><h3>Pequenas áreas que mais caem</h3><span class="muted">especialidades</span></div>
        ${esps.map(([n, v]) => `<div class="hbar" style="grid-template-columns:minmax(0,230px) 1fr 52px"><span>${UI.esc(n)} ${UI.area(v.area)}</span>${UI.bar(v.pct, esps[0][1].pct)}<b class="num">${UI.pctBr(v.pct)}%</b></div>`).join("")}
        <div class="muted" style="font-size:12.5px;margin-top:8px">Grandes áreas: ${Plan.AREAS.map((a) => `${Plan.AREA[a].curto} ${UI.pctBr(INCIDENCIA.geral[a])}%`).join(" · ")}</div>
      </div>
    </div>

    <div class="card">
      <div class="row" style="margin-bottom:6px">
        <div class="seg" id="g-area"><button data-v="" class="${!f.area ? "on" : ""}">Todas</button>${Plan.AREAS.map((a) => `<button data-v="${a}" class="${f.area === a ? "on" : ""}">${Plan.AREA[a].curto}</button>`).join("")}</div>
        <span class="spacer"></span>
        <input class="input sm" id="g-busca" placeholder="Buscar tema…" value="${UI.esc(f.busca)}" style="width:220px">
      </div>
      ${grupos || `<div class="empty">Nenhum tema encontrado.</div>`}
    </div>`;
  },
  bind(root) {
    const f = this.filtro;
    root.querySelectorAll("[data-open]").forEach((el) => el.addEventListener("click", () => UI.abrirAula(el.dataset.open)));
    root.querySelectorAll("#g-area button").forEach((b) => b.addEventListener("click", () => { f.area = b.dataset.v; App.render(); }));
    const bu = root.querySelector("#g-busca");
    bu.addEventListener("input", () => { f.busca = bu.value; clearTimeout(this._t); this._t = setTimeout(() => { App.render(); const n = document.querySelector("#g-busca"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); });
  },
};
