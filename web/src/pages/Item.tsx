import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api, Heart, Results } from '../shared';

export default function Item() {
  const { id } = useParams();
  const [item, setItem] = useState<any>(null);
  const [dates, setDates] = useState({ start: '', end: '' });
  const [msg, setMsg] = useState('');
  useEffect(() => {
    api(`/equipment/${id}?start=${dates.start}&end=${dates.end}`).then(setItem).catch(e => setMsg(e.message));
  }, [id, dates]);
  if (!item) return <main className="wrap mt-10">{msg || 'Loading…'}</main>;
  const inr = (p: number) => '₹' + (p / 100).toLocaleString('en-IN');
  return (
    <main className="wrap mt-10 grid gap-8 md:grid-cols-2">
      {item.images[0] ? <img src={item.images[0]} alt={item.title} className="rounded-xl" /> : <div className="grid aspect-[4/3] place-items-center rounded-xl bg-emerald-50">No photo</div>}
      <div className="grid content-start gap-3">
        <h1 className="text-3xl font-bold">{item.title}</h1>
        <Heart id={item.id} />
        <p>{item.description}</p>
        <p>Pickup area: {item.locality}, {item.city} {item.pincode}. The full address appears after the owner accepts.</p>
        <p><strong>{inr(item.daily)}</strong> per day. Deposit {inr(item.deposit)}.</p>
        <Calendar booked={item.booked} dates={dates} pick={setDates} />
        {item.rent && <p>Rent {inr(item.rent)} + deposit {inr(item.deposit)} = <strong>{inr(item.rent + item.deposit)}</strong>, paid to the owner at pickup.</p>}
        <button className="btn" onClick={() => api('/bookings', { equipmentId: id, startDate: dates.start, endDate: dates.end })
          .then(() => setMsg('Request sent. Track it in your dashboard.')).catch(e => setMsg(typeof e.message === 'string' ? e.message : 'Check the dates'))}>Request booking</button>
        <p role="status">{msg}</p>
      </div>
      <div className="md:col-span-2"><Extras item={item} /></div>
    </main>
  );
}

type Dates = { start: string; end: string };
function Calendar({ booked, dates, pick }: { booked: { from: string; to: string }[]; dates: Dates; pick: (d: Dates) => void }) {
  const [month, setMonth] = useState(0);
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth() + month, 1);
  const key = (d: Date) => d.toLocaleDateString('en-CA');
  const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const taken = (d: string) => booked.some(b => d >= b.from && d <= b.to);
  const choose = (d: string) => {
    const extend = dates.start && dates.start === dates.end && d > dates.start && !booked.some(b => b.from <= d && b.to >= dates.start);
    pick(extend ? { start: dates.start, end: d } : { start: d, end: d });
  };
  return (
    <div className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
      <div className="mb-2 flex justify-between font-semibold">
        <button onClick={() => setMonth(Math.max(0, month - 1))} aria-label="Previous month">‹</button>
        {first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
        <button onClick={() => setMonth(month + 1)} aria-label="Next month">›</button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-sm">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, n) => <b key={n}>{d}</b>)}
        {Array.from({ length: first.getDay() }, (_, n) => <span key={'x' + n} />)}
        {Array.from({ length: count }, (_, n) => {
          const d = key(new Date(first.getFullYear(), first.getMonth(), n + 1));
          const off = d < key(now) || taken(d), on = d >= dates.start && d <= dates.end;
          return <button key={d} disabled={off} onClick={() => choose(d)}
            className={`rounded-md py-1.5 ${on ? 'bg-brand text-white' : taken(d) ? 'bg-red-100 text-red-700 line-through' : off ? 'text-slate-300' : 'hover:bg-emerald-50'}`}>{n + 1}</button>;
        })}
      </div>
      <p className="mt-2 text-sm text-slate-600">Red dates are booked. Tap a start date, then an end date.</p>
    </div>
  );
}

function Extras({ item }: { item: { id: string; title: string; category: string } }) {
  const [reviews, setReviews] = useState<any[]>([]);
  const [recent, setRecent] = useState<{ id: string; title: string }[]>([]);
  useEffect(() => {
    api(`/equipment/${item.id}/reviews`).then(setReviews).catch(() => {});
    let old: { id: string; title: string }[] = [];
    try { old = JSON.parse(localStorage.getItem('recent') ?? '[]').filter((r: any) => r.id !== item.id); } catch {}
    setRecent(old);
    localStorage.setItem('recent', JSON.stringify([{ id: item.id, title: item.title }, ...old].slice(0, 4)));
  }, [item.id]);
  const average = reviews.reduce((n, r) => n + r.rating, 0) / reviews.length;
  return (
    <div className="grid gap-8">
      <section>
        <h2 className="text-xl font-bold">Reviews {reviews.length > 0 && `★ ${average.toFixed(1)} (${reviews.length})`}</h2>
        {!reviews.length && <p>No reviews yet.</p>}
        {reviews.map(r => <p key={r.id} className="border-b py-3"><strong>{r.authorName}</strong> {'★'.repeat(r.rating)}<br />{r.text}</p>)}
      </section>
      <section><h2 className="mb-3 text-xl font-bold">Similar equipment</h2>
        <Results query={`category=${encodeURIComponent(item.category)}`} exclude={item.id} /></section>
      {recent.length > 0 && <section><h2 className="text-xl font-bold">Recently viewed</h2>
        {recent.map(r => <a key={r.id} href={`/item/${r.id}`} className="mr-4 text-brand underline">{r.title}</a>)}</section>}
    </div>
  );
}
