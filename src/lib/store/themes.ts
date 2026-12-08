/**
 * Temas de loja: descobre do que a loja trata (pelos produtos e pela descrição) para
 * a imagem de fundo e os textos combinarem com ela. Também guarda as fotos de fundo
 * prontas (public/fundos), usadas enquanto a IA de imagem não está ligada.
 * Fotos livres (CC0) do Wikimedia Commons, vindas do Unsplash.
 */

export type ThemeId = 'beleza' | 'casa' | 'moda' | 'eletronicos' | 'presentes' | 'cursos' | 'doces' | 'achados';

export type Theme = {
  id: ThemeId;
  label: string;
  /** Palavras que indicam o tema (sem acento, minúsculas). */
  words: string[];
  background: { src: string; by: string; page: string };
  /** Categorias sugeridas para os produtos de uma loja deste tema. */
  subcats: string[];
};

export const THEMES: Theme[] = [
  {
    id: 'beleza',
    label: 'beleza e cuidados',
    words: ['beleza', 'maquiagem', 'batom', 'pincel', 'pinceis', 'perfume', 'hidratante', 'skincare', 'cabelo', 'unha', 'cosmetico', 'creme', 'serum', 'rimel', 'base'],
    background: { src: '/fundos/beleza.webp', by: 'Oli Dale', page: 'https://commons.wikimedia.org/wiki/File:Make-up_brushes_(Unsplash).jpg' },
    subcats: ['Maquiagem', 'Skincare', 'Cabelo', 'Perfumes', 'Unhas'],
  },
  {
    id: 'casa',
    label: 'casa e decoração',
    words: ['casa', 'decoracao', 'luminaria', 'vaso', 'planta', 'suculenta', 'cozinha', 'quadro', 'almofada', 'tapete', 'cama', 'banho', 'organizador', 'caneca', 'jardim', 'moveis'],
    background: { src: '/fundos/casa.webp', by: 'Sylwia Pietruszka', page: 'https://commons.wikimedia.org/wiki/File:Warsaw_sunrise_(Unsplash).jpg' },
    subcats: ['Cozinha', 'Decoração', 'Organização', 'Banho', 'Jardim'],
  },
  {
    id: 'moda',
    label: 'moda',
    words: ['moda', 'roupa', 'vestido', 'camiseta', 'blusa', 'calca', 'saia', 'tenis', 'sapato', 'bolsa', 'oculos', 'acessorio', 'bone', 'jaqueta', 'shein'],
    background: { src: '/fundos/moda.webp', by: 'Celia Michon', page: 'https://commons.wikimedia.org/wiki/File:White_dressers_on_hangers_(Unsplash).jpg' },
    subcats: ['Feminino', 'Masculino', 'Calçados', 'Bolsas', 'Acessórios'],
  },
  {
    id: 'eletronicos',
    label: 'eletrônicos',
    words: ['eletronico', 'fone', 'relogio', 'smartwatch', 'celular', 'carregador', 'caixa de som', 'notebook', 'gamer', 'teclado', 'mouse', 'camera', 'tablet', 'cabo', 'tecnologia'],
    background: { src: '/fundos/eletronicos.webp', by: 'Alphacolor 13', page: 'https://commons.wikimedia.org/wiki/File:Headphones_on_a_loudspeaker_(Unsplash).jpg' },
    subcats: ['Celular', 'Fones', 'Informática', 'Casa inteligente', 'Acessórios'],
  },
  {
    id: 'presentes',
    label: 'presentes e feitos à mão',
    words: ['presente', 'artesanal', 'feito a mao', 'vela', 'caderno', 'personalizado', 'lembranca', 'kit', 'croche', 'bordado', 'ceramica', 'papelaria'],
    background: { src: '/fundos/presentes.webp', by: 'Annie Spratt', page: 'https://commons.wikimedia.org/wiki/File:Brown_paper_gift_(Unsplash).jpg' },
    subcats: ['Para ela', 'Para ele', 'Infantil', 'Datas especiais', 'Feito à mão'],
  },
  {
    id: 'cursos',
    label: 'cursos e produtos digitais',
    words: ['curso', 'ebook', 'e-book', 'aula', 'mentoria', 'treinamento', 'digital', 'hotmart', 'kiwify', 'planner', 'receitas', 'metodo'],
    background: { src: '/fundos/cursos.webp', by: 'Priscilla Du Preez', page: 'https://commons.wikimedia.org/wiki/File:Candle,_antler_and_laptop_(Unsplash).jpg' },
    subcats: ['Cursos', 'E-books', 'Mentorias', 'Modelos prontos'],
  },
  {
    id: 'doces',
    label: 'doces e comida caseira',
    words: ['doce', 'doces', 'bolo', 'brigadeiro', 'brownie', 'cookie', 'cupcake', 'torta', 'pote', 'confeitaria', 'chocolate', 'trufa', 'salgado', 'salgados', 'pao', 'cafe', 'marmita', 'comida', 'geleia', 'caseiro', 'caseira', 'docinho'],
    background: { src: '/fundos/doces.webp', by: 'Sheelah Brennan', page: 'https://commons.wikimedia.org/wiki/File:Homemade_Cupcakes_(Unsplash).jpg' },
    subcats: ['Bolos', 'Docinhos', 'Tortas', 'Salgados', 'Kits e presentes'],
  },
  {
    id: 'achados',
    label: 'achados variados',
    words: ['achado', 'achadinho', 'oferta', 'promocao', 'variedade', 'utilidade'],
    background: { src: '/fundos/achados.webp', by: 'Nathan Lemon', page: 'https://commons.wikimedia.org/wiki/File:Holiday_Paper_Gift_Wrapping_(Unsplash).jpg' },
    subcats: ['Casa', 'Beleza', 'Moda', 'Eletrônicos', 'Utilidades'],
  },
];

const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

/** Temas da loja, do mais forte para o mais fraco (sempre termina em "achados").
 * A descrição da pessoa (hint) pesa mais que o nome e os produtos. */
export function detectThemes(input: { name?: string; hint?: string; products: { title: string; category?: string }[] }): ThemeId[] {
  const hint = input.hint?.trim() ? `${input.hint} ${input.hint} ${input.hint}` : '';
  const text = plain([hint, input.name, ...input.products.map((p) => `${p.title} ${p.category ?? ''}`)].filter(Boolean).join(' | '));
  const scores = THEMES.filter((t) => t.id !== 'achados')
    .map((t) => ({ id: t.id, score: t.words.reduce((s, w) => s + (text.split(w).length - 1), 0) }))
    .filter((t) => t.score > 0)
    .sort((a, b) => b.score - a.score);
  return [...scores.map((s) => s.id), 'achados'];
}

export const themeById = (id: ThemeId) => THEMES.find((t) => t.id === id)!;

/** Crédito da foto de fundo, quando é uma das fotos prontas. */
export function backgroundCredit(src?: string | null) {
  if (!src) return null;
  const t = THEMES.find((x) => x.background.src === src);
  return t ? t.background : null;
}

export const LIBRARY_BACKGROUNDS = new Set(THEMES.map((t) => t.background.src));
