import { url } from "@/lib/base-path";
import { imagemBlog, variantesDaImagem } from "@/lib/blog";

type Props = {
  /** Caminho do frontmatter, ex. "/blog/img/meu-post/capa.webp". */
  caminho: string;
  /** Vazio só em imagem decorativa — no blog nunca é o caso. */
  alt: string;
  /** Larguras de exibição, para o navegador escolher a variante. */
  sizes: string;
  className?: string;
  /** Capa do post aberto: carrega cedo, sem lazy. */
  prioritaria?: boolean;
  /** Preenche o contêiner (que precisa ser `relative` com proporção fixa). */
  preencher?: boolean;
};

/**
 * Imagem do blog, servida a partir das variantes que
 * `scripts/blog/exportar-wordpress.mjs` gerou em `public/blog/img/`.
 *
 * Não usa next/image pelo mesmo motivo do `ResponsiveImage` do site: na
 * exportação estática o otimizador do Next fica desligado e o next/image
 * entregaria o arquivo cheio, sem srcset. Aqui as variantes já existem em
 * disco, e `width`/`height` saem do manifesto — é o que mantém o CLS em zero.
 *
 * Capa posta à mão, fora do manifesto, continua aparecendo: sai sem srcset e
 * sem dimensões, e o build avisa.
 */
export default function ImagemBlog({
  caminho,
  alt,
  sizes,
  className,
  prioritaria = false,
  preencher = false,
}: Props) {
  const dados = imagemBlog(caminho);

  if (!dados) {
    console.warn(
      `[blog] imagem "${caminho}" não está em content/blog/_imagens.json: ` +
        `vai sem srcset nem dimensões. Rode "npm run blog:exportar".`,
    );
  }

  return (
    // `display: contents` apaga a caixa do <picture> do layout — o <img> se
    // comporta como filho direto, igual ao ResponsiveImage do site. Também é
    // o que deixa o lint em paz com o <img>: aqui o next/image não serve,
    // porque na exportação estática ele sai sem srcset.
    <picture className="contents">
      <img
        src={url(caminho)}
        srcSet={dados ? variantesDaImagem(caminho, dados) : undefined}
        sizes={dados ? sizes : undefined}
        alt={alt}
        width={dados?.largura}
        height={dados?.altura}
        loading={prioritaria ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={prioritaria ? "high" : undefined}
        className={
          preencher
            ? `absolute inset-0 h-full w-full ${className ?? ""}`
            : className
        }
      />
    </picture>
  );
}
