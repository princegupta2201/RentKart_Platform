import { useEffect, useState } from 'react';
import { api } from '../shared';

export default function Dashboard() {
  const [data, setData] = useState<any>(null);
  const [me, setMe] = useState<any>(null);
  const [msg, setMsg] = useState('');
  const load = () => Promise.all([api('/dashboard'), api('/profile')])
    .then(([d, p]) => { setData(d); setMe(p); }).catch(e => setMsg(e.message));
  useEffect(() => { load(); }, []);
  const act = (path: string, body: object | undefined, method: string) =>
    api(path, body, method).then(() => { setMsg('Saved.'); load(); }).catch(e => setMsg(e.message));
  if (!data || !me) return <main className="wrap mt-10">{msg || 'Loading…'}</main>;
  const lender = data.type === 'LENDER';
  const Btn = ({ label, onClick }: { label: string; onClick: () => void }) =>
    <button className="mr-4 font-semibold text-brand" onClick={onClick}>{label}</button>;
  const earned = data.bookings.filter((b: any) => b.status === 'COMPLETED').reduce((n: number, b: any) => n + b.rent, 0);
  return (
    <main className="wrap mt-10 grid gap-8 md:grid-cols-[300px_1fr]">
      <form className="grid content-start gap-3" onSubmit={e => { e.preventDefault(); act('/profile', Object.fromEntries(new FormData(e.currentTarget)), 'PUT'); }}>
        <h2 className="text-xl font-bold">My profile</h2>
        <p>{me.email}</p>
        {[['name', 'Full name'], ['phone', 'Mobile number'], ['locality', 'Locality'], ['pincode', 'Pincode'], ['address', 'Address']].map(([k, label]) =>
          <label key={k}>{label}<input name={k} className="field" defaultValue={me[k]} /></label>)}
        <button className="btn">Save profile</button>
      </form>
      <section>
        <p role="status">{msg}</p>
        <div className="mb-6 grid grid-cols-3 gap-3">
          {[[lender ? 'Listings' : 'Bookings', lender ? data.listings.length : data.bookings.length],
            ['Pending', data.bookings.filter((b: any) => b.status === 'REQUESTED').length],
            ['Confirmed', data.bookings.filter((b: any) => b.status === 'ACCEPTED').length]].map(([t, n]) =>
            <div key={t} className="rounded-xl bg-white p-4 ring-1 ring-slate-200"><p className="text-sm text-slate-600">{t}</p><strong className="text-2xl">{n}</strong></div>)}
        </div>
        {lender && <>
          <p className="mb-4">Rent from completed bookings: ₹{(earned / 100).toLocaleString('en-IN')}</p>
          <h2 className="text-xl font-bold">My listings</h2>
          {!data.listings.length && <p>No listings yet. Add one from Lender login.</p>}
          {data.listings.map((l: any) => <div key={l.id} className="border-b py-3">
            {l.title} ({l.status.toLowerCase()}) <br />
            {l.status === 'APPROVED' && <Btn label="Pause" onClick={() => act(`/listings/${l.id}`, { status: 'PAUSED' }, 'PATCH')} />}
            {l.status === 'PAUSED' && <Btn label="Resume" onClick={() => act(`/listings/${l.id}`, { status: 'APPROVED' }, 'PATCH')} />}
            <Btn label="Delete" onClick={() => act(`/listings/${l.id}`, undefined, 'DELETE')} />
          </div>)}
        </>}
        <h2 className="mt-6 text-xl font-bold">{lender ? 'Booking requests' : 'My bookings'}</h2>
        {!data.bookings.length && <p>No bookings yet.</p>}
        {data.bookings.map((b: any) => <div key={b.id} className="border-b py-3">
          <strong>{b.title}</strong>, {b.from} to {b.to}, ₹{b.rent / 100} <Status value={b.status} />
          {!lender && b.status === 'COMPLETED' && (b.reviewed ? <p>Review submitted.</p> :
            <form className="my-2 flex flex-wrap gap-2" onSubmit={e => { e.preventDefault(); act(`/bookings/${b.id}/review`, Object.fromEntries(new FormData(e.currentTarget)), 'POST'); }}>
              <select name="rating" className="field !w-auto" aria-label="Rating">{[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} ★</option>)}</select>
              <input name="text" className="field !w-64" placeholder="Write a review" minLength={5} required />
              <button className="btn">Submit</button>
            </form>)}
          {b.contact && <p>Contact: {b.contact}<br />Pickup: {b.pickup}</p>}
          <div>
            {lender && b.status === 'REQUESTED' && (['ACCEPTED', 'REJECTED'] as const).map(s =>
              <Btn key={s} label={s === 'ACCEPTED' ? 'Accept' : 'Reject'} onClick={() => act(`/bookings/${b.id}/decision`, { status: s }, 'PATCH')} />)}
            {lender && b.status === 'ACCEPTED' && <Btn label="Mark returned" onClick={() => act(`/bookings/${b.id}/status`, { status: 'COMPLETED' }, 'PATCH')} />}
            {!lender && ['REQUESTED', 'ACCEPTED'].includes(b.status) && <Btn label="Cancel" onClick={() => act(`/bookings/${b.id}/status`, { status: 'CANCELLED' }, 'PATCH')} />}
          </div>
        </div>)}
      </section>
    </main>
  );
}

function Status({ value }: { value: string }) {
  const map: Record<string, [string, string]> = {
    REQUESTED: ['Waiting for owner', 'bg-amber-100 text-amber-800'], ACCEPTED: ['Confirmed', 'bg-emerald-100 text-emerald-800'],
    COMPLETED: ['Completed', 'bg-slate-200 text-slate-800'], REJECTED: ['Rejected', 'bg-red-100 text-red-800'], CANCELLED: ['Cancelled', 'bg-red-100 text-red-800'],
  };
  const [label, color] = map[value] ?? [value, 'bg-slate-200'];
  return <span className={`ml-2 rounded-full px-2.5 py-0.5 text-xs font-semibold ${color}`}>{label}</span>;
}
