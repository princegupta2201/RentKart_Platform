import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LayoutGrid, List } from 'lucide-react';
import { categories, Results } from '../shared';

export default function Search() {
  const [params, setParams] = useSearchParams();
  const [list, setList] = useState(false);
  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    value ? next.set(key, value) : next.delete(key);
    setParams(next, { replace: true });
  };
  const query = new URLSearchParams(params);
  for (const k of ['min', 'max']) if (query.get(k)) query.set(k, String(Number(query.get(k)) * 100));
  const field = (key: string) => ({
    className: 'field', value: params.get(key) ?? '',
    onChange: (e: { target: { value: string } }) => update(key, e.target.value),
  });
  return (
    <main className="wrap mt-8 grid items-start gap-8 md:grid-cols-[240px_1fr]">
      <aside className="grid gap-3">
        <input {...field('search')} placeholder="Search by name" aria-label="Search by name" />
        <select {...field('city')} aria-label="City"><option value="">Bhopal</option></select>
        <input {...field('locality')} placeholder="Locality, e.g. MP Nagar" aria-label="Locality" />
        <select {...field('category')} aria-label="Category">
          <option value="">All categories</option>
          {categories.map(([c]) => <option key={c}>{c}</option>)}
        </select>
        <input {...field('min')} type="number" min="0" placeholder="Min ₹ per day" aria-label="Minimum price" />
        <input {...field('max')} type="number" min="0" placeholder="Max ₹ per day" aria-label="Maximum price" />
        <label className="flex items-center gap-2"><input type="checkbox" checked={params.has('available')} onChange={e => update('available', e.target.checked ? '1' : '')} />Available today</label>
        <button className="btn" onClick={() => setParams({})}>Clear filters</button>
      </aside>
      <section>
        <div className="mb-5 flex items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">Equipment</h1>
          <div className="flex gap-2">
            <select {...field('sort')} aria-label="Sort">
              <option value="">Newest</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
            </select>
            <button className="field !w-auto" onClick={() => setList(!list)} aria-label={list ? 'Grid view' : 'List view'}>
              {list ? <LayoutGrid size={18} /> : <List size={18} />}
            </button>
          </div>
        </div>
        <Results query={query.toString()} list={list} />
      </section>
    </main>
  );
}
