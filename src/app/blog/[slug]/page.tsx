import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import AvisoSaude from "@/components/blog/AvisoSaude";
import FaleComFarmaceutica from "@/components/blog/FaleComFarmaceutica";
import ImagemBlog from "@/components/blog/ImagemBlog";
import PostsRelacionados from "@/components/blog/PostsRelacionados";
import Trilha from "@/components/blog/Trilha";
import JsonLd from "@/components/JsonLd";
import { gerarBreadcrumb, noBlogPosting } from "@/lib/json-ld";
import {
  CAMINHO_BLOG,
  capaAbsoluta,
  caminhoDaCategoria,
  caminhoDoPost,
  canonical,
  categoriaPrincipal,
  conteudoEmHtml,
  dataCurta,
  dataLonga,
  postPorSlug,
  postsRelacionados,
  todosOsPosts,
  type Post,
} from "@/lib/blog";
import { BLOG_FEED_URL, BUSINESS } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return todosOsPosts().map((post) => ({ slug: post.slug }));
}

export const dynamicParams = false;

/**
 * O título do Rank Math já termina em "- Farmácia Águia de Ouro" na maioria
 * dos posts. Repetir a marca deixaria o título longo demais para a SERP, então
 * o sufixo só entra quando ele ainda não está lá.
 */
function tituloSeo(post: Post): string {
  return post.seoTitulo.includes(BUSINESS.name)
    ? post.seoTitulo
    : `${post.seoTitulo} | ${BUSINESS.name}`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = postPorSlug(slug);
  if (!post) return {};

  const endereco = canonical(caminhoDoPost(post.slug));
  const titulo = tituloSeo(post);

  return {
    title: titulo,
    description: post.seoDescricao,
    alternates: {
      canonical: endereco,
      types: { "application/rss+xml": BLOG_FEED_URL },
    },
    // noindex só onde o WordPress já marcava noindex — o campo vem do
    // frontmatter, que o exportador leu do robots do Rank Math.
    ...(post.noindex ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      type: "article",
      locale: "pt_BR",
      siteName: BUSINESS.name,
      url: endereco,
      title: titulo,
      description: post.seoDescricao,
      publishedTime: post.data,
      modifiedTime: post.atualizado,
      images: [{ url: capaAbsoluta(post), alt: post.capaAlt || post.titulo }],
    },
    twitter: {
      card: "summary_large_image",
      title: titulo,
      description: post.seoDescricao,
      images: [capaAbsoluta(post)],
    },
  };
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const post = postPorSlug(slug);
  if (!post) notFound();

  const categoria = categoriaPrincipal(post);
  const atualizadoDepois =
    dataCurta(post.atualizado) !== dataCurta(post.data);

  const extrasJsonLd = [
    noBlogPosting({
      titulo: post.titulo,
      descricao: post.seoDescricao,
      url: canonical(caminhoDoPost(post.slug)),
      imagem: capaAbsoluta(post),
      publicadoEm: post.data,
      atualizadoEm: post.atualizado,
      secao: categoria?.nome,
      // Só sai no JSON-LD se o nome for de uma farmacêutica cadastrada; vazio
      // omite o campo, em vez de afirmar revisão que não existe.
      revisadoPor: post.revisadoPor,
    }),
    gerarBreadcrumb([
      { nome: "Blog", caminho: CAMINHO_BLOG },
      ...(categoria
        ? [
            {
              nome: categoria.nome,
              caminho: caminhoDaCategoria(categoria.slug),
            },
          ]
        : []),
      { nome: post.titulo, caminho: caminhoDoPost(post.slug) },
    ]),
  ];

  return (
    <main>
      <JsonLd extras={extrasJsonLd} />

      <article>
        <header className="pt-[calc(var(--nav-height)+1.75rem)] md:pt-[calc(var(--nav-height)+2.75rem)]">
          <div className="container-page">
            <Trilha
              itens={[
                { nome: "Início", caminho: "/" },
                { nome: "Blog", caminho: CAMINHO_BLOG },
                ...(categoria
                  ? [
                      {
                        nome: categoria.nome,
                        caminho: caminhoDaCategoria(categoria.slug),
                      },
                    ]
                  : []),
                { nome: post.titulo },
              ]}
            />

            <div className="mx-auto mt-7 max-w-[40rem]">
              {categoria ? (
                <Link
                  href={caminhoDaCategoria(categoria.slug)}
                  className="eyebrow link-chalk"
                >
                  {categoria.nome}
                </Link>
              ) : null}

              <h1 className="t-h1 mt-4 text-navy-900">{post.titulo}</h1>

              <p className="t-small mt-6 text-navy-900/70">
                <span>{post.autor}</span>
                <span aria-hidden="true"> · </span>
                Publicado em{" "}
                <time dateTime={dataCurta(post.data)}>
                  {dataLonga(post.data)}
                </time>
                {atualizadoDepois ? (
                  <>
                    <span aria-hidden="true"> · </span>
                    Atualizado em{" "}
                    <time dateTime={dataCurta(post.atualizado)}>
                      {dataLonga(post.atualizado)}
                    </time>
                  </>
                ) : null}
                <span aria-hidden="true"> · </span>
                {post.minutosDeLeitura} min de leitura
                {post.revisadoPor ? (
                  <>
                    <span aria-hidden="true"> · </span>
                    Revisão técnica: {post.revisadoPor}
                  </>
                ) : null}
              </p>
            </div>
          </div>

          {/* Capa com proporção fixa: é o LCP da página, por isso `prioritaria`.
              Quando o alt_text da mídia vinha vazio no WordPress, o alt sai
              vazio de propósito — inventar descrição de imagem de saúde é
              decisão da farmácia, e está na lista de pendências. */}
          <div className="container-page mt-10">
            <div className="relative mx-auto aspect-[16/9] max-w-[900px] overflow-hidden rounded-card bg-navy-050">
              <ImagemBlog
                caminho={post.capa}
                alt={post.capaAlt}
                sizes="(min-width: 1024px) 900px, 100vw"
                prioritaria
                preencher
                className="object-cover"
              />
            </div>
          </div>
        </header>

        <div className="container-page py-12 md:py-16">
          <div
            className="prose-blog mx-auto"
            dangerouslySetInnerHTML={{ __html: conteudoEmHtml(post.slug) }}
          />

          <div className="mx-auto max-w-[40rem]">
            <AvisoSaude />
            <FaleComFarmaceutica />
          </div>
        </div>
      </article>

      <div className="container-page pb-16 md:pb-24">
        <PostsRelacionados posts={postsRelacionados(post)} />
      </div>
    </main>
  );
}
