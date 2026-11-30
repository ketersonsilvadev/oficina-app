/* ==========================================================
   app.js - o "cérebro" do app (usado nas duas páginas)
   ========================================================== */

/* ---------- 1. DADOS ----------
   localStorage guarda texto no navegador, mesmo depois de fechar.
   Como só guarda texto, usamos JSON para transformar a lista em
   texto (stringify) e o texto de volta em lista (parse). */
const CHAVE = "oficina-os";

const NOMES = {
  aguardando: "Aguardando",
  andamento: "Em andamento",
  pronto: "Pronto",
};

function lerOS() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE)) || [];
  } catch (erro) {
    return []; // se os dados estiverem quebrados, começa vazio
  }
}

function salvarOS(lista) {
  localStorage.setItem(CHAVE, JSON.stringify(lista));
}

/* Segurança: transforma qualquer texto digitado em texto "seguro"
   antes de colocar no HTML (evita que alguém digite código malicioso). */
function escapar(texto) {
  const div = document.createElement("div");
  div.textContent = texto;
  return div.innerHTML;
}

/* Transforma 380 em "R$ 380,00" */
function formatarReais(numero) {
  return numero.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/* Total da OS = soma do valor das peças + mão de obra */
function calcularTotal(os) {
  const pecas = (os.pecas || []).reduce((soma, peca) => soma + peca.valor, 0);
  return pecas + (os.maoDeObra || 0);
}

/* Texto que aparece no cartão do painel */
function textoValor(os) {
  const total = calcularTotal(os);
  return total > 0 ? formatarReais(total) : "Orçamento pendente";
}

/* ---------- 2. PÁGINA NOVA OS ----------
   Só roda se o formulário existir na página atual. */
const form = document.getElementById("form-os");

if (form) {
  form.addEventListener("submit", function (evento) {
    evento.preventDefault(); // impede a página de recarregar

    const novaOS = {
      id: Date.now(), // número único: a data/hora em milissegundos
      cliente: form.cliente.value.trim(),
      telefone: form.telefone.value.trim(),
      placa: form.placa.value.trim().toUpperCase(),
      modelo: form.modelo.value.trim(),
      problema: form.problema.value.trim(),
      status: "aguardando",
      pecas: [],
      maoDeObra: 0,
    };

    const lista = lerOS();
    lista.unshift(novaOS); // unshift coloca a nova OS no começo
    salvarOS(lista);

    window.location.href = "index.html"; // volta para o painel
  });
}

/* ---------- 3. PÁGINA PAINEL ---------- */
const areaLista = document.getElementById("lista");

if (areaLista) {
  let filtroAtual = "todas";

  const desenharPainel = () => {
    const todas = lerOS();

    // Atualiza os números dos filtros
    document.querySelectorAll("[data-contagem]").forEach((span) => {
      const tipo = span.dataset.contagem;
      span.textContent =
        tipo === "todas"
          ? todas.length
          : todas.filter((os) => os.status === tipo).length;
    });

    // Aplica o filtro escolhido
    const visiveis =
      filtroAtual === "todas"
        ? todas
        : todas.filter((os) => os.status === filtroAtual);

    // Sem nada para mostrar
    if (visiveis.length === 0) {
      areaLista.innerHTML =
        '<p class="vazio">Nenhuma OS por aqui. Toque em “+ Nova OS” para começar.</p>';
      return;
    }

    // Monta um cartão para cada OS e junta tudo
    areaLista.innerHTML = visiveis
      .map(
        (os) => `
        <a class="cartao-link" href="detalhes.html?id=${os.id}">
        <article class="cartao cartao--${os.status}">
          <div class="cartao__linha">
            <span class="placa">${escapar(os.placa)}</span>
            <span class="status status--${os.status}">${NOMES[os.status]}</span>
          </div>
          <h2 class="cartao__carro">${escapar(os.modelo)}</h2>
          <p class="cartao__cliente">${escapar(os.cliente)}</p>
          <p class="cartao__problema">${escapar(os.problema)}</p>
          <p class="cartao__valor">${textoValor(os)}</p>
        </article>
        </a>`
      )
      .join("");
  };

  // Clique nos filtros
  document.querySelectorAll("[data-filtro]").forEach((botao) => {
    botao.addEventListener("click", () => {
      filtroAtual = botao.dataset.filtro;
      document
        .querySelectorAll("[data-filtro]")
        .forEach((b) => b.classList.remove("filtro--ativo"));
      botao.classList.add("filtro--ativo");
      desenharPainel();
    });
  });

  desenharPainel(); // desenha assim que a página abre

  // Ao voltar com o botão "Voltar" do navegador/celular, o navegador mostra
  // a página antiga guardada na memória, sem rodar o JS de novo.
  // O evento "pageshow" avisa quando isso acontece, e aí redesenhamos.
  window.addEventListener("pageshow", desenharPainel);
}
