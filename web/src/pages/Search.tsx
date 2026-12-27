import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { LayoutGrid, List, Search as SearchIcon, SlidersHorizontal, MapPin, X } from 'lucide-react';
import { categories, Results } from '../shared';

export default function Search() {
  const [params, setParams] = useSearchParams();
  const [list, setList] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [debounced, setDebounced] = useState(params.toString());
  const key = params.toString();
  useEffect(() => { const timer = window.setTimeout(() => setDebounced(key), 250); return () => clearTimeout(timer); }, [key]);
  const update = (k: string, value: string) => {
    const next = new URLSearchParams(params);
    value ? next.set(k, value) : next.delete(k);
    setParams(next, { replace: true });
  };
  const amounts = ['min','max'].map(k => params.get(k) || '');
  const invalid = amounts.some(v => v && (!Number.isFinite(Number(v)) || Number(v) < 0)) || Boolean(amounts[0] && amounts[1] && Number(amounts[0]) > Number(amounts[1]));
  const query = new URLSearchParams(debounced);
  query.set('city','Bhopal');
  for (const k of ['min','max']) if (query.get(k)) query.set(k, String(Math.round(Number(query.get(k)) * 100)));
  const sort = params.get('sort') || 'newest';
  const field = (k: string) => ({ className: 'field', value: params.get(k) ?? '', onChange: (e: { target: { value: string } }) => update(k, e.target.value) });
  const activeFilters = ['search','category','locality','min','max','available'].filter(k => params.has(k));
  const labels: Record<string, string> = { search:'Search', category:'Category', locality:'Area', min:'Min ₹', max:'Max ₹', available:'Available today' };
  return <main className="wrap py-8 sm:py-12">
    <p className="mb-4 text-xs text-slate-500"><Link to="/" className="hover:text-brand">Home</Link> / Browse equipment</p>
    <div className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-3xl font-extrabold sm:text-4xl">Find your equipment</h1><p className="mt-3 flex items-center gap-2 text-sm text-slate-600"><MapPin size={18} className="text-brand" /> Currently serving Bhopal</p></div><Link to="/lender" className="btn-secondary">List your equipment</Link></div>
    <div className="mt-7 flex items-center gap-3 rounded-2xl border border-[#dce5de] bg-white px-4 py-2"><SearchIcon className="shrink-0 text-brand" size={22} /><input {...field('search')} className="min-w-0 flex-1 py-3 text-sm outline-none" placeholder="Search tools and equipment" aria-label="Search by equipment name" />{params.has('search') && <button onClick={() => update('search','')} className="grid size-9 place-items-center rounded-lg text-slate-600 hover:bg-paper" aria-label="Clear search"><X size={18} /></button>}</div>
    <div className="mt-6 grid items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
      <button aria-expanded={filtersOpen} className="btn-secondary lg:hidden" onClick={() => setFiltersOpen(!filtersOpen)}><SlidersHorizontal size={18} /> Filters {activeFilters.length > 0 && `(${activeFilters.length})`}</button>
      <aside aria-label="Filter equipment" className={`surface grid gap-5 p-5 lg:sticky lg:top-24 ${filtersOpen ? '' : 'hidden lg:grid'}`}>
        <div className="flex items-center justify-between gap-2"><h2 className="text-lg font-bold">Filters</h2><button className="text-xs font-bold text-brand" onClick={() => setParams({})}>Clear all</button></div>
        <label className="field-label">Location<input {...field('locality')} placeholder="e.g. MP Nagar" /></label>
        <label className="field-label">Category<select {...field('category')}><option value="">All categories</option>{categories.map(([c]) => <option key={c} value={c}>{c}</option>)}</select></label>
        <fieldset className="grid gap-2"><legend className="mb-2 text-sm font-semibold">Daily price (₹)</legend><div className="grid grid-cols-2 gap-2"><label className="grid gap-1 text-xs text-slate-600">Min<input {...field('min')} type="number" min="0" step="1" placeholder="0" /></label><label className="grid gap-1 text-xs text-slate-600">Max<input {...field('max')} type="number" min="0" step="1" placeholder="Any" /></label></div>{invalid && <p className="text-xs text-red-700">Enter a valid price range.</p>}</fieldset>
        <label className="flex items-center gap-3 border-t border-[#dce5de] pt-4 text-sm font-semibold"><input className="size-4 accent-brand" type="checkbox" checked={params.has('available')} onChange={e => update('available',e.target.checked ? '1' : '')} />Available today</label>
        <button className="btn lg:hidden" onClick={() => setFiltersOpen(false)}>Show results</button>
      </aside>
      <section className="min-w-0">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">{params.get('category') || 'All equipment'}</h2>
          <div className="flex items-center gap-2"><select aria-label="Sort results" value={sort} onChange={e => update('sort',e.target.value === 'newest' ? '' : e.target.value)} className="field w-auto! text-xs"><option value="newest">Newest first</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option></select>
          <div className="flex rounded-xl border border-[#dce5de] bg-white p-1"><button aria-label="Grid view" aria-pressed={!list} onClick={() => setList(false)} className={`grid size-9 place-items-center rounded-lg ${!list ? 'bg-[#eaf2ec] text-brand' : 'text-slate-500'}`}><LayoutGrid size={18} /></button><button aria-label="List view" aria-pressed={list} onClick={() => setList(true)} className={`grid size-9 place-items-center rounded-lg ${list ? 'bg-[#eaf2ec] text-brand' : 'text-slate-500'}`}><List size={18} /></button></div></div>
        </div>
        {activeFilters.length > 0 && <div className="mb-5 flex flex-wrap gap-2">{activeFilters.map(k => <button onClick={() => update(k,'')} key={k} className="flex items-center gap-2 rounded-full border border-[#cddcd0] bg-white px-3 py-1.5 text-xs font-semibold" aria-label={'Remove ' + labels[k] + ' filter'}>{k === 'available' ? labels[k] : `${labels[k]}: ${params.get(k)}`}<X size={13} /></button>)}</div>}
        {invalid ? <div role="alert" className="surface p-6">Enter a valid minimum and maximum price to see matching equipment.</div> : <Results query={query.toString()} list={list} showCount />}
      </section>
    </div>
  </main>;
}
