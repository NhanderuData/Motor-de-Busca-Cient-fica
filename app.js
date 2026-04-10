const API_BASE = "https://www.googleapis.com/books/v1/volumes";
const MAX_RESULTS = 30;

const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");
const btnText = document.getElementById("btnText");
const btnSpinner = document.getElementById("btnSpinner");
const resultSection = document.getElementById("resultSection");
const resultados = document.getElementById("resultados");
const stats = document.getElementById("stats");
const emptyState = document.getElementById("emptyState");
const errorState = document.getElementById("errorState");
const errorText = document.getElementById("errorText");

searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") buscar();
});

async function buscar() {
  const termo = searchInput.value.trim();

  if (!termo) {
    searchInput.focus();
    return;
  }

  setLoading(true);
  esconder([resultSection, emptyState, errorState]);

  try {
    const livros = await fetchLivros(termo);

    if (livros.length === 0) {
      mostrar(emptyState);
    } else {
      renderizarResultados(livros);
      mostrar(resultSection);
    }
  } catch (err) {
    console.error("Erro na busca:", err);

    if (err.message.includes("429")) {
      errorText.innerHTML = "⏳ <strong>Limite de pesquisa excedido!</strong><br>O Google bloqueou sua busca temporariamente por excesso de requisições. Tente novamente mais tarde.";
    } else {
      errorText.innerHTML = "⚠️ Erro ao buscar dados. Verifique sua conexão e tente novamente.";
    }

    mostrar(errorState);
  } finally {
    setLoading(false);
  }
}

async function fetchLivros(termo) {
  const url = `${API_BASE}?q=${encodeURIComponent(termo)}&key=${API_KEY}&maxResults=${MAX_RESULTS}&langRestrict=pt&printType=books`;
  const res = await fetch(url);

  if (!res.ok) throw new Error(`HTTP ${res.status}`);

  const data = await res.json();

  if (!data.items || data.items.length === 0) return [];

  return data.items
    .map(item => extrairDados(item))
    .filter(livro => livro !== null);
}

function extrairDados(item) {
  const info = item.volumeInfo;

  if (!info || !info.title) return null;

  return {
    id: item.id,
    titulo: info.title,
    autores: info.authors ? info.authors.join(", ") : "Autor desconhecido",
    paginas: info.pageCount || 0,
    capa: info.imageLinks?.thumbnail || null,
    link: info.infoLink || "#",
  };
}

function renderizarResultados(livros) {
  resultados.innerHTML = "";

  const totalPaginas = livros.reduce((soma, l) => soma + l.paginas, 0);
  const livrosComPaginas = livros.filter(l => l.paginas > 0).length;

  stats.innerHTML = `
    <span>📚 <strong>${livros.length}</strong> livros encontrados</span>
    <span>📄 Somatório de páginas: <strong>${totalPaginas.toLocaleString("pt-BR")}</strong></span>
    <span>📊 Média por livro: <strong>${livrosComPaginas > 0 ? Math.round(totalPaginas / livrosComPaginas) : "—"} pág.</strong></span>
  `;

  livros.forEach(livro => {
    const card = criarCard(livro);
    resultados.appendChild(card);
  });
}

function criarCard(livro) {
  const card = document.createElement("article");
  card.className = "card";

  const coverHTML = livro.capa
    ? `<img
        class="card-cover"
        src="${livro.capa}"
        alt="Capa de ${escapar(livro.titulo)}"
        onerror="this.outerHTML='<div class=card-cover-placeholder>📗</div>'"
      />`
    : `<div class="card-cover-placeholder">📗</div>`;

  const paginasHTML = livro.paginas > 0
    ? `<span class="badge">${livro.paginas} pág.</span>`
    : `<span class="badge">— pág.</span>`;

  card.innerHTML = `
    ${coverHTML}
    <div class="card-body">
      <h2 class="card-title">${escapar(livro.titulo)}</h2>
      <p class="card-authors">✍️ ${escapar(livro.autores)}</p>
      <p class="card-pages">📖 ${paginasHTML}</p>
    </div>
  `;

  card.style.cursor = "pointer";
  card.addEventListener("click", () => window.open(livro.link, "_blank"));

  return card;
}

function setLoading(ativo) {
  btnText.textContent = ativo ? "Buscando..." : "Pesquisar";
  btnSpinner.classList.toggle("hidden", !ativo);
  searchBtn.disabled = ativo;
  searchInput.disabled = ativo;
}

function mostrar(el) { el.classList.remove("hidden"); }
function esconder(els) { els.forEach(el => el.classList.add("hidden")); }

function escapar(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
