import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Eye, EyeOff, Mail, Package, Search, CalendarDays, ClipboardList } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../shared';
import ListingForm from './ListingForm';

type Me = { name: string; accountType: string; emailVerified: boolean; phoneVerified: boolean };
function safeNext(raw: string | null) {
  return raw && /^\/(?![\/\\])/.test(raw) ? raw : '';
}

export default function Account({ type }: { type: 'LENDER' | 'RENTER' }) {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [me, setMe] = useState<Me | null>(null);
  const [checking, setChecking] = useState(Boolean(localStorage.getItem('token')));
  const [showPassword, setShowPassword] = useState(false);
  const [msg, setMsg] = useState('');
  const [success, setSuccess] = useState(false);
  const [busy, setBusy] = useState(false);
  const signup = params.get('mode') === 'signup';
  const lender = type === 'LENDER';
  const editId = lender ? params.get('edit') : null;
  const next = safeNext(params.get('next'));
  const load = async () => {
    try {
      const u: Me = await api('/me');
      setMe(u);
      dispatchEvent(new Event('auth'));
      if (next && u.emailVerified) navigate(next, { replace: true });
    } catch { setMe(null); }
    finally { setChecking(false); }
  };
  useEffect(() => { if (localStorage.getItem('token')) load(); else setChecking(false); }, []);
  const run = async (task: () => Promise<unknown>) => {
    if (busy) return;
    setMsg(''); setSuccess(false); setBusy(true);
    try { await task(); } catch (e: any) { setMsg(e.message || 'Please try again.'); }
    finally { setBusy(false); }
  };
  const values = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)) as Record<string, any>; };
  const logout = () => { localStorage.removeItem('token'); setMe(null); setMsg(''); dispatchEvent(new Event('auth')); };
  const changeMode = () => {
    const p = new URLSearchParams(params);
    signup ? p.delete('mode') : p.set('mode','signup');
    setParams(p); setMsg('');
  };

  const listing = Boolean(me?.emailVerified && lender);
  let body;
  if (checking) body = <div role="status" className="p-8 text-center text-slate-600">Checking your account…</div>;
  else if (!me) body = (
    <form className="grid gap-4" onSubmit={e => { const v = values(e); run(async () => {
      const d = await api(signup ? '/auth/register' : '/auth/login', { ...v, email: String(v.email).trim(), ...(signup ? { accountType: type } : {}) });
      localStorage.setItem('token', d.token); await load();
    }); }}>
      {signup && <>
        <label className="field-label" htmlFor="full-name">Full name<input id="full-name" name="name" className="field" placeholder="Your full name" autoComplete="name" required minLength={2} /></label>
        <label className="field-label" htmlFor="phone">Mobile number<input id="phone" name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" pattern="[6-9][0-9]{9}" maxLength={10} className="field" placeholder="10-digit mobile number" required /></label>
      </>}
      <label className="field-label" htmlFor="email">Email address<input id="email" name="email" type="email" autoComplete="email" className="field" placeholder="you@example.com" required /></label>
      <label className="field-label" htmlFor="password">Password
        <span className="relative flex items-center"><input id="password" name="password" type={showPassword ? 'text' : 'password'} minLength={signup ? 8 : undefined} maxLength={signup ? 72 : undefined} autoComplete={signup ? 'new-password' : 'current-password'} className="field pr-12!" placeholder={signup ? 'At least 8 characters' : 'Your password'} required /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-2 grid size-10 place-items-center text-slate-500" onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={20} /> : <Eye size={20} />}</button></span>
      </label>
      <button className="btn min-h-12" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'} {!busy && <ArrowRight size={17} />}</button>
      <p className="text-center text-sm text-slate-600">{signup ? 'Already have an account?' : 'New to RentKart?'} <button type="button" className="font-bold text-brand" onClick={changeMode}>{signup ? 'Sign in' : 'Create one'}</button></p>
      {signup && <p className="text-xs leading-relaxed text-slate-500">Your email is used to sign in and verify your account. Review the <Link to="/help" className="font-semibold text-brand underline">rental help and safety information</Link> before renting or listing equipment.</p>}
    </form>
  );
  else if (!me.emailVerified) body = <Verify done={load} />;
  else if (!lender) body = <div className="grid gap-4"><div className="flex items-center gap-3 rounded-2xl bg-[#eaf2ec] p-4 text-brand"><CheckCircle2 size={24} /><div><p className="font-bold">Email verified</p><p className="text-sm">Your account is ready to rent and lend.</p></div></div><p className="text-sm text-slate-600">Find equipment and request your rental dates, or track your existing bookings.</p><Link to="/search" className="btn">Browse equipment <ArrowRight size={17} /></Link><Link to="/dashboard?view=renter" className="btn-secondary">My rentals</Link><Link to="/dashboard?view=lender" className="btn-secondary">My listings</Link><Link to="/lender" className="text-center text-sm font-bold text-brand">List your own equipment →</Link><Link to="/verification" className="btn-secondary">Trust &amp; verification</Link></div>;
  else body = <ListingForm key={editId || 'new'} editId={editId} />;
  const formHeading = checking ? 'Your account' : listing ? (editId ? 'Edit listing' : 'Create a listing') : me ? (me.emailVerified ? `Welcome, ${me.name}` : 'Verify your email') : signup ? 'Create your RentKart account' : 'Sign in to RentKart';
  return <main className="wrap py-8 sm:py-12">
    <div className={`mx-auto grid overflow-hidden rounded-[28px] border border-[#dce5de] bg-white ${listing ? 'max-w-5xl lg:grid-cols-[.75fr_1.25fr]' : 'max-w-5xl lg:grid-cols-2'}`}>
      <aside className="flex flex-col justify-between bg-[#142b23] p-7 text-white sm:p-11"><div><span className="text-sm font-bold text-emerald-200">{lender ? 'For equipment owners' : 'For renters'}</span><h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight sm:text-[2.7rem]">{lender ? 'Give your equipment more work.' : 'Get the tools to get things done.'}</h1><p className="mt-4 max-w-sm text-sm leading-relaxed text-[#c7d8ce]">{lender ? 'Create a listing, choose your rates and manage rental requests on your terms.' : 'Find equipment near you, choose your rental dates and manage your requests in one place.'}</p>
        <div className="mt-7 grid gap-4 text-sm text-[#d4e3d9]">{(lender ? [[Package,'List your equipment'],[CalendarDays,'Manage availability'],[ClipboardList,'Accept or reject requests']] : [[Search,'Browse local equipment'],[CalendarDays,'Select your rental dates'],[ClipboardList,'Manage your bookings']]).map(([Icon, title]: any) => <div key={title} className="flex items-center gap-3"><Icon size={19} className="text-emerald-200" /> {title}</div>)}</div></div>
        <Link to={lender ? '/renter' : '/lender'} className="mt-9 border-t border-white/20 pt-5 text-sm font-bold text-white hover:text-emerald-200">{lender ? 'Switch to renting' : 'Switch to lending'} <span className="inline-block">→</span></Link>
      </aside>
      <div className="min-w-0 p-6 sm:p-10 lg:p-11"><h2 className="text-2xl font-extrabold sm:text-3xl">{formHeading}</h2><p className="mt-2 mb-7 text-sm text-slate-600">{listing ? 'Provide accurate information about the item and its price.' : 'One account for renting and lending. Use the same email and password for both.'}</p>{body}
        {msg && <p role="status" className={`mt-5 rounded-xl p-3 text-sm ${success ? 'bg-emerald-50 text-brand' : 'bg-red-50 text-red-800'}`}>{msg}</p>}
        {me && <button onClick={logout} className="mt-5 text-sm font-bold text-slate-600 hover:text-brand">Sign out</button>}
      </div></div>
  </main>;
}

function Verify({ done }: { done: () => void }) {
  const [msg, setMsg] = useState('Requesting your verification code…');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [sentAt, setSentAt] = useState(0);
  const send = async () => {
    setBusy(true); setMsg('');
    try {
      const d = await api('/otp/send', {});
      if (d.alreadyVerified) { done(); return; }
      setSentAt(Date.now());
      setMsg(d.sent ? 'Code sent. Check your inbox and spam folder.' : 'Development mode: check the backend terminal for the test code.');
    } catch (e: any) { setMsg(e.message || 'Unable to send a code.'); }
    finally { setBusy(false); }
  };
  useEffect(() => { send(); }, []);
  return <form className="grid gap-4" onSubmit={async e => { e.preventDefault(); setBusy(true); try { await api('/otp/verify',{code}); done(); } catch (e: any) { setMsg(e.message); } finally { setBusy(false); } }}>
    <Mail size={34} className="text-brand" /><p className="subtle">Enter the six-digit verification code sent to your account email.</p>
    <label className="field-label">Verification code<input autoComplete="one-time-code" className="field text-center text-2xl tracking-[.35em]" inputMode="numeric" maxLength={6} pattern="[0-9]{6}" placeholder="000000" value={code} onChange={e => setCode(e.target.value.replace(/\D/g,''))} required /></label>
    <p role="status" className="text-sm leading-relaxed text-slate-600">{msg}</p><button className="btn" disabled={busy || code.length !== 6}>Verify email</button>
    <button type="button" className="text-sm font-bold text-brand" disabled={busy} onClick={() => Date.now() - sentAt < 60_000 ? setMsg('Please wait a minute before requesting another code.') : send()}>Send a new code</button>
  </form>;
}
