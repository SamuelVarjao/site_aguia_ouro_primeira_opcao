import Chalk from "@/components/Chalk";
import CtaLink from "@/components/CtaLink";
import { BUSINESS, WHATSAPP_LINKS } from "@/lib/site";

/**
 * Bloco de contato ao fim do post. Mesma farmacêutica responsável e mesmo
 * WhatsApp do resto do site — nada aqui é número ou nome novo.
 */
export default function FaleComFarmaceutica() {
  return (
    <section className="relative mt-12 overflow-hidden rounded-card bg-pastel-navy px-6 py-10 md:px-10">
      <Chalk
        shape="hatch"
        className="absolute -right-16 -bottom-12 w-56 text-navy-900/10"
      />
      <div className="relative">
        <p className="eyebrow">Dúvida sobre a sua fórmula?</p>
        <h2 className="t-h3 mt-3 text-navy-900">
          Fale com uma farmacêutica
        </h2>
        <p className="t-small measure mt-3 text-navy-900/80">
          Quem responde é a equipe do laboratório, com a farmacêutica
          responsável {BUSINESS.pharmacist.name} ({BUSINESS.pharmacist.crf}).
        </p>
        <CtaLink
          href={WHATSAPP_LINKS.blog}
          event="contato_whatsapp"
          origem="blog-post"
          className="btn btn-navy mt-6"
        >
          Falar no WhatsApp
        </CtaLink>
      </div>
    </section>
  );
}
