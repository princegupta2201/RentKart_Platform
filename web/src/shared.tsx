import { useEffect, useState } from 'react';
import { Wrench, HardHat, Sprout, Tractor, Camera, PartyPopper, SprayCan, Zap, Car, Package, MapPin } from 'lucide-react';

export const categories = [
  ['Power Tools', Wrench], ['Construction Equipment', HardHat], ['Gardening Equipment', Sprout],
  ['Agricultural Equipment', Tractor], ['Photography Equipment', Camera], ['Event Equipment', PartyPopper],
  ['Cleaning Equipment', SprayCan], ['Electrical Equipment', Zap], ['Automotive Tools', Car], ['Other Equipment', Package],
] as const;

export type Item = {
  id: string; title: string; category: string; city: string; locality: string;
  daily: number; deposit: number; images: string[]; isSample: boolean; bookings?: { id: string }[];
};
const inr = (paise: number) => '₹' + (paise / 100).toLocaleString('en-IN');
const API = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

export function useEquipment(query: string) {
  const [state, set] = useState({ items: [] as Item[], loading: true, error: '' });
  useEffect(() => {
    const abort = new AbortController();
    set({ items: [], loading: true, error: '' });
    fetch(`${API}/equipment?${query}`, { signal: abort.signal })
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(items => set({ items, loading: false, error: '' }))
      .catch(() => {
        if (!abort.signal.aborted)
          set({ items: [], loading: false, error: 'Could not load equipment. Check that the backend is running.' });
      });
    return () => abort.abort();
  }, [query]);
  return state;
}

function Contact({ id }: { id: string }) {
  const [text, setText] = useState('');
  return (
    <button className="mt-3 font-semibold text-brand" onClick={() =>
      api(`/equipment/${id}/contact`).then(d => setText(`${d.name}: ${d.phone}`)).catch(e => setText(e.message))}>
      {text || 'Show owner contact'}
    </button>
  );
}

export async function api(path: string, body?: object | File, method = body ? 'POST' : 'GET') {
  const file = body instanceof File;
  const token = localStorage.getItem('token');
  const res = await fetch(API + path, {
    method,
    headers: { ...(body && { 'Content-Type': file ? body.type : 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }) },
    body: file ? body : body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(typeof data.error === 'string' ? data.error : data.error ? Object.entries(data.error).map(([k, v]) => `${k}: ${v}`).join('. ') : 'Request failed');
  return data;
}

export function Results({ query, list = false, exclude }: { query: string; list?: boolean; exclude?: string }) {
  const { items: all, loading, error } = useEquipment(query);
  const items = all.filter(i => i.id !== exclude);
  if (loading) return <div className="grid gap-5 sm:grid-cols-3" aria-label="Loading">{[1, 2, 3].map(n => <div key={n} className="h-72 animate-pulse rounded-2xl bg-slate-200" />)}</div>;
  if (error) return <div><p className="mb-3 text-red-700">{error}</p><button className="btn" onClick={() => location.reload()}>Try again</button></div>;
  if (!items.length) return <p>No equipment matches. Try removing a filter.</p>;
  return (
    <div className={list ? 'grid gap-4' : 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3'}>
      {items.map(i => {
        const Icon = categories.find(c => c[0] === i.category)?.[1] ?? Package;
        return (
          <article key={i.id} className={`overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-1 hover:shadow-xl ${list ? 'flex' : ''}`}>
            <div className={`grid shrink-0 place-items-center bg-emerald-50 text-brand ${list ? 'w-28 sm:w-48' : 'aspect-[4/3]'}`}>
              {i.images[0] ? <img src={i.images[0]} alt={i.title} className="h-full w-full object-cover" /> : <Icon size={48} />}
            </div>
            <div className="p-4">
              <span className={`mb-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${i.bookings?.length ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>{i.bookings?.length ? 'Booked today' : 'Available today'}</span>
              <h3 className="font-bold"><a href={`/item/${i.id}`} className="underline">{i.title}</a></h3>
              <p className="flex items-center gap-1 text-sm text-slate-600"><MapPin size={14} />{i.locality}, {i.city}</p>
              <p className="mt-3"><strong className="text-lg">{inr(i.daily)}</strong> per day</p>
              <p className="text-sm text-slate-600">{inr(i.deposit)} refundable deposit</p>
              <Contact id={i.id} />
              <Heart id={i.id} />
            </div>
          </article>
        );
      })}
    </div>
  );
}

let savedIds: Promise<string[]> | null = null;
addEventListener('auth', () => { savedIds = null; });

export function Heart({ id }: { id: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    savedIds ??= api('/saved').then((l: Item[]) => l.map(i => i.id));
    savedIds.then(ids => setOn(ids.includes(id))).catch(() => {});
  }, [id]);
  const toggle = () => {
    if (!localStorage.getItem('token')) return location.assign('/renter');
    api(`/saved/${id}`, {}).then(d => { setOn(d.saved); savedIds = null; }).catch(e => alert(e.message));
  };
  return <button onClick={toggle} aria-pressed={on} className="mt-2 block font-semibold text-rose-600">{on ? '♥ Saved' : '♡ Save'}</button>;
}
