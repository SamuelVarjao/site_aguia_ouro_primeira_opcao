import type { CSSProperties } from "react";
import manifesto from "@/data/imagens.json";
import { url } from "@/lib/base-path";

type Variante = {
  largura: number;
  altura: number;
  formato: string;
  larguras: number[];
};

const IMAGENS = manifesto as Record<string, Variante>;

/** Caminhos que o manifesto conhece — erro de digitação não compila. */
export type ArquivoImagem = keyof typeof manifesto;

type Props = {
  /** Caminho dentro de /img, como no manifesto: "desenhos/frasco.webp". */
  arquivo: ArquivoImagem;
  /** Vazio só quando `decorativa`. */
  alt: string;
  /** Larguras de exibição, para o navegador escolher a variante certa. */
  sizes: string;
  className?: string;
  style?: CSSProperties;
  draggable?: boolean;
  /** Enfeite: sai da árvore de acessibilidade. */
  decorativa?: boolean;
  /** Visível na primeira tela: carrega cedo, com prioridade alta. */
  prioritaria?: boolean;
  /** Preenche o contêiner (que precisa ser `relative` e ter proporção fixa). */
  preencher?: boolean;
};

function srcset(arquivo: string, dados: Variante, formato: string): string {
  const base = arquivo.replace(/\.[^.]+$/, "");
  return dados.larguras
    .map((w) => `${url(`/img/${base}-${w}.${formato}`)} ${w}w`)
    .join(", ");
}

/**
 * Imagem responsiva servida a partir das variantes de `scripts/otimizar-imagens.mjs`.
 *
 * Não usa next/image de propósito: na prévia do GitHub Pages o site sai
 * estático e o otimizador do Next fica desligado (`unoptimized: true`), ou
 * seja, o next/image entregaria o arquivo em tamanho cheio e sem srcset. Aqui
 * as variantes já existem em disco, então o mesmo markup vale em qualquer
 * hospedagem — e o `<picture>` ainda deixa oferecer AVIF antes do WebP.
 *
 * `width`/`height` saem sempre do manifesto: é o que reserva o espaço e
 * mantém o CLS em zero.
 */
export default function ResponsiveImage({
  arquivo,
  alt,
  sizes,
  className,
  style,
  draggable,
  decorativa = false,
  prioritaria = false,
  preencher = false,
}: Props) {
  const dados = IMAGENS[arquivo];
  if (!dados) {
    throw new Error(
      `Imagem "${arquivo}" não está em src/data/imagens.json. ` +
        `Rode "npm run imagens" depois de acrescentá-la a scripts/otimizar-imagens.mjs.`,
    );
  }

  const base = arquivo.replace(/\.[^.]+$/, "");
  const maior = dados.larguras[dados.larguras.length - 1];

  return (
    // `display: contents` apaga a caixa do <picture> do layout: o <img> se
    // comporta exatamente como se fosse filho direto, e as classes de posição
    // que já existiam continuam valendo sem ajuste.
    <picture className="contents">
      {/* AVIF primeiro: nos desenhos em giz ele sai perto da metade do WebP.
          Quem não suportar simplesmente cai na próxima fonte. */}
      <source
        type="image/avif"
        srcSet={srcset(arquivo, dados, "avif")}
        sizes={sizes}
      />
      <img
        // Só chega aqui navegador sem srcSet; por isso o `src` é a maior
        // variante, para não entregar imagem borrada a quem não escolhe.
        src={url(`/img/${base}-${maior}.${dados.formato}`)}
        srcSet={srcset(arquivo, dados, dados.formato)}
        sizes={sizes}
        alt={decorativa ? "" : alt}
        aria-hidden={decorativa || undefined}
        width={dados.largura}
        height={dados.altura}
        loading={prioritaria ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={prioritaria ? "high" : undefined}
        draggable={draggable}
        style={style}
        className={
          preencher
            ? `absolute inset-0 h-full w-full ${className ?? ""}`
            : className
        }
      />
    </picture>
  );
}
