import Link from "next/link";
import ImagemBlog from "./ImagemBlog";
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
  /** Larguras de exibição da capa na grade onde o cartão está. */
  sizes?: string;
  /** Primeira capa da listagem: sem lazy, é ela que o celular mostra antes. */
  prioritaria?: boolean;
};

/**
 * Cartão da listagem: capa, categoria, título, resumo e data.
 *
 * Só UM link leva ao post: o do título, esticado por `::before` sobre o
 * cartão inteiro. Assim o cartão todo é clicável sem repetir o mesmo destino
 * três vezes para quem navega por leitor de tela — e a capa não precisa de um
 * link sem nome acessível. O link da categoria fica acima da camada esticada.
 */
export default function CartaoPost({
  post,
  sizes = "(min-width: 1024px) 360px, (min-width: 640px) 45vw, 92vw",
  prioritaria = false,
}: Props) {
  const categoria = categoriaPrincipal(post);

  return (
    <article className="lift relative flex h-full flex-col overflow-hidden rounded-card border border-border-subtle bg-white shadow-sm">
      <div className="relative aspect-[16/9] overflow-hidden bg-navy-050">
        <ImagemBlog
          caminho={post.capa}
          alt=""
          sizes={sizes}
          prioritaria={prioritaria}
          preencher
          className="object-cover"
        />
      </div>

      <div className="flex flex-1 flex-col p-5 md:p-6">
        {categoria ? (
          <Link
            href={caminhoDaCategoria(categoria.slug)}
            className="eyebrow link-chalk relative z-20 self-start"
          >
            {categoria.nome}
          </Link>
        ) : null}

        <h2 className="t-h3 mt-3 text-navy-900">
          <Link
            href={caminhoDoPost(post.slug)}
            className="link-chalk before:absolute before:inset-0 before:z-10 before:content-['']"
          >
            {post.titulo}
          </Link>
        </h2>

        <p className="t-small mt-3 text-navy-900/75">{post.resumo}</p>

        <p className="t-small mt-auto pt-5 text-navy-900/65">
          <time dateTime={dataCurta(post.data)}>{dataLonga(post.data)}</time>
          <span aria-hidden="true"> · </span>
          {post.minutosDeLeitura} min de leitura
        </p>
      </div>
    </article>
  );
}
