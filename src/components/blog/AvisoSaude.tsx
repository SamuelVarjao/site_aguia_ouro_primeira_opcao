/**
 * Aviso ao pé de todo post. O texto é fixo e literal: conteúdo de saúde, a
 * redação é decisão da farmácia — não reescrever aqui.
 */
export default function AvisoSaude() {
  return (
    <aside className="mt-12 rounded-card border border-border-subtle bg-pastel-gray/60 px-5 py-4">
      <p className="t-small text-navy-900/80">
        Conteúdo informativo. Não substitui a orientação do seu médico ou
        farmacêutico.
      </p>
    </aside>
  );
}
