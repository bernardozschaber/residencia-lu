Views.cronograma = {
  titulo: "Cronograma",
  semanaAtual(params) {
    const p = Plan.get();
    if (params.w) return p.semanas[Math.max(0, Math.min(p.semanas.length - 1, Number(params.w) - 1))];
    const alvo = params.d || p.hoje;
    return Plan.semanaDe(alvo) || (alvo < Plan.INICIO ? p.semanas[0] : p.semanas[p.semanas.length - 1]);
  },
  render(params) {
    const s = Store.state, p = Plan.get(), hoje = p.hoje;
    const w = this.semanaAtual(params);
    const semHoje = Plan.semanaDe(hoje);

    const mapa = p.semanas.map((x) => {
      const tot = x.aulas.length, ok = x.aulas.filter((id) => p.info[id].feita).length;
      const cls = x.pausa ? "pausa" : !x.bloco ? "final" : tot && ok === tot ? "done" : "";
      const title = `Semana ${x.num} · ${D.intervalo(x.inicio, x.fim)}${x.pausa ? " · pausa" : x.bloco ? ` · Bloco ${x.bloco} · ${ok}/${tot} aulas` : " · reta final"}`;
      return `<a class="wk ${cls} ${semHoje && semHoje.num === x.num ? "current" : ""} ${x.num === w.num ? "sel" : ""}" href="#/cronograma?w=${x.num}" title="${title}">
        ${tot && !x.pausa ? `<div class="fill" style="height:${UI.pct(ok, tot)}%"></div>` : ""}<span>${x.pausa ? "—" : x.num}</span></a>`;
    }).join("");

    const tot = w.aulas.length, ok = w.aulas.filter((id) => p.info[id].feita).length;
    const qs = Plan.questoesNoPeriodo(w.inicio, w.fim);
    const subtitulo = w.pausa ? "Semana sem estudo (pausa)" : w.bloco ? `Bloco ${w.bloco} · ${ok}/${tot} aulas · meta ${UI.fmt(qs.meta)} questões` : w.inicio >= s.dataProva ? "Semana de prova" : `Reta final · revisões, questões e simulados · meta ${UI.fmt(qs.meta)} questões`;

    const dias = [0, 1, 2, 3, 4, 5, 6].map((k) => {
      const d = D.add(w.inicio, k), dd = p.dias[d] || { aulas: [], revs: [], sim: null };
      const wd = D.dow(d);
      const aulas = dd.aulas.map((id) => {
        const x = p.info[id], a = x.aula;
        const late = !x.feita && d < hoje;
        return `<div class="mini area-${a.area} ${x.feita ? "done" : ""} ${late ? "late" : ""}" data-open="${id}" style="--ac:var(--a-${a.area})">
          <div class="t">${UI.esc(a.titulo)}</div>
          <div class="m"><span class="area area-${a.area}">${Plan.AREA[a.area].curto}</span><span class="tdot tdot-${a.tag}" title="${Plan.TAG[a.tag].nome} · ${Plan.TAG[a.tag].nivel}">${Plan.TAG[a.tag].nome}</span></div></div>`;
      }).join("");
      const revs = dd.revs.map((r) => {
        const x = p.info[r.aulaId], rv = x.revs[r.n - 1];
        return `<div class="mini rev ${rv.projetada ? "proj" : ""} ${rv.feita ? "done" : ""}" data-open="${r.aulaId}" style="--ac:var(--a-${x.aula.area})" title="${UI.esc(x.aula.titulo)} · R${r.n}${rv.projetada ? " (prevista: depende de quando a aula for assistida)" : rv.feita ? " · feita" : ""}">
          ${UI.rev(r.n)}<span class="t">${rv.feita ? "✓ " : ""}${UI.esc(x.aula.titulo)}</span></div>`;
      }).join("");
      const sim = dd.sim ? `<div class="mini sim" data-open-sim="1"><div class="t">📝 ${UI.esc(dd.sim.rotulo)}</div><div class="m"><span>${dd.sim.adaptacao ? "mês de adaptação" : dd.sim.tipo === "medcof" ? "MedCof" : "prova antiga"}</span>${dd.sim.resultado ? `<b>${UI.pct(dd.sim.resultado.acertos, dd.sim.resultado.total)}%</b>` : ""}</div></div>` : "";
      const meta = p.metaDia[d] || 0;
      const vazio = !aulas && !revs && !sim ? `<div class="faint" style="font-size:12px">${wd === 0 ? "Folga / atrasos" : wd === 6 ? "Sem simulado" : w.pausa ? "Pausa" : "—"}</div>` : "";
      return `<div class="day ${d === hoje ? "today" : ""} ${wd === 0 || wd === 6 ? "weekend" : ""}">
        <div class="day-h"><span class="dn">${D.diaSemana(d)}</span><span class="dd">${D.br(d)}</span></div>
        ${sim}
        ${aulas ? `<div class="day-sec">Aulas</div>${aulas}` : ""}
        ${revs ? `<div class="day-sec">Revisões · ${dd.revs.length}</div><div class="revs">${revs}</div>` : ""}
        ${vazio}
        ${meta ? `<div class="day-meta"><span>Meta</span><b>${meta} questões</b></div>` : ""}
      </div>`;
    }).join("");

    return `
    <div class="page-head">
      <div><h1>Cronograma</h1><p>Os 5 cronogramas MedCof unidos: o Bloco N de cada área vira a Semana N. Aulas de segunda a sexta, simulado no sábado e domingo livre para descansar ou recuperar atrasos.</p></div>
    </div>

    <div class="card" style="margin-bottom:16px">
      <div class="card-title"><h3>Visão geral · ${p.semanas.length} semanas até a prova</h3><span class="muted">fim do cronograma: <b>${p.fimCronograma ? D.brFull(p.fimCronograma) : "—"}</b> · prova: <b>${D.brFull(s.dataProva)}</b></span></div>
      <div class="weeks-map">${mapa}</div>
      <div class="legend">
        <span><i style="background:var(--or-200)"></i>progresso da semana</span>
        <span><i style="background:var(--or-400)"></i>semana concluída</span>
        <span><i style="background:#fff;border:1px solid var(--line-2)"></i>reta final</span>
        <span><i style="background:repeating-linear-gradient(45deg,#eee,#eee 2px,#fff 2px,#fff 4px)"></i>pausa</span>
        <span><i style="outline:2px solid var(--or-600)"></i>semana atual</span>
      </div>
    </div>

    <div class="row" style="justify-content:space-between">
      <div class="week-title"><h2>Semana ${w.num} <span class="muted" style="font-weight:600;font-size:15px">· ${D.intervalo(w.inicio, w.fim)}</span></h2><div class="muted">${subtitulo}</div></div>
      <div class="week-nav">
        ${w.bloco || w.pausa ? `<button class="btn sm ${w.pausa ? "primary" : ""}" id="pausa" title="Semanas de pausa empurram o restante do cronograma para frente">${w.pausa ? "Desfazer pausa" : "Não vou conseguir estudar nesta semana"}</button>` : ""}
        <a class="btn sm" href="#/cronograma?w=${Math.max(1, w.num - 1)}">←</a>
        <a class="btn sm" href="#/cronograma">Hoje</a>
        <a class="btn sm" href="#/cronograma?w=${Math.min(p.semanas.length, w.num + 1)}">→</a>
      </div>
    </div>
    ${w.pausa ? `<div class="note" style="margin-top:12px">Semana marcada como pausa: o bloco que seria desta semana passou para a próxima, e todo o restante foi empurrado uma semana. A folga da reta final diminuiu.</div>` : ""}
    <div class="days">${dias}</div>`;
  },
  bind(root, params) {
    UI.bindItens(root);
    const b = root.querySelector("#pausa");
    if (b) b.addEventListener("click", () => {
      const w = this.semanaAtual(params);
      Store.update((s) => {
        if (s.pausas.includes(w.inicio)) s.pausas = s.pausas.filter((x) => x !== w.inicio);
        else s.pausas.push(w.inicio);
      });
      UI.toast(w.pausa ? "Pausa desfeita" : "Semana marcada como pausa. O cronograma foi reajustado.");
    });
  },
};
