/**
 * Rotas que ainda dependem do WordPress atual (proxy via rewrites em
 * next.config.ts). O site novo está substituindo o WordPress inteiro — cada
 * caminho sai desta lista assim que a página equivalente é reconstruída
 * nativamente aqui.
 *
 * Já saíram: /quem-somos, /servicos, /contato, /politica-de-privacidade,
 * /termos-de-uso (reconstruídas) e /blog (os 78 posts foram exportados para
 * `content/blog/` e as páginas são geradas no build — ver `src/lib/blog.ts`).
 * /necessidades, /produto, /produtos e /topico não migram — o middleware de
 * redirect (src/data/redirect-map-*) cuida delas.
 *
 * A lista está vazia: não há mais nada servido pelo WordPress. O maquinário
 * de proxy em next.config.ts fica no lugar porque a decisão sobre hospedagem
 * e domínio é de fora deste repositório — com a lista vazia ele simplesmente
 * não gera rewrite nenhum.
 */
export const WORDPRESS_PATHS = [] as const;
