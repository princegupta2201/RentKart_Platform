import { useEffect, useState, type FormEvent } from 'react';
import { ImagePlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api, categories } from '../shared';

type Me = { name: string; accountType: string; emailVerified: boolean; phoneVerified: boolean };

export default function Account({ type }: { type: 'LENDER' | 'RENTER' }) {
  const [me, setMe] = useState<Me | null>(null);
  const [signup, setSignup] = useState(false);
  const [msg, setMsg] = useState('');
  const load = () => api('/me').then(setMe).catch(() => setMe(null));
  useEffect(() => { if (localStorage.getItem('token')) load(); }, []);
  const run = (task: () => Promise<unknown>) => { setMsg(''); task().catch(e => setMsg(e.message)); };
  const values = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)) as Record<string, any>; };
  const logout = () => { localStorage.removeItem('token'); setMe(null); setMsg(''); dispatchEvent(new Event('auth')); };
  const role = type === 'LENDER' ? 'Lender' : 'Renter';
  let body;

  if (!me || me.accountType !== type) body = (
    <form className="grid gap-3" onSubmit={e => { const v = values(e); run(async () => {
      const d = await api(signup ? '/auth/register' : '/auth/login', { ...v, accountType: type });
      localStorage.setItem('token', d.token); dispatchEvent(new Event('auth')); await load();
    }); }}>
      {signup && <><input name="name" className="field" placeholder="Full name" required />
        <input name="phone" className="field" placeholder="10-digit mobile number" required /></>}
      <input name="email" type="email" className="field" placeholder="Email (your login ID)" required />
      <input name="password" type="password" minLength={8} className="field" placeholder="Password (8+ characters)" required />
      <button className="btn">{signup ? 'Sign up' : 'Log in'}</button>
      <button type="button" className="text-brand" onClick={() => setSignup(!signup)}>{signup ? 'I already have an account' : 'Create an account'}</button>
    </form>
  );
  else if (!me.emailVerified) body = <Verify done={load} />;
  else if (type === 'RENTER') body = <p>Welcome, {me.name}. Your email is verified. <Link to="/search" className="text-brand">Browse equipment</Link> to see owner contacts.</p>;
  else body = (
    <form className="grid gap-3" onSubmit={e => { const form = e.currentTarget, v = values(e); run(async () => {
      const { url } = await api('/upload', v.photo);
      await api('/equipment', { title: v.title, description: v.description, category: v.category, locality: v.locality, address: v.address, pincode: v.pincode,
        daily: Math.round(v.daily * 100), deposit: Math.round(v.deposit * 100), images: [url] });
      form.reset(); setMsg('Listing saved.');
    }); }}>
      <h2 className="font-bold">List your equipment</h2>
      <input name="title" className="field" placeholder="Item name" minLength={3} required />
      <textarea name="description" className="field" placeholder="Description (20+ characters)" minLength={20} required />
      <select name="category" className="field">{categories.map(([c]) => <option key={c}>{c}</option>)}</select>
      <input name="locality" className="field" placeholder="Locality in Bhopal" required />
      <input name="address" className="field" placeholder="Full pickup address" minLength={10} required />
      <input name="pincode" className="field" placeholder="Pincode" pattern="\d{6}" required />
      <input name="daily" type="number" min="1" className="field" placeholder="Charge per day (₹)" required />
      <input name="deposit" type="number" min="0" className="field" placeholder="Refundable deposit (₹)" required />
      <PhotoInput key={msg} />
      <button className="btn">Publish listing</button>
    </form>
  );

  return (
    <main className="mx-auto mt-10 max-w-md px-5">
      <h1 className="mb-5 text-2xl font-bold">{role} account</h1>
      {me && me.accountType !== type && <p className="mb-3">You are logged in as a {me.accountType.toLowerCase()}. Log in below to switch.</p>}
      {body}
      {msg && <p role="status" className="mt-3">{msg}</p>}
      {me && <button className="mt-6 text-slate-600 underline" onClick={logout}>Log out</button>}
    </main>
  );
}

function Verify({ done }: { done: () => void }) {
  const [msg, setMsg] = useState('Sending a code to your email…');
  const send = () => api('/otp/send', {})
    .then(d => setMsg(d.sent ? 'Code sent. Check your inbox and spam folder.' : 'Test mode: the code is in the backend terminal.'))
    .catch(e => setMsg(e.message));
  useEffect(() => { send(); }, []);
  return (
    <div className="grid gap-3">
      <input className="field text-center text-2xl tracking-[.5em]" inputMode="numeric" maxLength={6} placeholder="000000" aria-label="6-digit code"
        onChange={e => { if (e.target.value.length === 6) api('/otp/verify', { code: e.target.value }).then(done).catch(x => setMsg(x.message)); }} />
      <p role="status">{msg}</p>
      <button className="text-brand" onClick={send}>Send a new code</button>
    </div>
  );
}

function PhotoInput() {
  const [url, setUrl] = useState('');
  return (
    <label onReset={() => setUrl('')} className="relative grid h-48 cursor-pointer place-items-center overflow-hidden rounded-xl border-2 border-dashed border-brand/50 bg-emerald-50 text-center">
      {url ? <img src={url} alt="Selected photo" className="h-full w-full object-cover" />
        : <span className="text-brand"><ImagePlus className="mx-auto mb-2" size={32} /><strong>Upload picture</strong><br />JPG or PNG, up to 3 MB</span>}
      <input name="photo" type="file" accept="image/jpeg,image/png" required className="absolute inset-0 opacity-0"
        onChange={e => setUrl(e.target.files?.[0] ? URL.createObjectURL(e.target.files[0]) : '')} />
    </label>
  );
}
