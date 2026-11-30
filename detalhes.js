/* ==========================================================
   detalhes.js - página de detalhes de uma OS
   (usa as funções do app.js: lerOS, salvarOS, escapar...)
   ========================================================== */

/* ---------- 1. DESCOBRIR QUAL OS ABRIR ----------
   O link do cartão é "detalhes.html?id=123".
   URLSearchParams lê o que vem depois do "?". */
const parametros = new URLSearchParams(window.location.search);
const idDaOS = Number(parametros.get("id"));

const todasAsOS = lerOS();
const osAtual = todasAsOS.find((os) => os.id === idDaOS);

/* ---------- 2. ELEMENTOS DA PÁGINA ---------- */
const elNaoEncontrada = document.getElementById("nao-encontrada");
const elConteudo = document.getElementById("conteudo-os");
const elStatus = document.getElementById("d-status");
const elListaPecas = document.getElementById("lista-pecas");
const elTotal = document.getElementById("d-total");
const elMaoDeObra = document.getElementById("mao-de-obra");
const formPeca = document.getElementById("form-peca");
const elWhats = document.getElementById("d-whats");

/* ---------- 3. MENSAGEM DO WHATSAPP ----------
   A mensagem muda conforme o status da OS. */
function montarMensagem() {
  const primeiroNome = osAtual.cliente.split(" ")[0];
  const carro = osAtual.modelo + " (placa " + osAtual.placa + ")";

  if (osAtual.status === "pronto") {
    const total = calcularTotal(osAtual);
    const valor = total > 0 ? " Valor total: " + formatarReais(total) + "." : "";
    return "Olá, " + primeiroNome + "! O seu " + carro +
      " está pronto, pode vir buscar!" + valor;
  }

  if (osAtual.status === "andamento") {
    return "Olá, " + primeiroNome + "! O seu " + carro +
      " já está sendo preparado. Avisamos por aqui assim que ficar pronto.";
  }

  // Aguardando: se já tem peças ou mão de obra, manda o orçamento completo
  if (calcularTotal(osAtual) > 0) {
    return "Olá, " + primeiroNome + "! Recebemos o seu " + carro +
      ". Segue o orçamento:\n\n" + montarLinhasOrcamento() +
      "\n\n*Total: " + formatarReais(calcularTotal(osAtual)) + "*" +
      "\n\nPodemos começar o serviço?";
  }

  // Ainda sem valores: avisa que o orçamento vem depois
  return "Olá, " + primeiroNome + "! Recebemos o seu " + carro +
    ". Assim que terminarmos a avaliação, enviamos o orçamento por aqui.";
}

/* Monta as linhas do orçamento, uma por item:
   "• Pastilha de freio: R$ 120,00" */
function montarLinhasOrcamento() {
  const linhas = osAtual.pecas.map(
    (peca) => "• " + peca.nome + ": " + formatarReais(peca.valor)
  );
  if (osAtual.maoDeObra > 0) {
    linhas.push("• Mão de obra: " + formatarReais(osAtual.maoDeObra));
  }
  return linhas.join("\n"); // "\n" = quebra de linha
}

/* Link do WhatsApp: só números, com o código do Brasil (55) na frente.
   encodeURIComponent transforma a mensagem em texto aceito dentro de um link
   (espaços, acentos e "!" viram códigos). */
function montarLinkWhatsapp() {
  let numero = osAtual.telefone.replace(/\D/g, "");
  if (numero.length <= 11) numero = "55" + numero;
  return "https://wa.me/" + numero + "?text=" + encodeURIComponent(montarMensagem());
}

/* ---------- 4. DESENHAR A TELA ---------- */
function desenhar() {
  // Etiqueta de status
  elStatus.className = "status status--" + osAtual.status;
  elStatus.textContent = NOMES[osAtual.status];

  // Botão do status atual fica destacado
  document.querySelectorAll("[data-status]").forEach((botao) => {
    botao.classList.toggle("filtro--ativo", botao.dataset.status === osAtual.status);
  });

  // Lista de peças
  if (osAtual.pecas.length === 0) {
    elListaPecas.innerHTML = '<li class="peca-vazia">Nenhuma peça adicionada.</li>';
  } else {
    elListaPecas.innerHTML = osAtual.pecas
      .map(
        (peca, indice) => `
        <li>
          <span>${escapar(peca.nome)}</span>
          <span>${formatarReais(peca.valor)}</span>
          <button type="button" class="peca-remover" data-indice="${indice}"
                  aria-label="Remover ${escapar(peca.nome)}">✕</button>
        </li>`
      )
      .join("");
  }

  // Total
  elTotal.textContent = formatarReais(calcularTotal(osAtual));

  // Link do WhatsApp acompanha o status e o total
  elWhats.href = montarLinkWhatsapp();
}

/* Salva a lista inteira (a osAtual já foi alterada dentro dela) e redesenha */
function salvarEDesenhar() {
  salvarOS(todasAsOS);
  desenhar();
}

/* ---------- 5. COMEÇAR ---------- */
if (!osAtual) {
  elNaoEncontrada.hidden = false;
} else {
  elConteudo.hidden = false;

  // OS criadas na etapa 3 ainda não têm peças nem mão de obra
  osAtual.pecas = osAtual.pecas || [];
  osAtual.maoDeObra = osAtual.maoDeObra || 0;

  // Preenche os dados fixos. textContent é seguro: trata tudo como texto.
  document.title = "OS " + osAtual.placa;
  document.getElementById("d-placa").textContent = osAtual.placa;
  document.getElementById("d-modelo").textContent = osAtual.modelo;
  document.getElementById("d-cliente").textContent =
    osAtual.cliente + " • " + osAtual.telefone;
  document.getElementById("d-problema").textContent = osAtual.problema;
  elMaoDeObra.value = osAtual.maoDeObra || "";

  desenhar();

  // Trocar status
  document.querySelectorAll("[data-status]").forEach((botao) => {
    botao.addEventListener("click", () => {
      const novoStatus = botao.dataset.status;
      if (novoStatus === osAtual.status) return; // nada mudou

      osAtual.status = novoStatus;
      salvarEDesenhar();

      // Em andamento ou Pronto: oferece avisar o cliente na hora
      if (novoStatus !== "aguardando" &&
          confirm("Status atualizado! Avisar o cliente no WhatsApp agora?")) {
        window.open(montarLinkWhatsapp(), "_blank", "noopener");
      }
    });
  });

  // Adicionar peça
  formPeca.addEventListener("submit", (evento) => {
    evento.preventDefault();
    const nome = formPeca.elements.nome.value.trim();
    const valor = formPeca.elements.valor.valueAsNumber; // já vem como número
    if (!nome || Number.isNaN(valor)) return;

    osAtual.pecas.push({ nome: nome, valor: valor });
    formPeca.reset();
    formPeca.elements.nome.focus();
    salvarEDesenhar();
  });

  // Remover peça. Os botões ✕ são criados pelo JS, então escutamos a LISTA
  // inteira e descobrimos qual botão foi clicado (isso se chama "delegação").
  elListaPecas.addEventListener("click", (evento) => {
    const botao = evento.target.closest("[data-indice]");
    if (!botao) return;
    osAtual.pecas.splice(Number(botao.dataset.indice), 1);
    salvarEDesenhar();
  });

  // Mão de obra: salva enquanto digita
  elMaoDeObra.addEventListener("input", () => {
    osAtual.maoDeObra = elMaoDeObra.valueAsNumber || 0;
    salvarEDesenhar();
  });

  // Excluir a OS
  document.getElementById("btn-excluir").addEventListener("click", () => {
    if (confirm("Excluir esta OS? Isso não pode ser desfeito.")) {
      salvarOS(todasAsOS.filter((os) => os.id !== osAtual.id));
      window.location.href = "index.html";
    }
  });
}
