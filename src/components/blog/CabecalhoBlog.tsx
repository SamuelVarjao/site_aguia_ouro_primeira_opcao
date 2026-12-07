import type { ReactNode } from "react";
import Trilha, { type ItemTrilha } from "./Trilha";
import Chalk from "@/components/Chalk";
import Drawing, { type DrawingName } from "@/components/Drawing";
import Reveal from "@/components/Reveal";

type Props = {
  trilha: readonly ItemTrilha[];
  eyebrow: string;
  titulo: ReactNode;
  lead?: ReactNode;
  /** Desenho em giz ao lado (listagem e categorias). */
  drawing?: DrawingName;
  drawingAlt?: string;
  /** Linha de dados do post (data, atualização, tempo de leitura). */
  meta?: ReactNode;
  /** Cor do quadrado pastel atrás do desenho, como no `PageHero`. */
  tone?: "navy" | "gold" | "gray";
};

const TONE = {
  navy: "bg-pastel-navy",
  gold: "bg-pastel-gold",
  gray: "bg-pastel-gray",
} as const;

/**
 * Abertura das páginas do blog. É o `PageHero` do site com a trilha de
 * navegação por cima — o blog tem três níveis (Blog › Categoria › Post) e
 * sem a trilha a pessoa perde a referência de onde está.
 */
export default function CabecalhoBlog({
  trilha,
  eyebrow,
  titulo,
  lead,
  drawing,
  drawingAlt,
  meta,
  tone = "gold",
}: Props) {
  return (
    <section className="relative isolate overflow-hidden pt-[calc(var(--nav-height)+1.75rem)] pb-10 md:pt-[calc(var(--nav-height)+2.75rem)] md:pb-14">
      <Chalk
        shape="blob-tall"
        parallax={0.16}
        className="absolute -bottom-6 -left-20 -z-10 w-28 rotate-[24deg] text-navy-900 md:top-32 md:bottom-auto md:-left-24 md:w-52"
      />
      {/* Hachura à direita, como no hero da home: fecha a composição quando
          há desenho e sobra espaço na borda. */}
      <Chalk
        shape="hatch"
        parallax={-0.1}
        className="absolute -right-16 top-[30%] -z-10 hidden w-64 text-gold-400/60 lg:block"
      />

      <div className="container-page">
        <Trilha itens={trilha} />

        <div
          className={`mt-6 grid items-center gap-10 ${drawing ? "md:grid-cols-[1.3fr_1fr] md:gap-16" : ""}`}
        >
          <Reveal>
            <p className="eyebrow">{eyebrow}</p>
            <h1 className="t-h1 measure mt-4 text-navy-900">{titulo}</h1>
            {lead ? (
              <p className="t-lead measure mt-5 text-navy-900/80">{lead}</p>
            ) : null}
            {meta ? (
              <div className="t-small mt-6 text-navy-900/60">{meta}</div>
            ) : (
              <Chalk shape="squiggle" draw className="mt-7 w-28 text-gold-400" />
            )}
          </Reveal>

          {drawing ? (
            <Reveal
              variant="scale"
              delay={120}
              className="relative mx-auto aspect-square w-full max-w-[220px] sm:max-w-[320px]"
            >
              <div
                aria-hidden="true"
                className={`absolute inset-[8%] rotate-[-4deg] ${TONE[tone]}`}
              />
              <Chalk
                shape="stars"
                className="absolute top-0 right-2 w-12 text-gold-400 sm:w-16"
              />
              {/* Ou o desenho descreve algo e leva `alt`, ou é enfeite e
                  sai da árvore de acessibilidade — o tipo do Drawing cobra
                  essa escolha, não existe meio caminho. */}
              {drawingAlt ? (
                <Drawing
                  name={drawing}
                  alt={drawingAlt}
                  priority
                  sizes="(min-width: 768px) 300px, 70vw"
                  className="float-slow relative mx-auto h-full w-auto object-contain p-[6%]"
                />
              ) : (
                <Drawing
                  name={drawing}
                  decorativo
                  priority
                  sizes="(min-width: 768px) 300px, 70vw"
                  className="float-slow relative mx-auto h-full w-auto object-contain p-[6%]"
                />
              )}
            </Reveal>
          ) : null}
        </div>
      </div>
    </section>
  );
}
