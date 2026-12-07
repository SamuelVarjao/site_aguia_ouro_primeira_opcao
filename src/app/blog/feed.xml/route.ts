import {
  CAMINHO_BLOG,
  DESCRICAO_BLOG,
  TITULO_BLOG,
  canonical,
  caminhoDoPost,
  capaAbsoluta,
  categoriaPrincipal,
  postsIndexaveis,
} from "@/lib/blog";
import { BUSINESS, SITE_URL } from "@/lib/site";

/** Gerado no build — é arquivo estático, igual ao sitemap e ao robots. */
export const dynamic = "force-static";

/** Quantos posts o feed carrega. */
const QUANTOS = 20;

const ENDERECO = `${SITE_URL}/blog/feed.xml`;

function escapar(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** RFC 822, que é o formato de data do RSS 2.0. */
function dataRss(iso: string): string {
  return new Date(iso).toUTCString();
}

export function GET() {
  const posts = postsIndexaveis().slice(0, QUANTOS);

  /* lastBuildDate sai da data de atualização mais recente, não de
     `new Date()`: assim dois builds do mesmo conteúdo geram o mesmo arquivo. */
  const maisRecente = posts.reduce(
    (maior, post) =>
      Date.parse(post.atualizado) > Date.parse(maior) ? post.atualizado : maior,
    posts[0]?.atualizado ?? new Date(0).toISOString(),
  );

  const itens = posts
    .map((post) => {
      const endereco = canonical(caminhoDoPost(post.slug));
      const categoria = categoriaPrincipal(post);
      return [
        "    <item>",
        `      <title>${escapar(post.titulo)}</title>`,
        `      <link>${endereco}</link>`,
        `      <guid isPermaLink="true">${endereco}</guid>`,
        `      <pubDate>${dataRss(post.data)}</pubDate>`,
        categoria
          ? `      <category>${escapar(categoria.nome)}</category>`
          : null,
        `      <description><![CDATA[${post.resumo}]]></description>`,
        `      <enclosure url="${capaAbsoluta(post)}" type="image/webp" />`,
        "    </item>",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapar(TITULO_BLOG)}</title>
    <link>${canonical(CAMINHO_BLOG)}</link>
    <description>${escapar(DESCRICAO_BLOG)}</description>
    <language>pt-BR</language>
    <copyright>${escapar(BUSINESS.legalName)}</copyright>
    <lastBuildDate>${dataRss(maisRecente)}</lastBuildDate>
    <atom:link href="${ENDERECO}" rel="self" type="application/rss+xml" />
${itens}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
