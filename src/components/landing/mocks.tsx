import { ArrowUpRight, Check, Globe, Lightbulb, Link2, MousePointerClick, ShoppingBag, Sparkles, TrendingUp } from 'lucide-react';
import { ChannelBadge, ProductThumb, ProgramLogo } from '@/components/brand';
import { brl, CHANNEL_COLORS, CHANNEL_LABELS, DEMO_CHANNELS as CHANNELS, DEMO_PRODUCTS, DEMO_TIPS, salesOf, WEEK_SALES, type Channel } from '@/lib/demo';
import { channelDef, FEATURED_PROGRAMS } from '@/lib/channels';


/** O painel do Domu Sales como ele é: vendas por canal, cliques e a dica da semana. */
export function DashboardMock({ framed = true }: { framed?: boolean }) {
  const max = Math.max(...WEEK_SALES.map((d) => CHANNELS.reduce((s, c) => s + salesOf(d.values, c), 0)));
  return (
    <div className={`overflow-hidden rounded-lg border border-slate-200 bg-white ${framed ? 'shadow-lift' : 'shadow-card'}`} aria-label="Painel do Domu Sales">
      <div className={`${framed ? 'flex' : 'hidden'} items-center gap-1.5 border-b border-slate-100 bg-slate-50 px-4 py-2.5`}>
        <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
        <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
        <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
        <span className="ml-3 truncate rounded-md bg-white px-2.5 py-0.5 text-[11px] text-slate-500 ring-1 ring-slate-200">
          sales.domutech.digital/painel
        </span>
      </div>
      <div className="grid gap-3 p-4 sm:grid-cols-3">
        {[
          { icon: ShoppingBag, label: 'Vendas na semana', value: '133', delta: '+18%' },
          { icon: MousePointerClick, label: 'Cliques nos links', value: '3.424', delta: '+9%' },
          { icon: TrendingUp, label: 'Comissão estimada', value: brl(1287.4), delta: '+22%' },
        ].map((k) => (
          <div key={k.label} className="rounded-xl border border-slate-100 p-3">
            <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <k.icon className="h-3.5 w-3.5" aria-hidden /> {k.label}
            </p>
            <p className="mt-1 font-display text-xl font-bold text-domu-navy">{k.value}</p>
            <p className="text-[11px] font-semibold text-emerald-600">{k.delta} que a semana passada</p>
          </div>
        ))}
      </div>
      <div className="grid gap-3 px-4 pb-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-xl border border-slate-100 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-domu-navy">Vendas por canal</p>
            <div className="flex flex-wrap gap-2">
              {CHANNELS.map((c) => (
                <span key={c} className="flex items-center gap-1 text-[10px] text-slate-500">
                  <span className="h-2 w-2 rounded-sm" style={{ background: CHANNEL_COLORS[c] }} />
                  {CHANNEL_LABELS[c]}
                </span>
              ))}
            </div>
          </div>
          <div className="mt-3 flex h-[120px] items-end gap-2">
            {WEEK_SALES.map((d) => {
              const total = CHANNELS.reduce((s, c) => s + salesOf(d.values, c), 0);
              return (
                <div key={d.day} className="flex flex-1 flex-col items-center gap-1">
                  <div className="flex w-full flex-col-reverse overflow-hidden rounded-md" style={{ height: `${Math.round((total / max) * 100)}px` }}>
                    {CHANNELS.map((c) => (
                      <span key={c} style={{ flex: salesOf(d.values, c), background: CHANNEL_COLORS[c] }} />
                    ))}
                  </div>
                  <span className="text-[10px] text-slate-400">{d.day}</span>
                </div>
              );
            })}
          </div>
        </div>
        <div className="rounded-xl bg-domu-navy p-3 text-white">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-sky-300">
            <Sparkles className="h-3.5 w-3.5" aria-hidden /> Dica da semana
          </p>
          <p className="mt-1.5 text-sm font-semibold leading-snug">{DEMO_TIPS[0].title}</p>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-300">{DEMO_TIPS[0].body}</p>
          <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-white">
            {DEMO_TIPS[0].action} <ArrowUpRight className="h-3 w-3" aria-hidden />
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Moldura de celular (tela de 19,5:9, ilha no topo e barra de status).
 * `tone` diz a cor do texto da barra de status, conforme o topo da tela.
 */
export function Phone({ children, tone = 'dark', className = '' }: { children: React.ReactNode; tone?: 'dark' | 'light'; className?: string }) {
  return (
    <div
      className={`relative w-[300px] shrink-0 rounded-[56px] bg-[#111117] p-[11px] shadow-[0_60px_120px_-40px_rgba(5,14,51,.6),0_30px_60px_-30px_rgba(5,14,51,.4)] ring-1 ring-black/60 ${className}`}
    >
      <span aria-hidden className="absolute inset-[3px] rounded-[53px] ring-1 ring-white/10" />
      <span aria-hidden className="absolute -left-[3px] top-[120px] h-7 w-[3px] rounded-l bg-[#1d1d25]" />
      <span aria-hidden className="absolute -left-[3px] top-[165px] h-12 w-[3px] rounded-l bg-[#1d1d25]" />
      <span aria-hidden className="absolute -left-[3px] top-[222px] h-12 w-[3px] rounded-l bg-[#1d1d25]" />
      <span aria-hidden className="absolute -right-[3px] top-[180px] h-16 w-[3px] rounded-r bg-[#1d1d25]" />
      <div className="theme-keep relative flex aspect-[9/19.5] flex-col overflow-hidden rounded-[45px] bg-white">
        <div className={`absolute inset-x-0 top-0 z-20 flex h-11 items-center justify-between px-7 text-[13px] font-semibold ${tone === 'light' ? 'text-white' : 'text-slate-900'}`}>
          <span>9:41</span>
          <span className="flex items-center gap-1" aria-hidden>
            <svg width="17" height="11" viewBox="0 0 17 11" fill="currentColor"><rect x="0" y="7" width="3" height="4" rx="1" /><rect x="4.5" y="5" width="3" height="6" rx="1" /><rect x="9" y="2.5" width="3" height="8.5" rx="1" /><rect x="13.5" y="0" width="3" height="11" rx="1" /></svg>
            <svg width="24" height="11" viewBox="0 0 24 11" fill="none"><rect x=".5" y=".5" width="20" height="10" rx="3" stroke="currentColor" opacity=".4" /><rect x="2" y="2" width="15" height="7" rx="1.5" fill="currentColor" /><rect x="21.5" y="3.5" width="1.5" height="4" rx=".75" fill="currentColor" opacity=".4" /></svg>
          </span>
        </div>
        <span aria-hidden className="absolute left-1/2 top-[11px] z-30 h-[30px] w-[96px] -translate-x-1/2 rounded-full bg-black" />
        {children}
        <span aria-hidden className={`absolute bottom-2 left-1/2 z-20 h-[5px] w-[110px] -translate-x-1/2 rounded-full ${tone === 'light' ? 'bg-white/70' : 'bg-slate-900/80'}`} />
      </div>
    </div>
  );
}

/** Conversa da atendente de IA no WhatsApp da loja, dentro do celular. */
export function ChatMock() {
  const product = DEMO_PRODUCTS.find((p) => p.id === 'p1')!;
  return (
    <Phone tone="light" className="mx-auto">
      <div className="flex flex-1 flex-col bg-[#0B141A] text-[12.5px] leading-snug">
        <div className="flex items-center gap-2.5 bg-[#1F2C34] px-4 pb-3 pt-12">
          <span className="text-lg leading-none text-slate-300" aria-hidden>‹</span>
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-domu-blue text-xs font-bold text-white">A</div>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-white">Achadinhos da Ana</p>
            <p className="flex items-center gap-1 text-[10px] text-emerald-300">
              <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-emerald-300" /> atendente de IA online
            </p>
          </div>
        </div>
        <div className="flex min-h-0 flex-1 flex-col justify-end gap-2 overflow-hidden px-3 py-3">
          <p className="ml-auto max-w-[82%] rounded-xl rounded-tr-sm bg-[#005C4B] px-3 py-2 text-white">Oi! Esse fone tem cancelamento de ruído mesmo?</p>
          <p className="max-w-[86%] rounded-xl rounded-tl-sm bg-[#1F2C34] px-3 py-2 text-slate-100">
            Tem sim! E a bateria dura até 30 horas.
          </p>
          <div className="max-w-[86%] overflow-hidden rounded-xl rounded-tl-sm bg-[#1F2C34] text-slate-100">
            <ProductThumb product={product} className="aspect-[2/1] rounded-none" sizes="240px" />
            <div className="px-3 py-2">
              <p className="truncate text-[12px] font-semibold">{product.title}</p>
              <p className="text-[12px] text-emerald-300">{brl(product.price)} na Shopee · 24% off</p>
            </div>
          </div>
          <p className="ml-auto max-w-[80%] rounded-xl rounded-tr-sm bg-[#005C4B] px-3 py-2 text-white">Quero o link!</p>
          <p className="max-w-[86%] rounded-xl rounded-tl-sm bg-[#1F2C34] px-3 py-2 text-slate-100">
            Aqui está: <span className="text-sky-300 underline">sales.domutech.digital/r/fone</span>
          </p>
        </div>
        <div className="flex items-center gap-2 px-3 pb-7 pt-1">
          <span className="flex-1 rounded-full bg-[#1F2C34] px-4 py-2 text-[11px] text-slate-500">Mensagem</span>
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#00A884] text-white" aria-hidden>
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </div>
      </div>
    </Phone>
  );
}

/** A loja aberta no celular. */
export function StoreMock() {
  const items = ['p9', 'p1', 'p8', 'p4'].map((id) => DEMO_PRODUCTS.find((p) => p.id === id)!);
  return (
    <Phone tone="light">
      <div className="flex flex-1 flex-col bg-white">
        <div className="relative bg-domu-navy px-5 pb-5 pt-12 text-white">
          <div aria-hidden className="absolute inset-0 bg-[radial-gradient(80%_100%_at_100%_0%,rgba(5,96,240,.7),transparent)]" />
          <p className="relative text-[10px] uppercase tracking-[.2em] text-blue-200">sua loja</p>
          <p className="relative mt-1 font-serif text-[26px] italic leading-none">Achadinhos da Ana</p>
          <p className="relative mt-1.5 text-[11px] text-blue-100">Os achados que eu uso todo dia.</p>
          <div className="relative mt-3 flex gap-1.5 text-[10px] font-semibold">
            {['Tudo', 'Beleza', 'Casa', 'Tech'].map((c, i) => (
              <span key={c} className={`rounded-lg px-2.5 py-1 ${i === 0 ? 'bg-white text-domu-navy' : 'bg-white/10 text-white'}`}>
                {c}
              </span>
            ))}
          </div>
        </div>
        <div className="grid flex-1 grid-cols-2 content-start gap-2.5 p-3">
          {items.map((p) => (
            <div key={p.id}>
              <ProductThumb product={p} className="aspect-[4/5] rounded-lg" sizes="140px" />
              <p className="mt-1.5 truncate text-[10.5px] font-medium text-slate-700">{p.title}</p>
              <p className="text-[11.5px] font-bold text-domu-navy">{brl(p.price)}</p>
            </div>
          ))}
        </div>
      </div>
    </Phone>
  );
}

export function TipStack() {
  return (
    <div className="space-y-2">
      {DEMO_TIPS.map((t, i) => (
        <div
          key={t.title}
          className="flex gap-3 rounded-xl border border-slate-100 bg-white p-3 shadow-card"
          style={{ animationDelay: `${i * 120}ms` }}
        >
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
              t.tone === 'warn' ? 'bg-amber-50 text-amber-600' : t.tone === 'up' ? 'bg-emerald-50 text-emerald-600' : 'bg-domu-blue-soft text-domu-blue'
            }`}
          >
            {t.tone === 'idea' ? <Lightbulb className="h-4 w-4" aria-hidden /> : <TrendingUp className="h-4 w-4" aria-hidden />}
          </span>
          <div className="min-w-0">
            <p className="text-[13px] font-semibold leading-snug text-domu-navy">{t.title}</p>
            <p className="mt-0.5 line-clamp-2 text-[12px] leading-relaxed text-slate-500">{t.body}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ChannelList() {
  const rows: { channel: Channel; detail: string; value: string }[] = [
    { channel: 'SHOPEE', detail: 'Produtos sem estoque', value: '60 vendas' },
    { channel: 'MERCADO_LIVRE', detail: 'Produtos sem estoque', value: '31 vendas' },
    { channel: 'AMAZON', detail: 'Produtos sem estoque', value: '11 vendas' },
    { channel: 'ESTOQUE_PROPRIO', detail: 'Pedidos pelo WhatsApp', value: '9 vendas' },
    { channel: 'PRESENCIAL', detail: 'Lançadas por você no painel', value: '19 vendas' },
  ];
  return (
    <div className="divide-y divide-slate-100 rounded-xl border border-slate-100 bg-white">
      {rows.map((r) => (
        <div key={r.channel} className="flex items-center justify-between gap-3 px-3 py-2.5">
          <div className="min-w-0">
            <ChannelBadge channel={r.channel} small />
            <p className="mt-1 truncate text-[11px] text-slate-500">{r.detail}</p>
          </div>
          <span className="shrink-0 text-xs font-semibold text-domu-navy">{r.value}</span>
        </div>
      ))}
      <p className="px-3 py-2.5 text-[11px] text-slate-500">+ outras lojas parceiras quando quiser</p>
    </div>
  );
}


/**
 * Faixa de logos dos programas mais conhecidos, andando sem parar (para com o mouse em cima).
 * Cada metade da trilha repete a lista para cobrir telas largas; a segunda metade é a
 * cópia do loop e fica oculta para leitores de tela.
 */
export function ProgramMarquee() {
  const half = [...FEATURED_PROGRAMS, ...FEATURED_PROGRAMS];
  return (
    <div className="marquee overflow-hidden py-2">
      <ul className="marquee-track flex w-max gap-5" style={{ ['--marquee-time' as string]: '45s' }}>
        {[0, 1].map((copy) =>
          half.map((p, i) => (
            <li
              key={`${copy}-${i}-${p.id}`}
              aria-hidden={copy === 1 || i >= FEATURED_PROGRAMS.length ? true : undefined}
              className="flex items-center gap-4 rounded-xl bg-white py-3.5 pl-3.5 pr-8 shadow-card ring-1 ring-slate-900/[.05] transition duration-300 hover:-translate-y-0.5 hover:shadow-lift"
            >
              <ProgramLogo program={p} size={52} />
              <span className="whitespace-nowrap font-display text-xl font-bold tracking-tight text-domu-navy">{p.label}</span>
            </li>
          )),
        )}
      </ul>
    </div>
  );
}

/** Passo 1: o link colado e o programa reconhecido. */
export function PasteLinkVisual() {
  const shopee = channelDef('SHOPEE');
  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[12px] text-slate-500 shadow-card">
        <Link2 className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden />
        <span className="truncate">https://shopee.com.br/fone-sem-fio-anc…</span>
        <span className="ml-auto h-4 w-px animate-pulse-dot bg-domu-blue" />
      </div>
      <div className="flex items-center gap-2.5 rounded-xl bg-domu-blue-soft px-3 py-2 text-[12px] font-semibold text-domu-navy">
        <ProgramLogo program={shopee} size={22} /> Shopee reconhecida
        <Check className="ml-auto h-4 w-4 text-domu-blue" aria-hidden />
      </div>
    </div>
  );
}

/** Passo 2: as cores da loja. */
export function ThemeVisual() {
  const colors = ['#0560F0', '#0B0C10', '#E0457B', '#00A86B', '#F59E0B'];
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-card">
      <p className="text-[11px] font-semibold text-slate-500">Cor da loja</p>
      <div className="mt-2 flex gap-2">
        {colors.map((c, i) => (
          <span key={c} className={`h-7 w-7 rounded-full ${i === 0 ? 'ring-2 ring-domu-blue ring-offset-2' : ''}`} style={{ background: c }} />
        ))}
      </div>
      <div className="mt-3 h-2 w-3/4 rounded-full bg-slate-100" />
      <div className="mt-1.5 h-2 w-1/2 rounded-full bg-slate-100" />
    </div>
  );
}

/** Passo 3: o endereço da loja. */
export function AddressVisual() {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-card">
        <Globe className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden />
        <span className="truncate text-[12px] text-slate-700">
          sales.domutech.digital/<b className="font-semibold text-domu-navy">achadinhos-da-ana</b>
        </span>
      </div>
      <div className="flex gap-2 text-[11px] font-semibold">
        <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-emerald-700">No ar</span>
        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-600">Link na bio</span>
        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-600">Status</span>
      </div>
    </div>
  );
}

/** Passo 4: cliques por dia. */
export function ClicksVisual() {
  const bars = [38, 52, 44, 61, 72, 96, 68];
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-card">
      <div className="flex items-baseline justify-between">
        <p className="text-[11px] font-semibold text-slate-500">Cliques na semana</p>
        <p className="text-[11px] font-semibold text-emerald-600">+18%</p>
      </div>
      <div className="mt-2 flex h-14 items-end gap-1.5">
        {bars.map((h, i) => (
          <span key={i} className={`flex-1 rounded-t ${i === 5 ? 'bg-domu-blue' : 'bg-domu-blue/20'}`} style={{ height: `${h}%` }} />
        ))}
      </div>
    </div>
  );
}

/** Aviso de venda que aparece e some (hero). */
export function SaleToast({ channel, text, value, className = '' }: { channel: Channel; text: string; value: string; className?: string }) {
  return (
    <div className={`flex items-center gap-3 rounded-lg border border-slate-200/80 bg-white/95 py-2.5 pl-2.5 pr-4 shadow-lift backdrop-blur ${className}`}>
      <ProgramLogo program={channelDef(channel)} size={36} />
      <div className="leading-tight">
        <p className="text-[12px] font-semibold text-domu-navy">{text}</p>
        <p className="text-[11px] text-slate-500">
          Comissão <span className="font-semibold text-emerald-600">{value}</span>
        </p>
      </div>
    </div>
  );
}
