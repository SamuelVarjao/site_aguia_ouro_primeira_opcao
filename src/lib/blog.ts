/**
 * Camada de leitura do blog.
 *
 * A fonte são os arquivos Markdown de `content/blog/`, exportados do
 * WordPress por `npm run blog:exportar` e versionados no repositório. Nada
 * aqui vai para o navegador: tudo roda no build, nas páginas do App Router.
 *
 * O Markdown vira HTML com remark/rehype. `rehype-sanitize` roda sempre —
 * mesmo sendo conteúdo nosso, é ele que garante que um colar de HTML no meio
 * de um post não vire script na página. Depois dele, `rehype-slug` põe `id`
 * nos títulos e `realcarMidia` completa as imagens com srcset, dimensões e
 * lazy, e abre os links externos em nova aba.
 */
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import rehypeRaw from "rehype-raw";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { visit } from "unist-util-visit";
import type { Element, Root } from "hast";
import categoriasJson from "../../content/blog/_categorias.json";
import imagensJson from "../../content/blog/_imagens.json";
import { url } from "./base-path";
import { BUSINESS, SITE_URL } from "./site";

const PASTA = path.join(process.cwd(), "content", "blog");

/** Quantos posts por página, na listagem e nas categorias. */
export const POSTS_POR_PAGINA = 12;

/** Caminho público da listagem. Barra no fim, como o resto do site. */
export const CAMINHO_BLOG = "/blog/";

/* Títulos e descrições das páginas de arquivo. Ficam aqui, e não nas páginas,
   porque um arquivo de página do App Router não pode exportar nada além do
   que o Next espera — e a paginação precisa reusar os mesmos textos. */
export const TITULO_BLOG = `Blog | ${BUSINESS.name}`;

export const DESCRICAO_BLOG =
  "Artigos sobre saúde, suplementação e fórmulas manipuladas, escritos pela " +
  "equipe da Farmácia Águia de Ouro, em São Miguel Paulista.";

export function tituloDaListagem(pagina = 1): string {
  return pagina > 1
    ? `Blog · página ${pagina} | ${BUSINESS.name}`
    : TITULO_BLOG;
}

export function tituloDaCategoria(nome: string, pagina = 1): string {
  const sufixo = pagina > 1 ? ` · página ${pagina}` : "";
  return `${nome}${sufixo} | Blog | ${BUSINESS.name}`;
}

export type Categoria = {
  slug: string;
  nome: string;
  descricao: string;
  /** Endereço do arquivo de categoria no WordPress (`/topico/{slug}/`). */
  urlOriginal: string;
};

export type Post = {
  slug: string;
  titulo: string;
  /** ISO 8601 com fuso, como veio do WordPress. */
  data: string;
  atualizado: string;
  categorias: string[];
  tags: string[];
  resumo: string;
  seoTitulo: string;
  seoDescricao: string;
  noindex: boolean;
  capa: string;
  capaAlt: string;
  autor: string;
  /** Nome da farmacêutica revisora, quando a farmácia preencher. */
  revisadoPor: string;
  urlOriginal: string;
  minutosDeLeitura: number;
};

export type VarianteImagem = {
  largura: number;
  altura: number;
  larguras: number[];
};

const CATEGORIAS = categoriasJson as Categoria[];
const IMAGENS = imagensJson as Record<string, VarianteImagem>;

/* ---------------------------------------------------------------------------
   Frontmatter
   --------------------------------------------------------------------------- */

const TEXTO_OBRIGATORIO = [
  "titulo",
  "slug",
  "data",
  "atualizado",
  "resumo",
  "seoTitulo",
  "seoDescricao",
  "capa",
  "autor",
  "urlOriginal",
] as const;

function erroDeConteudo(arquivo: string, problema: string): never {
  throw new Error(
    `[blog] ${arquivo}: ${problema}\n` +
      `Confira o frontmatter do post. Se ele veio do WordPress, rode ` +
      `"npm run blog:exportar" de novo.`,
  );
}

function validar(arquivo: string, dados: Record<string, unknown>): Post {
  for (const campo of TEXTO_OBRIGATORIO) {
    const valor = dados[campo];
    if (typeof valor !== "string" || valor.trim() === "") {
      erroDeConteudo(arquivo, `campo obrigatório "${campo}" vazio ou ausente`);
    }
  }

  const slug = dados.slug as string;
  const esperado = path.basename(arquivo, ".md");
  if (slug !== esperado) {
    erroDeConteudo(
      arquivo,
      `o campo "slug" (${slug}) tem de ser igual ao nome do arquivo (${esperado}) — ` +
        `é ele que forma o endereço /blog/${esperado}/`,
    );
  }

  for (const campo of ["data", "atualizado"] as const) {
    if (Number.isNaN(Date.parse(dados[campo] as string))) {
      erroDeConteudo(arquivo, `"${campo}" não é uma data ISO válida`);
    }
  }

  const categorias = Array.isArray(dados.categorias)
    ? (dados.categorias as string[])
    : [];
  for (const categoria of categorias) {
    if (!CATEGORIAS.some((c) => c.slug === categoria)) {
      erroDeConteudo(
        arquivo,
        `categoria "${categoria}" não está em content/blog/_categorias.json`,
      );
    }
  }

  return {
    slug,
    titulo: dados.titulo as string,
    data: dados.data as string,
    atualizado: dados.atualizado as string,
    categorias,
    tags: Array.isArray(dados.tags) ? (dados.tags as string[]) : [],
    resumo: dados.resumo as string,
    seoTitulo: dados.seoTitulo as string,
    seoDescricao: dados.seoDescricao as string,
    noindex: dados.noindex === true,
    capa: dados.capa as string,
    capaAlt: typeof dados.capaAlt === "string" ? dados.capaAlt : "",
    autor: dados.autor as string,
    revisadoPor:
      typeof dados.revisadoPor === "string" ? dados.revisadoPor : "",
    urlOriginal: dados.urlOriginal as string,
    minutosDeLeitura: 0,
  };
}

/** ~200 palavras por minuto, mínimo de 1. */
function minutosDeLeitura(markdown: string): number {
  const palavras = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[#>*_`[\]()!-]/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(palavras / 200));
}

type Arquivo = { post: Post; markdown: string };

let cache: Map<string, Arquivo> | null = null;

function carregar(): Map<string, Arquivo> {
  if (cache) return cache;

  if (!fs.existsSync(PASTA)) {
    throw new Error(
      `[blog] pasta ${PASTA} não existe. Rode "npm run blog:exportar".`,
    );
  }

  const mapa = new Map<string, Arquivo>();
  const arquivos = fs
    .readdirSync(PASTA)
    .filter((nome) => nome.endsWith(".md"))
    .sort();

  if (arquivos.length === 0) {
    throw new Error(
      `[blog] nenhum .md em ${PASTA}. Rode "npm run blog:exportar".`,
    );
  }

  for (const arquivo of arquivos) {
    const bruto = fs.readFileSync(path.join(PASTA, arquivo), "utf8");
    const { data, content } = matter(bruto);
    const post = validar(arquivo, data as Record<string, unknown>);
    post.minutosDeLeitura = minutosDeLeitura(content);
    mapa.set(post.slug, { post, markdown: content });
  }

  cache = mapa;
  return mapa;
}

/* ---------------------------------------------------------------------------
   Consultas
   --------------------------------------------------------------------------- */

/** Todos os posts, do mais recente para o mais antigo. */
export function todosOsPosts(): Post[] {
  return [...carregar().values()]
    .map((a) => a.post)
    .sort((a, b) => Date.parse(b.data) - Date.parse(a.data));
}

/** Só os que vão para o sitemap e para o feed. */
export function postsIndexaveis(): Post[] {
  return todosOsPosts().filter((p) => !p.noindex);
}

export function postPorSlug(slug: string): Post | null {
  return carregar().get(slug)?.post ?? null;
}

export function categorias(): Categoria[] {
  return CATEGORIAS;
}

export function categoriaPorSlug(slug: string): Categoria | null {
  return CATEGORIAS.find((c) => c.slug === slug) ?? null;
}

export function postsDaCategoria(slug: string): Post[] {
  return todosOsPosts().filter((p) => p.categorias.includes(slug));
}

/** A primeira categoria do post — a que aparece no cartão e na trilha. */
export function categoriaPrincipal(post: Post): Categoria | null {
  return post.categorias.length ? categoriaPorSlug(post.categorias[0]) : null;
}

/** Até 3 posts da mesma categoria, sem repetir o atual. */
export function postsRelacionados(post: Post, quantos = 3): Post[] {
  const principal = post.categorias[0];
  const daCategoria = principal
    ? postsDaCategoria(principal).filter((p) => p.slug !== post.slug)
    : [];
  if (daCategoria.length >= quantos) return daCategoria.slice(0, quantos);

  // Completa com os mais recentes, para o bloco nunca sair pela metade.
  const resto = todosOsPosts().filter(
    (p) => p.slug !== post.slug && !daCategoria.some((d) => d.slug === p.slug),
  );
  return [...daCategoria, ...resto].slice(0, quantos);
}

export function totalDePaginas(quantidade: number): number {
  return Math.max(1, Math.ceil(quantidade / POSTS_POR_PAGINA));
}

export function fatiaDaPagina<T>(itens: T[], pagina: number): T[] {
  const inicio = (pagina - 1) * POSTS_POR_PAGINA;
  return itens.slice(inicio, inicio + POSTS_POR_PAGINA);
}

/** Dimensões e larguras de uma imagem gerada pelo exportador. */
export function imagemBlog(caminho: string): VarianteImagem | null {
  return IMAGENS[caminho] ?? null;
}

/* ---------------------------------------------------------------------------
   Markdown -> HTML
   --------------------------------------------------------------------------- */

/**
 * Além do que o sanitizador já permite: os atributos que a imagem responsiva
 * precisa e o par target/rel dos links externos. Nenhum deles vem do
 * Markdown — são postos por `realcarMidia`, depois da sanitização.
 */
const ESQUEMA = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    // Nomes em hast (camelCase), que é o que o sanitizador compara.
    img: [
      ...(defaultSchema.attributes?.img ?? []),
      "srcSet",
      "sizes",
      "loading",
      "decoding",
      "width",
      "height",
      "fetchPriority",
    ],
    a: [...(defaultSchema.attributes?.a ?? []), "target", "rel"],
  },
};

/** Nome do arquivo de uma variante: a maior largura fica sem sufixo. */
export function variantesDaImagem(
  caminho: string,
  dados: VarianteImagem,
): string {
  const base = caminho.replace(/\.webp$/, "");
  const maior = dados.larguras[dados.larguras.length - 1];
  return dados.larguras
    .map((w) => {
      const arquivo = w === maior ? `${base}.webp` : `${base}-${w}.webp`;
      return `${url(arquivo)} ${w}w`;
    })
    .join(", ");
}

/* A coluna de leitura tem 640px (max-width do .prose-blog). */
const SIZES_CONTEUDO = "(min-width: 768px) 640px, 100vw";

/**
 * Completa o HTML do post:
 *   - imagens ganham srcset/sizes, dimensões (CLS zero), lazy e decoding;
 *   - links internos recebem o basePath da prévia;
 *   - links para fora do domínio abrem em nova aba, com rel de segurança.
 *
 * Imagem que não está no manifesto (uma capa posta à mão, por exemplo) sai
 * sem srcset e sem dimensões, com um aviso no build — continua funcionando.
 */
function realcarMidia() {
  return (arvore: Root) => {
    visit(arvore, "element", (no: Element) => {
      if (no.tagName === "img") {
        const src = String(no.properties.src ?? "");
        const dados = src.startsWith("/blog/img/") ? imagemBlog(src) : null;

        no.properties.loading = "lazy";
        no.properties.decoding = "async";

        if (dados) {
          no.properties.src = url(src);
          no.properties.srcSet = variantesDaImagem(src, dados);
          no.properties.sizes = SIZES_CONTEUDO;
          no.properties.width = dados.largura;
          no.properties.height = dados.altura;
        } else if (src.startsWith("/")) {
          no.properties.src = url(src);
          console.warn(
            `[blog] imagem "${src}" não está em content/blog/_imagens.json: ` +
              `vai sem srcset nem dimensões. Rode "npm run blog:exportar".`,
          );
        }
        return;
      }

      if (no.tagName === "a") {
        const href = String(no.properties.href ?? "");
        if (href.startsWith("/")) {
          no.properties.href = url(href);
          return;
        }
        if (/^https?:\/\//i.test(href) && !href.startsWith(SITE_URL)) {
          no.properties.target = "_blank";
          no.properties.rel = ["noopener", "noreferrer"];
        }
      }
    });
  };
}

/*
 * `allowDangerousHtml` + `rehype-raw` fazem o HTML inline do Markdown ser
 * entendido como marcação, e não impresso como texto. É necessário porque o
 * exportador escreve <strong> em alguns trechos: "**UVA–**Este", vindo de
 * `<strong>UVA–</strong>Este`, não é negrito em CommonMark (o ** de fechamento
 * fica entre pontuação e letra), e sairia com os asteriscos à mostra.
 * "Dangerous" só até o passo seguinte: o rehype-sanitize vem logo depois e é
 * ele que decide o que pode ficar.
 */
const processador = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype, { allowDangerousHtml: true })
  .use(rehypeRaw)
  .use(rehypeSanitize, ESQUEMA)
  .use(rehypeSlug)
  .use(realcarMidia)
  .use(rehypeStringify);

const htmlCache = new Map<string, string>();

/** HTML do corpo do post, pronto para o `.prose-blog`. */
export function conteudoEmHtml(slug: string): string {
  const existente = htmlCache.get(slug);
  if (existente) return existente;

  const arquivo = carregar().get(slug);
  if (!arquivo) throw new Error(`[blog] post "${slug}" não existe.`);

  const html = String(processador.processSync(arquivo.markdown));
  htmlCache.set(slug, html);
  return html;
}

/* ---------------------------------------------------------------------------
   Endereços e datas
   --------------------------------------------------------------------------- */

export function caminhoDoPost(slug: string): string {
  return `/blog/${slug}/`;
}

export function caminhoDaCategoria(slug: string, pagina = 1): string {
  return pagina === 1
    ? `/blog/categoria/${slug}/`
    : `/blog/categoria/${slug}/pagina/${pagina}/`;
}

export function caminhoDaListagem(pagina = 1): string {
  return pagina === 1 ? CAMINHO_BLOG : `/blog/pagina/${pagina}/`;
}

export function canonical(caminho: string): string {
  return `${SITE_URL}${caminho}`;
}

const FORMATO_DATA = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "long",
  year: "numeric",
  timeZone: "America/Sao_Paulo",
});

/** "28 de julho de 2026" */
export function dataLonga(iso: string): string {
  return FORMATO_DATA.format(new Date(iso));
}

/** "2026-07-28" — o valor do atributo datetime. */
export function dataCurta(iso: string): string {
  return new Date(iso).toISOString().slice(0, 10);
}

/** A capa absoluta, para Open Graph e JSON-LD. */
export function capaAbsoluta(post: Post): string {
  return `${SITE_URL}${post.capa}`;
}
