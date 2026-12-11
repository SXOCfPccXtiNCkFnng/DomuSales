import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Check, Clock, MessageCircle, Plus, Sparkles, Store, TrendingUp, UserRound } from 'lucide-react';
import Nav from '@/components/landing/Nav';
import { ChannelBadge, Logo, ProductThumb, ProgramLogo } from '@/components/brand';
import { FEATURED_PROGRAMS } from '@/lib/channels';
import { AddressVisual, ChannelList, ChatMock, ClicksVisual, DashboardMock, PasteLinkVisual, ProgramMarquee, ThemeVisual, TipStack } from '@/components/landing/mocks';
import { brl, DEMO_PRODUCTS, TRENDING } from '@/lib/demo';
import { PLANS } from '@/lib/plans';
import { GUARANTEE_DAYS } from '@/lib/billing/rules';

const STEPS = [
  {
    n: '01',
    title: 'Escolha os produtos',
    body: 'Pegue os produtos em alta das grandes lojas ou cadastre os seus, com foto e preço. Pode misturar os dois.',
    visual: PasteLinkVisual,
  },
  {
    n: '02',
    title: 'Monte a sua loja',
    body: 'Nome, cor e frase da loja. A vitrine se ajusta ao celular, que é de onde vem quase todo clique.',
    visual: ThemeVisual,
  },
  {
    n: '03',
    title: 'Coloque no ar',
    body: 'Sua loja ganha um endereço próprio para a bio, o status e os vídeos. A gente hospeda.',
    visual: AddressVisual,
  },
  {
    n: '04',
    title: 'Venda e melhore',
    body: 'Veja os cliques de cada produto, as vendas de cada loja e as dicas da IA sobre o que trocar.',
    visual: ClicksVisual,
  },
];

const photo = (id: string) => DEMO_PRODUCTS.find((p) => p.id === id)!;

/** Título de seção: sans pesada com a parte final em serifa itálica. */
/** Vírgula colada na palavra: a fonte de títulos deixa um vão antes dela com o espaçamento apertado. */
function Comma() {
  return <span className="-ml-[.09em]">,</span>;
}

function Title({ children, accent, light = false, className = '' }: { children: React.ReactNode; accent?: string; light?: boolean; className?: string }) {
  const text =
    typeof children === 'string' && children.trimEnd().endsWith(',') ? (
      <>
        {children.trimEnd().slice(0, -1)}
        <Comma />
      </>
    ) : (
      children
    );
  return (
    <h2 className={`text-balance font-display text-4xl font-extrabold leading-[1.02] tracking-[-0.035em] sm:text-[3.4rem] ${light ? 'text-white' : 'text-domu-navy'} ${className}`}>
      {text}
      {accent && (
        <>
          {' '}
          <span className={`font-serif text-[1.08em] font-normal italic tracking-[-0.01em] ${light ? 'text-sky-300' : 'text-domu-blue'}`}>{accent}</span>
        </>
      )}
    </h2>
  );
}

function Eyebrow({ children, light = false }: { children: React.ReactNode; light?: boolean }) {
  return <p className={`inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[.18em] ${light ? 'text-sky-300' : 'text-domu-blue'}`}>{children}</p>;
}

const FAQ = [
  {
    q: 'Preciso ter estoque?',
    a: 'Não. Nos produtos das lojas parceiras (Shopee, Mercado Livre, Amazon e as outras), a compra acontece na própria loja, que cuida do pagamento e da entrega, e você ganha uma comissão por venda. Se você tem produtos seus, pode vender também.',
  },
  {
    q: 'Quais lojas parceiras posso usar?',
    a: 'Shopee, Mercado Livre, Amazon, Magalu, Shein, TikTok Shop e Hotmart, entre outras. Você entra no programa de parceiros de cada loja (é grátis) e cola o link do produto; link de qualquer outra loja também entra.',
  },
  {
    q: 'Quanto eu ganho por venda?',
    a: 'Nos produtos das lojas parceiras, a comissão é definida por cada loja e pela categoria do produto, e você vê o valor estimado no painel antes de colocar na vitrine. Nos seus produtos, o valor da venda é todo seu.',
  },
  {
    q: 'Como vendo os meus próprios produtos?',
    a: 'Cadastre o produto com foto, preço e descrição. Na loja ele aparece como pronta entrega, com o botão Pedir no WhatsApp: o pedido chega no seu WhatsApp e você combina o pagamento e a entrega com o cliente.',
  },
  {
    q: 'Como a atendente de IA funciona?',
    a: 'Você conecta o seu WhatsApp e ela responde quem chama: tira dúvidas sobre os produtos da sua loja, manda o link certo e anota os pedidos dos seus produtos. Ela só fala com quem escreveu para você.',
  },
  {
    q: 'O que são as Dicas da IA?',
    a: 'Toda semana a IA lê os seus cliques e vendas e diz o que fazer: o produto que tem muito clique e pouca venda, o melhor dia para postar e as categorias que estão subindo.',
  },
  {
    q: 'Posso lançar as vendas que faço pessoalmente?',
    a: 'Pode, em todos os planos. Você lança a venda em segundos e ela entra nos mesmos números das vendas online.',
  },
  {
    q: 'Tem fidelidade?',
    a: `Não. Você cancela quando quiser pelo painel. E nos primeiros ${GUARANTEE_DAYS} dias depois do primeiro pagamento, se não gostar, cancela e devolvemos o valor.`,
  },
  {
    q: 'Tem desconto no anual?',
    a: 'Tem: no anual você paga 10 meses e usa 12. Dá para pagar por Pix ou cartão.',
  },
  {
    q: 'Quem paga as mensagens dos disparos no WhatsApp?',
    a: 'A Meta cobra cada mensagem de oferta direto no cartão da sua conta do WhatsApp Business, como em qualquer ferramenta oficial. Responder quem chamou você não é cobrado à parte.',
  },
];

export default function Home() {
  return (
    <div className="landing">
      <Nav />
      <main id="conteudo">
        {/* HERO: texto à esquerda sobre a imagem do notebook com a loja (public/hero-loja.webp), que esmaece no fundo */}
        <section className="relative isolate overflow-hidden bg-[#000820] text-white">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute -left-[10%] bottom-[-30%] h-[600px] w-[700px] rounded-full bg-[radial-gradient(closest-side,rgba(5,96,240,.18),transparent)]" />
            <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />
          </div>

          <div className="wrap relative flex flex-col justify-center pb-16 pt-32 sm:pt-36 lg:min-h-[100svh] lg:pb-16">
            <div className="relative z-10 max-w-[620px] animate-enter">
              <p className="inline-flex items-center gap-2 rounded-md bg-white/[.06] py-1 pl-1 pr-4 text-[13px] text-white/85 ring-1 ring-white/15 backdrop-blur">
                <span className="rounded-md bg-domu-blue px-2.5 py-0.5 text-[11px] font-semibold text-white">Novo</span>
                Atendente de IA no seu WhatsApp
              </p>
              <h1 className="mt-8 font-display text-[2.9rem] font-extrabold leading-[1.02] tracking-[-0.035em] sm:text-[4rem] xl:text-[4.6rem]">
                Sua loja online
                <Comma />
                <br className="hidden sm:block" /> sem precisar ter <span className="font-serif text-[1.1em] font-normal italic tracking-[-0.01em] text-sky-300">produto.</span>
              </h1>
              <p className="mt-8 max-w-xl text-lg leading-relaxed text-white/70 sm:text-xl">
                Venda os produtos da Shopee, do Mercado Livre e da Amazon: elas guardam, cobram e entregam. Tem produtos seus? Eles entram na mesma loja.
              </p>
              <div className="mt-10 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/cadastro"
                  className="theme-keep group btn h-14 gap-3 bg-white pl-7 pr-2 text-base text-black hover:-translate-y-px hover:shadow-[0_20px_40px_-12px_rgba(5,96,240,.6)]"
                >
                  Criar minha loja
                  <span className="flex h-10 w-10 items-center justify-center rounded-md bg-domu-blue text-white transition-transform duration-300 group-hover:translate-x-0.5">
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </span>
                </Link>
                <Link href="/achadinhos-da-ana" className="group btn h-14 gap-3 pl-3 pr-7 text-base text-white ring-1 ring-white/25 hover:-translate-y-px hover:bg-white/10">
                  <span className="flex h-9 w-9 items-center justify-center rounded-md bg-white/10 ring-1 ring-white/20">
                    <Store className="h-4 w-4" aria-hidden />
                  </span>
                  Ver loja de exemplo
                </Link>
              </div>

              <div className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-4">
                <div className="flex gap-2">
                  {FEATURED_PROGRAMS.slice(0, 5).map((p) => (
                    <ProgramLogo key={p.id} program={p} size={40} bare className="rounded-xl" />
                  ))}
                </div>
                <span aria-hidden className="hidden h-10 w-px bg-white/15 sm:block" />
                <p className="text-sm leading-snug text-white/65">
                  Produtos das maiores lojas do Brasil
                  <br />A partir de <span className="font-semibold text-white">{brl(PLANS[0].price)} por mês</span>, sem fidelidade
                </p>
              </div>
            </div>

            <div className="relative -mx-5 mt-10 aspect-[3/2] sm:-mx-8 sm:aspect-[2/1] lg:absolute lg:right-[calc(50%-50vw)] lg:top-1/2 lg:mx-0 lg:mt-0 lg:w-[min(84vw,1800px)] lg:-translate-y-1/2 [-webkit-mask-composite:source-in] [mask-composite:intersect] [mask-image:linear-gradient(90deg,transparent,#000_16%),linear-gradient(180deg,transparent,#000_8%,#000_90%,transparent)]">
              <Image
                src="/hero-loja.webp"
                alt="Notebook com uma loja online aberta na tela"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 84vw"
                className="object-cover object-[92%_50%] sm:object-right"
              />
            </div>
          </div>
        </section>

        {/* DOIS JEITOS DE VENDER */}
        <section id="como-vender" className="scroll-mt-24 py-24 sm:py-32">
          <div className="wrap">
            <div className="mx-auto max-w-3xl text-center">
              <Eyebrow>Dois jeitos de vender</Eyebrow>
              <Title accent="na mesma loja." className="mt-5">
                Sem ter produto ou com os seus,
              </Title>
              <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-slate-600">
                Misture os produtos das maiores lojas do Brasil com os produtos que você tem em mãos. O cliente vê tudo numa vitrine só.
              </p>
            </div>

            <div className="mt-16 grid gap-5 lg:grid-cols-2">
              {/* Sem estoque */}
              <article className="group relative flex flex-col overflow-hidden rounded-xl bg-white p-8 shadow-card sm:p-10">
                <p className="font-serif text-2xl italic text-domu-blue">Sem ter produto</p>
                <h3 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-domu-navy">Venda o que as grandes lojas entregam.</h3>
                <p className="mt-3 max-w-md text-[15px] leading-relaxed text-slate-600">
                  Escolha produtos da Shopee, do Mercado Livre, da Amazon e de outras lojas. Elas cuidam do pagamento e da entrega, e você ganha uma comissão por venda.
                </p>
                <div className="mt-8 flex flex-wrap gap-2">
                  {FEATURED_PROGRAMS.map((p) => (
                    <span key={p.id} className="inline-flex items-center gap-2 rounded-md bg-domu-paper py-1 pl-1 pr-3 text-[13px] font-semibold text-domu-navy">
                      <ProgramLogo program={p} size={26} bare className="rounded-lg" />
                      {p.label}
                    </span>
                  ))}
                </div>
                <div className="mt-auto grid grid-cols-3 gap-3 pt-10">
                  {['p9', 'p1', 'p5'].map((id) => (
                    <ProductThumb key={id} product={photo(id)} className="aspect-[4/5] rounded-lg" sizes="180px" />
                  ))}
                </div>
              </article>

              {/* Com estoque */}
              <article className="group relative flex flex-col overflow-hidden rounded-xl bg-domu-navy p-8 text-white shadow-lift sm:p-10">
                <p className="relative font-serif text-2xl italic text-sky-300">Com os seus produtos</p>
                <h3 className="relative mt-2 font-display text-3xl font-extrabold tracking-tight">Venda também o que você tem em mãos.</h3>
                <p className="relative mt-3 max-w-md text-[15px] leading-relaxed text-slate-300">
                  Cadastre seus produtos com foto e preço. O cliente pede pelo WhatsApp, a atendente de IA tira as dúvidas e você combina a entrega.
                </p>
                <div className="relative mt-auto grid grid-cols-[1fr_1.2fr] items-end gap-4 pt-10">
                  <ProductThumb product={photo('p12')} className="aspect-[4/5] rounded-lg" sizes="220px" />
                  <div className="rounded-lg bg-white p-4 text-domu-navy shadow-lift">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Pronta entrega
                    </span>
                    <p className="mt-2 text-[15px] font-semibold leading-snug">{photo('p12').title}</p>
                    <p className="mt-1 font-display text-xl font-bold">{brl(photo('p12').price)}</p>
                    <span className="mt-3 flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#25D366] text-[13px] font-semibold text-white">
                      <MessageCircle className="h-4 w-4" aria-hidden /> Pedir no WhatsApp
                    </span>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* PROGRAMAS: faixa de logos */}
        <section id="programas" className="scroll-mt-24 bg-white py-24 sm:py-32">
          <div className="wrap text-center">
            <Eyebrow>Lojas parceiras</Eyebrow>
            <Title accent="sem estoque." className="mx-auto mt-5 max-w-3xl">
              Os produtos das maiores lojas do Brasil,
            </Title>
            <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-slate-600">
              Escolha o produto e ele entra na sua vitrine. A loja parceira cuida do pagamento e da entrega, e você ganha uma comissão por cada venda.
            </p>
          </div>
          <div className="mt-16">
            <ProgramMarquee />
          </div>
          <div className="wrap mt-12 text-center">
            <p className="text-sm text-slate-500">Vende por outra loja? Cole o link do produto do mesmo jeito: a Domu Sales aceita qualquer loja.</p>
          </div>
        </section>

        {/* COMO FUNCIONA */}
        <section id="como-funciona" className="scroll-mt-24 py-24 sm:py-32">
          <div className="wrap">
            <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-end">
              <div>
                <Eyebrow>Como funciona</Eyebrow>
                <Title accent="em quatro passos." className="mt-5">
                  Da escolha do produto à venda
                </Title>
              </div>
              <p className="text-lg leading-relaxed text-slate-600 lg:pb-2">
                Sem site para montar e sem código. Você escolhe o que vender, a gente cuida da vitrine, do endereço e do atendimento.
              </p>
            </div>
            <ol className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((s) => (
                <li key={s.n} className="group flex min-w-0 flex-col rounded-xl bg-white p-6 shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift">
                  <span className="font-serif text-5xl italic leading-none text-domu-blue/80">{s.n}</span>
                  <h3 className="mt-5 font-display text-xl font-bold text-domu-navy">{s.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{s.body}</p>
                  <div className="mt-auto pt-7">
                    <div className="rounded-lg bg-domu-paper p-4">
                      <s.visual />
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* EM ALTA */}
        <section className="bg-white py-24 sm:py-32">
          <div className="wrap">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div className="max-w-4xl">
                <Eyebrow>Produtos em alta</Eyebrow>
                <Title accent="prontos para a sua vitrine." className="mt-5">
                  Os produtos que mais vendem,
                </Title>
              </div>
              <Link href="/cadastro" className="group inline-flex shrink-0 items-center gap-2 text-[15px] font-semibold text-domu-navy">
                <span className="link-draw">Ver todos os produtos</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden />
              </Link>
            </div>

            <div className="mt-14 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
              {TRENDING.slice(0, 4).map((p) => (
                <article key={p.id} className="group relative min-w-0">
                  <div className="relative">
                    <ProductThumb product={p} className="aspect-[4/5] rounded-xl" sizes="(max-width: 1024px) 50vw, 25vw" />
                    <div className="absolute left-3 top-3">
                      <ChannelBadge channel={p.channel} />
                    </div>
                    <span className="theme-keep absolute right-3 top-3 hidden items-center gap-1 rounded-md bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-domu-navy backdrop-blur sm:inline-flex">
                      <TrendingUp className="h-3 w-3 text-emerald-600" aria-hidden /> {p.sales7d} vendas
                    </span>
                    <Link
                      href="/cadastro"
                      className="theme-keep btn absolute inset-x-3 bottom-3 translate-y-2 bg-white/95 text-domu-navy opacity-0 shadow-lift backdrop-blur transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100"
                    >
                      <Plus className="h-4 w-4" aria-hidden /> Pôr na minha loja
                    </Link>
                  </div>
                  <div className="px-1 pt-4">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="line-clamp-2 font-medium leading-snug text-slate-800">{p.title}</h3>
                    </div>
                    <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                      <p className="font-display text-lg font-bold text-domu-navy sm:text-xl">{brl(p.price)}</p>
                      {p.oldPrice && <p className="hidden text-sm text-slate-400 line-through sm:block">{brl(p.oldPrice)}</p>}
                      <span className="ml-auto text-[13px] font-semibold text-emerald-700">{p.commissionPct}% de comissão</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ATENDENTE */}
        <section id="recursos" className="relative scroll-mt-24 overflow-hidden bg-domu-navy py-24 text-white sm:py-32">
          <div
            aria-hidden
            className="pointer-events-none absolute right-[-10%] top-1/2 h-[900px] w-[900px] -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(5,96,240,.45),transparent)]"
          />
          <div className="wrap relative grid items-center gap-16 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <Eyebrow light>Atendente de IA</Eyebrow>
              <Title light accent="enquanto você grava o próximo vídeo." className="mt-5">
                Uma atendente no seu WhatsApp
              </Title>
              <p className="mt-7 max-w-xl text-lg leading-relaxed text-slate-300">
                Quem viu seu post e chamou no WhatsApp recebe resposta na hora: a IA conhece os produtos da sua loja, tira as dúvidas, manda o link certo e anota os pedidos dos
                seus produtos.
              </p>
              <ul className="mt-10 grid max-w-xl gap-px overflow-hidden rounded-xl bg-white/10 sm:grid-cols-3">
                {[
                  { icon: Clock, t: 'Responde de dia, de noite e no fim de semana' },
                  { icon: MessageCircle, t: 'Fala só dos produtos da sua loja' },
                  { icon: UserRound, t: 'Passa a conversa para você quando precisar' },
                ].map(({ icon: Icon, t }) => (
                  <li key={t} className="bg-domu-navy/90 p-5 text-sm leading-snug text-slate-200">
                    <Icon className="mb-4 h-5 w-5 text-sky-300" aria-hidden />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative flex justify-center">
              <ChatMock />
              <div className="absolute left-1/2 top-24 hidden -translate-x-[calc(100%+130px)] rounded-lg bg-white/95 px-4 py-3 text-domu-navy shadow-lift backdrop-blur sm:block">
                <p className="text-[11px] text-slate-500">Tempo de resposta</p>
                <p className="font-display text-2xl font-extrabold">3 s</p>
              </div>
              <div className="absolute bottom-28 left-1/2 hidden translate-x-[130px] rounded-lg bg-white/95 px-4 py-3 text-domu-navy shadow-lift backdrop-blur sm:block">
                <p className="text-[11px] text-slate-500">Links enviados hoje</p>
                <p className="font-display text-2xl font-extrabold">48</p>
              </div>
            </div>
          </div>
        </section>

        {/* PAINEL + DICAS */}
        <section className="py-24 sm:py-32">
          <div className="wrap">
            <div className="max-w-4xl">
              <Eyebrow>Inteligência de vendas</Eyebrow>
              <Title accent="e a IA dizendo o que fazer." className="mt-5">
                Todas as suas vendas num painel,
              </Title>
            </div>
            <div className="mt-16 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
              <DashboardMock />
              <div className="rounded-xl bg-white p-6 shadow-card">
                <h3 className="flex items-center gap-2 font-display text-lg font-bold text-domu-navy">
                  <Sparkles className="h-5 w-5 text-domu-blue" aria-hidden /> Dicas da IA toda semana
                </h3>
                <div className="mt-4">
                  <TipStack />
                </div>
              </div>
            </div>
            <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1.5fr]">
              <div className="rounded-xl bg-white p-6 shadow-card">
                <h3 className="flex items-center gap-2 font-display text-lg font-bold text-domu-navy">
                  <Store className="h-5 w-5 text-domu-blue" aria-hidden /> Um painel para todos os canais
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  As vendas da Shopee entram sozinhas. As das outras lojas, dos seus produtos e do que você vende pessoalmente, você traz para cá em segundos.
                </p>
                <div className="mt-5">
                  <ChannelList />
                </div>
              </div>
              <div className="group relative min-h-[360px] overflow-hidden rounded-xl">
                <Image
                  src={photo('p8').image}
                  alt="Mão segurando um pote de hidratante"
                  fill
                  sizes="(max-width: 1024px) 100vw, 60vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-domu-navy/85 via-domu-navy/10 to-transparent" />
                <div className="absolute inset-x-7 bottom-7 flex flex-wrap items-end justify-between gap-4 text-white">
                  <p className="max-w-md font-display text-3xl font-extrabold leading-tight tracking-tight">
                    Lance também o que você vende <span className="font-serif font-normal italic">no balcão.</span>
                  </p>
                  <span className="theme-keep rounded-md bg-white px-3.5 py-1.5 text-xs font-semibold text-domu-navy">Todos os planos</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* PLANOS */}
        <section id="planos" className="scroll-mt-24 bg-white py-24 sm:py-32">
          <div className="wrap">
            <div className="mx-auto max-w-2xl text-center">
              <Eyebrow>Planos</Eyebrow>
              <Title accent="sem fidelidade." className="mt-5">
                Planos simples,
              </Title>
              <p className="mt-5 text-lg text-slate-600">
                Comece pelo Inicial e suba de plano quando a loja pegar ritmo. No anual você ganha 2 meses, e tem {GUARANTEE_DAYS} dias para pedir o dinheiro de volta.
              </p>
            </div>
            <div className="mx-auto mt-16 grid max-w-6xl gap-5 lg:grid-cols-3">
              {PLANS.map((p) => (
                <div key={p.name} className={`relative flex flex-col overflow-hidden rounded-xl p-8 ${p.highlight ? 'bg-domu-navy text-white shadow-lift' : 'bg-domu-paper'}`}>
                  <div className="relative flex items-center justify-between">
                    <p className={`font-serif text-3xl italic ${p.highlight ? 'text-white' : 'text-domu-navy'}`}>{p.name}</p>
                    {p.highlight && <span className="rounded-md bg-white/10 px-3 py-1 text-[11px] font-semibold ring-1 ring-white/20">Recomendado</span>}
                  </div>
                  <p className="relative mt-8 font-display text-5xl font-extrabold tracking-tight">
                    {brl(p.price)}
                    <span className={`ml-1 text-base font-medium ${p.highlight ? 'text-slate-300' : 'text-slate-500'}`}>/mês</span>
                  </p>
                  <p className={`relative mt-1 text-sm ${p.highlight ? 'text-slate-300' : 'text-slate-500'}`}>ou {brl(p.yearly)} por ano (2 meses grátis)</p>
                  <p className={`relative mt-3 text-sm ${p.highlight ? 'text-slate-300' : 'text-slate-600'}`}>{p.blurb}</p>
                  <div className={`relative my-8 h-px ${p.highlight ? 'bg-white/10' : 'bg-slate-200'}`} />
                  <ul className="relative grid gap-3.5 text-[15px]">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-start gap-3">
                        <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${p.highlight ? 'bg-domu-blue' : 'bg-domu-navy'}`}>
                          <Check className="h-3 w-3 text-white" aria-hidden />
                        </span>
                        <span className={p.highlight ? 'text-slate-100' : 'text-slate-700'}>{f}</span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={`/cadastro?plano=${p.name.toLowerCase()}`}
                    className={`relative mt-10 h-12 w-full ${p.highlight ? 'theme-keep btn bg-white text-domu-navy hover:-translate-y-px hover:shadow-lift' : 'btn-dark'}`}
                  >
                    {p.cta}
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* DÚVIDAS */}
        <section id="duvidas" className="scroll-mt-24 py-24 sm:py-32">
          <div className="wrap grid gap-12 lg:grid-cols-[1fr_1.6fr]">
            <div>
              <Eyebrow>Dúvidas</Eyebrow>
              <Title accent="sobre a loja e a IA." className="mt-5">
                Perguntas
              </Title>
            </div>
            <div className="divide-y divide-slate-200 border-y border-slate-200">
              {FAQ.map((f) => (
                <details key={f.q} className="group py-6">
                  <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 font-display text-lg font-bold text-domu-navy">
                    {f.q}
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-lg text-slate-500 shadow-card transition duration-300 group-open:rotate-45 group-open:bg-domu-navy group-open:text-white">
                      +
                    </span>
                  </summary>
                  <p className="mt-3 max-w-2xl leading-relaxed text-slate-600">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* FECHAMENTO */}
        <section className="pb-24">
          <div className="wrap">
            <div className="relative grid overflow-hidden rounded-xl bg-domu-navy text-white lg:grid-cols-2">
              <div
                aria-hidden
                className="pointer-events-none absolute -left-40 -top-40 h-[600px] w-[600px] rounded-full bg-[radial-gradient(closest-side,rgba(5,96,240,.5),transparent)]"
              />
              <div className="relative px-8 py-16 sm:px-14 sm:py-24">
                <h2 className="max-w-xl font-display text-4xl font-extrabold leading-[1.02] tracking-[-0.035em] sm:text-6xl">
                  Sua loja pode estar no ar <span className="font-serif font-normal italic text-sky-300">ainda hoje.</span>
                </h2>
                <p className="mt-6 max-w-md text-lg text-slate-300">Crie a conta, escolha os produtos e compartilhe o endereço da sua loja.</p>
                <Link href="/cadastro" className="theme-keep group btn mt-10 h-14 gap-3 bg-white pl-7 pr-2 text-base text-domu-navy hover:-translate-y-px hover:shadow-lift">
                  Criar minha loja
                  <span className="flex h-10 w-10 items-center justify-center rounded-md bg-domu-blue text-white transition-transform duration-300 group-hover:translate-x-0.5">
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </span>
                </Link>
              </div>
              <div className="relative min-h-[380px] lg:min-h-0">
                <Image src={photo('p4').image} alt="Luminária de piso numa parede verde" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
                <div className="absolute inset-0 bg-gradient-to-r from-domu-navy via-domu-navy/20 to-transparent max-lg:bg-gradient-to-t" />
                <div className="theme-keep absolute bottom-8 right-8 flex items-center gap-3 rounded-lg bg-white/95 py-3 pl-3 pr-5 text-domu-navy shadow-lift backdrop-blur">
                  <ProductThumb product={photo('p4')} className="h-12 w-12 shrink-0" sizes="48px" />
                  <div className="leading-tight">
                    <p className="text-[13px] font-semibold">{photo('p4').title}</p>
                    <p className="text-[12px] text-slate-500">
                      {brl(photo('p4').price)} · <span className="font-semibold text-emerald-600">{photo('p4').commissionPct}% de comissão</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-white">
        <div className="wrap flex flex-col gap-8 border-t border-slate-200 py-12 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <Logo />
            <p className="text-sm text-slate-500">Um produto da Domu Tech.</p>
          </div>
          <nav aria-label="Rodapé" className="flex flex-wrap gap-x-7 gap-y-2 text-sm text-slate-600">
            <a href="#como-funciona" className="link-draw">
              Como funciona
            </a>
            <a href="#planos" className="link-draw">
              Planos
            </a>
            <a href="#duvidas" className="link-draw">
              Dúvidas
            </a>
            <Link href="/termos" className="link-draw">
              Termos
            </Link>
            <Link href="/privacidade" className="link-draw">
              Privacidade
            </Link>
            <Link href="/entrar" className="link-draw">
              Entrar
            </Link>
          </nav>
        </div>
        <div className="wrap space-y-1.5 border-t border-slate-100 py-6 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} Domu Tech. Os nomes e logos dos programas citados são marcas de seus donos; a Domu Sales usa os programas de afiliados oficiais de cada um.
          </p>
          <p>
            Fotos de exemplo (Unsplash e Wikimedia Commons, CC0, CC BY e CC BY-SA): A S M Jobaer, Jacek Halicki, Doll Joints, Alphacolor, Jens Kreuter, Manu Camargo, David van
            Dijk, David Lezcano, Bryan Burgos, Mitchell Hollander, Santeri Viinamäki, JESHOOTS.COM, Artsy Vibes e autor desconhecido.
          </p>
        </div>
      </footer>
    </div>
  );
}
