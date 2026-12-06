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

    // Temas mais cobrados (quando houver análise de provas)
    const contagem = {};
    Object.entries(ANALISE_PROVAS).forEach(([pid, eds]) => Object.values(eds).forEach((e) => (e.temas || []).forEach((t) => {
      const k = t.tema + "|" + (t.area || "");
      contagem[k] = contagem[k] || { tema: t.tema, area: t.area, n: 0, provas: new Set() };
      contagem[k].n += t.n || 1; contagem[k].provas.add(pid);
    })));
    const ranking = Object.values(contagem).filter((x) => !f.area || x.area === f.area).sort((a, b) => b.n - a.n).slice(0, 30);

    const grupos = Plan.TAGS.map((t) => {
      const lista = aulas.filter((a) => a.tag === t);
      if (!lista.length) return "";
      return `<div class="topic-group"><h4>${UI.tag(t)} <span>${Plan.TAG[t].nivel}</span> <span class="muted" style="font-weight:500">· ${lista.length} temas · ${Plan.TAG[t].dica}</span></h4>
        <div class="topic-list">${lista.map((a) => `<span class="topic" style="--ac:var(--a-${a.area});cursor:pointer" data-open="${a.id}" title="${Plan.AREA[a.area].nome} · bloco ${a.bloco}">${UI.esc(a.titulo)}</span>`).join("")}</div></div>`;
    }).join("");

    return `<div class="page-head">
      <div><h1>Guia estatístico</h1><p>O que é fundamental e o que pode ser pulado se apertar. Hoje o guia usa a classificação de prioridade da MedCof; depois da análise das provas, entra a incidência real das suas provas-alvo.</p></div>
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

    ${ranking.length ? `<div class="card" style="margin-bottom:16px"><div class="card-title"><h3>Temas mais cobrados nas provas-alvo</h3><span class="muted">últimos 5 anos</span></div>
      ${ranking.map((r) => `<div class="hbar" style="grid-template-columns:minmax(0,260px) 1fr 40px"><span>${UI.esc(r.tema)} ${r.area ? UI.area(r.area) : ""}</span>${UI.bar(r.n, ranking[0].n)}<b class="num">${r.n}</b></div>`).join("")}</div>`
      : `<div class="note" style="margin-bottom:16px"><b>Em breve:</b> o ranking dos temas mais cobrados em PSU-MG, ENARE, ENAMED, Santa Casa MG, FELUMA, IPSEMG e SUS-SP, assim que a análise das provas entrar.</div>`}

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
