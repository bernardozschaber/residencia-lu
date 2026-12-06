// Datas sempre como string ISO "AAAA-MM-DD" (sem fuso), aritmética em UTC.
window.D = (() => {
  const pad = (n) => String(n).padStart(2, "0");
  const DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  const DIAS_LONGOS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const MESES_LONGOS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

  const p = (iso) => { const [y, m, d] = iso.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)); };
  const f = (dt) => dt.toISOString().slice(0, 10);
  const add = (iso, n) => { const d = p(iso); d.setUTCDate(d.getUTCDate() + n); return f(d); };
  const diff = (a, b) => Math.round((p(b) - p(a)) / 864e5); // b − a, em dias
  const dow = (iso) => p(iso).getUTCDay();
  const weekStart = (iso) => add(iso, -((dow(iso) + 6) % 7)); // segunda-feira

  // ?hoje=2027-03-10 na URL simula outra data (útil para testar o planejamento).
  const override = new URLSearchParams(location.search).get("hoje");
  const today = () => {
    if (override && /^\d{4}-\d{2}-\d{2}$/.test(override)) return override;
    const n = new Date();
    return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`;
  };

  const br = (iso) => { const d = p(iso); return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}`; };
  const brFull = (iso) => `${br(iso)}/${iso.slice(0, 4)}`;
  const curto = (iso) => { const d = p(iso); return `${d.getUTCDate()} ${MESES[d.getUTCMonth()]}`; };
  const longo = (iso) => { const d = p(iso); return `${DIAS_LONGOS[d.getUTCDay()]}, ${d.getUTCDate()} de ${MESES_LONGOS[d.getUTCMonth()]}`; };
  const diaSemana = (iso) => DIAS[dow(iso)];
  const intervalo = (a, b) => {
    const da = p(a), db = p(b);
    return da.getUTCMonth() === db.getUTCMonth()
      ? `${da.getUTCDate()}–${db.getUTCDate()} ${MESES[db.getUTCMonth()]}`
      : `${curto(a)} – ${curto(b)}`;
  };

  return { p, f, add, diff, dow, weekStart, today, br, brFull, curto, longo, diaSemana, intervalo, DIAS, MESES, simulando: !!override };
})();
