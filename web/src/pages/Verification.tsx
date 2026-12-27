import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock3, Mail, Phone, ShieldCheck } from 'lucide-react';
import { api } from '../shared';

type Trust = { emailVerified:boolean; phone:string; phoneVerified:boolean; state:string; requestedAt:string|null; reviewedAt:string|null; expiresAt:string|null; nextRequestAt:string|null; reference:string|null };
const date = (d:string|null) => d ? new Date(d).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'}) : '';
export default function Verification() {
  const [data,setData]=useState<Trust|null>(null);
  const [consent,setConsent]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const signedIn=Boolean(localStorage.getItem('token'));
  const load=async(signal?:AbortSignal)=>{
    try {const d=await api('/verification',undefined,'GET',signal);if(!signal?.aborted){setData(d);setError('');}}
    catch(e:any){if(!signal?.aborted)setError(e.message || 'Could not load verification.');}
  };
  useEffect(()=>{const ac=new AbortController();if(signedIn)load(ac.signal);return()=>ac.abort()},[signedIn]);
  const act=async(path:string,body:object)=>{
    setBusy(true);setError('');
    try {await api(path,body);setConsent(false);await load();dispatchEvent(new Event('auth'));}
    catch(e:any){setError(e.message||'Unable to update request.');}
    finally{setBusy(false)}
  };
  const heading=<div className="mb-8"><Link to="/dashboard" className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-brand"><ArrowLeft size={16}/> Dashboard</Link><h1 className="text-3xl font-extrabold sm:text-4xl">Trust & verification</h1><p className="mt-3 subtle">Manage your contact verification for renting and lending.</p></div>;
  if(!signedIn)return <main className="wrap py-10">{heading}<div className="surface p-7"><p>Sign in to manage your verification.</p><Link to="/renter?next=%2Fverification" className="btn mt-4">Sign in</Link></div></main>;
  if(!data)return <main className="wrap py-10">{heading}<div className="surface p-7" role="status"><p>{error||'Loading verification…'}</p>{error&&<button className="btn mt-4" onClick={()=>load()}>Try again</button>}</div></main>;
  const validPhone=/^[6-9]\d{9}$/.test(data.phone);
  const pending=data.state==='PENDING' && Boolean(data.reference);
  const waiting=Boolean(data.nextRequestAt && +new Date(data.nextRequestAt)>Date.now());
  const stateLabel=data.phoneVerified?'Confirmed by staff':pending?'Awaiting callback':data.state==='DECLINED'?'Not confirmed':data.state==='EXPIRED'?'Request expired':'Not confirmed';
  return <main className="wrap py-10 sm:py-14"><div className="mx-auto max-w-4xl">{heading}
    <div className="grid gap-5">
      <section className="surface p-5 sm:p-7"><div className="flex flex-wrap items-start justify-between gap-4"><div className="flex items-center gap-3"><span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#eaf2ec] text-brand"><Mail size={24}/></span><div><h2 className="text-xl font-bold">Email address</h2><p className="mt-1 text-sm text-slate-600">Required for rental requests and equipment listings.</p></div></div><span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${data.emailVerified?'bg-emerald-50 text-brand':'bg-amber-50 text-amber-900'}`}>{data.emailVerified?<CheckCircle2 size={15}/>:<Clock3 size={15}/>} {data.emailVerified?'Email verified':'Verification needed'}</span></div>
      {!data.emailVerified&&<Link to="/renter?next=%2Fverification" className="btn mt-5">Verify email</Link>}</section>
      <section className="surface p-5 sm:p-7"><div className="flex flex-wrap items-start justify-between gap-4"><div className="flex items-center gap-3"><span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#eaf2ec] text-brand"><Phone size={23}/></span><div><h2 className="text-xl font-bold">Mobile number</h2><p className="mt-1 text-sm text-slate-600">{validPhone?'+91 '+data.phone:'No valid mobile number saved'}</p></div></div><span className={`rounded-full px-3 py-1.5 text-xs font-bold ${data.phoneVerified?'bg-emerald-50 text-brand':'bg-amber-50 text-amber-900'}`}>{stateLabel}</span></div>
        <p className="mt-4 text-sm leading-relaxed text-slate-600">Optional contact confirmation by a RentKart reviewer. Changing your mobile number removes its confirmation.</p>
        {data.phoneVerified?<div className="mt-5 rounded-xl bg-[#edf3ee] p-4 text-brand"><p className="font-bold">Your number was confirmed by staff.</p><p className="mt-1 text-sm">{data.reviewedAt&&'Confirmed '+date(data.reviewedAt)+'.'} This is not proof of identity.</p></div>:pending?<div className="mt-5 grid gap-4 rounded-2xl border border-[#dce5de] bg-paper p-4 sm:p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-900"><Clock3 size={18}/> Callback requested</div><p className="text-sm leading-relaxed">When a RentKart reviewer calls the number above about this request, read the dedicated callback reference below. It expires {date(data.expiresAt)}. Callback times depend on staff availability.</p>
          <div className="rounded-xl bg-white p-4 text-center"><p className="text-xs font-semibold text-slate-600">Callback reference (not a sign-in code)</p><p className="mt-2 break-all font-mono text-2xl font-bold tracking-widest text-brand">{data.reference}</p></div>
          <p className="text-xs text-slate-600">Never share your password or email sign-in/verification code. You can cancel this request at any time before confirmation.</p><button disabled={busy} className="btn-secondary" onClick={()=>act('/verification/cancel',{})}>Cancel callback request</button>
        </div>:<div className="mt-5 grid gap-3">
          {!data.emailVerified?<p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Verify your email first.</p>:!validPhone?<Link to="/dashboard" className="btn-secondary">Add mobile number in profile</Link>:waiting?<p className="rounded-xl bg-paper p-3 text-sm">You may request another callback after {date(data.nextRequestAt)}.</p>:<>
            <label className="flex items-start gap-3 rounded-xl border border-[#dce5de] p-4 text-sm leading-relaxed"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} className="mt-1 size-4 accent-[#226e49]"/> I agree to be contacted by RentKart staff at my saved mobile number for this confirmation request.</label>
            <button disabled={!consent||busy} className="btn" onClick={()=>act('/verification/request',{consent:true})}>{busy?'Submitting…':'Request verification callback'}</button>
          </>}
        </div>}
        <div className="mt-5 flex flex-wrap gap-3"><Link to="/dashboard" className="text-sm font-bold text-brand">Edit mobile number</Link><button onClick={()=>load()} className="text-sm font-bold text-brand" disabled={busy}>Refresh status</button></div>
      </section>
      {error&&<p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p>}
      <section className="rounded-2xl border border-[#dce5de] bg-[#edf3ee] p-5"><h2 className="flex items-center gap-2 text-lg font-bold text-brand"><ShieldCheck size={22}/> What verification means</h2><p className="mt-2 text-sm leading-relaxed text-slate-700">Email verification confirms access to the email address. Mobile confirmation records a staff callback check. Neither verifies a person's legal identity, equipment ownership, or payment safety. RentKart does not collect identity documents in this flow.</p><Link to="/help" className="mt-3 inline-block text-sm font-bold text-brand underline">Rental safety information</Link></section>
    </div></div></main>;
}
