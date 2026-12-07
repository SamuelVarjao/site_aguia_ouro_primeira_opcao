import Chalk from "@/components/Chalk";
import CtaLink from "@/components/CtaLink";
import Drawing from "@/components/Drawing";
import Reveal from "@/components/Reveal";
import { BUSINESS, WHATSAPP_LINKS } from "@/lib/site";

/**
 * Fechamento do post, no mesmo arranjo do `CtaBand` das páginas internas: a
 * lousa marinho aparece atrás e o cartão da frente é dourado pastel, por isso
 * o botão é marinho — dourado sobre dourado sumiria.
 *
 * Mesma farmacêutica responsável e mesmo WhatsApp do resto do site: nada aqui
 * é número ou nome novo.
 */
export default function FaleComFarmaceutica() {
  return (
    <section className="relative mt-16 md:mt-20">
      <div
        aria-hidden="true"
        data-parallax="0.06"
        className="board absolute -top-5 -left-3 h-full w-[68%] rotate-[-1.5deg] md:-top-7 md:-left-7"
      />

      <Reveal
        variant="scale"
        className="relative grid items-center gap-7 overflow-hidden bg-pastel-gold px-6 py-10 shadow-lg sm:px-10 md:grid-cols-[auto_1fr] md:gap-10 md:px-12 md:py-12"
      >
        <Chalk
          shape="hatch"
          className="absolute -right-20 -bottom-16 w-72 text-gold-400/50"
        />

        {/* O desenho vai dentro de um <div> porque o `Drawing` sai como
            <picture class="contents">: sem o invólucro, o <source> do AVIF
            também vira item da grade e empurra o texto para a linha de baixo. */}
        <div className="relative w-32 md:w-48">
          <Drawing
            name="estetoscopio"
            decorativo
            sizes="(min-width: 768px) 190px, 130px"
            className="w-full -rotate-6"
          />
        </div>

        <div className="relative">
          <p className="eyebrow">Dúvida sobre a sua fórmula?</p>
          <h2 className="t-h2 mt-3 max-w-[20ch] text-navy-900">
            Fale com uma farmacêutica
          </h2>
          <p className="t-body measure mt-4 text-navy-900/80">
            Quem responde é a equipe do laboratório, com a farmacêutica
            responsável {BUSINESS.pharmacist.name} ({BUSINESS.pharmacist.crf}).
          </p>
          <Chalk
            shape="squiggle"
            draw
            className="mt-6 w-24 text-gold-600"
          />
          <CtaLink
            href={WHATSAPP_LINKS.blog}
            event="contato_whatsapp"
            origem="blog-post"
            className="btn btn-navy mt-7"
          >
            Falar no WhatsApp
          </CtaLink>
        </div>
      </Reveal>
    </section>
  );
}
