/**
 * Dados estruturados (schema.org) do site.
 *
 * Tudo sai de `src/lib/site.ts` — nenhum endereço, telefone ou CRF é
 * reescrito aqui. Cada página publica UM bloco só, um `@graph` com a farmácia
 * mais o que aquela página acrescenta (trilha de navegação, farmacêuticas).
 *
 * O que NÃO entra, de propósito: `AggregateRating` e `Review`. O Google não
 * aceita avaliações que o próprio negócio publica sobre si mesmo, e uma nota
 * fixada no código envelhece sem ninguém perceber. As avaliações aparecem no
 * site como links para o perfil do Google (ver `Testimonials`).
 */
import {
  AREA_ATENDIDA,
  BUSINESS,
  CRF_SP,
  FACEBOOK_URL,
  FARMACEUTICAS,
  GOOGLE_PROFILE,
  INSTAGRAM,
  SITE_URL,
  TIKTOK_URL,
} from "./site";

/** Nó JSON-LD: objeto solto, montado e serializado com JSON.stringify. */
export type NoJsonLd = Record<string, unknown>;

/** Âncora da farmácia. Outras entidades apontam para cá em vez de repeti-la. */
export const ID_FARMACIA = `${SITE_URL}/#farmacia`;

/** `@id` da farmacêutica, ancorado na página onde ela é apresentada. */
export function idFarmaceutica(slug: string): string {
  return `${SITE_URL}/quem-somos/#${slug}`;
}

/**
 * Pharmacy, não LocalBusiness genérico: o tipo específico é o que sustenta a
 * elegibilidade em resultados de saúde e em respostas geradas por IA.
 */
export function noFarmacia(): NoJsonLd {
  return {
    "@type": "Pharmacy",
    "@id": ID_FARMACIA,
    name: BUSINESS.name,
    legalName: BUSINESS.legalName,
    url: `${SITE_URL}/`,
    image: `${SITE_URL}/opengraph-image.jpg`,
    telephone: BUSINESS.phoneE164,
    email: BUSINESS.email,
    foundingDate: BUSINESS.foundingDate,
    sameAs: [INSTAGRAM.url, FACEBOOK_URL, TIKTOK_URL],
    address: {
      "@type": "PostalAddress",
      streetAddress: BUSINESS.street,
      addressLocality: BUSINESS.city,
      addressRegion: BUSINESS.region,
      postalCode: BUSINESS.postalCode,
      addressCountry: "BR",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: BUSINESS.geo.latitude,
      longitude: BUSINESS.geo.longitude,
    },
    hasMap: GOOGLE_PROFILE.url,
    areaServed: {
      "@type": "City",
      name: AREA_ATENDIDA.name,
      sameAs: AREA_ATENDIDA.sameAs,
    },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        opens: "08:30",
        closes: "17:30",
      },
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: "Saturday",
        opens: "09:00",
        closes: "13:00",
      },
    ],
    // Referência por `@id`: as fichas completas das farmacêuticas ficam na
    // Quem Somos, onde elas são de fato apresentadas.
    employee: FARMACEUTICAS.map((f) => ({ "@id": idFarmaceutica(f.slug) })),
  };
}

/** Uma `Person` por farmacêutica, com o registro no CRF-SP como credencial. */
export function nosFarmaceuticas(): NoJsonLd[] {
  return FARMACEUTICAS.map((f) => ({
    "@type": "Person",
    "@id": idFarmaceutica(f.slug),
    name: f.fullName,
    honorificPrefix: f.honorificPrefix,
    jobTitle: f.jobTitle,
    worksFor: { "@id": ID_FARMACIA },
    hasCredential: {
      "@type": "EducationalOccupationalCredential",
      credentialCategory: "Registro profissional",
      name: f.crf,
      recognizedBy: {
        "@type": "Organization",
        name: CRF_SP.name,
        url: CRF_SP.url,
      },
    },
    identifier: {
      "@type": "PropertyValue",
      propertyID: "CRF-SP",
      value: f.crfNumber,
    },
  }));
}

export type PaginaTrilha = {
  nome: string;
  /** Caminho a partir da raiz, com barra no fim — igual ao canonical. */
  caminho: string;
};

/**
 * Trilha de navegação. Recebe só as páginas depois do Início, que entra
 * sempre na primeira posição.
 *
 *     gerarBreadcrumb([{ nome: "Quem somos", caminho: "/quem-somos/" }])
 */
export function gerarBreadcrumb(paginas: readonly PaginaTrilha[]): NoJsonLd {
  const trilha: PaginaTrilha[] = [
    { nome: "Início", caminho: "/" },
    ...paginas,
  ];

  return {
    "@type": "BreadcrumbList",
    itemListElement: trilha.map((pagina, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: pagina.nome,
      item: `${SITE_URL}${pagina.caminho}`,
    })),
  };
}

/**
 * O bloco da página: a farmácia primeiro, depois o que a página acrescenta.
 * Um `@graph` só, nunca a farmácia duplicada.
 */
export function grafoDaPagina(extras: readonly NoJsonLd[] = []): NoJsonLd {
  return {
    "@context": "https://schema.org",
    "@graph": [noFarmacia(), ...extras],
  };
}
