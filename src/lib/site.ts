/**
 * Dados da farmácia. Fonte única — rodapé, JSON-LD e metadados leem daqui.
 */
export const SITE_URL = "https://farmaciaaguiadeouro.com.br";

export const BUSINESS = {
  name: "Farmácia Águia de Ouro",
  legalName: "Farmácia Águia de Ouro LTDA",
  cnpj: "58.593.096/0001-29", // corrigido: o site atual mostra ".0001-29"
  /** Data completa — o JSON-LD e o cálculo da idade leem daqui. */
  foundingDate: "1988-02-02",
  street: "Av. Marechal Tito, 677, 1º andar, conjunto 23",
  district: "São Miguel Paulista",
  city: "São Paulo",
  region: "SP",
  postalCode: "08010-090",
  /** Fixo oficial. O (11) 2956-3556 do site antigo foi descartado. */
  phone: "(11) 2297-5468",
  phoneE164: "+551122975468",
  whatsapp: "(11) 96422-4590",
  whatsappNumber: "5511964224590",
  email: "orcamentos@farmaciaaguiadeouro.com.br",
  hours: {
    weekdays: "Segunda a sexta, 8h30 às 17h30",
    saturday: "Sábado, 9h às 13h",
  },
  /**
   * Coordenadas do ponto, lidas da própria URL do perfil no Google Maps
   * (`@-23.4937913,-46.4387785` / `!3d...!4d...`). Não são estimadas.
   */
  geo: { latitude: -23.4937913, longitude: -46.4387785 },
  pharmacist: {
    name: "Midiã Castro Varjão de Melo",
    crf: "CRF-SP 44084",
  },
  licenses: {
    ae: "AE: 1.33195-4",
    afe: "AFE: 7.09751-0",
    crfCertificate: "Certidão de regularidade CRF/SP: 12460",
  },
} as const;

/**
 * Blog. Caminho interno: os 78 posts do WordPress foram exportados para
 * `content/blog/` e as páginas são geradas no build (ver `src/lib/blog.ts`).
 * Era um endereço absoluto para o WordPress enquanto a migração não existia —
 * o item "Blog" do menu e do rodapé sai daqui, e agora não deixa mais o site.
 */
export const BLOG_URL = "/blog/";

/** Feed RSS do blog, gerado no build por src/app/blog/feed.xml/route.ts. */
export const BLOG_FEED_URL = `${SITE_URL}/blog/feed.xml`;

export const STORE_URL = "https://aguiadeouro.loja.pedidopago.com.br/";

export const INSTAGRAM = {
  handle: "@farmaciaaguiadeouro",
  url: "https://www.instagram.com/farmaciaaguiadeouro/",
} as const;

export const FACEBOOK_URL =
  "https://www.facebook.com/aguiadeourofarmaciaoficial/";

export const TIKTOK_URL = "https://www.tiktok.com/@farmcia.guia.de.o";

/**
 * Perfil da farmácia no Google. Só links — nada de nota média ou contagem de
 * avaliações fixada no código: esses números mudam sozinhos e, publicados
 * pelo próprio negócio, não são verificáveis (o Google também não aceita
 * AggregateRating sobre si mesmo).
 */
export const GOOGLE_PROFILE = {
  /** Perfil público: usado no botão "ver todas" e no `hasMap` do JSON-LD. */
  url: "https://www.google.com/maps/place/Farm%C3%A1cia+%C3%81guia+de+Ouro/@-23.4937913,-46.4387785,17z/data=!4m6!3m5!1s0x94ce63df37366f6d:0xfc6d7bd6176c9053!8m2!3d-23.4937913!4d-46.4387785!16s%2Fg%2F1tdd1twx",
  /**
   * TODO(pendente): link direto do formulário "escrever avaliação".
   *
   * Ele tem a forma
   * `https://search.google.com/local/writereview?placeid=ChIJ...`, e o
   * `placeid` não dá para deduzir a partir da URL do perfil acima — ela traz
   * o CID (`0x94ce63df37366f6d:0xfc6d7bd6176c9053`), que é outro
   * identificador. Para pegar o valor certo: abrir o perfil no Google
   * Business Profile > "Peça avaliações" (o link copiado já vem pronto),
   * ou usar o Place ID Finder do Google Maps Platform.
   *
   * Enquanto estiver `null`, quem clica em "Avalie a farmácia no Google"
   * cai no próprio perfil — ver `LINK_AVALIAR` logo abaixo. Preenchendo
   * aqui, o botão passa a abrir o formulário direto, sem mais nenhuma
   * alteração no código.
   */
  reviewUrl: null as string | null,
} as const;

/**
 * Para onde vai quem quer avaliar a farmácia.
 *
 * Sem o link direto do formulário, o destino é o perfil: é lá que fica o
 * botão "Escrever avaliação" do próprio Google. Um clique a mais, mas é um
 * caminho que existe e funciona — melhor do que esconder o convite.
 */
export const LINK_AVALIAR: string =
  GOOGLE_PROFILE.reviewUrl ?? GOOGLE_PROFILE.url;

/**
 * Região atendida, para o `areaServed` do JSON-LD. O site diz "Entregamos em
 * São Paulo" (passo a passo da home) e "entrega em São Paulo" (Serviços):
 * é a cidade inteira, não um recorte de bairros.
 */
export const AREA_ATENDIDA = {
  name: "São Paulo",
  sameAs: "https://pt.wikipedia.org/wiki/S%C3%A3o_Paulo",
} as const;

/**
 * Responsáveis técnicas. Mesma lista para a página Quem Somos e para as
 * entidades `Person` do JSON-LD — o `slug` vira a âncora do `@id`.
 */
export const FARMACEUTICAS = [
  {
    slug: "midia-varjao",
    /** Como aparece na página (nome curto). */
    displayName: "Dra. Midiã Varjão",
    /** Nome completo, para o schema.org. */
    fullName: "Midiã Castro Varjão de Melo",
    honorificPrefix: "Dra.",
    jobTitle: "Farmacêutica Responsável Técnica",
    crfNumber: "44084",
    crf: "CRF-SP 44084",
    formacao: [
      "2007 · Graduação em Farmácia",
      "2010 · Pós-graduação em Manipulação Magistral Alopática",
      "2017 · Pós-graduação em Farmácia Clínica",
    ],
  },
  {
    slug: "juliana-araujo",
    displayName: "Dra. Juliana Araujo",
    fullName: "Juliana Araujo",
    honorificPrefix: "Dra.",
    jobTitle: "Farmacêutica",
    crfNumber: "48533",
    crf: "CRF-SP 48533",
    formacao: [
      "2009 · Graduação em Farmácia",
      "2014 · Pós-graduação em Farmacologia Clínica e Farmacoterapia",
      "2026 · Pós-graduação em Medicina Funcional Integrativa",
    ],
  },
] as const;

/** Conselho que emite o registro das farmacêuticas (`recognizedBy`). */
export const CRF_SP = {
  name: "Conselho Regional de Farmácia do Estado de São Paulo",
  url: "https://www.crfsp.org.br/",
} as const;

function whatsappUrl(text: string): string {
  return `https://wa.me/${BUSINESS.whatsappNumber}?text=${encodeURIComponent(text)}`;
}

/**
 * Um texto pré-preenchido diferente por origem. É o único jeito de a farmácia
 * saber, dentro da própria conversa, de onde a pessoa clicou.
 */
export const WHATSAPP_LINKS = {
  nav: whatsappUrl("Olá! Vim pelo site e gostaria de enviar uma receita."),
  hero: whatsappUrl(
    "Olá! Vim pela página inicial do site e quero um orçamento para minha receita.",
  ),
  autoridade: whatsappUrl(
    "Olá! Li sobre o processo da farmácia no site e quero enviar minha receita.",
  ),
  passos: whatsappUrl(
    "Olá! Segui o passo a passo do site e estou enviando minha receita.",
  ),
  flutuante: whatsappUrl(
    "Olá! Cliquei no botão do WhatsApp no site e gostaria de falar com a farmácia.",
  ),
  rodape: whatsappUrl(
    "Olá! Vi o número de WhatsApp no rodapé do site e quero falar com a farmácia.",
  ),
  servicos: whatsappUrl(
    "Olá! Vi os serviços no site e quero enviar minha receita.",
  ),
  quemSomos: whatsappUrl(
    "Olá! Conheci a história da farmácia no site e quero enviar minha receita.",
  ),
  contato: whatsappUrl(
    "Olá! Vim pela página de contato do site e quero enviar minha receita.",
  ),
  blog: whatsappUrl(
    "Olá! Li um artigo no blog do site e gostaria de falar com uma farmacêutica.",
  ),
} as const;

export function storeUrl(
  content: "hero" | "nav" | "sem-receita" | "rodape",
): string {
  return `${STORE_URL}?utm_source=lp&utm_medium=site&utm_campaign=home&utm_content=${content}`;
}
