import Link from "next/link";
import ImagemBlog from "./ImagemBlog";
import Chalk from "@/components/Chalk";
import Reveal from "@/components/Reveal";
import {
  caminhoDaCategoria,
  caminhoDoPost,
  categoriaPrincipal,
  dataCurta,
  dataLonga,
  type Post,
} from "@/lib/blog";

type Props = {
  post: Post;
  /** Rótulo acima do título. Na categoria diz o nome dela. */
  rotulo?: string;
};

/**
 * Primeiro cartão da listagem, em destaque: capa grande à esquerda, texto à
 * direita, com a lousa marinho aparecendo atrás como moldura — a mesma
 * sobreposição da seção do fundador e da faixa de CTA.
 *
 * Existe porque uma grade de doze cartões iguais não diz o que ler primeiro.
 * A capa daqui é o LCP da listagem, então vem com `prioritaria`.
 *
 * "Ler o artigo" é um `<span>`, não um segundo link: o título já é o link e
 * ele cobre o cartão inteiro. Dois links para o mesmo destino só fariam o
 * leitor de tela anunciar o post duas vezes.
 */
export default function CartaoDestaque({ post, rotulo }: Props) {
  const categoria = categoriaPrincipal(post);

  return (
    <div className="relative">
      <div
        aria-hidden="true"
        data-parallax="0.06"
        className="board absolute -top-5 -left-4 h-[62%] w-[66%] -rotate-[1.5deg] md:-top-7 md:-left-8 lg:h-[84%] lg:w-[52%]"
      />

      <Reveal
        as="article"
        variant="scale"
        className="lift relative grid items-center gap-7 border border-border-subtle bg-white p-5 shadow-sm md:gap-9 md:p-7 lg:grid-cols-[1.05fr_1fr] lg:gap-11 lg:p-8"
      >
        <Chalk
          shape="stars"
          className="absolute -top-6 right-4 w-12 text-gold-400 md:-top-8 md:right-8 md:w-16"
        />

        <div className="relative aspect-[16/10] overflow-hidden bg-navy-050">
          <ImagemBlog
            caminho={post.capa}
            alt=""
            sizes="(min-width: 1024px) 560px, (min-width: 768px) 90vw, 92vw"
            prioritaria
            preencher
            className="object-cover"
          />
        </div>

        <div>
          <p className="eyebrow">{rotulo ?? "Mais recente"}</p>

          <h2 className="t-h2 mt-3 text-navy-900">
            <Link
              href={caminhoDoPost(post.slug)}
              className="link-chalk before:absolute before:inset-0 before:z-10 before:content-['']"
            >
              {post.titulo}
            </Link>
          </h2>

          <p className="t-body measure mt-5 text-navy-900/80">{post.resumo}</p>

          <p className="t-small mt-6 flex flex-wrap items-center gap-2 text-navy-900/65">
            {categoria ? (
              <>
                <Link
                  href={caminhoDaCategoria(categoria.slug)}
                  className="link-chalk relative z-20 font-semibold text-navy-900"
                >
                  {categoria.nome}
                </Link>
                <span aria-hidden="true" className="text-gold-600">
                  ·
                </span>
              </>
            ) : null}
            <time dateTime={dataCurta(post.data)}>{dataLonga(post.data)}</time>
            <span aria-hidden="true" className="text-gold-600">
              ·
            </span>
            {post.minutosDeLeitura} min de leitura
          </p>

          <span aria-hidden="true" className="btn btn-ghost-navy mt-8">
            Ler o artigo
          </span>
        </div>
      </Reveal>
    </div>
  );
}
