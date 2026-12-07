import { Info } from "lucide-react";

/**
 * Aviso ao pé de todo post. O texto é fixo e literal: conteúdo de saúde, a
 * redação é decisão da farmácia — não reescrever aqui.
 *
 * Papel branco com a barra dourada à esquerda, como a confirmação da
 * newsletter na home: é um recado da farmácia, não uma caixa de erro.
 */
export default function AvisoSaude() {
  return (
    <aside className="mt-12 flex items-start gap-4 border-l-4 border-gold-400 bg-white px-5 py-5 shadow-sm md:px-6">
      <Info
        aria-hidden="true"
        strokeWidth={1.4}
        className="mt-px size-5 shrink-0 text-gold-600"
      />
      <p className="t-small text-navy-900/80">
        Conteúdo informativo. Não substitui a orientação do seu médico ou
        farmacêutico.
      </p>
    </aside>
  );
}
