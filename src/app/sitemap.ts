import type { MetadataRoute } from "next";
import {
  caminhoDaCategoria,
  caminhoDaListagem,
  caminhoDoPost,
  categorias,
  postsDaCategoria,
  postsIndexaveis,
  todosOsPosts,
  totalDePaginas,
} from "@/lib/blog";
import { WORDPRESS_PATHS } from "@/lib/routes";
import { SITE_URL } from "@/lib/site";

/** Gerado no build. Necessário para a exportação estática do GitHub Pages,
 *  e inofensivo na Vercel: o arquivo já era estático. */
export const dynamic = "force-static";

/**
 * Páginas reconstruídas nativamente aqui — ficam no sitemap com prioridade
 * mais alta que o resto do que ainda mora no WordPress (WORDPRESS_PATHS).
 */
const NATIVE_PATHS = [
  { path: "quem-somos", priority: 0.8 },
  { path: "servicos", priority: 0.8 },
  { path: "contato", priority: 0.7 },
  { path: "politica-de-privacidade", priority: 0.3 },
  { path: "termos-de-uso", priority: 0.3 },
] as const;

/**
 * Blog: listagem, páginas de paginação, categorias e todos os posts
 * indexáveis. `lastmod` de cada post é o `atualizado` do frontmatter — a data
 * que o WordPress tinha, não a data do build. Post com `noindex: true` fica
 * fora: pedir indexação no sitemap e negar no robots é sinal contraditório.
 */
function entradasDoBlog(): MetadataRoute.Sitemap {
  const posts = postsIndexaveis();
  const paginasDaListagem = totalDePaginas(todosOsPosts().length);
  const maisRecente = posts.reduce(
    (maior, post) =>
      Date.parse(post.atualizado) > Date.parse(maior) ? post.atualizado : maior,
    posts[0]?.atualizado ?? new Date().toISOString(),
  );

  return [
    {
      url: `${SITE_URL}${caminhoDaListagem(1)}`,
      lastModified: new Date(maisRecente),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    },
    ...Array.from({ length: Math.max(0, paginasDaListagem - 1) }, (_, i) => ({
      url: `${SITE_URL}${caminhoDaListagem(i + 2)}`,
      lastModified: new Date(maisRecente),
      changeFrequency: "weekly" as const,
      priority: 0.4,
    })),
    ...categorias().flatMap((categoria) => {
      const daCategoria = postsDaCategoria(categoria.slug);
      const paginas = totalDePaginas(daCategoria.length);
      const atualizacao = daCategoria.reduce(
        (maior, post) =>
          Date.parse(post.atualizado) > Date.parse(maior)
            ? post.atualizado
            : maior,
        daCategoria[0]?.atualizado ?? maisRecente,
      );
      return Array.from({ length: paginas }, (_, i) => ({
        url: `${SITE_URL}${caminhoDaCategoria(categoria.slug, i + 1)}`,
        lastModified: new Date(atualizacao),
        changeFrequency: "weekly" as const,
        priority: i === 0 ? 0.6 : 0.3,
      }));
    }),
    ...posts.map((post) => ({
      url: `${SITE_URL}${caminhoDoPost(post.slug)}`,
      lastModified: new Date(post.atualizado),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    {
      url: `${SITE_URL}/`,
      lastModified,
      changeFrequency: "monthly",
      priority: 1,
    },
    ...NATIVE_PATHS.map(({ path, priority }) => ({
      url: `${SITE_URL}/${path}/`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority,
    })),
    ...entradasDoBlog(),
    ...WORDPRESS_PATHS.map((path) => ({
      url: `${SITE_URL}/${path}/`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
