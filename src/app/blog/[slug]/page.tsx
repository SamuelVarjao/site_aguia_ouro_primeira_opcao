import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import AvisoSaude from "@/components/blog/AvisoSaude";
import FaleComFarmaceutica from "@/components/blog/FaleComFarmaceutica";
import ImagemBlog from "@/components/blog/ImagemBlog";
import PostsRelacionados from "@/components/blog/PostsRelacionados";
import Trilha from "@/components/blog/Trilha";
import Chalk from "@/components/Chalk";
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
        <header className="relative isolate pt-[calc(var(--nav-height)+1.75rem)] md:pt-[calc(var(--nav-height)+2.75rem)]">
          <Chalk
            shape="blob-tall"
            parallax={0.16}
            className="absolute -top-4 -left-24 -z-10 w-32 rotate-[24deg] text-navy-900 md:-left-28 md:w-52"
          />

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

              <Chalk
                shape="squiggle"
                draw
                className="mt-7 w-24 text-gold-400"
              />
            </div>
          </div>

          {/* Capa com proporção fixa: é o LCP da página, por isso `prioritaria`.
              Quando o alt_text da mídia vinha vazio no WordPress, o alt sai
              vazio de propósito — inventar descrição de imagem de saúde é
              decisão da farmácia, e está na lista de pendências. */}
          <div className="container-page mt-12 md:mt-14">
            <div className="relative mx-auto max-w-[900px]">
              <div
                aria-hidden="true"
                data-parallax="0.06"
                className="board absolute -top-5 -left-4 h-[72%] w-[58%] -rotate-[1.5deg] md:-top-7 md:-left-8"
              />
              <Chalk
                shape="stars"
                className="absolute -top-7 right-3 z-10 w-14 text-gold-400 md:-top-9 md:right-6 md:w-20"
              />
              <div className="relative aspect-[16/9] overflow-hidden bg-navy-050 shadow-lg">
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
          </div>
        </header>

        <div className="container-page py-12 md:py-16">
          <div
            className="prose-blog mx-auto"
            dangerouslySetInnerHTML={{ __html: conteudoEmHtml(post.slug) }}
          />

          <div className="mx-auto max-w-[40rem]">
            <AvisoSaude />
          </div>

          <FaleComFarmaceutica />
        </div>
      </article>

      <PostsRelacionados posts={postsRelacionados(post)} />
    </main>
  );
}
