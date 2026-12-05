// Sonora - salva e lê os dados do banco (Cloud Firestore)
import { db } from "./firebase.js";
import {
  collection, addDoc, getDocs, query, orderBy, limit, serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

/* ====================== utilidades ====================== */

// cria um elemento com texto seguro (textContent, nunca innerHTML com dado do banco)
function criar(tag, classe, texto) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

/* ====================== navegação e login ====================== */

let logado = false;

function irPara(pagina) {
  // a área de álbuns só abre depois do login
  if (pagina === "albuns" && !logado) {
    pagina = "login";
    const m = document.getElementById("mensagemLogin");
    m.className = "erro";
    m.textContent = "Faça login para acessar os álbuns.";
  }
  document.querySelectorAll(".pagina").forEach((p) => p.classList.remove("ativa"));
  document.getElementById("pg-" + pagina).classList.add("ativa");
  document.querySelectorAll(".nav-link[data-alvo]").forEach((l) => {
    l.classList.toggle("ativo", l.dataset.alvo === (pagina === "album" ? "albuns" : pagina));
  });
  window.scrollTo(0, 0);
}

function fazerLogin() {
  const usuario = document.getElementById("usuario").value;
  const senha = document.getElementById("senha").value;
  const mensagem = document.getElementById("mensagemLogin");

  if (usuario === "admin" && senha === "1234") {
    logado = true;
    mensagem.className = "ok";
    mensagem.textContent = "Login realizado com sucesso!";
    setTimeout(() => irPara("albuns"), 700);
  } else {
    mensagem.className = "erro";
    mensagem.textContent = "Usuário ou senha inválido.";
  }
}

// como o app.js é um módulo, os botões do HTML (onclick) precisam enxergar estas funções
window.irPara = irPara;
window.fazerLogin = fazerLogin;

/* ====================== ÁLBUNS (lidos do banco) ====================== */

let albuns = [];

const TRIANGULO = '<svg class="tri" viewBox="0 0 24 24"><path d="M6 4l14 8-14 8z"/></svg>';
const ICO_PLAY = '<svg viewBox="0 0 24 24"><path d="M6 4l14 8-14 8z"/></svg>';
const ICO_MAIS = '<svg class="acao-ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>';
const ICO_BAIXAR = '<svg class="acao-ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v7M9 11.5l3 3 3-3"/></svg>';

function criarCard(album, indice) {
  const item = criar("div", "item");
  item.title = "Abrir álbum";

  const img = document.createElement("img");
  img.src = album.capa;
  img.alt = album.titulo + " - " + album.artista;

  item.append(img, criar("h3", "", album.titulo), criar("p", "", album.artista));
  item.addEventListener("click", () => abrirAlbum(indice));
  return item;
}

async function carregarAlbuns() {
  const galeria = document.getElementById("galeria");
  try {
    const consulta = query(collection(db, "albuns"), orderBy("ordem"));
    const resultado = await getDocs(consulta);

    albuns = [];
    resultado.forEach((documento) => albuns.push(documento.data()));

    galeria.innerHTML = "";
    if (albuns.length === 0) {
      galeria.append(criar("p", "lead-cinza",
        "Nenhum álbum no banco ainda. Abra o popular-banco.html uma vez para cadastrá-los."));
      return;
    }
    albuns.forEach((album, i) => galeria.append(criarCard(album, i)));
  } catch (erro) {
    console.error(erro);
    galeria.innerHTML = "";
    galeria.append(criar("p", "erro", "Erro ao carregar os álbuns. Aperte F12 e veja o Console."));
  }
}

function abrirAlbum(indice) {
  const a = albuns[indice];
  const temDados = a.faixas.some((f) => f.reproducoes || f.duracao);

  const secao = criar("section", "album-pagina");
  secao.style.setProperty("--cor", a.cor);
  const container = criar("div", "container");

  // botão voltar (topo)
  const voltarTopo = criar("a", "btn btn-contorno mb-4", "← Voltar aos álbuns");
  voltarTopo.addEventListener("click", () => irPara("albuns"));

  // cabeçalho do álbum
  const topo = criar("div", "album-topo");
  const capa = criar("img", "album-capa");
  capa.src = a.capa;
  capa.alt = "Capa do álbum " + a.titulo;
  const dadosTopo = criar("div");
  dadosTopo.append(
    criar("div", "album-tipo", "Álbum"),
    criar("h1", "album-titulo", a.titulo)
  );
  const meta = criar("div", "album-meta");
  meta.append(criar("strong", "", a.artista), document.createTextNode(" • " + a.ano + " • " + a.resumo));
  dadosTopo.append(meta);
  topo.append(capa, dadosTopo);

  // botões de ação (visual)
  const acoes = criar("div", "acoes");
  const play = criar("button", "btn-play");
  play.setAttribute("aria-label", "Tocar");
  play.innerHTML = ICO_PLAY;
  acoes.append(play);
  acoes.insertAdjacentHTML("beforeend", ICO_MAIS + ICO_BAIXAR);

  // lista de faixas
  const tabela = criar("div", temDados ? "" : "sem-rep");

  const cab = criar("div", "faixa cab");
  cab.append(criar("div", "num", "#"), criar("div", "", "Título"),
             criar("div", "rep", "Reproduções"), criar("div", "dur", "⏱"));
  tabela.append(cab);

  a.faixas.forEach((f, i) => {
    const linha = criar("div", "faixa");

    const num = criar("div", "num");
    num.append(criar("span", "n", String(i + 1)));
    num.insertAdjacentHTML("beforeend", TRIANGULO);

    const info = criar("div");
    info.append(
      criar("div", "nome", f.nome),
      criar("div", "quem", [a.artista].concat(f.feats || []).join(", "))
    );

    linha.append(num, info, criar("div", "rep", f.reproducoes || ""), criar("div", "dur", f.duracao || ""));

    // clicar numa faixa marca como "tocando"
    linha.addEventListener("click", () => {
      tabela.querySelectorAll(".faixa.tocando").forEach((x) => x.classList.remove("tocando"));
      linha.classList.add("tocando");
    });
    tabela.append(linha);
  });

  // botão voltar (rodapé)
  const rodape = criar("div", "d-flex justify-content-between mt-5");
  const voltar = criar("a", "btn btn-contorno", "← Voltar");
  voltar.addEventListener("click", () => irPara("albuns"));
  rodape.append(voltar);

  container.append(voltarTopo, topo, acoes);
  if (a.nota) container.append(criar("p", "album-nota", a.nota));
  container.append(tabela, rodape);
  secao.append(container);

  const pagina = document.getElementById("pg-album");
  pagina.innerHTML = "";
  pagina.append(secao);
  irPara("album");
}

/* ====================== MENSAGENS (salvar e ler) ====================== */

const formulario = document.getElementById("formulario");
const aviso = document.getElementById("aviso");
const lista = document.getElementById("lista");

// ---------- LER os dados do banco ----------
async function carregarMensagens() {
  lista.innerHTML = "";
  try {
    const consulta = query(
      collection(db, "mensagens"),
      orderBy("criadoEm", "desc"), // mais recentes primeiro
      limit(20)
    );
    const resultado = await getDocs(consulta);

    if (resultado.empty) {
      lista.append(criar("li", "vazio", "Nenhuma mensagem ainda. Seja o primeiro!"));
      return;
    }
    resultado.forEach((documento) => {
      const dados = documento.data();
      const item = criar("li");
      item.append(criar("strong", "", dados.nome), document.createTextNode(": " + dados.mensagem));
      lista.append(item);
    });
  } catch (erro) {
    console.error(erro);
    lista.append(criar("li", "vazio", "Não foi possível carregar as mensagens. Aperte F12 e veja o Console."));
  }
}

// ---------- SALVAR dados no banco ----------
formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault(); // impede a página de recarregar

  const nome = document.getElementById("nome").value;
  const email = document.getElementById("email").value;
  const mensagem = document.getElementById("mensagem").value;

  try {
    await addDoc(collection(db, "mensagens"), {
      nome: nome,
      email: email,
      mensagem: mensagem,
      criadoEm: serverTimestamp()
    });
    aviso.className = "ok";
    aviso.textContent = "Mensagem enviada com sucesso!";
    formulario.reset();
    carregarMensagens(); // atualiza a lista na tela
  } catch (erro) {
    console.error(erro);
    aviso.className = "erro";
    aviso.textContent = "Erro ao enviar. Aperte F12 e veja o Console.";
  }
});

/* ====================== início ====================== */

// Quando a página abre, já mostra o que existe no banco
carregarAlbuns();
carregarMensagens();
