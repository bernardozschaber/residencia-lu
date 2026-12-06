Views.ajustes = {
  titulo: "Ajustes",
  render() {
    const s = Store.state;
    return `<div class="page-head"><div><h1>Ajustes</h1><p>Preferências do plano e backup dos dados. Tudo fica salvo neste navegador. Exporte um backup de vez em quando, ou para usar em outro aparelho.</p></div></div>
    <div class="grid g2">
      <form class="card stack" id="f-aj" style="gap:14px">
        <div class="card-title" style="margin:0"><h3>Plano</h3></div>
        <div class="row"><div class="field" style="flex:1"><label>Nome</label><input class="input" name="nome" value="${UI.esc(s.nome)}"></div>
          <div class="field" style="flex:1"><label>Início das provas</label><input type="date" class="input" name="dataProva" value="${s.dataProva}"><span class="hint">Define a reta final e o último simulado (1 semana antes)</span></div></div>
        <label class="row" style="cursor:pointer"><input type="checkbox" class="check" name="incluirBonus" ${s.incluirBonus ? "checked" : ""}><span><b>Incluir aulas Bônus no cronograma</b><br><span class="muted" style="font-size:12.5px">São 33 aulas opcionais. Sem elas, as semanas ficam mais leves.</span></span></label>
        <div class="day-sec">Meta de questões por aula (por prioridade)</div>
        <div class="grid g3" style="gap:10px">${Plan.TAGS.map((t) => `<div class="field"><label>${UI.tag(t)}</label><input type="number" min="0" class="input" name="meta_${t}" value="${s.metaBase[t]}"></div>`).join("")}
          <div class="field"><label>Reta final / dia</label><input type="number" min="0" class="input" name="metaRetaFinal" value="${s.metaRetaFinal}"></div></div>
        <div><button class="btn primary" type="submit">Salvar ajustes</button></div>
      </form>

      <div class="stack">
        <div class="card"><div class="card-title"><h3>Backup</h3></div>
          <div class="muted" style="font-size:13px;margin-bottom:12px">Baixe um arquivo com aulas feitas, revisões, questões, simulados e caderno de erros.</div>
          <div class="row"><button class="btn primary" id="exp">Exportar backup</button>
            <label class="btn" style="cursor:pointer">Importar backup<input type="file" id="imp" accept=".json,application/json" hidden></label></div>
        </div>
        <div class="card"><div class="card-title"><h3>Semanas de pausa</h3></div>
          ${s.pausas.length ? `<div class="row" style="gap:6px">${[...s.pausas].sort().map((d) => `<span class="chip">${D.intervalo(d, D.add(d, 6))} <a href="javascript:void 0" data-unpause="${d}" style="text-decoration:none">✕</a></span>`).join("")}</div>` : `<div class="muted" style="font-size:13px">Nenhuma. Para marcar uma semana sem estudo, use o botão no Cronograma.</div>`}
        </div>
        <div class="card"><div class="card-title"><h3>Zerar tudo</h3></div>
          <div class="muted" style="font-size:13px;margin-bottom:12px">Apaga todo o progresso deste navegador. Não dá para desfazer, então exporte antes.</div>
          <button class="btn danger" id="reset">Apagar todos os dados</button>
        </div>
      </div>
    </div>`;
  },
  bind(root) {
    root.querySelector("#f-aj").addEventListener("submit", (e) => {
      e.preventDefault();
      const f = e.target;
      Store.update((s) => {
        s.nome = f.nome.value.trim() || "Lu";
        if (f.dataProva.value) s.dataProva = f.dataProva.value;
        s.incluirBonus = f.incluirBonus.checked;
        Plan.TAGS.forEach((t) => (s.metaBase[t] = Math.max(0, Number(f["meta_" + t].value) || 0)));
        s.metaRetaFinal = Math.max(0, Number(f.metaRetaFinal.value) || 0);
      });
      UI.toast("Ajustes salvos ✓");
    });
    root.querySelector("#exp").addEventListener("click", () => {
      const blob = new Blob([Store.exportar()], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = `residencia-lu-backup-${D.today()}.json`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    root.querySelector("#imp").addEventListener("change", async (e) => {
      const file = e.target.files[0]; if (!file) return;
      if (!confirm("Importar este backup? Os dados atuais deste navegador serão substituídos.")) return;
      try { Store.importar(await file.text()); UI.toast("Backup importado ✓"); } catch (err) { alert("Não consegui ler o arquivo: " + err.message); }
    });
    root.querySelectorAll("[data-unpause]").forEach((a) => a.addEventListener("click", () => Store.update((s) => (s.pausas = s.pausas.filter((x) => x !== a.dataset.unpause)))));
    root.querySelector("#reset").addEventListener("click", () => {
      if (confirm("Apagar TODO o progresso? Isso não pode ser desfeito.") && confirm("Tem certeza mesmo?")) { Store.resetar(); UI.toast("Dados apagados"); }
    });
  },
};
