import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarDays, ClipboardList, Package, Plus, UserRound, ArrowRight } from 'lucide-react';
import { api, inr, equipmentTitle, ContactBadges, type Item } from '../shared';

type Profile = { name:string; email:string; phone:string; locality:string; pincode:string; address:string; accountType:string };
type Booking = { id:string; title:string; status:string; rent:number; deposit:number; from:string; to:string; reviewed:boolean; contact:string|null; pickup:string|null; otherEmailVerified?:boolean; otherPhoneVerified?:boolean };
type Listing = Item & { status:string };
type DashboardData = { type:string; bookings:Booking[]; listings:Listing[] };
// A different view gets its own data state, so old requests cannot replace the new view.
export default function Dashboard() {
  const [params] = useSearchParams();
  const requested = params.get('view');
  const view = requested === 'lender' || requested === 'renter' ? requested : '';
  return <DashboardView key={view} view={view} />;
}
function DashboardView({view}:{view:'renter'|'lender'|''}) {
  const [data,setData] = useState<DashboardData|null>(null);
  const [me,setMe] = useState<Profile|null>(null);
  const [msg,setMsg] = useState('');
  const [error,setError] = useState(false);
  const [busy,setBusy] = useState(false);
  const [reviews,setReviews] = useState<Record<string,string[]>>({});
  const signedIn=Boolean(localStorage.getItem('token'));
  const load = async (signal?:AbortSignal) => {
    try {
      const [d,p] = await Promise.all([api('/dashboard'+(view?'?view='+view:''),undefined,'GET',signal),api('/profile',undefined,'GET',signal)]);
      if(!signal?.aborted){setData(d);setMe(p);}
    } catch(e:any){if(!signal?.aborted){setError(true);setMsg(e.message || 'Could not load your dashboard.');}}
  };
  useEffect(()=>{const abort=new AbortController();if(signedIn) load(abort.signal);return ()=>abort.abort()},[signedIn]);
  const act = async(path:string,body:object|undefined,method:string)=>{
    if(busy)return;setBusy(true);setMsg('');setError(false);
    try{await api(path,body,method);setMsg('Changes saved.');await load();}catch(e:any){setError(true);setMsg(e.message || 'Request failed.');}
    finally{setBusy(false)}
  };
  const recheck = async (id: string) => {
    if (busy) return;
    setBusy(true); setMsg(''); setError(false);
    try {
      const result = await api('/listings/'+encodeURIComponent(id)+'/recheck', {});
      setReviews(old => ({...old, [id]: result.review?.reasons ?? []}));
      if (result.status === 'APPROVED') setMsg('Your listing passed the checks and is now published.');
      await load();
    } catch(e:any) { setError(true); setMsg(e.message || 'Unable to check listing.'); }
    finally { setBusy(false); }
  };
  if(!signedIn) return <main className="wrap py-14"><div className="surface p-8"><h1 className="text-2xl font-bold">Your dashboard</h1><p className="mt-2 subtle">Sign in to manage rentals and listings.</p><Link to={'/renter?next='+encodeURIComponent('/dashboard'+(view?'?view='+view:''))} className="btn mt-5">Sign in</Link></div></main>;
  if(!data||!me)return <main className="wrap py-14"><div className="surface p-8"><p role="status">{msg || 'Loading dashboard…'}</p>{msg&&<div className="mt-4 flex gap-2"><button className="btn" onClick={()=>{setMsg('');load()}}>Try again</button><Link to="/renter" className="btn-secondary">Account</Link></div>}</div></main>;
  const lender=data.type==='LENDER';
  const earned=data.bookings.filter(b=>b.status==='COMPLETED').reduce((n,b)=>n+b.rent,0);
  const action=(label:string,task:()=>void,destructive=false)=><button type="button" disabled={busy} onClick={task} className={`rounded-xl border px-4 py-2.5 text-sm font-bold ${destructive?'border-red-200 text-red-700 hover:bg-red-50':'border-[#dce5de] text-brand hover:bg-[#edf3ee]'}`}>{label}</button>;
  return <main className="wrap py-9 sm:py-14">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">{lender?'Lender':'Renter'} dashboard</p><h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">Welcome, {me.name}</h1><p className="mt-3 subtle">Manage your equipment, bookings and account.</p></div><Link to={lender?'/lender':'/search'} className="btn">{lender?<Plus size={18}/>:<ArrowRight size={18}/>} {lender?'New listing':'Browse equipment'}</Link></div>
    <nav aria-label="Dashboard view" className="mt-6 inline-flex gap-1 rounded-2xl border border-[#dce5de] bg-white p-1">
      <Link to="/dashboard?view=renter" aria-current={!lender?'page':undefined} className={`rounded-xl px-5 py-2.5 text-sm font-bold ${!lender?'bg-brand text-white':'text-slate-600 hover:bg-paper'}`}>Renting</Link>
      <Link to="/dashboard?view=lender" aria-current={lender?'page':undefined} className={`rounded-xl px-5 py-2.5 text-sm font-bold ${lender?'bg-brand text-white':'text-slate-600 hover:bg-paper'}`}>Lending</Link>
    </nav>
    <div className="mt-7 grid grid-cols-3 gap-2 sm:gap-4">
      {[{t:lender?'My listings':'My bookings',n:lender?data.listings.length:data.bookings.length,Icon:Package},{t:'Pending requests',n:data.bookings.filter(b=>b.status==='REQUESTED').length,Icon:ClipboardList},{t:'Confirmed',n:data.bookings.filter(b=>b.status==='ACCEPTED').length,Icon:CalendarDays}].map(({t,n,Icon})=><div key={t} className="surface min-w-0 p-3 sm:p-5"><span className="grid size-9 place-items-center rounded-xl bg-[#edf3ee] text-brand"><Icon size={19}/></span><p className="mt-3 text-xs text-slate-600 sm:text-sm">{t}</p><strong className="mt-1 block text-2xl font-extrabold sm:text-3xl">{n}</strong></div>)}
    </div>
    {msg&&<p role="status" className={`mt-5 rounded-xl p-4 text-sm ${error?'bg-red-50 text-red-800':'bg-emerald-50 text-brand'}`}>{msg}</p>}
    <div className="mt-7 grid items-start gap-6 lg:grid-cols-[minmax(250px,320px)_1fr]">
      <form className="surface grid content-start gap-4 p-5 sm:p-6" onSubmit={e=>{e.preventDefault();act('/profile',Object.fromEntries(new FormData(e.currentTarget)),'PUT')}}>
        <div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-xl bg-[#eaf2ec] text-brand"><UserRound size={22}/></span><div><h2 className="text-lg font-bold">My profile</h2><p className="text-xs break-all text-slate-600">{me.email}</p></div></div>
        {([['name','Full name'],['phone','Mobile number'],['locality','Locality'],['pincode','Pincode'],['address','Address']] as const).map(([k,label])=><label key={k} className="field-label">{label}<input name={k} className="field" defaultValue={me[k]} required={k==='name'||k==='phone'} type={k==='phone'?'tel':'text'} inputMode={k==='phone'||k==='pincode'?'numeric':undefined} pattern={k==='phone'?'[6-9][0-9]{9}':k==='pincode'?'([0-9]{6})?':undefined}/></label>)}
        <button className="btn" disabled={busy}>Save profile</button><Link to="/verification" className="btn-secondary">Trust &amp; verification</Link><p className="text-xs text-slate-500">Changing your mobile number removes its confirmation.</p>
      </form>
      <div className="grid min-w-0 gap-6">
        {lender&&<section className="surface p-5 sm:p-6"><div className="flex items-center justify-between gap-3"><h2 className="text-xl font-bold">My listings</h2><Link className="text-sm font-bold text-brand" to="/lender">Add listing</Link></div><p className="mt-2 subtle">Rental charges from completed bookings: <strong>{inr(earned)}</strong></p>
        {!data.listings.length&&<p className="mt-5 rounded-xl bg-paper p-4 text-sm text-slate-600">You haven't created any equipment listings yet.</p>}
        {data.listings.map(l=><article key={l.id} className="mt-4 rounded-xl border border-[#dce5de] p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold">{equipmentTitle(l)}</h3><Status value={l.status}/></div><p className="mt-2 text-sm text-slate-600">{inr(l.daily)} per day</p><div className="mt-4 flex flex-wrap gap-2">
          {l.status==='APPROVED'&&action('Pause',()=>act(`/listings/${l.id}`,{status:'PAUSED'},'PATCH'))}
          {l.status==='PAUSED'&&action('Resume',()=>act(`/listings/${l.id}`,{status:'APPROVED'},'PATCH'))}
          {action('Delete',()=>{if(confirm('Delete this listing? This cannot be undone.'))act(`/listings/${l.id}`,undefined,'DELETE')},true)}
          {l.status==='PENDING'&&<>{action('Run automatic checks',()=>recheck(l.id))}<Link to={'/lender?edit='+encodeURIComponent(l.id)} className="rounded-xl border border-[#dce5de] px-4 py-2.5 text-sm font-bold text-brand">Edit listing</Link></>}
        </div>{l.status==='PENDING'&&Boolean(reviews[l.id]?.length)&&<div role="status" className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900"><strong>Action needed before publishing</strong><ul className="mt-2 list-disc space-y-1 pl-5">{reviews[l.id].map(reason=><li key={reason}>{reason}</li>)}</ul></div>}</article>)}</section>}
        <section className="surface p-5 sm:p-6"><h2 className="text-xl font-bold">{lender?'Booking requests':'My bookings'}</h2>
          {!data.bookings.length&&<div className="mt-5 rounded-xl bg-paper p-5"><p className="font-semibold">No bookings yet</p><p className="mt-1 subtle">{lender?'New rental requests will appear here.':'Find equipment and request the rental dates you need.'}</p>{!lender&&<Link className="mt-4 inline-block text-sm font-bold text-brand" to="/search">Browse equipment →</Link>}</div>}
          {data.bookings.map(b=><article key={b.id} className="mt-4 rounded-xl border border-[#dce5de] p-4 sm:p-5"><div className="flex flex-wrap items-start justify-between gap-2"><h3 className="text-lg font-bold">{b.title}</h3><Status value={b.status}/></div><p className="mt-3 flex items-center gap-2 text-sm text-slate-600"><CalendarDays size={17} className="text-brand"/>{b.from} to {b.to}</p><div className="mt-4 grid grid-cols-2 gap-4 rounded-xl bg-paper p-3 text-sm"><div><p className="text-xs text-slate-500">Rental charge</p><strong>{inr(b.rent)}</strong></div><div><p className="text-xs text-slate-500">Refundable deposit</p><strong>{inr(b.deposit)}</strong></div></div>
          {(b.otherEmailVerified||b.otherPhoneVerified)&&<div className="mt-3"><p className="mb-1 text-xs text-slate-500">{lender?'Renter':'Owner'} contact checks</p><ContactBadges emailVerified={b.otherEmailVerified} phoneVerified={b.otherPhoneVerified}/></div>}
          {b.contact&&<div className="mt-4 border-l-2 border-brand pl-3 text-sm leading-relaxed break-words"><strong>Rental contact</strong><p>{b.contact}</p><p className="mt-1">{b.pickup}</p></div>}
          <div className="mt-4 flex flex-wrap gap-2">
            {lender&&b.status==='REQUESTED'&&<>{action('Accept',()=>act(`/bookings/${b.id}/decision`,{status:'ACCEPTED'},'PATCH'))}{action('Reject',()=>{if(confirm('Reject this rental request?'))act(`/bookings/${b.id}/decision`,{status:'REJECTED'},'PATCH')},true)}</>}
            {lender&&b.status==='ACCEPTED'&&action('Mark returned',()=>{if(confirm('Confirm the equipment has actually been returned?'))act(`/bookings/${b.id}/status`,{status:'COMPLETED'},'PATCH')})}
            {!lender&&['REQUESTED','ACCEPTED'].includes(b.status)&&action('Cancel request',()=>{if(confirm('Cancel this rental request?'))act(`/bookings/${b.id}/status`,{status:'CANCELLED'},'PATCH')},true)}
          </div>
          {!lender&&b.status==='COMPLETED'&&(b.reviewed?<p className="mt-3 text-sm font-semibold text-brand">Review submitted.</p>:<form className="mt-5 grid gap-3 border-t border-[#dce5de] pt-4" onSubmit={e=>{e.preventDefault();act(`/bookings/${b.id}/review`,Object.fromEntries(new FormData(e.currentTarget)),'POST')}}><h4 className="font-bold">Review your rental</h4><label className="field-label">Rating<select name="rating" className="field">{[5,4,3,2,1].map(n=><option key={n} value={n}>{n} / 5</option>)}</select></label><label className="field-label">Your review<textarea name="text" minLength={5} maxLength={500} required className="field" placeholder="Describe your experience"/></label><button className="btn" disabled={busy}>Submit review</button></form>)}
          </article>)}
        </section>
      </div>
    </div>
  </main>;
}
function Status({value}:{value:string}){
  const map:Record<string,[string,string]>={REQUESTED:['Waiting for owner','bg-amber-50 text-amber-800'],ACCEPTED:['Confirmed','bg-emerald-50 text-brand'],COMPLETED:['Completed','bg-slate-100 text-slate-700'],REJECTED:['Rejected','bg-red-50 text-red-800'],CANCELLED:['Cancelled','bg-red-50 text-red-800'],PENDING:['Not published','bg-amber-50 text-amber-800'],APPROVED:['Published','bg-emerald-50 text-brand'],PAUSED:['Paused','bg-slate-100 text-slate-700'],SUSPENDED:['Suspended','bg-red-50 text-red-800']};
  const [label,color]=map[value]??[value,'bg-slate-100 text-slate-700'];
  return <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${color}`}>{label}</span>;
}
