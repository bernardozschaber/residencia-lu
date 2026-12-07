// Componentes e utilidades de interface compartilhados entre as telas.
window.UI = (() => {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const area = (a, longo = false) => `<span class="area area-${a}">${esc(longo ? Plan.AREA[a].nome : Plan.AREA[a].curto)}</span>`;
  const tag = (t) => `<span class="tag tag-${t}" title="${esc(Plan.TAG[t].dica)}">${t === "diamante" ? "◆ " : ""}${esc(Plan.TAG[t].nome)}</span>`;
  const rev = (n) => `<span class="rev-badge r${n}">R${n}</span>`;
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const bar = (v, max, cls = "") => `<div class="bar ${cls}"><i style="width:${Math.min(100, pct(v, max))}%"></i></div>`;
  const plural = (n, s, p) => `${n} ${n === 1 ? s : p || s + "s"}`;
  const fmt = (n) => Number(n || 0).toLocaleString("pt-BR");

  let toastTimer;
  function toast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg; el.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
  }

  // ---------- Modal ----------
  const modal = () => document.getElementById("modal");
  function abrirModal(html, bind) {
    const m = modal();
    document.getElementById("modal-body").innerHTML = `<div class="modal-in">${html}</div>`;
    m.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => m.close()));
    if (bind) bind(m);
    if (!m.open) m.showModal();
  }
  const fecharModal = () => modal().open && modal().close();
  document.addEventListener("click", (e) => { const m = modal(); if (e.target === m) m.close(); });

  // ---------- Ações sobre aulas e revisões ----------
  function marcarAula(id, feita, data) {
    Store.update((s) => {
      if (feita) s.aulas[id] = { ...(s.aulas[id] || {}), feita: data || D.today() };
      else { delete s.aulas[id]; [1, 2, 3].forEach((n) => delete s.revisoes[`${id}:${n}`]); }
    });
  }
  function marcarRevisao(id, n, feita) {
    Store.update((s) => { if (feita) s.revisoes[`${id}:${n}`] = D.today(); else delete s.revisoes[`${id}:${n}`]; });
  }
  // Questões de uma aula: um registro por aula (editável)
  function questoesDaAula(id) {
    return Store.state.questoes.find((q) => q.aulaId === id) || null;
  }
  function salvarQuestoesAula(id, feitas, acertos, silencioso = false) {
    const a = Plan.AULA_POR_ID[id];
    Store.update((s) => {
      let q = s.questoes.find((x) => x.aulaId === id);
      feitas = Math.max(0, Number(feitas) || 0); acertos = Math.min(feitas, Math.max(0, Number(acertos) || 0));
      if (!feitas && !acertos) { s.questoes = s.questoes.filter((x) => x.aulaId !== id); return; }
      if (!q) { q = { id: Store.uid(), data: D.today(), aulaId: id, area: a.area }; s.questoes.push(q); }
      q.feitas = feitas; q.acertos = acertos;
    }, { silencioso });
  }

  function abrirAula(id) {
    const p = Plan.get();
    const x = p.info[id];
    const a = x ? x.aula : Plan.AULA_POR_ID[id];
    const q = questoesDaAula(id) || { feitas: "", acertos: "" };
    const hoje = D.today();
    const revs = x ? x.revs.map((r) => {
      const cls = r.feita ? "ok" : r.projetada ? "proj" : r.data < hoje ? "late" : r.data === hoje ? "today" : "";
      const txt = r.feita ? `✓ ${D.br(r.feita)}` : D.br(r.data);
      return `<label class="rev-cell ${cls}">${r.projetada ? "" : `<input type="checkbox" class="check" data-rev="${r.n}" ${r.feita ? "checked" : ""} style="width:16px;height:16px">`}<b>R${r.n}</b> ${txt}</label>`;
    }).join("") : `<span class="muted">Fora do cronograma (Bônus desativado)</span>`;

    abrirModal(`
      <div class="modal-h">
        <div><div class="row" style="gap:8px;margin-bottom:6px">${area(a.area, true)} ${tag(a.tag)}</div><h2>${esc(a.titulo)}</h2></div>
        <button class="icon-btn" data-close aria-label="Fechar">✕</button>
      </div>
      <dl class="kv">
        <dt>Professor(a)</dt><dd>${esc(a.prof)}</dd>
        <dt>Bloco MedCof</dt><dd>${a.bloco}${x ? ` · semana ${x.semana}` : ""}</dd>
        ${x ? `<dt>Planejada para</dt><dd>${D.longo(x.planejada)}</dd>` : ""}
        <dt>Prioridade</dt><dd>${esc(Plan.TAG[a.tag].nivel)} <span class="muted" style="font-weight:500">— ${esc(Plan.TAG[a.tag].dica)}</span></dd>
        ${x ? `<dt>Meta de questões</dt><dd>${x.meta} questões</dd>` : ""}
      </dl>
      <div class="card soft" style="padding:14px">
        <div class="row"><input type="checkbox" class="check" id="m-feita" ${x && x.feita ? "checked" : ""}>
          <label for="m-feita" style="font-weight:700;cursor:pointer">Aula assistida</label>
          <span class="spacer"></span>
          <input type="date" class="input sm" id="m-data" value="${(x && x.feita) || hoje}" style="width:auto">
        </div>
        <div class="muted" style="font-size:12.5px;margin-top:6px">As revisões 7-14-28 contam a partir da data em que você assistiu.</div>
      </div>
      <div><div class="day-sec" style="margin-bottom:6px">Revisões (flashcards MedCof)</div><div class="row">${revs}</div></div>
      <div class="row">
        <div class="field" style="flex:1"><label>Questões feitas</label><input class="input" type="number" min="0" id="m-qf" value="${q.feitas}"></div>
        <div class="field" style="flex:1"><label>Acertos</label><input class="input" type="number" min="0" id="m-qa" value="${q.acertos}"></div>
      </div>
      <div class="row">
        <a class="btn" href="#/erros?aula=${a.id}" data-close>+ Registrar erro neste tema</a>
        <span class="spacer"></span>
        <button class="btn primary" id="m-salvar">Salvar</button>
      </div>`,
    (m) => {
      m.querySelectorAll("[data-rev]").forEach((c) => c.addEventListener("change", () => { marcarRevisao(id, Number(c.dataset.rev), c.checked); abrirAula(id); }));
      m.querySelector("#m-salvar").addEventListener("click", () => {
        const feita = m.querySelector("#m-feita").checked;
        const data = m.querySelector("#m-data").value || hoje;
        const jaEra = x && x.feita;
        if (feita && (!jaEra || jaEra !== data)) marcarAula(id, true, data);
        if (!feita && jaEra) marcarAula(id, false);
        salvarQuestoesAula(id, m.querySelector("#m-qf").value, m.querySelector("#m-qa").value);
        fecharModal(); toast("Salvo ✓");
      });
    });
  }

  // Linha de aula (usada em Hoje)
  function itemAula(id, opts = {}) {
    const x = Plan.get().info[id];
    const a = x.aula;
    const q = questoesDaAula(id);
    return `<div class="item ${x.feita ? "done" : ""}">
      <input type="checkbox" class="check" data-aula="${id}" ${x.feita ? "checked" : ""} title="Marcar como assistida">
      <div class="body" data-open="${id}">
        <div class="t">${esc(a.titulo)}</div>
        <div class="meta">${area(a.area)} ${tag(a.tag)} ${opts.atraso ? `<span class="chip bad">planejada ${D.br(x.planejada)}</span>` : ""}</div>
      </div>
      <div class="q" title="Questões feitas / acertos (meta: ${x.meta})">
        <input class="input sm" type="number" min="0" placeholder="${x.meta}" data-qf="${id}" value="${q ? q.feitas : ""}">
        <span>/</span>
        <input class="input sm" type="number" min="0" placeholder="✓" data-qa="${id}" value="${q ? q.acertos : ""}">
      </div>
    </div>`;
  }
  function itemRevisao(r) {
    const a = Plan.AULA_POR_ID[r.aulaId];
    const hoje = D.today();
    return `<div class="item ${r.feita ? "done" : ""}">
      <input type="checkbox" class="check" data-rev-aula="${r.aulaId}" data-rev-n="${r.n}" ${r.feita ? "checked" : ""} title="Marcar revisão como feita">
      <div class="body" data-open="${r.aulaId}">
        <div class="t">${esc(a.titulo)}</div>
        <div class="meta">${rev(r.n)} ${area(a.area)} ${r.data < hoje && !r.feita ? `<span class="chip bad">era ${D.br(r.data)}</span>` : ""}</div>
      </div>
    </div>`;
  }
  // Liga os controles das linhas acima dentro de um container
  function bindItens(root) {
    root.querySelectorAll("[data-open]").forEach((el) => el.addEventListener("click", () => abrirAula(el.dataset.open)));
    root.querySelectorAll("[data-aula]").forEach((c) => c.addEventListener("change", () => { marcarAula(c.dataset.aula, c.checked); toast(c.checked ? "Aula concluída 🧡 revisões agendadas" : "Aula desmarcada"); }));
    root.querySelectorAll("[data-rev-aula]").forEach((c) => c.addEventListener("change", () => marcarRevisao(c.dataset.revAula, Number(c.dataset.revN), c.checked)));
    root.querySelectorAll("[data-qf],[data-qa]").forEach((inp) => inp.addEventListener("change", () => {
      const id = inp.dataset.qf || inp.dataset.qa;
      const f = root.querySelector(`[data-qf="${id}"]`).value, a = root.querySelector(`[data-qa="${id}"]`).value;
      salvarQuestoesAula(id, f, a, true); // sem redesenhar: não perde o foco ao ir de "feitas" para "acertos"
    }));
    // Redesenha (atualiza contadores) só quando o foco sai dos campos de questões
    root.querySelectorAll(".q").forEach((g) => g.addEventListener("focusout", () => setTimeout(() => {
      if (!document.activeElement || !document.activeElement.closest(".q")) App.render();
    }, 0)));
    root.querySelectorAll("[data-open-sim]").forEach((el) => el.addEventListener("click", () => (location.hash = "#/simulados")));
  }

  return { esc, area, tag, rev, pct, bar, plural, fmt, toast, abrirModal, fecharModal, abrirAula, marcarAula, marcarRevisao, itemAula, itemRevisao, bindItens, questoesDaAula, salvarQuestoesAula };
})();
