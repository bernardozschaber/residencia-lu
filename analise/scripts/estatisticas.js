#!/usr/bin/env node
// Gera a incidência por área, especialidade e tema a partir das questões classificadas.
//
// Entrada:  analise/edicoes.json, analise/classificacao/*.json, analise/especialidades.json,
//           js/data/aulas.js (AULAS) e js/data/provas.js (PROVAS, PESOS_PROVAS).
// Saída:    js/data/incidencia.js (usado pelo site) e analise/CURADORIA.md (relatório).
//
// Regras:
// - Questões anuladas ficam de fora.
// - Incidência de um tema numa prova = questões do tema ÷ questões válidas da edição × 100,
//   com média entre as edições da prova.
// - ENARE e ENAMED formam uma categoria (CATEGORIAS): a % da categoria é a média simples das duas provas.
// - Incidência geral = média das categorias ponderada por PESOS_PROVAS (só categorias com edições analisadas).
// - Um caderno usado por duas provas (mesmaProvaQue) conta para as duas, mas só uma vez nos totais gerais.
//
// Uso: node analise/scripts/estatisticas.js

const fs = require("fs");
const path = require("path");

const RAIZ = path.resolve(__dirname, "..", "..");
const ler = (p) => fs.readFileSync(path.join(RAIZ, p), "utf8");
const json = (p) => JSON.parse(ler(p));

const window = {};
new Function("window", ler("js/data/aulas.js") + ";" + ler("js/data/provas.js"))(window);
const { AULAS, PROVAS, CATEGORIAS, PESOS_PROVAS, categoriaDe } = window;
const AULA = Object.fromEntries(AULAS.map((a) => [a.id, a]));
const AREAS = ["CM", "CIR", "GO", "PED", "PREV"];
const NOME_AREA = { CM: "Clínica Médica", CIR: "Cirurgia", GO: "Ginecologia e Obstetrícia", PED: "Pediatria", PREV: "Preventiva" };

// ---------- Especialidades ----------
const ESPECIALIDADE = {};
const espMapa = json("analise/especialidades.json");
for (const area of AREAS)
  for (const [nome, ids] of Object.entries(espMapa[area]))
    ids.forEach((s) => (ESPECIALIDADE[`${area.toLowerCase()}-${s}`] = nome));
const areaDe = (aulaId) => aulaId.split("-")[0].toUpperCase();
const espDe = (aulaId) => ESPECIALIDADE[aulaId] || `${NOME_AREA[areaDe(aulaId)]}: outros`;

// ---------- Edições ----------
// A chave de cada edição no site é o ano de ingresso (número), como nos simulados.
// ENARE "2021-2022" -> 2022. A reaplicação do ENAMED fica como "2026r".
const chaveEdicao = (e) => {
  if (/reaplicacao/.test(e.edicao)) return e.edicao.slice(0, 4) + "r";
  const m = e.edicao.match(/(\d{4})$/);
  return Number(m[1]);
};
const rotuloEdicao = (e) => (/reaplicacao/.test(e.edicao) ? `${e.edicao.slice(0, 4)} (reaplicação)` : e.edicao.replace("-", "/"));

const edicoes = json("analise/edicoes.json").edicoes.filter((e) => e.janela);
const cadernos = {}; // id do caderno -> classificação
const edicoesUsadas = [];
for (const e of edicoes) {
  const fonte = e.mesmaProvaQue || e.id;
  const arq = path.join(RAIZ, "analise", "classificacao", fonte + ".json");
  if (!fs.existsSync(arq)) { console.warn("sem classificação:", e.id); continue; }
  if (!cadernos[fonte]) {
    const c = JSON.parse(fs.readFileSync(arq, "utf8"));
    const anul = new Set(c.anuladas || []);
    c.validas = c.questoes.filter((q) => !anul.has(q[0]));
    cadernos[fonte] = c;
  }
  edicoesUsadas.push({ ...e, fonte, chave: chaveEdicao(e), rotulo: rotuloEdicao(e) });
}

// ---------- Contagem por edição ----------
const contar = (validas, chaveFn) => {
  const out = {};
  validas.forEach((q) => { const k = chaveFn(q[1]); out[k] = (out[k] || 0) + 1; });
  return out;
};

const ANALISE_PROVAS = {};
const porProva = {}; // prova -> [{ tot, areas, esps, temas }]
for (const e of edicoesUsadas) {
  const c = cadernos[e.fonte];
  const tot = c.validas.length;
  const areas = contar(c.validas, areaDe);
  const esps = contar(c.validas, espDe);
  const temas = contar(c.validas, (id) => id);
  (porProva[e.prova] = porProva[e.prova] || []).push({ tot, areas, esps, temas });
  ANALISE_PROVAS[e.prova] = ANALISE_PROVAS[e.prova] || {};
  ANALISE_PROVAS[e.prova][e.chave] = {
    rotulo: e.rotulo,
    questoes: c.questoes.length,
    anuladas: c.questoes.length - tot,
    ...(e.mesmaProvaQue ? { mesmaProvaQue: e.mesmaProvaQue } : {}),
    areas: Object.fromEntries(AREAS.map((a) => [a, areas[a] || 0])),
    temas: Object.entries(temas).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([aulaId, n]) => ({ aulaId, n })),
  };
}

// ---------- Incidência ----------
const r1 = (x) => Math.round(x * 10) / 10;
const r2 = (x) => Math.round(x * 100) / 100;
// Incidência por categoria: média simples das provas da categoria (ENARE e ENAMED valem o mesmo).
const provasComDados = CATEGORIAS.map((c) => c.id).filter((cid) => CATEGORIAS.find((c) => c.id === cid).provas.some((p) => porProva[p]));
const membros = (cid) => CATEGORIAS.find((c) => c.id === cid).provas.filter((p) => porProva[p]);
const somaPesos = provasComDados.reduce((s, id) => s + PESOS_PROVAS[id], 0);

// Média, numa prova, da % que a chave k representa em cada edição.
const pctUmaProva = (pid, campo, k) => {
  const eds = porProva[pid];
  return eds.reduce((s, e) => s + ((e[campo][k] || 0) / e.tot) * 100, 0) / eds.length;
};
const pctProva = (cid, campo, k) => membros(cid).reduce((s, p) => s + pctUmaProva(p, campo, k), 0) / membros(cid).length;
const pctGeral = (campo, k) => provasComDados.reduce((s, id) => s + pctProva(id, campo, k) * PESOS_PROVAS[id], 0) / somaPesos;
// Cadernos distintos de cada categoria (o ENARE 2025/2026 é o mesmo caderno do ENAMED 2025).
const fontesCat = (cid) => [...new Set(edicoesUsadas.filter((e) => categoriaDe(e.prova) === cid).map((e) => e.fonte))];

const areasPorProva = Object.fromEntries(provasComDados.map((id) => [id, Object.fromEntries(AREAS.map((a) => [a, r1(pctProva(id, "areas", a))]))]));
const areasGeral = Object.fromEntries(AREAS.map((a) => [a, r1(pctGeral("areas", a))]));

// Totais gerais: cada caderno uma vez só.
const cadernosLista = Object.entries(cadernos);
const totalValidas = cadernosLista.reduce((s, [, c]) => s + c.validas.length, 0);
const totalAnuladas = cadernosLista.reduce((s, [, c]) => s + c.questoes.length - c.validas.length, 0);

// Especialidades
const nomesEsp = [...new Set([...Object.values(ESPECIALIDADE), ...cadernosLista.flatMap(([, c]) => c.validas.map((q) => espDe(q[1])))])];
const INCIDENCIA_ESPECIALIDADES = {};
for (const nome of nomesEsp) {
  const area = AREAS.find((a) => espMapa[a][nome]) || AREAS.find((a) => nome.startsWith(NOME_AREA[a] + ":"));
  const questoes = cadernosLista.reduce((s, [, c]) => s + c.validas.filter((q) => espDe(q[1]) === nome).length, 0);
  INCIDENCIA_ESPECIALIDADES[nome] = {
    area,
    pct: r2(pctGeral("esps", nome)),
    porProva: Object.fromEntries(provasComDados.map((id) => [id, r2(pctProva(id, "esps", nome))])),
    questoes,
  };
}

// Temas (aulas) + questões que caíram, para mostrar no modal da aula
const INCIDENCIA_TEMAS = {};
const idsTemas = new Set(cadernosLista.flatMap(([, c]) => c.validas.map((q) => q[1])));
for (const aulaId of idsTemas) {
  const recorrencia = {};
  provasComDados.forEach((cid) => {
    const k = fontesCat(cid).filter((f) => cadernos[f].validas.some((q) => q[1] === aulaId)).length;
    if (k) recorrencia[cid] = k;
  });
  const cadernosComTema = cadernosLista.filter(([, c]) => c.validas.some((q) => q[1] === aulaId)).length;
  const lista = [];
  for (const e of edicoesUsadas) {
    if (e.mesmaProvaQue) continue; // a questão já aparece pelo caderno original
    cadernos[e.fonte].validas.filter((q) => q[1] === aulaId).forEach((q) => lista.push([e.prova, e.chave, q[0], q[2]]));
  }
  INCIDENCIA_TEMAS[aulaId] = {
    pct: r2(pctGeral("temas", aulaId)),
    porProva: Object.fromEntries(provasComDados.map((id) => [id, r2(pctProva(id, "temas", aulaId))]).filter(([, v]) => v > 0)),
    recorrencia, // nº de edições de cada prova em que o tema caiu
    questoes: lista.length,
    edicoes: cadernosComTema,
    lista, // [prova, edição, nº da questão, assunto]
  };
}

const edicoesPorProva = Object.fromEntries(provasComDados.map((id) => [id, fontesCat(id).length]));
// Peso das áreas para as metas de questões: média ponderada das categorias principais.
const provasMeta = ["psu-mg", "enare-enamed"];
const pesoMeta = provasMeta.reduce((s, id) => s + PESOS_PROVAS[id], 0);
const areasMeta = Object.fromEntries(AREAS.map((a) => [a, r1(provasMeta.reduce((s, id) => s + pctProva(id, "areas", a) * PESOS_PROVAS[id], 0) / pesoMeta)]));
const INCIDENCIA = {
  status: "analisado",
  provasMeta,
  meta: areasMeta,
  geradoEm: new Date().toISOString().slice(0, 10),
  totais: { cadernos: cadernosLista.length, questoesValidas: totalValidas, anuladas: totalAnuladas, edicoesPorProva },
  geral: areasGeral,
  areas: areasPorProva,
};

// ---------- js/data/incidencia.js ----------
const out = `// GERADO por analise/scripts/estatisticas.js a partir de analise/classificacao/. Não edite à mão.
// Incidência = questões válidas do tema ÷ questões válidas da edição × 100, média das edições de cada prova;
// ENARE e ENAMED formam uma categoria (média simples das duas); a incidência geral é a média
// das categorias ponderada por PESOS_PROVAS. Anuladas ficam de fora.

// Por grande área (% das questões): geral, por categoria (areas) e para as metas (meta).
// "porProva" e "recorrencia" em todo o arquivo usam o id da categoria (ENARE e ENAMED = "enare-enamed").
window.INCIDENCIA = ${JSON.stringify(INCIDENCIA, null, 1)};

// Especialidade (pequena área) de cada aula.
window.ESPECIALIDADE = ${JSON.stringify(ESPECIALIDADE)};

// Por especialidade: { area, pct (geral), porProva, questoes }.
window.INCIDENCIA_ESPECIALIDADES = ${JSON.stringify(INCIDENCIA_ESPECIALIDADES, null, 1)};

// Por tema (aula): { pct, porProva, recorrencia: { prova: nº de edições }, questoes, edicoes, lista: [[prova, edição, nº, assunto]] }.
window.INCIDENCIA_TEMAS = {
${Object.entries(INCIDENCIA_TEMAS).sort((a, b) => b[1].pct - a[1].pct).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")}
};

// Cada edição analisada: { rotulo, questoes, anuladas, areas: { CM: n, ... }, temas: [{ aulaId, n }] }.
window.ANALISE_PROVAS = ${JSON.stringify(ANALISE_PROVAS)};
`;
fs.writeFileSync(path.join(RAIZ, "js", "data", "incidencia.js"), out);

// ---------- analise/CURADORIA.md ----------
const nomeProva = Object.fromEntries([...PROVAS.map((p) => [p.id, p.nome]), ...CATEGORIAS.map((c) => [c.id, c.nome])]);
const fmt = (x) => (x ? x.toFixed(1).replace(".", ",") : "–");
const TAG = { diamante: "Diamante", verde: "Verde", amarela: "Amarela", vermelha: "Vermelha", bonus: "Bônus" };
const temasOrd = Object.entries(INCIDENCIA_TEMAS).sort((a, b) => b[1].pct - a[1].pct);
const totalEds = edicoesUsadas.filter((e) => !e.mesmaProvaQue).length;
const md = [];
md.push(`# Curadoria das provas-alvo

> Gerado por \`analise/scripts/estatisticas.js\` em ${INCIDENCIA.geradoEm}. Não edite à mão: mude a classificação e rode o script de novo.

**Base:** ${cadernosLista.length} cadernos de prova, ${totalValidas} questões válidas (${totalAnuladas} anuladas ficaram de fora).
Cada questão foi classificada em uma das ${AULAS.length} aulas do cronograma MedCof, pelo conteúdo cobrado (não pela seção da prova).

**Como ler a incidência:** % das questões de uma prova sobre o tema, na média das edições.
A coluna **Geral** pondera as provas pela preferência da Lu: ${provasComDados.map((id) => `${nomeProva[id]} ${PESOS_PROVAS[id]}`).join(", ")}
(pesos recalculados sobre ${somaPesos}, porque a Santa Casa MG ainda não tem provas).
ENARE e ENAMED formam uma categoria só, e as duas provas têm o mesmo peso dentro dela.
**Recorrência** = em quantas das ${totalEds} edições o tema caiu ao menos uma vez.

| Prova | Edições analisadas |
|---|---|
${PROVAS.filter((p) => porProva[p.id]).map((p) => p.id).map((id) => `| ${nomeProva[id]} | ${edicoesUsadas.filter((e) => e.prova === id).map((e) => e.rotulo + (e.mesmaProvaQue ? " (mesmo caderno do ENAMED 2025)" : "")).join(", ")} |`).join("\n")}
| Santa Casa MG | nenhuma (provas não encontradas) |
`);

md.push(`## 1. Grandes áreas

| Área | Geral | ${provasComDados.map((id) => nomeProva[id]).join(" | ")} |
|---|---|${provasComDados.map(() => "---").join("|")}|
${AREAS.map((a) => `| ${NOME_AREA[a]} | **${fmt(areasGeral[a])}%** | ${provasComDados.map((id) => fmt(areasPorProva[id][a]) + "%").join(" | ")} |`).join("\n")}

As áreas seguem a aula em que a questão foi classificada. Exemplo: rastreamento de câncer de mama está numa aula de Preventiva, então conta como Preventiva mesmo quando aparece no bloco de GO da prova.
`);

md.push(`## 2. Pequenas áreas (especialidades)\n`);
for (const a of AREAS) {
  const lista = Object.entries(INCIDENCIA_ESPECIALIDADES).filter(([, v]) => v.area === a && v.questoes).sort((x, y) => y[1].pct - x[1].pct);
  md.push(`### ${NOME_AREA[a]}

| Especialidade | Geral | Questões | ${provasComDados.map((id) => nomeProva[id]).join(" | ")} |
|---|---|---|${provasComDados.map(() => "---").join("|")}|
${lista.map(([n, v]) => `| ${n} | **${fmt(v.pct)}%** | ${v.questoes} | ${provasComDados.map((id) => fmt(v.porProva[id])).join(" | ")} |`).join("\n")}
`);
}

md.push(`## 3. Os 60 temas que mais caem

Tag = classificação de prioridade da MedCof, para comparar com a incidência real.

| # | Tema (aula) | Área | Tag MedCof | Geral | Questões | Recorrência | Onde mais cai |
|---|---|---|---|---|---|---|---|
${temasOrd.slice(0, 60).map(([id, v], i) => {
  const a = AULA[id];
  const top = Object.entries(v.porProva).sort((x, y) => y[1] - x[1]).slice(0, 2).map(([p, x]) => `${nomeProva[p]} ${fmt(x)}%`).join(", ");
  return `| ${i + 1} | ${a ? a.titulo : id} \`${id}\` | ${areaDe(id)} | ${a ? TAG[a.tag] : "–"} | **${fmt(v.pct)}%** | ${v.questoes} | ${v.edicoes}/${totalEds} | ${top} |`;
}).join("\n")}
`);

md.push(`## 4. Temas que caem em todas (ou quase todas) as edições

Temas presentes em pelo menos 2/3 das edições: são os "fundamentais".

${temasOrd.filter(([, v]) => v.edicoes >= Math.ceil((totalEds * 2) / 3)).sort((a, b) => b[1].edicoes - a[1].edicoes || b[1].pct - a[1].pct).map(([id, v]) => `- **${AULA[id].titulo}** (${areaDe(id)}, ${TAG[AULA[id].tag]}): caiu em ${v.edicoes}/${totalEds} edições, ${v.questoes} questões`).join("\n")}
`);

const divergentes = (cond) => temasOrd.filter(([id, v]) => AULA[id] && cond(AULA[id].tag, v));
md.push(`## 5. Onde a incidência real discorda da tag MedCof

**Caem muito, mas a MedCof não marca como prioridade** (tag Amarela, Vermelha ou Bônus e incidência geral ≥ 0,5%):

${divergentes((t, v) => ["amarela", "vermelha", "bonus"].includes(t) && v.pct >= 0.5).map(([id, v]) => `- ${AULA[id].titulo} (${areaDe(id)}, ${TAG[AULA[id].tag]}): ${fmt(v.pct)}%, ${v.questoes} questões em ${v.edicoes} edições`).join("\n") || "- nenhum"}

**Diamante que quase não caiu nas provas-alvo** (incidência geral < 0,3%):

Atenção: parte disso vem da forma de classificar. Cada questão vai para uma aula só, a mais específica.
Sífilis na gestação conta em "Infecções e Gravidez", úlceras genitais em "Úlceras Genitais", tuberculose
na APS em "Tuberculose e Hanseníase na APS", e assim por diante. Aulas de introdução e de antibióticos
são base para outras e quase nunca são o assunto principal de uma questão.

${AULAS.filter((a) => a.tag === "diamante" && (!INCIDENCIA_TEMAS[a.id] || INCIDENCIA_TEMAS[a.id].pct < 0.3)).map((a) => `- ${a.titulo} (${a.area}): ${INCIDENCIA_TEMAS[a.id] ? `${fmt(INCIDENCIA_TEMAS[a.id].pct)}%, ${INCIDENCIA_TEMAS[a.id].questoes} questões` : "nenhuma questão"}`).join("\n") || "- nenhum"}
`);

md.push(`## 6. Temas que não caíram em nenhuma prova analisada

${AREAS.map((a) => {
  const l = AULAS.filter((x) => x.area === a && !INCIDENCIA_TEMAS[x.id]);
  return `**${NOME_AREA[a]}** (${l.length}): ${l.map((x) => `${x.titulo} (${TAG[x.tag]})`).join("; ")}`;
}).join("\n\n")}
`);

md.push(`## 7. Ranking por prova (top 15 de cada)
`);
for (const pid of provasComDados) {
  const l = temasOrd.filter(([, v]) => v.porProva[pid]).sort((a, b) => b[1].porProva[pid] - a[1].porProva[pid]).slice(0, 15);
  md.push(`### ${nomeProva[pid]} (${edicoesPorProva[pid]} cadernos)

| # | Tema | Área | % na prova | Edições em que caiu |
|---|---|---|---|---|
${l.map(([id, v], i) => `| ${i + 1} | ${AULA[id] ? AULA[id].titulo : id} | ${areaDe(id)} | ${fmt(v.porProva[pid])}% | ${v.recorrencia[pid]}/${edicoesPorProva[pid]} |`).join("\n")}
`);
}

md.push(`## 8. Assuntos específicos dos 30 temas mais cobrados

O que exatamente foi perguntado, questão por questão.
`);
const rot = (pid, ch) => (ANALISE_PROVAS[pid][ch] || {}).rotulo || ch;
for (const [id, v] of temasOrd.slice(0, 30)) {
  md.push(`### ${AULA[id].titulo} \`${id}\` · ${fmt(v.pct)}%

${v.lista.map(([p, ch, n, s]) => `- ${nomeProva[p]} ${rot(p, ch)}, Q${n}: ${s}`).join("\n")}
`);
}

const outros = cadernosLista.flatMap(([cid, c]) => c.validas.filter((q) => /-outro$/.test(q[1])).map((q) => `- ${cid}, Q${q[0]} (${areaDe(q[1])}): ${q[2]}`));
md.push(`## 9. Questões sem aula correspondente no cronograma

${outros.join("\n") || "- nenhuma"}
`);

fs.writeFileSync(path.join(RAIZ, "analise", "CURADORIA.md"), md.join("\n"));
console.log(`ok: ${cadernosLista.length} cadernos, ${totalValidas} válidas, ${totalAnuladas} anuladas, ${idsTemas.size} temas com questões`);
console.log("geral:", areasGeral);
