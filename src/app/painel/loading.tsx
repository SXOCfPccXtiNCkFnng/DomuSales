/**
 * Mostrado na hora em que a pessoa clica no menu, enquanto a página busca os dados.
 * Também deixa o Next pré-carregar as páginas do painel (sem isso o clique fica parado esperando).
 */
export default function PainelLoading() {
  return (
    <div aria-busy="true" aria-label="Carregando" className="animate-pulse motion-reduce:animate-none">
      <div className="h-8 w-56 rounded-md bg-slate-200" />
      <div className="mt-3 h-4 w-80 max-w-full rounded-md bg-slate-200/70" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="panel h-28 p-5">
            <div className="h-3 w-24 rounded bg-slate-200" />
            <div className="mt-4 h-7 w-16 rounded bg-slate-200" />
          </div>
        ))}
      </div>
      <div className="panel mt-4 h-72 p-5">
        <div className="h-3 w-32 rounded bg-slate-200" />
        <div className="mt-6 h-48 rounded-lg bg-slate-100" />
      </div>
    </div>
  );
}
