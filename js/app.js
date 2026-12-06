// Roteador simples por hash (#/rota?param=valor) + menu superior.
window.App = (() => {
  const MENU = [
    ["hoje", "Hoje"],
    ["cronograma", "Cronograma"],
    ["revisoes", "Revisões"],
    ["simulados", "Simulados"],
    ["metas", "Metas"],
    ["provas", "Análise de Provas"],
    ["guia", "Guia Estatístico"],
    ["erros", "Caderno de Erros"],
  ];

  function rota() {
    const [path, qs] = (location.hash.replace(/^#\/?/, "") || "hoje").split("?");
    const nome = Views[path] ? path : "hoje";
    return { nome, params: Object.fromEntries(new URLSearchParams(qs || "")) };
  }

  function render() {
    const { nome, params } = rota();
    const view = Views[nome];
    document.getElementById("nav").innerHTML = MENU.map(([k, t]) => `<a href="#/${k}" class="${k === nome ? "active" : ""}">${t}</a>`).join("");
    document.querySelector(".nav-gear").classList.toggle("active", nome === "ajustes");
    document.title = `${view.titulo} · Residência Lu`;
    const root = document.getElementById("view");
    const y = window.scrollY;
    try {
      root.innerHTML = view.render(params);
      view.bind(root, params);
    } catch (e) {
      console.error(e);
      root.innerHTML = `<div class="card"><b>Ops, algo deu errado nesta tela.</b><pre class="muted" style="white-space:pre-wrap">${UI.esc(e.stack || e)}</pre></div>`;
    }
    if (render._ultima === location.hash) window.scrollTo(0, y); else window.scrollTo(0, 0);
    render._ultima = location.hash;
    const ativo = document.querySelector(".nav a.active");
    if (ativo) ativo.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  window.addEventListener("hashchange", render);
  Store.onChange(() => {
    render();
    // Se o modal de uma aula está aberto, ele se redesenha sozinho quando necessário.
  });
  if (D.simulando) {
    const b = document.createElement("div");
    b.className = "sim-banner";
    b.innerHTML = `Simulando a data ${D.brFull(D.today())} · <a href="${location.pathname}${location.hash}">voltar para hoje</a>`;
    document.body.prepend(b);
  }
  render();
  return { render };
})();
