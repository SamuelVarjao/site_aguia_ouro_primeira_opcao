/**
 * Exporta o blog WordPress da Farmácia Águia de Ouro para arquivos Markdown
 * versionados no repositório.
 *
 *     npm run blog:exportar
 *
 * Leitura apenas: nada é escrito no WordPress. A fonte é a REST API pública
 * (/wp-json/wp/v2) mais o HTML público de cada post — é de lá que saem o
 * título e a meta description do Rank Math, que a API não expõe.
 *
 * Entrada:  https://farmaciaaguiadeouro.com.br
 * Saída:    content/blog/{slug}.md            (um arquivo por post)
 *           content/blog/_categorias.json     (nome, slug, descrição)
 *           content/blog/_imagens.json        (dimensões das variantes)
 *           public/blog/img/{slug}/*.webp     (o que o site entrega)
 *           scripts/blog/_originais/{slug}/   (cache dos arquivos originais)
 *           scripts/blog/relatorio-exportacao.json
 *
 * É reexecutável: `content/blog/*.md` e `public/blog/img/` são apagados e
 * regerados a cada execução, então rodar duas vezes dá o mesmo resultado.
 * Os originais em `_originais/` ficam como cache (não vão para o git) e só
 * são baixados de novo se faltarem.
 *
 * Opções:
 *   --so-um=<slug>   exporta um post só (útil para conferir uma conversão)
 *   --sem-imagens    pula o download e a conversão de imagens
 */
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import TurndownService from "turndown";
import { decodeHTML } from "entities";

const RAIZ = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
);

const SITE = "https://farmaciaaguiadeouro.com.br";
const API = `${SITE}/wp-json/wp/v2`;
const BASE_BLOG = "/blog/";

const CONTEUDO = path.join(RAIZ, "content", "blog");
const ORIGINAIS = path.join(RAIZ, "scripts", "blog", "_originais");
const IMG_PUBLICO = path.join(RAIZ, "public", "blog", "img");
const MANIFESTO = path.join(CONTEUDO, "_imagens.json");
const CATEGORIAS_JSON = path.join(CONTEUDO, "_categorias.json");
const CORRECOES = path.join(CONTEUDO, "_correcoes.json");
const RELATORIO = path.join(RAIZ, "scripts", "blog", "relatorio-exportacao.json");

/**
 * Larguras servidas. Imagem menor que o degrau não é ampliada.
 *
 * O 720 existe por causa da densidade de tela: num celular comum de 412 px
 * com DPR 1,75 a conta dá 663 px, e sem esse degrau o navegador saltava para
 * 960 e baixava uns 20% a mais do que precisava — eram 119 KiB de sobra no
 * Lighthouse. É o mesmo motivo do degrau de 720 em scripts/otimizar-imagens.mjs.
 */
const LARGURAS = [640, 720, 960, 1200];
const QUALIDADE = 75;

/** Intervalo entre requisições ao site, para não castigar a hospedagem. */
const PAUSA_MS = 500;
const TENTATIVAS = 3;

/* Nada de nome, e-mail ou outro dado de quem roda o script no cabeçalho:
   é um agente genérico, identificando só a ferramenta. */
const CABECALHOS = {
  "User-Agent": "aguia-de-ouro-exportador-blog/1.0",
  Accept: "*/*",
};

const argumentos = process.argv.slice(2);
const SO_UM = argumentos
  .find((a) => a.startsWith("--so-um="))
  ?.slice("--so-um=".length);
const SEM_IMAGENS = argumentos.includes("--sem-imagens");

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------------------------------------------------------------------------
   Rede
   --------------------------------------------------------------------------- */

/**
 * Uma requisição com repetição em erro temporário (rede caída, 429, 5xx).
 * Erro definitivo (404, 403) estoura na primeira — repetir não ajudaria.
 */
async function buscar(url, { comoTexto = false } = {}) {
  let ultimoErro;
  for (let tentativa = 1; tentativa <= TENTATIVAS; tentativa++) {
    try {
      const resposta = await fetch(url, { headers: CABECALHOS });
      if (!resposta.ok) {
        const temporario = resposta.status === 429 || resposta.status >= 500;
        const erro = new Error(`HTTP ${resposta.status} em ${url}`);
        if (!temporario) throw erro;
        ultimoErro = erro;
      } else {
        return {
          cabecalhos: resposta.headers,
          corpo: comoTexto
            ? await resposta.text()
            : Buffer.from(await resposta.arrayBuffer()),
        };
      }
    } catch (erro) {
      if (/HTTP (4\d\d)/.test(erro.message) && !/HTTP 429/.test(erro.message)) {
        throw erro;
      }
      ultimoErro = erro;
    }
    if (tentativa < TENTATIVAS) {
      const espera = tentativa * 2000;
      console.warn(`  ! ${ultimoErro.message} — nova tentativa em ${espera}ms`);
      await pausa(espera);
    }
  }
  throw ultimoErro;
}

async function buscarJson(url) {
  const { cabecalhos, corpo } = await buscar(url, { comoTexto: true });
  return { cabecalhos, dados: JSON.parse(corpo) };
}

/** Coleção inteira da API, paginando até o fim (per_page=100). */
async function buscarColecao(recurso, params = {}) {
  const itens = [];
  let total = null;
  let pagina = 1;

  for (;;) {
    const url = new URL(`${API}/${recurso}`);
    for (const [chave, valor] of Object.entries(params)) {
      url.searchParams.set(chave, String(valor));
    }
    url.searchParams.set("per_page", "100");
    url.searchParams.set("page", String(pagina));

    const { cabecalhos, dados } = await buscarJson(url);
    if (pagina === 1) total = Number(cabecalhos.get("x-wp-total"));
    itens.push(...dados);

    const paginas = Number(cabecalhos.get("x-wp-totalpages")) || 1;
    if (pagina >= paginas) break;
    pagina += 1;
    await pausa(PAUSA_MS);
  }

  return { itens, total };
}

/* ---------------------------------------------------------------------------
   HTML: leitura de atributos e entidades
   --------------------------------------------------------------------------- */

function etiquetas(html, nome) {
  return html.match(new RegExp(`<${nome}\\b[^>]*>`, "gi")) ?? [];
}

function atributos(etiqueta) {
  const mapa = {};
  const padrao = /([a-zA-Z0-9:_.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  for (const achado of etiqueta.matchAll(padrao)) {
    mapa[achado[1].toLowerCase()] = achado[2] ?? achado[3] ?? "";
  }
  return mapa;
}

/** Texto de um `<meta>` do bloco, por `name=` ou `property=`. */
function meta(html, tipo, valor) {
  for (const etiqueta of etiquetas(html, "meta")) {
    const attrs = atributos(etiqueta);
    if ((attrs[tipo] ?? "").toLowerCase() === valor) {
      return decodeHTML(attrs.content ?? "").trim();
    }
  }
  return "";
}

/** Texto limpo: entidades decodificadas, sem HTML e com espaços colapsados. */
function textoSimples(html) {
  return decodeHTML(String(html ?? "").replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Descarta `alt` que é só o nome do arquivo.
 *
 * Sete capas vieram do WordPress com o alt que o editor deixou ao subir a
 * imagem — "capa artigo-Vitamina D.png", "7 (1).jpg", "1 2.png". Um leitor de
 * tela anunciaria exatamente isso, extensão e tudo, o que é pior do que não
 * anunciar nada: fica um ruído no lugar da descrição. Como inventar a
 * descrição não é nossa decisão (é conteúdo da farmácia), o alt fica vazio e
 * o post entra no relatório de `imagensSemAlt`, que é a lista de pendências.
 */
function altUtil(texto) {
  const alt = textoSimples(texto);
  if (/\.(?:jpe?g|png|webp|avif|gif|svg)$/i.test(alt)) return "";
  return alt;
}

/**
 * Só o pedaço do `<head>` que o Rank Math escreveu.
 *
 * Por que recortar: o tema também imprime um `<meta name="description">`
 * (com o resumo do post). Lendo o documento inteiro, a primeira ocorrência
 * até seria a do Rank Math, mas isso depende da ordem em que os plugins
 * rodam — recortar pelo comentário que o próprio plugin deixa é estável.
 */
function cabecalhoRankMath(html) {
  const comentarios = [...html.matchAll(/<!--([^>]*Rank Math[^>]*)-->/gi)];
  const abertura = comentarios.find((c) => !c[1].trim().startsWith("/"));
  if (!abertura) return null;
  const fechamento = comentarios.find(
    (c) => c.index > abertura.index && c[1].trim().startsWith("/"),
  );
  return html.slice(
    abertura.index,
    fechamento ? fechamento.index : abertura.index + 12000,
  );
}

/** Título, descrição, robots, canonical e og:image do post publicado. */
async function seoDoPost(post) {
  const { corpo } = await buscar(post.link, { comoTexto: true });
  const bloco = cabecalhoRankMath(corpo);
  if (!bloco) {
    return { faltando: true, titulo: "", descricao: "", robots: "", canonical: "", ogImagem: "" };
  }
  const titulo = bloco.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? "";
  const canonical =
    etiquetas(bloco, "link")
      .map(atributos)
      .find((a) => (a.rel ?? "").toLowerCase() === "canonical")?.href ?? "";

  return {
    faltando: false,
    titulo: decodeHTML(titulo).trim(),
    descricao: meta(bloco, "name", "description"),
    robots: meta(bloco, "name", "robots"),
    canonical,
    ogImagem: meta(bloco, "property", "og:image"),
  };
}

/* ---------------------------------------------------------------------------
   Datas
   --------------------------------------------------------------------------- */

/**
 * Data com o fuso do site, deduzido do próprio post: a API devolve a hora
 * local (`date`) e a mesma hora em UTC (`date_gmt`). A diferença entre as
 * duas É o deslocamento vigente naquela data — melhor do que fixar -03:00,
 * que erraria em posts do horário de verão (vigente até 2019).
 */
function comFuso(local, gmt) {
  const ms = Date.parse(`${local}Z`) - Date.parse(`${gmt}Z`);
  const minutos = Math.round(ms / 60000);
  const sinal = minutos < 0 ? "-" : "+";
  const abs = Math.abs(minutos);
  const hh = String(Math.floor(abs / 60)).padStart(2, "0");
  const mm = String(abs % 60).padStart(2, "0");
  return `${local}${sinal}${hh}:${mm}`;
}

/* ---------------------------------------------------------------------------
   Imagens
   --------------------------------------------------------------------------- */

function slugificarArquivo(nome) {
  return nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/** Remove o sufixo de recorte do WordPress: foto-1024x768.webp -> foto.webp */
function urlOriginalDaImagem(url) {
  return url.replace(/-\d+x\d+(?=\.[a-z0-9]+(?:\?|$))/i, "");
}

async function existe(caminho) {
  try {
    await fs.access(caminho);
    return true;
  } catch {
    return false;
  }
}

/**
 * Baixa o arquivo (ou reaproveita o que já está em `_originais/`) e gera as
 * variantes WebP em `public/blog/img/{slug}/`.
 *
 * A variante MAIOR fica com o nome sem sufixo (`capa.webp`) e as outras com a
 * largura (`capa-640.webp`). Assim o caminho do frontmatter — e o og:image —
 * é sempre um arquivo que existe de verdade, sem precisar guardar duas vezes
 * o mesmo arquivo em tamanho cheio.
 */
async function prepararImagem({ slug, url, base, relatorio }) {
  const limpa = urlOriginalDaImagem(url);
  const extensao = path.extname(new URL(limpa).pathname) || ".jpg";
  const pastaOriginal = path.join(ORIGINAIS, slug);
  const original = path.join(pastaOriginal, `${base}${extensao}`);

  await fs.mkdir(pastaOriginal, { recursive: true });

  if (!(await existe(original))) {
    try {
      const { corpo } = await buscar(limpa);
      await fs.writeFile(original, corpo);
    } catch (erro) {
      // Cai para a URL recortada: alguns anexos antigos só existem assim.
      if (limpa !== url) {
        try {
          const { corpo } = await buscar(url);
          await fs.writeFile(original, corpo);
        } catch (erro2) {
          relatorio.imagensComFalha.push({ slug, url, motivo: erro2.message });
          return null;
        }
      } else {
        relatorio.imagensComFalha.push({ slug, url, motivo: erro.message });
        return null;
      }
    }
    await pausa(PAUSA_MS);
  }

  const bytesOriginais = (await fs.stat(original)).size;

  let metadados;
  try {
    metadados = await sharp(original).metadata();
  } catch (erro) {
    relatorio.imagensComFalha.push({ slug, url, motivo: `sharp: ${erro.message}` });
    return null;
  }

  const teto = Math.min(metadados.width, LARGURAS.at(-1));
  const larguras = [...new Set([...LARGURAS.filter((w) => w < teto), teto])];
  const maior = larguras.at(-1);

  const pastaPublica = path.join(IMG_PUBLICO, slug);
  await fs.mkdir(pastaPublica, { recursive: true });

  let bytesGerados = 0;
  let dimensoesMaior = { largura: metadados.width, altura: metadados.height };

  for (const largura of larguras) {
    const nome = largura === maior ? `${base}.webp` : `${base}-${largura}.webp`;
    const destino = path.join(pastaPublica, nome);
    const saida = await sharp(original)
      .resize({ width: largura, withoutEnlargement: true })
      .webp({ quality: QUALIDADE, effort: 6 })
      .toBuffer({ resolveWithObject: true });
    await fs.writeFile(destino, saida.data);
    bytesGerados += saida.data.length;
    if (largura === maior) {
      dimensoesMaior = { largura: saida.info.width, altura: saida.info.height };
    }
  }

  const caminho = `/blog/img/${slug}/${base}.webp`;
  return {
    caminho,
    larguras,
    ...dimensoesMaior,
    bytesOriginais,
    bytesGerados,
    variantes: larguras.length,
  };
}

/* ---------------------------------------------------------------------------
   HTML do post -> Markdown
   --------------------------------------------------------------------------- */

const turndown = new TurndownService({
  headingStyle: "atx",
  hr: "---",
  bulletListMarker: "-",
  codeBlockStyle: "fenced",
  emDelimiter: "*",
  strongDelimiter: "**",
  linkStyle: "inlined",
});

/* O WordPress fecha cada bloco com <br> solto dentro de parágrafo; virar
   duas quebras deixaria o Markdown com parágrafo fantasma. */
turndown.addRule("quebraSimples", {
  filter: "br",
  replacement: () => "\n",
});

/* Figure/figcaption do editor de blocos: a legenda vira um parágrafo em
   itálico logo depois da imagem (não existe legenda nativa em Markdown). */
turndown.addRule("legenda", {
  filter: "figcaption",
  replacement: (conteudo) => (conteudo.trim() ? `\n\n*${conteudo.trim()}*\n\n` : ""),
});

/*
 * Negrito e itálico: quando o Markdown não dá conta, sai HTML.
 *
 * CommonMark tem regra de "flanco" para os delimitadores. `<strong>UVA–</strong>Este`
 * viraria `**UVA–**Este`, que NÃO é negrito: o ** de fechamento está entre
 * pontuação e letra, então não pode fechar — e a página mostraria os
 * asteriscos. Nesses casos a marcação sai como HTML, que o lado da leitura
 * entende (rehype-raw) e sanitiza. Nos outros 99% dos trechos continua
 * Markdown normal.
 */
function textoVizinho(no, lado) {
  const vizinho = lado === "antes" ? no.previousSibling : no.nextSibling;
  if (!vizinho) return "";
  const texto = vizinho.textContent ?? "";
  return lado === "antes" ? texto.slice(-1) : texto.slice(0, 1);
}

const PONTUACAO = /[!-/:-@[-`{-~\u2010-\u205e\u00a1-\u00bf\u2018\u2019\u201c\u201d]/;
const ESPACO = /\s|^$/;

/** O par de delimitadores conseguiria abrir e fechar onde está? */
function delimitadoresFuncionam(conteudo, no) {
  const primeiro = conteudo.slice(0, 1);
  const ultimo = conteudo.slice(-1);
  if (ESPACO.test(primeiro) || ESPACO.test(ultimo)) return false;

  const antes = textoVizinho(no, "antes");
  const depois = textoVizinho(no, "depois");

  // Abertura: precisa ser "left-flanking".
  if (
    PONTUACAO.test(primeiro) &&
    !(ESPACO.test(antes) || PONTUACAO.test(antes))
  ) {
    return false;
  }
  // Fechamento: precisa ser "right-flanking".
  if (
    PONTUACAO.test(ultimo) &&
    !(ESPACO.test(depois) || PONTUACAO.test(depois))
  ) {
    return false;
  }
  return true;
}

for (const [nome, etiquetas_, delimitador] of [
  ["negrito", ["strong", "b"], "**"],
  ["italico", ["em", "i"], "*"],
]) {
  turndown.addRule(nome, {
    filter: etiquetas_,
    replacement: (conteudo, no) => {
      if (!conteudo.trim()) return conteudo;
      const corte = conteudo.trim();
      const sobraEsquerda = conteudo.slice(0, conteudo.indexOf(corte[0]));
      const sobraDireita = conteudo.slice(
        conteudo.indexOf(corte[0]) + corte.length,
      );
      if (delimitadoresFuncionam(corte, no)) {
        return `${sobraEsquerda}${delimitador}${corte}${delimitador}${sobraDireita}`;
      }
      const etiqueta = etiquetas_[0];
      return `${sobraEsquerda}<${etiqueta}>${corte}</${etiqueta}>${sobraDireita}`;
    },
  });
}

/** Tira o que é só marcação do WordPress, sem tocar no texto. */
function limparHtml(html) {
  return (
    html
      // Comentários (inclusive os delimitadores do editor de blocos).
      .replace(/<!--[\s\S]*?-->/g, "")
      // Atributos de apresentação: o Markdown não os carrega de todo modo.
      .replace(/\s(?:class|style|id|data-[a-z-]+)="[^"]*"/gi, "")
      // H1 no corpo vira H2: o H1 da página é o título do post.
      .replace(/<(\/?)h1\b/gi, "<$1h2")
      // Parágrafos e itens vazios (o editor deixa vários).
      .replace(/<p>(?:\s|&nbsp;|<br\s*\/?>)*<\/p>/gi, "")
      .replace(/<li>(?:\s|&nbsp;|<br\s*\/?>)*<\/li>/gi, "")
      .replace(/<(ul|ol)>\s*<\/\1>/gi, "")
      .replace(/<(h[2-6])>(?:\s|&nbsp;)*<\/\1>/gi, "")
  );
}

/**
 * Troca as URLs das imagens pelos caminhos locais e completa o `alt` com o
 * texto alternativo cadastrado na mídia quando a tag vem sem ele.
 */
function trocarImagens(html, mapa) {
  for (const [antiga, nova] of mapa) {
    html = html.split(antiga).join(nova.caminho);
  }
  return html.replace(/<img\b[^>]*>/gi, (etiqueta) => {
    const attrs = atributos(etiqueta);
    const src = attrs.src ?? "";
    const dados = [...mapa.values()].find((v) => v.caminho === src);
    const alt = (attrs.alt ?? "").trim() || dados?.alt || "";
    return `<img src="${src}" alt="${alt.replace(/"/g, "&quot;")}">`;
  });
}

const DOMINIO = "farmaciaaguiadeouro.com.br";

/** Resultado de redirecionamento já consultado, para não pedir duas vezes. */
const redirecionamentos = new Map();

function mesmoDominio(url) {
  return url.host.replace(/^www\./, "") === DOMINIO;
}

/**
 * Slug do post migrado que este endereço aponta, se for o caso.
 *
 * Aceita as duas formas que aparecem no conteúdo: `/blog/{slug}/`, que é a
 * atual, e `/{slug}/` na raiz, de quando o blog ainda não morava em /blog.
 * Só devolve algo se o slug estiver entre os posts publicados — então uma
 * página do site (`/servicos/`) nunca é confundida com post.
 */
function slugMigradoDe(href, slugsMigrados) {
  let url;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  if (!mesmoDominio(url)) return null;
  const alvo = url.pathname.match(/^\/(?:blog\/)?([^/]+)\/?$/)?.[1];
  return alvo && slugsMigrados.has(alvo) ? alvo : null;
}

/**
 * Segue os 301 do WordPress (até 3 saltos) à procura de um post migrado.
 *
 * Há links no conteúdo apontando para slugs antigos e para endereços fora de
 * /blog; o próprio WordPress responde 301 para o endereço atual. Seguir esse
 * 301 é o que mantém o link funcionando no site novo, sem inventar destino.
 */
async function destinoDoRedirecionamento(href, slugsMigrados) {
  if (redirecionamentos.has(href)) return redirecionamentos.get(href);

  let atual = href;
  let destino = null;

  for (let salto = 0; salto < 3; salto++) {
    let local = null;
    try {
      const resposta = await fetch(atual, {
        headers: CABECALHOS,
        redirect: "manual",
      });
      if (resposta.status < 300 || resposta.status >= 400) break;
      local = resposta.headers.get("location");
    } catch {
      break;
    }
    await pausa(PAUSA_MS);
    if (!local) break;

    atual = new URL(local, atual).toString();
    const encontrado = slugMigradoDe(atual, slugsMigrados);
    if (encontrado) {
      destino = encontrado;
      break;
    }
  }

  redirecionamentos.set(href, destino);
  return destino;
}

/**
 * Resolve, antes da troca, os links do domínio que não apontam direto para um
 * post migrado. Devolve um mapa href -> slug atual.
 */
async function resolverLinksDeBlog(html, slugsMigrados) {
  const mapa = new Map();
  for (const etiqueta of etiquetas(html, "a")) {
    const href = atributos(etiqueta).href ?? "";
    if (!href.startsWith("http")) continue;

    let url;
    try {
      url = new URL(href);
    } catch {
      continue;
    }
    if (!mesmoDominio(url)) continue;
    if (slugMigradoDe(href, slugsMigrados)) continue;
    if (url.pathname === "/" || mapa.has(href)) continue;

    const atual = await destinoDoRedirecionamento(href, slugsMigrados);
    if (atual) mapa.set(href, atual);
  }
  return mapa;
}

/**
 * Links. Post migrado vira caminho interno; outra página do domínio fica
 * absoluta e entra no relatório (quem decide o destino é a farmácia);
 * link externo passa intacto.
 */
function trocarLinks(html, { slug, slugsMigrados, resolvidos, relatorio }) {
  return html.replace(/<a\b[^>]*>/gi, (etiqueta) => {
    const attrs = atributos(etiqueta);
    const href = attrs.href ?? "";
    if (!href.startsWith("http")) return etiqueta;

    let url;
    try {
      url = new URL(href);
    } catch {
      return etiqueta;
    }
    if (!mesmoDominio(url)) return etiqueta;

    const destino =
      slugMigradoDe(href, slugsMigrados) ?? resolvidos.get(href) ?? null;

    if (destino) {
      const interno = `${BASE_BLOG}${destino}/`;
      // Só registra quando o caminho muda de verdade (outro slug, ou endereço
      // fora de /blog): www e barra no fim não são mudança nenhuma, e inchar
      // o relatório com isso esconderia o que a farmácia precisa conferir.
      if (url.pathname.replace(/\/$/, "") !== `${BASE_BLOG}${destino}`) {
        relatorio.linksRedirecionados.push({ slug, href, destino: interno });
      }
      return etiqueta.replace(
        /href\s*=\s*(?:"[^"]*"|'[^']*')/i,
        `href="${interno}"`,
      );
    }

    relatorio.linksNaoMapeados.push({
      slug,
      href,
      tipo: /^\/blog\//.test(url.pathname)
        ? "post-do-blog-inexistente"
        : "outra-pagina-do-dominio",
    });
    return etiqueta;
  });
}

/* Uma barra invertida seguida de ")", escrita com String.raw: é o escape
   que o Markdown precisa, e assim o arquivo não depende de barra dobrada. */
const BARRA_PARENTESE = String.raw`\)`;

/** Markdown enxuto: sem linhas em branco de sobra nem espaços no fim. */
function arrumarMarkdown(md) {
  return md
    .replace(/ /g, " ")
    /* Parágrafo que começa com "1)" é texto corrido no WordPress, mas o
       CommonMark leria como item de lista ordenada — e aí o "1)" viraria
       marcador e desapareceria do texto. O turndown escapa "1." e esquece o
       "1)". Itens de lista de verdade saem do turndown como "1. ". */
    .replace(
      /^(\d+)\)(\s)/gm,
      (_tudo, numero, espaco) => `${numero}${BARRA_PARENTESE}${espaco}`,
    )
    /* Título vazio: o editor de blocos deixa <h2></h2> pelo caminho e o
       turndown os traz como um '##' solto, que vira um espaço em branco do
       tamanho de um título no meio do texto. */
    .replace(/^#{2,6}[ \t]*$/gm, "")
    .split("\n")
    .map((linha) => linha.replace(/[ \t]+$/, ""))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/* ---------------------------------------------------------------------------
   Frontmatter
   --------------------------------------------------------------------------- */

function yamlTexto(valor) {
  const limpo = String(valor ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\s*\n\s*/g, " ");
  return `"${limpo}"`;
}

function yamlLista(itens) {
  return `[${itens.map(yamlTexto).join(", ")}]`;
}

/**
 * Correções de ortografia e concordância, aplicadas depois da conversão.
 *
 * Elas vivem em content/blog/_correcoes.json e NÃO no Markdown porque este
 * script reescreve os 78 arquivos a cada execução: uma correção feita à mão
 * no .md sumiria na próxima exportação. O arquivo também é a lista do que foi
 * mexido, para a farmácia conferir — o texto dos posts é conteúdo de saúde.
 *
 * Cada entrada é um par exato `de`/`para`. Se o `de` não aparecer exatamente
 * uma vez no arquivo gerado, o script para: ou o WordPress mudou o texto, ou
 * a correção já foi feita lá e esta entrada virou lixo. Falhar é melhor do
 * que aplicar correção no lugar errado.
 */
async function lerCorrecoes() {
  try {
    return JSON.parse(await fs.readFile(CORRECOES, "utf8"));
  } catch (erro) {
    if (erro.code === "ENOENT") return {};
    throw erro;
  }
}

function aplicarCorrecoes(slug, texto, correcoes, relatorio) {
  for (const { de, para } of correcoes[slug] ?? []) {
    const quantas = texto.split(de).length - 1;
    if (quantas !== 1) {
      throw new Error(
        `Correção de "${slug}" não bate: o trecho ${JSON.stringify(de)} ` +
          `aparece ${quantas} vez(es) no arquivo gerado, e deveria aparecer ` +
          `exatamente uma. Confira content/blog/_correcoes.json — o texto no ` +
          `WordPress pode ter mudado.`,
      );
    }
    texto = texto.replace(de, para);
    relatorio.correcoesAplicadas += 1;
  }
  return texto;
}

function montarFrontmatter(campos) {
  const linhas = [
    `titulo: ${yamlTexto(campos.titulo)}`,
    `slug: ${yamlTexto(campos.slug)}`,
    `data: ${yamlTexto(campos.data)}`,
    `atualizado: ${yamlTexto(campos.atualizado)}`,
    `categorias: ${yamlLista(campos.categorias)}`,
    `tags: ${yamlLista(campos.tags)}`,
    `resumo: ${yamlTexto(campos.resumo)}`,
    `seoTitulo: ${yamlTexto(campos.seoTitulo)}`,
    `seoDescricao: ${yamlTexto(campos.seoDescricao)}`,
    `noindex: ${campos.noindex ? "true" : "false"}`,
    `capa: ${yamlTexto(campos.capa)}`,
    `capaAlt: ${yamlTexto(campos.capaAlt)}`,
    `autor: ${yamlTexto(campos.autor)}`,
    `revisadoPor: ${yamlTexto(campos.revisadoPor)}`,
    `urlOriginal: ${yamlTexto(campos.urlOriginal)}`,
  ];
  return `---\n${linhas.join("\n")}\n---\n`;
}

/* ---------------------------------------------------------------------------
   Execução
   --------------------------------------------------------------------------- */

async function main() {
  const relatorio = {
    geradoEm: new Date().toISOString(),
    fonte: `${API} (REST pública, somente leitura)`,
    posts: { esperados: 0, exportados: 0, slugs: [] },
    categorias: 0,
    tags: 0,
    imagens: {
      capas: 0,
      corpo: 0,
      variantes: 0,
      bytesOriginais: 0,
      bytesGerados: 0,
    },
    imagensComFalha: [],
    linksNaoMapeados: [],
    linksRedirecionados: [],
    postsSemDescricao: [],
    imagensSemAlt: [],
    postsSemCapa: [],
    conversaoSuspeita: [],
    seoSemRankMath: [],
    correcoesAplicadas: 0,
  };

  /* Correções de ortografia e concordância conferidas à mão. Carregadas antes
     de qualquer requisição: uma entrada que não bate derruba a exportação, e
     é melhor descobrir isso agora do que depois de baixar 229 imagens. */
  const correcoes = await lerCorrecoes();

  console.log("Lendo posts…");
  const { itens: postsBrutos, total } = await buscarColecao("posts", {
    status: "publish",
    orderby: "date",
    order: "asc",
    _fields: [
      "id",
      "slug",
      "link",
      "date",
      "date_gmt",
      "modified",
      "modified_gmt",
      "title",
      "excerpt",
      "content",
      "categories",
      "tags",
      "featured_media",
    ].join(","),
  });

  relatorio.posts.esperados = total ?? postsBrutos.length;
  if (total != null && total !== postsBrutos.length) {
    throw new Error(
      `A API declarou ${total} posts (X-WP-Total) mas a paginação trouxe ` +
        `${postsBrutos.length}. Abortando para não gravar um blog incompleto.`,
    );
  }
  console.log(`  ${postsBrutos.length} posts (X-WP-Total: ${total})`);

  const posts = SO_UM
    ? postsBrutos.filter((p) => p.slug === SO_UM)
    : postsBrutos;
  if (SO_UM && posts.length === 0) throw new Error(`Slug "${SO_UM}" não existe.`);

  console.log("Lendo categorias e tags…");
  const { itens: categorias } = await buscarColecao("categories", {
    _fields: "id,name,slug,description,count",
  });
  const { itens: tags } = await buscarColecao("tags", {
    _fields: "id,name,slug,count",
  });
  relatorio.categorias = categorias.length;
  relatorio.tags = tags.length;

  const porIdCategoria = new Map(categorias.map((c) => [c.id, c]));
  const porIdTag = new Map(tags.map((t) => [t.id, t]));
  const slugsMigrados = new Set(postsBrutos.map((p) => p.slug));

  /* Mídia: pega em lote os anexos que interessam (capa + corpo). Uma
     requisição por 100 ids em vez de uma por imagem. */
  const idsMidia = new Set();
  for (const post of posts) {
    if (post.featured_media) idsMidia.add(post.featured_media);
    for (const etiqueta of etiquetas(post.content.rendered, "img")) {
      const id = atributos(etiqueta).class?.match(/wp-image-(\d+)/)?.[1];
      if (id) idsMidia.add(Number(id));
    }
  }

  console.log(`Lendo ${idsMidia.size} itens de mídia…`);
  const midia = new Map();
  const lista = [...idsMidia];
  for (let i = 0; i < lista.length; i += 100) {
    const { itens } = await buscarColecao("media", {
      include: lista.slice(i, i + 100).join(","),
      _fields: "id,source_url,alt_text,media_details,mime_type",
    });
    for (const item of itens) midia.set(item.id, item);
    await pausa(PAUSA_MS);
  }

  // Saída derivada: apagar e refazer é o que garante a idempotência.
  await fs.mkdir(CONTEUDO, { recursive: true });
  for (const arquivo of await fs.readdir(CONTEUDO)) {
    if (arquivo.endsWith(".md")) await fs.rm(path.join(CONTEUDO, arquivo));
  }
  if (!SEM_IMAGENS && !SO_UM) {
    await fs.rm(IMG_PUBLICO, { recursive: true, force: true });
  }

  const manifesto = {};

  for (const [indice, post] of posts.entries()) {
    const slug = post.slug;
    process.stdout.write(
      `[${String(indice + 1).padStart(2, " ")}/${posts.length}] ${slug} … `,
    );

    const seo = await seoDoPost(post);
    if (seo.faltando) relatorio.seoSemRankMath.push(slug);
    await pausa(PAUSA_MS);

    /* ---- capa ---- */
    const anexoCapa = midia.get(post.featured_media);
    let capa = null;
    let capaAlt = "";
    if (anexoCapa) {
      capaAlt = altUtil(anexoCapa.alt_text);
      if (!SEM_IMAGENS) {
        const preparada = await prepararImagem({
          slug,
          url: anexoCapa.source_url,
          base: "capa",
          relatorio,
        });
        if (preparada) {
          capa = preparada;
          manifesto[preparada.caminho] = {
            largura: preparada.largura,
            altura: preparada.altura,
            larguras: preparada.larguras,
          };
          relatorio.imagens.capas += 1;
          relatorio.imagens.variantes += preparada.variantes;
          relatorio.imagens.bytesOriginais += preparada.bytesOriginais;
          relatorio.imagens.bytesGerados += preparada.bytesGerados;
        }
      }
    } else {
      relatorio.postsSemCapa.push(slug);
    }
    if (anexoCapa && !capaAlt) {
      relatorio.imagensSemAlt.push({ slug, imagem: "capa" });
    }

    /* ---- imagens do corpo ---- */
    const usados = new Set(["capa"]);
    const mapaImagens = new Map();
    if (!SEM_IMAGENS) {
      for (const etiqueta of etiquetas(post.content.rendered, "img")) {
        const attrs = atributos(etiqueta);
        const src = attrs.src;
        if (!src || !src.startsWith("http") || mapaImagens.has(src)) continue;

        const id = Number(attrs.class?.match(/wp-image-(\d+)/)?.[1] ?? 0);
        const anexo = midia.get(id);
        const origem = anexo?.source_url ?? src;

        let base = slugificarArquivo(
          path.basename(
            urlOriginalDaImagem(new URL(origem).pathname),
            path.extname(new URL(origem).pathname),
          ),
        );
        if (!base) base = `imagem-${mapaImagens.size + 1}`;
        while (usados.has(base)) base = `${base}-2`;
        usados.add(base);

        const preparada = await prepararImagem({ slug, url: origem, base, relatorio });
        if (!preparada) continue;

        const alt =
          altUtil(attrs.alt) || altUtil(anexo?.alt_text) || "";
        if (!alt) relatorio.imagensSemAlt.push({ slug, imagem: `${base}.webp` });

        mapaImagens.set(src, { ...preparada, alt });
        manifesto[preparada.caminho] = {
          largura: preparada.largura,
          altura: preparada.altura,
          larguras: preparada.larguras,
        };
        relatorio.imagens.corpo += 1;
        relatorio.imagens.variantes += preparada.variantes;
        relatorio.imagens.bytesOriginais += preparada.bytesOriginais;
        relatorio.imagens.bytesGerados += preparada.bytesGerados;
      }
    }

    /* ---- conteúdo ---- */
    let html = limparHtml(post.content.rendered);
    html = trocarImagens(html, mapaImagens);
    const resolvidos = await resolverLinksDeBlog(
      post.content.rendered,
      slugsMigrados,
    );
    html = trocarLinks(html, { slug, slugsMigrados, resolvidos, relatorio });
    const markdown = arrumarMarkdown(turndown.turndown(html));

    /* HTML que o exportador escreve de propósito (img, br e o negrito/itálico
       que o Markdown não expressa) não conta como sobra. */
    const SOBRA_HTML = /<(?!\/?(?:img|br|strong|b|em|i)\b)[a-z][^>]*>/i;
    if (SOBRA_HTML.test(markdown)) {
      relatorio.conversaoSuspeita.push({
        slug,
        motivo: "sobrou HTML no Markdown",
      });
    }
    if (markdown.length < 200) {
      relatorio.conversaoSuspeita.push({ slug, motivo: "conteúdo muito curto" });
    }

    /* ---- frontmatter ---- */
    const resumo = textoSimples(post.excerpt.rendered);
    const seoDescricao = seo.descricao || resumo;
    if (!seo.descricao) relatorio.postsSemDescricao.push(slug);

    const frontmatter = montarFrontmatter({
      titulo: decodeHTML(post.title.rendered).trim(),
      slug,
      data: comFuso(post.date, post.date_gmt),
      atualizado: comFuso(post.modified, post.modified_gmt),
      categorias: post.categories
        .map((id) => porIdCategoria.get(id)?.slug)
        .filter(Boolean),
      tags: post.tags.map((id) => porIdTag.get(id)?.slug).filter(Boolean),
      resumo,
      seoTitulo: seo.titulo,
      seoDescricao,
      noindex: /noindex/i.test(seo.robots),
      capa: capa?.caminho ?? "",
      capaAlt,
      autor: "Águia de Ouro",
      revisadoPor: "",
      urlOriginal: seo.canonical || post.link,
    });

    const arquivo = aplicarCorrecoes(
      slug,
      `${frontmatter}\n${markdown}\n`,
      correcoes,
      relatorio,
    );
    await fs.writeFile(path.join(CONTEUDO, `${slug}.md`), arquivo);
    relatorio.posts.exportados += 1;
    relatorio.posts.slugs.push(slug);
    console.log(
      `ok (${markdown.length} car., ${mapaImagens.size} imagens no corpo)`,
    );
  }

  /* ---- categorias e manifestos ---- */
  const categoriasComPosts = categorias
    .filter((c) => c.count > 0)
    .map((c) => ({
      slug: c.slug,
      nome: decodeHTML(c.name).trim(),
      descricao: textoSimples(c.description),
      urlOriginal: `${SITE}/topico/${c.slug}/`,
    }))
    .sort((a, b) => a.slug.localeCompare(b.slug, "pt-BR"));

  await escreverJson(CATEGORIAS_JSON, categoriasComPosts);

  if (!SO_UM) {
    await escreverJson(MANIFESTO, ordenarChaves(manifesto));
  } else {
    const anterior = (await existe(MANIFESTO))
      ? JSON.parse(await fs.readFile(MANIFESTO, "utf8"))
      : {};
    await escreverJson(MANIFESTO, ordenarChaves({ ...anterior, ...manifesto }));
  }

  relatorio.posts.slugs.sort();
  await escreverJson(RELATORIO, relatorio);

  const kb = (n) => `${Math.round(n / 1024)} KB`;
  console.log(
    `\n${relatorio.posts.exportados} posts em content/blog/.\n` +
      `${relatorio.imagens.capas} capas + ${relatorio.imagens.corpo} imagens ` +
      `de corpo -> ${relatorio.imagens.variantes} variantes WebP ` +
      `(${kb(relatorio.imagens.bytesOriginais)} de original -> ` +
      `${kb(relatorio.imagens.bytesGerados)} servidos).\n` +
      `${categoriasComPosts.length} categorias com posts.\n` +
      `${relatorio.correcoesAplicadas} correções de texto aplicadas ` +
      `(content/blog/_correcoes.json).\n` +
      `Pendências: ${relatorio.imagensComFalha.length} imagens com falha, ` +
      `${relatorio.linksNaoMapeados.length} links não mapeados, ` +
      `${relatorio.linksRedirecionados.length} links seguidos por 301, ` +
      `${relatorio.postsSemDescricao.length} sem meta description, ` +
      `${relatorio.imagensSemAlt.length} imagens sem alt. ` +
      `Detalhes em scripts/blog/relatorio-exportacao.json.`,
  );
}

function ordenarChaves(objeto) {
  return Object.fromEntries(
    Object.entries(objeto).sort(([a], [b]) => a.localeCompare(b)),
  );
}

async function escreverJson(destino, dados) {
  const json = `${JSON.stringify(dados, null, 2)}\n`;
  await fs.mkdir(path.dirname(destino), { recursive: true });
  await fs.writeFile(destino, json);
  return createHash("sha1").update(json).digest("hex").slice(0, 8);
}

main().catch((erro) => {
  console.error(`\nFALHOU: ${erro.message}`);
  if (/fetch failed|ENOTFOUND|ETIMEDOUT|EAI_AGAIN/i.test(erro.message)) {
    console.error(
      `\nParece bloqueio de rede para ${SITE}. O script só lê o site público; ` +
        `rode-o numa máquina com acesso ao domínio.`,
    );
  }
  process.exitCode = 1;
});
