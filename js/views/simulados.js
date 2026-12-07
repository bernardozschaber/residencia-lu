Views.simulados = {
  titulo: "Simulados",
  render() {
    const p = Plan.get(), hoje = p.hoje;
    const proximo = p.simulados.find((x) => x.data >= hoje);
    const feitos = p.simulados.filter((x) => x.resultado && x.resultado.total);
    const media = feitos.length ? Math.round(feitos.reduce((t, x) => t + UI.pct(x.resultado.acertos, x.resultado.total), 0) / feitos.length) : null;
    const nMed = p.simulados.filter((x) => x.tipo === "medcof").length;
    const opcoes = (sel) => `<option value="">— livre —</option>` + Plan.todasAsProvas().map((k) => `<option value="${k}" ${k === sel ? "selected" : ""}>${UI.esc(Plan.rotuloProva(k))}</option>`).join("");

    const linhas = p.simulados.map((x) => {
      const r = x.resultado || {};
      const passado = x.data < hoje;
      const pc = r.total ? UI.pct(r.acertos, r.total) : null;
      return `<div class="sim-row ${proximo && proximo.i === x.i ? "next" : ""} ${passado ? "past" : ""} ${pc !== null ? "has" : ""}">
        <div class="sim-date"><div class="d">${D.br(x.data)}</div><div class="s">sáb · sem ${Plan.semanaDe(x.data) ? Plan.semanaDe(x.data).num : ""}</div></div>
        <div>
          <div class="row" style="gap:8px"><span class="sim-name" style="font-weight:700">${UI.esc(x.rotulo)}</span>
            ${x.tipo === "medcof" ? `<span class="chip or">MedCof</span>` : x.tipo === "antiga" ? `<span class="chip">prova antiga</span>` : ""}
            ${x.chave && PDF_PROVAS[x.chave] ? `<a class="btn sm pdf" href="${PDF_PROVAS[x.chave]}" target="_blank" rel="noopener" title="Abrir a prova em PDF">📄 PDF da prova</a>` : ""}
            ${x.adaptacao ? `<span class="chip">adaptação</span>` : ""}
            ${proximo && proximo.i === x.i ? `<span class="chip or">próximo</span>` : ""}
            <button class="btn ghost sm" data-trocar="${x.i}" title="Trocar a prova deste sábado">trocar</button>
          </div>
          <select class="input sm" data-sel="${x.i}" style="display:none;width:auto;margin-top:6px">${opcoes(x.chave)}</select>
        </div>
        <div class="sim-score">${x.chave ? `
          <input class="input sm" type="number" min="0" placeholder="acertos" style="width:78px" data-ac="${x.chave}" value="${r.acertos ?? ""}">
          <span class="muted">/</span>
          <input class="input sm" type="number" min="1" placeholder="total" data-tot="${x.chave}" value="${r.total ?? ""}">
          <span class="pct" style="color:${pc === null ? "var(--faint)" : pc >= 70 ? "var(--ok)" : pc >= 55 ? "var(--warn)" : "var(--bad)"}">${pc === null ? "—" : pc + "%"}</span>` : ""}
        </div>
      </div>`;
    }).join("");

    const spark = feitos.length ? `<div class="spark">${feitos.map((x) => { const v = UI.pct(x.resultado.acertos, x.resultado.total); return `<div style="height:${v}%" title="${UI.esc(x.rotulo)} · ${v}%"></div>`; }).join("")}</div><div class="row muted" style="font-size:12px;margin-top:6px;justify-content:space-between"><span>${D.br(feitos[0].data)}</span><span>${D.br(feitos[feitos.length - 1].data)}</span></div>` : `<div class="empty">Seu gráfico de evolução aparece aqui depois do primeiro simulado.</div>`;

    return `<div class="page-head">
      <div><h1>Simulados</h1><p>Todo sábado, religiosamente. No primeiro mês de adaptação é um sábado sim, outro não. Os ${nMed} simulados Acesso Direto da MedCof ficam espalhados no ano. As provas antigas seguem a ordem de preferência e vão da mais antiga à mais recente, fechando com a prova mais desejada.</p></div>
      ${Store.state.simOrdem ? `<button class="btn sm" id="restaurar">Restaurar ordem automática</button>` : ""}
    </div>
    <div class="grid g4" style="margin-bottom:16px">
      <div class="card stat"><div class="label">Planejados</div><div class="value">${p.simulados.length}</div><div class="sub">${D.br(p.simulados[0].data)} → ${D.br(p.simulados[p.simulados.length - 1].data)}</div></div>
      <div class="card stat"><div class="label">Feitos</div><div class="value">${feitos.length}</div>${UI.bar(feitos.length, p.simulados.length, "thin")}</div>
      <div class="card stat"><div class="label">Média de acerto</div><div class="value">${media === null ? "—" : media + "%"}</div></div>
      <div class="card stat"><div class="label">Próximo</div><div class="value" style="font-size:18px;margin-top:8px">${proximo ? UI.esc(proximo.rotulo) : "—"}</div><div class="sub">${proximo ? D.longo(proximo.data) : ""}</div></div>
    </div>
    <div class="grid g3">
      <div class="card span2"><div class="card-title"><h3>Calendário de simulados</h3><span class="muted">acertos / total de questões</span></div>${linhas}</div>
      <div class="stack">
        <div class="card"><div class="card-title"><h3>Evolução</h3></div>${spark}</div>
        <div class="card"><div class="card-title"><h3>Reserva</h3><span class="muted">${p.reserva.length} provas</span></div>
          <div class="muted" style="font-size:13px;margin-bottom:10px">Provas de menor preferência que não couberam nos sábados até a prova. Use se sobrar tempo, ou entre uma prova e outra a partir de setembro.</div>
          <div class="row" style="gap:6px">${p.reserva.map((k) => PDF_PROVAS[k] ? `<a class="chip" href="${PDF_PROVAS[k]}" target="_blank" rel="noopener" title="Abrir a prova em PDF">${UI.esc(Plan.rotuloProva(k))} · PDF</a>` : `<span class="chip">${UI.esc(Plan.rotuloProva(k))}</span>`).join("") || `<span class="muted">—</span>`}</div>
        </div>
        <div class="card soft"><div class="card-title"><h3>Ordem de preferência</h3></div>
          ${PROVAS.map((pr) => `<div class="row" style="margin:6px 0"><span class="rank ${pr.rank === 1 ? "r1" : ""}">${pr.rank}</span><b>${UI.esc(pr.nome)}</b></div>`).join("")}
        </div>
      </div>
    </div>`;
  },
  bind(root) {
    root.querySelectorAll("[data-trocar]").forEach((b) => b.addEventListener("click", () => {
      const sel = root.querySelector(`[data-sel="${b.dataset.trocar}"]`);
      sel.style.display = sel.style.display === "none" ? "inline-block" : "none";
    }));
    root.querySelectorAll("[data-sel]").forEach((sel) => sel.addEventListener("change", () => {
      const i = Number(sel.dataset.sel), nova = sel.value || null;
      Store.update((s) => {
        const p = Plan.get();
        const ordem = p.simulados.map((x) => x.chave);
        const j = nova ? ordem.indexOf(nova) : -1;
        if (j >= 0) ordem[j] = ordem[i]; // troca de lugar se já estava em outro sábado
        ordem[i] = nova;
        s.simOrdem = ordem;
      });
      UI.toast("Simulado trocado");
    }));
    const salvar = (chave) => {
      const ac = root.querySelector(`[data-ac="${chave}"]`).value, tot = root.querySelector(`[data-tot="${chave}"]`).value;
      Store.update((s) => {
        if (ac === "" && tot === "") { delete s.simResultados[chave]; return; }
        const x = Plan.get().simulados.find((y) => y.chave === chave);
        s.simResultados[chave] = { data: x ? x.data : D.today(), acertos: Math.max(0, Number(ac) || 0), total: Math.max(0, Number(tot) || 0) };
      });
    };
    root.querySelectorAll("[data-ac],[data-tot]").forEach((inp) => inp.addEventListener("change", () => salvar(inp.dataset.ac || inp.dataset.tot)));
    const r = root.querySelector("#restaurar");
    if (r) r.addEventListener("click", () => { if (confirm("Voltar para a ordem automática de simulados?")) Store.update((s) => (s.simOrdem = null)); });
  },
};
