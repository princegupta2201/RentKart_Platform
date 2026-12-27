import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Wrench, HardHat, Sprout, Tractor, Camera, PartyPopper, SprayCan, Zap, Car, Package, MapPin, ArrowUpRight, Heart as HeartIcon, SearchX, AlertCircle, ExternalLink, Phone, CheckCircle2 } from 'lucide-react';

export const categories = [
  ['Power Tools', Wrench], ['Construction Equipment', HardHat], ['Gardening Equipment', Sprout],
  ['Agricultural Equipment', Tractor], ['Photography Equipment', Camera], ['Event Equipment', PartyPopper],
  ['Cleaning Equipment', SprayCan], ['Electrical Equipment', Zap], ['Automotive Tools', Car], ['Other Equipment', Package],
] as const;

export type Item = {
  id: string; title: string; category: string; city: string; locality: string;
  daily: number; deposit: number; images: string[]; isSample: boolean; bookings?: { id: string }[];
  owner?: { name: string; emailVerified?: boolean; phoneVerified?: boolean };
};
export const inr = (paise: number) => '₹' + (paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 });
export const equipmentTitle = (i: Pick<Item, 'title' | 'isSample'>) => i.isSample ? i.title.replace(/^\[sample\]\s*/i, '') : i.title;
const API = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api').replace(/\/$/, '');

export async function api(path: string, body?: object | File, method = body ? 'POST' : 'GET', signal?: AbortSignal) {
  const file = body instanceof File;
  const token = localStorage.getItem('token');
  const res = await fetch(API + path, {
    method, signal,
    headers: { ...(body && { 'Content-Type': file ? body.type : 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }) },
    body: file ? body : body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(typeof data.error === 'string' ? data.error : data.error ? Object.entries(data.error).map(([k, v]) => `${k}: ${v}`).join('. ') : 'Request failed. Please try again.');
  return data;
}

export function useEquipment(query: string) {
  const [attempt, setAttempt] = useState(0);
  const [state, set] = useState({ items: [] as Item[], loading: true, error: '' });
  useEffect(() => {
    const abort = new AbortController();
    set({ items: [], loading: true, error: '' });
    fetch(`${API}/equipment?${query}`, { signal: abort.signal })
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(items => { if (!Array.isArray(items)) throw new Error(); if (!abort.signal.aborted) set({ items, loading: false, error: '' }); })
      .catch(() => { if (!abort.signal.aborted) set({ items: [], loading: false, error: 'We couldn’t load equipment right now. Please try again in a moment.' }); });
    return () => abort.abort();
  }, [query, attempt]);
  return { ...state, retry: () => setAttempt(n => n + 1) };
}

export function EquipmentImage({ item, className = '' }: { item: Item; className?: string }) {
  const Icon = categories.find(c => c[0] === item.category)?.[1] ?? Package;
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [item.id, item.images?.[0]]);
  return <div className={`relative grid place-items-center overflow-hidden bg-[#edf2ee] text-brand ${className}`}>
    {item.images?.[0] && !failed ? <img src={item.images[0]} alt={equipmentTitle(item)} loading="lazy" decoding="async" onError={() => setFailed(true)} className="absolute inset-0 h-full w-full object-cover" /> : <div className="flex flex-col items-center gap-2 text-[#587a66]"><Icon size={46} strokeWidth={1.4} /><span className="text-xs font-semibold">No photo available</span></div>}
  </div>;
}

export function EmptyState({ home = false, related = false, wishlist = false }: { home?: boolean; related?: boolean; wishlist?: boolean }) {
  return <div className="surface grid justify-items-center px-5 py-12 text-center sm:py-14">
    <span className="grid size-16 place-items-center rounded-[22px] bg-[#eaf2ec] text-brand">{wishlist ? <HeartIcon size={28} /> : <SearchX size={28} />}</span>
    <h3 className="mt-4 text-xl font-bold">{wishlist ? 'Your wishlist is empty' : home ? 'No equipment listed yet' : related ? 'No similar equipment found' : 'No equipment found'}</h3>
    <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600">{wishlist ? 'Save equipment you’re interested in and find it here later.' : home ? 'There are no approved listings to show right now. Explore categories or be the first to list your equipment.' : related ? 'Explore other categories to find what you need.' : 'Try a different search, remove some filters or explore other categories.'}</p>
    <div className="mt-6 flex flex-wrap justify-center gap-2">
      <Link to="/search" className="btn">{home || related || wishlist ? 'Browse equipment' : 'Clear filters'}</Link>
      {home && <Link to="/lender" className="btn-secondary">List equipment <ArrowUpRight size={15} /></Link>}
    </div>
  </div>;
}

export function ContactBadges({emailVerified,phoneVerified}:{emailVerified?:boolean;phoneVerified?:boolean}) {
  if(!emailVerified&&!phoneVerified)return null;
  return <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
    {emailVerified&&<span className="inline-flex items-center gap-1 rounded-md bg-[#eaf2ec] px-2 py-1 text-brand"><CheckCircle2 size={13}/> Email verified</span>}
    {phoneVerified&&<span className="inline-flex items-center gap-1 rounded-md bg-[#eaf2ec] px-2 py-1 text-brand"><Phone size={13}/> Phone confirmed</span>}
  </div>;
}
export function EquipmentCard({ item, list = false, saved = false }: { item: Item; list?: boolean; saved?: boolean }) {
  const path = `/item/${item.id}`;
  return <article className={`surface card-lift relative overflow-hidden ${list ? 'sm:grid sm:grid-cols-[220px_1fr]' : ''}`}>
    <div className="relative">
      <Link to={path} aria-label={`View ${equipmentTitle(item)}`} className="block"><EquipmentImage item={item} className={`aspect-[4/3] ${list ? 'sm:h-full sm:min-h-[200px] sm:aspect-auto' : ''}`} /></Link>
      {item.isSample ? <span className="absolute top-3 left-3 rounded-md bg-[#fff8e7] px-2.5 py-1.5 text-xs font-bold text-amber-900">Demo listing</span> : item.bookings && <span className={`absolute top-3 left-3 flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-bold ${item.bookings.length ? 'bg-[#fff0d4] text-amber-900' : 'bg-white text-brand'}`}><span className={`size-1.5 rounded-full ${item.bookings.length ? 'bg-amber-600' : 'bg-emerald-600'}`} />{item.bookings.length ? 'Booked today' : 'Available today'}</span>}
      {!item.isSample && <div className="absolute top-3 right-3"><Heart id={item.id} iconOnly initialSaved={saved} /></div>}
    </div>
    <div className="flex min-w-0 flex-col p-5">
      <p className="text-xs font-semibold text-[#60746a]">{item.category}</p>
      <h3 className="mt-1 line-clamp-2 text-lg font-bold"><Link className="hover:text-brand" to={path}>{equipmentTitle(item)}</Link></h3>
      <p className="mt-2 flex items-start gap-1.5 text-sm text-slate-600"><MapPin size={16} className="mt-0.5 shrink-0 text-brand" />{item.locality}, {item.city}</p>
      {!item.isSample&&item.owner&&(item.owner.emailVerified||item.owner.phoneVerified)&&<div className="mt-3"><ContactBadges emailVerified={item.owner.emailVerified} phoneVerified={item.owner.phoneVerified}/></div>}
      <div className="mt-auto pt-5"><div className="flex flex-wrap items-baseline gap-1"><span className="text-[1.45rem] font-extrabold leading-none tracking-tight">{inr(item.daily)}</span><span className="text-xs text-slate-600">/ day</span></div><p className="mt-2 text-xs text-slate-600">{inr(item.deposit)} refundable deposit</p>
      <Link to={path} className="mt-4 flex items-center justify-between gap-2 border-t border-[#e1e8e2] pt-4 text-sm font-bold text-brand">{item.isSample ? 'View demo details' : 'View equipment'}<ArrowUpRight size={17} /></Link></div>
    </div>
  </article>;
}

export function Results({ query, list = false, exclude, limit, home = false, showCount = false }: { query: string; list?: boolean; exclude?: string; limit?: number; home?: boolean; showCount?: boolean }) {
  const { items: all, loading, error, retry } = useEquipment(query);
  const items = all.filter(i => i.id !== exclude);
  if (loading) return <div role="status" aria-label="Loading equipment" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[1,2,3].map(n => <div key={n} className="surface animate-pulse overflow-hidden"><div className="aspect-[4/3] bg-[#e3eae4]" /><div className="grid gap-3 p-5"><div className="h-4 w-1/2 rounded bg-[#e3eae4]" /><div className="h-5 w-4/5 rounded bg-[#e3eae4]" /><div className="h-8 rounded bg-[#e3eae4]" /></div></div>)}</div>;
  if (error) return <div role="alert" className="surface p-6"><AlertCircle className="mb-3 text-amber-700" /><p className="font-semibold">{error}</p><button className="btn mt-4" onClick={retry}>Try again</button></div>;
  if (!items.length) return <EmptyState home={home} related={Boolean(exclude)} />;
  return <>
    {showCount && <p role="status" className="mb-4 text-sm text-slate-600">{items.length} {items.length === 1 ? 'listing' : 'listings'} found</p>}
    <div className={list ? 'grid gap-4' : 'grid gap-5 sm:grid-cols-2 xl:grid-cols-3'}>{items.slice(0, limit ?? items.length).map(item => <EquipmentCard key={item.id} item={item} list={list} />)}</div>
  </>;
}

let savedIds: Promise<string[]> | null = null;
addEventListener('auth', () => { savedIds = null; });
const getSaved = () => {
  savedIds ??= api('/saved').then((list: Item[]) => list.map(i => i.id)).catch(e => { savedIds = null; throw e; });
  return savedIds;
};

export function Heart({ id, iconOnly = false, initialSaved = false }: { id: string; iconOnly?: boolean; initialSaved?: boolean }) {
  const [on, setOn] = useState(initialSaved);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const loc = useLocation();
  useEffect(() => {
    let active = true;
    const update = () => {
      if (!localStorage.getItem('token')) { setOn(false); return; }
      getSaved().then(ids => { if (active) setOn(ids.includes(id)); }).catch(() => {});
    };
    update();
    addEventListener('wishlist-changed', update);
    addEventListener('auth', update);
    return () => { active = false; removeEventListener('wishlist-changed', update); removeEventListener('auth', update); };
  }, [id]);
  const toggle = async () => {
    if (!localStorage.getItem('token')) { location.assign('/renter?next=' + encodeURIComponent(loc.pathname + loc.search)); return; }
    setPending(true); setError('');
    try {
      const result = await api(`/saved/${id}`, {});
      setOn(Boolean(result.saved)); savedIds = null;
      dispatchEvent(new Event('wishlist-changed'));
    } catch { setError('Could not update wishlist.'); } finally { setPending(false); }
  };
  return <div className="relative inline-flex flex-col items-end">
    <button type="button" disabled={pending} onClick={toggle} aria-pressed={on} aria-label={on ? 'Remove from wishlist' : 'Save to wishlist'} className={`inline-flex items-center justify-center gap-2 rounded-xl border border-[#dce5de] bg-white font-bold ${on ? 'text-rose-600' : 'text-brand'} ${iconOnly ? 'size-10 shadow-sm' : 'min-h-11 px-3 text-sm'}`}><HeartIcon size={19} fill={on ? 'currentColor' : 'none'} />{!iconOnly && (on ? 'Saved' : 'Save')}</button>
    {error && <span role="status" className="mt-1 rounded-lg bg-white px-2 py-1 text-xs text-red-700 shadow-sm">{error}</span>}
  </div>;
}

export function OwnerContact({ item }: { item: Item }) {
  const [contact, setContact] = useState<{ name: string; phone: string } | null>(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  if (item.isSample) return null;
  const reveal = async () => {
    setMessage(''); setLoading(true);
    try { setContact(await api(`/equipment/${item.id}/contact`)); }
    catch (e: any) { setMessage(e.message || 'Could not load contact.'); }
    finally { setLoading(false); }
  };
  return <div className="surface p-5"><h3 className="font-bold">Owner contact</h3><p className="mt-1 subtle">Available after email verification. Use contact details only to arrange the rental.</p>
    {contact ? <p className="mt-3 flex items-center gap-2 text-sm font-semibold"><Phone size={17} />{contact.name}: {contact.phone}</p> : localStorage.getItem('token') ? <button className="btn-secondary mt-3" disabled={loading} onClick={reveal}> {loading ? 'Loading…' : 'Show owner contact'} <ExternalLink size={14} /></button> : <Link to={'/renter?next=' + encodeURIComponent('/item/' + item.id)} className="btn-secondary mt-3">Sign in to contact owner</Link>}
    {message && <p role="status" className="mt-2 text-sm text-red-700">{message}</p>}
  </div>;
}
