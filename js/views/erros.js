Views.erros = {
  titulo: "Caderno de Erros",
  filtro: { tipo: "", area: "", busca: "" },
  editando: null,
  TIPOS: {
    FA: { nome: "Falta de atenção", dica: "Sabia, mas leu errado ou se distraiu" },
    FI: { nome: "Falta de interpretação", dica: "Não entendeu o que a questão pedia" },
    FC: { nome: "Falta de conteúdo", dica: "Não sabia o assunto" },
  },
  render(params) {
    const s = Store.state, f = this.filtro, T = this.TIPOS;
    const ed = this.editando ? s.erros.find((e) => e.id === this.editando) : null;
    const pre = !ed && params.aula ? Plan.AULA_POR_ID[params.aula] : null;
    const v = ed || { data: D.today(), area: pre ? pre.area : "CM", tema: pre ? pre.titulo : "", questao: "", origem: "questoes", tipo: "", assunto: "", obs: "" };

    let lista = [...s.erros].sort((a, b) => b.data.localeCompare(a.data) || b.criado - a.criado);
    if (f.tipo) lista = lista.filter((e) => e.tipo === f.tipo);
    if (f.area) lista = lista.filter((e) => e.area === f.area);
    if (f.busca) { const b = f.busca.toLowerCase(); lista = lista.filter((e) => [e.tema, e.questao, e.assunto, e.obs].join(" ").toLowerCase().includes(b)); }

    const tot = s.erros.length;
    const cont = Object.fromEntries(Object.keys(T).map((k) => [k, s.erros.filter((e) => e.tipo === k).length]));
    const topTemas = Object.entries(s.erros.reduce((m, e) => ((m[e.tema] = (m[e.tema] || 0) + 1), m), {})).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const topAssuntos = Object.entries(s.erros.filter((e) => e.tipo === "FC" && e.assunto).reduce((m, e) => ((m[e.assunto] = (m[e.assunto] || 0) + 1), m), {})).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const ORIGENS = { questoes: "Banco de questões", simulado: "Simulado", prova: "Prova antiga", outro: "Outro" };

    return `<div class="page-head">
      <div><h1>Caderno de erros</h1><p>Registre cada erro com o tipo, o tema e o que aconteceu. Com o tempo, o padrão aparece: onde você erra por desatenção, por interpretação ou por falta de conteúdo.</p></div>
    </div>
    <div class="grid g4" style="margin-bottom:16px">
      <div class="card stat"><div class="label">Erros registrados</div><div class="value">${tot}</div></div>
      ${Object.keys(T).map((k) => `<div class="card stat"><div class="label"><span class="tipo tipo-${k}">${k.split("").join(".")}.</span> ${T[k].nome}</div><div class="value">${cont[k]}<small> · ${UI.pct(cont[k], tot)}%</small></div>${UI.bar(cont[k], tot, "thin")}</div>`).join("")}
    </div>

    <div class="grid g3">
      <div class="stack">
        <div class="card" id="form-card">
          <div class="card-title"><h3>${ed ? "Editar erro" : "Novo erro"}</h3>${ed ? `<button class="btn ghost sm" id="cancelar">cancelar</button>` : ""}</div>
          <form id="f-erro" class="stack" style="gap:12px">
            <div class="row"><div class="field" style="flex:1"><label>Data</label><input type="date" class="input" name="data" value="${v.data}" required></div>
              <div class="field" style="flex:1"><label>Origem</label><select class="input" name="origem">${Object.entries(ORIGENS).map(([k, t]) => `<option value="${k}" ${v.origem === k ? "selected" : ""}>${t}</option>`).join("")}</select></div></div>
            <div class="field"><label>Área</label><select class="input" name="area" id="e-area">${Plan.AREAS.map((a) => `<option value="${a}" ${v.area === a ? "selected" : ""}>${Plan.AREA[a].nome}</option>`).join("")}</select></div>
            <div class="field"><label>Tema</label><input class="input" name="tema" list="temas" value="${UI.esc(v.tema)}" placeholder="Ex.: Sepse, Choque e Drogas Vasoativas" required>
              <datalist id="temas">${AULAS.filter((a) => a.area === v.area).map((a) => `<option value="${UI.esc(a.titulo)}">`).join("")}</datalist></div>
            <div class="field"><label>Questão</label><input class="input" name="questao" value="${UI.esc(v.questao)}" placeholder="Ex.: PSU-MG 2024 · Q37"></div>
            <div class="field"><label>Tipo de erro</label>
              <div class="tipo-pick">${Object.keys(T).map((k) => `<input type="radio" name="tipo" id="t-${k}" value="${k}" ${v.tipo === k ? "checked" : ""} required><label for="t-${k}"><b>${k.split("").join(".")}.</b><span>${T[k].nome}</span></label>`).join("")}</div></div>
            <div class="field" id="assunto-f" style="display:${v.tipo === "FC" ? "flex" : "none"}"><label>Qual assunto faltou?</label><input class="input" name="assunto" value="${UI.esc(v.assunto)}" placeholder="Ex.: critérios de Light no derrame pleural"><span class="hint">O que você precisa estudar para não errar de novo.</span></div>
            <div class="field"><label>Observação</label><textarea class="input" name="obs" placeholder="O que aconteceu? Qual a pegadinha? O que levar para a próxima?">${UI.esc(v.obs)}</textarea></div>
            <button class="btn primary" type="submit">${ed ? "Salvar alterações" : "Registrar erro"}</button>
          </form>
        </div>
        ${topTemas.length ? `<div class="card"><div class="card-title"><h3>Temas com mais erros</h3></div>${topTemas.map(([t, n]) => `<div class="hbar" style="grid-template-columns:minmax(0,1fr) 80px 24px"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${UI.esc(t)}</span>${UI.bar(n, topTemas[0][1], "thin")}<b class="num">${n}</b></div>`).join("")}</div>` : ""}
        ${topAssuntos.length ? `<div class="card"><div class="card-title"><h3>Assuntos para estudar</h3><span class="muted">F.C.</span></div>${topAssuntos.map(([t, n]) => `<div class="row" style="justify-content:space-between;margin:6px 0;font-size:13.5px"><span>${UI.esc(t)}</span><span class="chip bad">${n}×</span></div>`).join("")}</div>` : ""}
      </div>

      <div class="card span2">
        <div class="row" style="margin-bottom:8px">
          <div class="seg" id="e-tipo"><button data-v="" class="${!f.tipo ? "on" : ""}">Todos</button>${Object.keys(T).map((k) => `<button data-v="${k}" class="${f.tipo === k ? "on" : ""}">${k.split("").join(".")}.</button>`).join("")}</div>
          <select class="input sm" id="e-farea" style="width:auto"><option value="">Todas as áreas</option>${Plan.AREAS.map((a) => `<option value="${a}" ${f.area === a ? "selected" : ""}>${Plan.AREA[a].nome}</option>`).join("")}</select>
          <span class="spacer"></span>
          <input class="input sm" id="e-busca" placeholder="Buscar…" value="${UI.esc(f.busca)}" style="width:180px">
        </div>
        ${lista.length ? lista.map((e) => `<div class="erro">
          <div class="row" style="gap:8px">
            <span class="tipo tipo-${e.tipo}" title="${T[e.tipo].nome}">${e.tipo.split("").join(".")}.</span>
            <b>${UI.esc(e.tema)}</b>${UI.area(e.area)}
            <span class="spacer"></span>
            <span class="muted" style="font-size:12.5px">${D.br(e.data)} · ${ORIGENS[e.origem] || ""}${e.questao ? " · " + UI.esc(e.questao) : ""}</span>
            <button class="icon-btn" data-edit="${e.id}" title="Editar">✎</button><button class="icon-btn" data-del="${e.id}" title="Apagar">✕</button>
          </div>
          ${e.tipo === "FC" && e.assunto ? `<div style="margin-top:6px;font-size:13px"><span class="muted">Assunto que faltou:</span> <b>${UI.esc(e.assunto)}</b></div>` : ""}
          ${e.obs ? `<div class="obs">${UI.esc(e.obs)}</div>` : ""}
        </div>`).join("") : `<div class="empty">${tot ? "Nenhum erro com esses filtros." : "Nenhum erro registrado ainda. Cada erro anotado é um ponto a menos na prova 🧡"}</div>`}
      </div>
    </div>`;
  },
  bind(root) {
    const f = this.filtro, re = () => App.render();
    const form = root.querySelector("#f-erro");
    form.querySelectorAll('[name="tipo"]').forEach((r) => r.addEventListener("change", () => {
      root.querySelector("#assunto-f").style.display = r.value === "FC" && r.checked ? "flex" : "none";
    }));
    root.querySelector("#e-area").addEventListener("change", (e) => {
      root.querySelector("#temas").innerHTML = AULAS.filter((a) => a.area === e.target.value).map((a) => `<option value="${UI.esc(a.titulo)}">`).join("");
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(form));
      if (fd.tipo === "FC" && !fd.assunto.trim()) { UI.toast("Diga qual assunto faltou"); form.assunto.focus(); return; }
      if (fd.tipo !== "FC") fd.assunto = "";
      Store.update((s) => {
        if (this.editando) Object.assign(s.erros.find((x) => x.id === this.editando), fd);
        else s.erros.push({ id: Store.uid(), criado: Date.now(), ...fd });
      });
      UI.toast(this.editando ? "Erro atualizado" : "Erro registrado ✓");
      this.editando = null;
      if (location.hash.includes("aula=")) location.hash = "#/erros"; else re();
    });
    const c = root.querySelector("#cancelar"); if (c) c.addEventListener("click", () => { this.editando = null; re(); });
    root.querySelectorAll("[data-edit]").forEach((b) => b.addEventListener("click", () => { this.editando = b.dataset.edit; re(); document.querySelector("#form-card").scrollIntoView({ behavior: "smooth" }); }));
    root.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", () => { if (confirm("Apagar este erro?")) Store.update((s) => (s.erros = s.erros.filter((x) => x.id !== b.dataset.del))); }));
    root.querySelectorAll("#e-tipo button").forEach((b) => b.addEventListener("click", () => { f.tipo = b.dataset.v; re(); }));
    root.querySelector("#e-farea").addEventListener("change", (e) => { f.area = e.target.value; re(); });
    const bu = root.querySelector("#e-busca");
    bu.addEventListener("input", () => { f.busca = bu.value; clearTimeout(this._t); this._t = setTimeout(() => { re(); const n = document.querySelector("#e-busca"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); });
  },
};
