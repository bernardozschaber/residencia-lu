Views.revisoes = {
  titulo: "Revisões",
  filtro: { aba: "agenda", area: "", status: "estudadas", busca: "" },
  render() {
    const p = Plan.get(), hoje = p.hoje, f = this.filtro;
    const todasRevs = [];
    Object.values(p.info).forEach((x) => x.revs.forEach((r) => todasRevs.push({ aulaId: x.aula.id, ...r })));
    const reais = todasRevs.filter((r) => !r.projetada);
    const nHoje = reais.filter((r) => r.data === hoje && !r.feita).length;
    const n7 = reais.filter((r) => r.data > hoje && r.data <= D.add(hoje, 7) && !r.feita).length;
    const nFeitas = reais.filter((r) => r.feita).length;

    const stats = `<div class="grid g4" style="margin-bottom:16px">
      <div class="card stat"><div class="label">Para hoje</div><div class="value">${nHoje}</div></div>
      <div class="card stat"><div class="label">Atrasadas</div><div class="value" style="color:${p.revsAtrasadas.length ? "var(--bad)" : "inherit"}">${p.revsAtrasadas.length}</div></div>
      <div class="card stat"><div class="label">Próximos 7 dias</div><div class="value">${n7}</div></div>
      <div class="card stat"><div class="label">Feitas</div><div class="value">${nFeitas}<small> / ${p.total * 3}</small></div></div>
    </div>`;

    let corpo;
    if (f.aba === "agenda") {
      // Próximos 21 dias (reais e projetadas), agrupadas por data
      const ate = D.add(hoje, 21);
      const grupos = {};
      todasRevs.filter((r) => r.data >= hoje && r.data <= ate).forEach((r) => (grupos[r.data] = grupos[r.data] || []).push(r));
      const datas = Object.keys(grupos).sort();
      corpo = `<div class="grid g2">
        <div class="card"><div class="card-title"><h3>Atrasadas</h3><span class="muted">faça primeiro</span></div>
          <div class="items">${p.revsAtrasadas.length ? p.revsAtrasadas.map((r) => UI.itemRevisao(r)).join("") : `<div class="empty">Nenhuma revisão atrasada 🎉</div>`}</div></div>
        <div class="card"><div class="card-title"><h3>Próximas 3 semanas</h3><span class="muted">tracejado = previsão</span></div>
          ${datas.length ? datas.map((d) => `<div class="day-sec" style="margin:12px 0 2px">${D.diaSemana(d)} ${D.br(d)}${d === hoje ? " · hoje" : ""}</div>
            <div class="items">${grupos[d].map((r) => r.projetada
              ? `<div class="item" style="opacity:.55"><span style="width:20px"></span><div class="body" data-open="${r.aulaId}"><div class="t">${UI.esc(Plan.AULA_POR_ID[r.aulaId].titulo)}</div><div class="meta">${UI.rev(r.n)} ${UI.area(Plan.AULA_POR_ID[r.aulaId].area)} <span>prevista: a aula ainda não foi assistida</span></div></div></div>`
              : UI.itemRevisao(r)).join("")}</div>`).join("") : `<div class="empty">Nada nas próximas semanas.</div>`}
        </div></div>`;
    } else {
      let linhas = Object.values(p.info);
      if (f.area) linhas = linhas.filter((x) => x.aula.area === f.area);
      if (f.status === "estudadas") linhas = linhas.filter((x) => x.feita);
      if (f.status === "pendentes") linhas = linhas.filter((x) => x.feita && x.revs.some((r) => !r.feita));
      if (f.busca) { const b = f.busca.toLowerCase(); linhas = linhas.filter((x) => x.aula.titulo.toLowerCase().includes(b)); }
      linhas.sort((a, b) => (a.feita || a.planejada).localeCompare(b.feita || b.planejada));
      const cel = (x, r) => {
        const cls = r.feita ? "ok" : r.projetada ? "proj" : r.data < hoje ? "late" : r.data === hoje ? "today" : "";
        return `<span class="rev-cell ${cls}" ${r.projetada ? "" : `data-toggle="${x.aula.id}:${r.n}"`} title="${r.feita ? `feita em ${D.brFull(r.feita)}` : r.projetada ? "previsão" : "clique para marcar"}">${r.feita ? "✓" : ""} ${D.br(r.data)}</span>`;
      };
      corpo = `<div class="card">
        <div class="row" style="margin-bottom:12px">
          <select class="input sm" id="f-area" style="width:auto"><option value="">Todas as áreas</option>${Plan.AREAS.map((a) => `<option value="${a}" ${f.area === a ? "selected" : ""}>${Plan.AREA[a].nome}</option>`).join("")}</select>
          <div class="seg" id="f-status">${[["estudadas", "Estudadas"], ["pendentes", "Com revisão pendente"], ["todas", "Todas (com previsão)"]].map(([k, t]) => `<button data-v="${k}" class="${f.status === k ? "on" : ""}">${t}</button>`).join("")}</div>
          <span class="spacer"></span>
          <input class="input sm" id="f-busca" placeholder="Buscar tema…" value="${UI.esc(f.busca)}" style="width:200px">
        </div>
        <div class="table-wrap"><table class="tbl">
          <thead><tr><th>Aula</th><th>Área</th><th>Assistida</th><th>R1 · 7d</th><th>R2 · 14d</th><th>R3 · 28d</th></tr></thead>
          <tbody>${linhas.length ? linhas.map((x) => `<tr>
            <td><a href="javascript:void 0" data-open="${x.aula.id}" style="font-weight:600;text-decoration:none">${UI.esc(x.aula.titulo)}</a> ${UI.tag(x.aula.tag)}</td>
            <td>${UI.area(x.aula.area)}</td>
            <td class="num">${x.feita ? D.br(x.feita) : `<span class="faint">prev. ${D.br(x.planejada)}</span>`}</td>
            ${x.revs.map((r) => `<td>${cel(x, r)}</td>`).join("")}</tr>`).join("") : `<tr><td colspan="6"><div class="empty">${f.status === "todas" ? "Nada encontrado." : "Assim que você marcar aulas como assistidas, elas aparecem aqui com as datas de revisão."}</div></td></tr>`}</tbody>
        </table></div></div>`;
    }

    return `<div class="page-head">
      <div><h1>Mapa de revisões</h1><p>Cada aula assistida gera 3 revisões com flashcards MedCof: <b>7, 14 e 28 dias</b> depois da data em que você assistiu. Elas aparecem automaticamente no plano do dia.</p></div>
      <div class="seg" id="aba">${[["agenda", "Agenda"], ["mapa", "Mapa completo"]].map(([k, t]) => `<button data-v="${k}" class="${f.aba === k ? "on" : ""}">${t}</button>`).join("")}</div>
    </div>${stats}${corpo}`;
  },
  bind(root) {
    UI.bindItens(root);
    const f = this.filtro, re = () => App.render();
    root.querySelectorAll("#aba button").forEach((b) => b.addEventListener("click", () => { f.aba = b.dataset.v; re(); }));
    root.querySelectorAll("#f-status button").forEach((b) => b.addEventListener("click", () => { f.status = b.dataset.v; re(); }));
    const ar = root.querySelector("#f-area"); if (ar) ar.addEventListener("change", () => { f.area = ar.value; re(); });
    const bu = root.querySelector("#f-busca"); if (bu) bu.addEventListener("input", () => { f.busca = bu.value; clearTimeout(this._t); this._t = setTimeout(() => { re(); const n = document.querySelector("#f-busca"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); });
    root.querySelectorAll("[data-toggle]").forEach((el) => el.addEventListener("click", () => {
      const [id, n] = el.dataset.toggle.split(":");
      UI.marcarRevisao(id, Number(n), !Store.state.revisoes[`${id}:${n}`]);
    }));
  },
};
