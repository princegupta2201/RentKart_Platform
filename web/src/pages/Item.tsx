import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, ChevronLeft, ChevronRight, CheckCircle2, MapPin, Shield, Star } from 'lucide-react';
import { api, Heart, Results, EquipmentImage, inr, equipmentTitle, OwnerContact, ContactBadges, type Item as Equipment } from '../shared';

type Dates = { start: string; end: string };
type Detail = Equipment & { description: string; pincode: string; weekly?: number | null; monthly?: number | null; booked: { from: string; to: string }[]; rent: number | null };
const todayIndia = () => {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const pick = (k: string) => parts.find(p => p.type === k)?.value;
  return `${pick('year')}-${pick('month')}-${pick('day')}`;
};
const keyOf = (d: Date) => d.toISOString().slice(0,10);
const daysBetween = (dates: Dates) => Math.round((+new Date(dates.end) - +new Date(dates.start)) / 86_400_000) + 1;

export default function Item() {
  const { id } = useParams();
  const [item,setItem] = useState<Detail | null>(null);
  const [error,setError] = useState('');
  const [dates,setDates] = useState<Dates>({start:'',end:''});
  const [quote,setQuote] = useState<{key:string;rent:number} | null>(null);
  const [quoteError,setQuoteError] = useState('');
  const [msg,setMsg] = useState('');
  const [sending,setSending] = useState(false);
  const [requested,setRequested] = useState(false);
  const [attempt,setAttempt] = useState(0);
  const quoteKey = dates.start + ':' + dates.end;
  useEffect(() => {
    const ac = new AbortController();
    setItem(null); setError(''); setDates({ start:'', end:'' }); setRequested(false); setMsg('');
    api(`/equipment/${id}`,undefined,'GET',ac.signal).then(setItem).catch(e => { if(!ac.signal.aborted) setError(e.message); });
    return () => ac.abort();
  }, [id, attempt]);
  useEffect(() => {
    setQuote(null); setQuoteError(''); setRequested(false); setMsg('');
    if (!dates.start || !dates.end || !id) return;
    const ac = new AbortController();
    api(`/equipment/${id}?` + new URLSearchParams(dates).toString(),undefined,'GET',ac.signal).then((d: Detail) => {
      if (ac.signal.aborted) return;
      if (d.booked.some(b => b.from <= dates.end && b.to >= dates.start)) { setQuoteError('These dates are now unavailable. Choose another range.'); return; }
      if (typeof d.rent !== 'number' || !Number.isFinite(d.rent)) throw new Error('No pricing quote available.');
      setQuote({key:quoteKey,rent:d.rent});
    }).catch(e => { if(!ac.signal.aborted) setQuoteError(e.message || 'Could not calculate price.'); });
    return () => ac.abort();
  },[id, dates.start, dates.end]);
  if (!item) return <main className="wrap py-12"><div role="status" className="surface p-8"><p>{error || 'Loading equipment…'}</p>{error && <div className="mt-4 flex flex-wrap gap-3"><button className="btn" onClick={() => setAttempt(a=>a+1)}>Try again</button><Link to="/search" className="btn-secondary">Browse other items</Link></div>}</div></main>;
  const price = quote && quote.key === quoteKey ? quote.rent : null;
  const request = async () => {
    if (!dates.start || !dates.end || price === null || requested || sending || item.isSample) return;
    setSending(true); setMsg('');
    try { await api('/bookings',{equipmentId:id,startDate:dates.start,endDate:dates.end}); setRequested(true); setMsg('Request sent. Track it in your dashboard.'); }
    catch (e: any) { setMsg(e.message || 'Unable to request booking.'); }
    finally { setSending(false); }
  };
  return <main className="wrap py-8 sm:py-12">
    <Link to="/search" className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-brand"><ArrowLeft size={16} /> Back to equipment</Link>
    <div className="grid items-start gap-7 lg:grid-cols-[1.15fr_.85fr]">
      <div className="min-w-0">
        <div className="surface overflow-hidden"><EquipmentImage item={item} className="aspect-[4/3] sm:aspect-[16/10]" /></div>
        <div className="mt-6 flex items-start justify-between gap-3"><div>
          {item.isSample && <span className="mb-3 inline-block rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900">Demo listing • not available to rent</span>}
          <p className="text-sm font-bold text-brand">{item.category}</p><h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">{equipmentTitle(item)}</h1><p className="mt-3 flex gap-2 text-sm text-slate-600"><MapPin size={18} className="shrink-0 text-brand" /> {item.locality}, {item.city} {item.pincode}</p></div>{!item.isSample && <Heart id={item.id} />}</div>
        <div className="surface mt-6 p-6"><h2 className="text-xl font-bold">About this equipment</h2><p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">{item.description}</p></div>
        {!item.isSample&&item.owner&&<div className="surface mt-5 p-5"><h2 className="font-bold">Equipment owner</h2><p className="mt-2 font-semibold">{item.owner.name}</p><div className="mt-3"><ContactBadges emailVerified={item.owner.emailVerified} phoneVerified={item.owner.phoneVerified}/></div><p className="mt-3 text-xs text-slate-600">{!item.owner.emailVerified&&!item.owner.phoneVerified?'No contact verification confirmed. ':''}Contact checks do not verify identity or ownership.</p></div>}
        <div className="mt-5"><OwnerContact item={item} /></div>
        <div className="surface mt-5 p-6"><h2 className="flex items-center gap-2 text-lg font-bold"><Shield className="text-brand" size={20} /> Rental information</h2><p className="mt-3 subtle">The full pickup address is shared in a confirmed booking. Payment is arranged with the owner; RentKart does not currently process online payments.</p><Link className="mt-3 inline-block text-sm font-bold text-brand underline" to="/help">Read rental help and safety</Link></div>
      </div>
      <aside className="min-w-0 lg:sticky lg:top-24">
        <div className="surface p-5 sm:p-7"><div className="flex items-baseline gap-2"><span className="text-3xl font-extrabold">{inr(item.daily)}</span><span className="text-sm text-slate-600">per day</span></div>
          <p className="mt-2 text-sm text-slate-600">{inr(item.deposit)} refundable security deposit</p>
          {(item.weekly || item.monthly) && <div className="mt-4 flex flex-wrap gap-2 text-xs">{item.weekly && <span className="rounded-lg bg-[#edf3ee] p-2">Weekly {inr(item.weekly)}</span>}{item.monthly && <span className="rounded-lg bg-[#edf3ee] p-2">Monthly {inr(item.monthly)}</span>}</div>}
          {item.isSample ? <p className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">This is a demonstration item. Rental requests and owner contact are disabled.</p> : <>
            <div className="mt-6 border-t border-[#dce5de] pt-5"><h2 className="mb-4 flex items-center gap-2 text-lg font-bold"><CalendarDays size={21} className="text-brand" /> Choose rental dates</h2><Calendar booked={item.booked} dates={dates} pick={setDates} /></div>
            <div aria-live="polite" className="mt-6 grid gap-3 border-t border-[#dce5de] pt-5 text-sm">
              {quoteError ? <p className="rounded-lg bg-amber-50 p-3 text-amber-900">{quoteError}</p> : !dates.start ? <p className="text-slate-600">Select your dates to see the total rental cost.</p> : price === null ? <p className="text-slate-600">Calculating rental price…</p> : <>
                <div className="flex justify-between gap-3"><span>Rental charge · {daysBetween(dates)} {daysBetween(dates) === 1 ? 'day' : 'days'}</span><strong>{inr(price)}</strong></div>
                <div className="flex justify-between gap-3"><span>Refundable deposit</span><strong>{inr(item.deposit)}</strong></div>
                <div className="flex justify-between gap-3 border-t border-[#dce5de] pt-4 text-lg font-bold"><span>Total payable</span><span className="text-brand">{inr(price + item.deposit)}</span></div>
                <p className="text-xs leading-relaxed text-slate-500">Pay the owner directly. Confirm deposit return and other conditions before pickup.</p>
              </>}
            </div>
            {requested ? <Link to="/dashboard?view=renter" className="btn mt-5 w-full"><CheckCircle2 size={20} /> View booking request</Link> : localStorage.getItem('token') ? <button className="btn mt-5 w-full" disabled={sending || price === null || Boolean(quoteError)} onClick={request}>{sending ? 'Sending request…' : 'Request booking'}</button> : <Link to={'/renter?next=' + encodeURIComponent('/item/' + item.id)} className="btn mt-5 w-full">Sign in to request booking</Link>}
            <p className="mt-3 text-center text-xs text-slate-500">The owner must accept your request.</p>
            {msg && <p role="status" className={`mt-3 rounded-xl p-3 text-sm ${requested ? 'bg-emerald-50 text-brand' : 'bg-red-50 text-red-800'}`}>{msg}</p>}
          </>}
        </div>
      </aside>
    </div><Extras item={item} />
  </main>;
}

function Calendar({ booked, dates, pick }: { booked: { from:string;to:string }[]; dates:Dates; pick:(d:Dates)=>void }) {
  const [month,setMonth] = useState(0);
  const today = todayIndia();
  const now = new Date(today + 'T00:00:00Z');
  const first = new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()+month,1));
  const count = new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
  const taken = (d:string) => booked.some(b=>d>=b.from && d<=b.to);
  const choose = (d:string) => {
    const extend = dates.start && dates.start === dates.end && d>dates.start && !booked.some(b=>b.from<=d && b.to>=dates.start);
    pick(extend ? {start:dates.start,end:d} : {start:d,end:d});
  };
  return <div>
    <div className="mb-3 grid grid-cols-[40px_1fr_40px] items-center text-center text-sm font-bold"><button type="button" className="grid size-10 place-items-center rounded-xl border border-[#dce5de]" disabled={month===0} onClick={()=>setMonth(Math.max(0,month-1))} aria-label="Previous month"><ChevronLeft size={20}/></button>{first.toLocaleDateString('en-IN',{month:'long',year:'numeric',timeZone:'UTC'})}<button type="button" className="grid size-10 place-items-center rounded-xl border border-[#dce5de]" onClick={()=>setMonth(month+1)} aria-label="Next month"><ChevronRight size={20}/></button></div>
    <div className="grid grid-cols-7 gap-1 text-center text-xs sm:text-sm">
      {['Su','Mo','Tu','We','Th','Fr','Sa'].map(d=><b key={d} className="py-2 text-slate-500">{d}</b>)}
      {Array.from({length:first.getUTCDay()},(_,n)=><span key={'empty'+n}/>)}
      {Array.from({length:count},(_,n)=>{
        const d = keyOf(new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth(),n+1)));
        const off=d<today||taken(d), selected=Boolean(dates.start && d>=dates.start && d<=dates.end);
        return <button type="button" key={d} disabled={off} aria-label={d+(taken(d)?' unavailable':'')} aria-pressed={selected} onClick={()=>choose(d)} className={`min-h-10 rounded-lg font-semibold ${selected?'bg-brand text-white':taken(d)?'bg-rose-50 text-rose-700 line-through':off?'text-slate-400':'hover:bg-[#eaf2ec]'}`}>{n+1}</button>;
      })}
    </div>
    <div className="mt-4 flex flex-wrap justify-between gap-2 text-xs text-slate-600"><span>Crossed-out dates are unavailable.</span>{dates.start && <button type="button" className="font-bold text-brand" onClick={()=>pick({start:'',end:''})}>Clear dates</button>}</div>
    <div className="mt-4 grid grid-cols-2 gap-2"><div className="rounded-xl border border-[#dce5de] p-3"><p className="text-xs text-slate-500">Start date</p><p className="mt-1 text-sm font-semibold">{dates.start || 'Select date'}</p></div><div className="rounded-xl border border-[#dce5de] p-3"><p className="text-xs text-slate-500">Return date</p><p className="mt-1 text-sm font-semibold">{dates.end || 'Select date'}</p></div></div>
    <p className="mt-3 text-xs text-slate-500">Tap a start date, then a later available date for a longer rental.</p>
  </div>;
}
function Extras({item}:{item:Detail}) {
  const [reviews,setReviews]=useState<any[] | null>(null);
  const [reviewError,setReviewError]=useState(false);
  const [recent,setRecent]=useState<{id:string;title:string}[]>([]);
  useEffect(()=>{
    const ac=new AbortController(); setReviews(null); setReviewError(false);
    api(`/equipment/${item.id}/reviews`,undefined,'GET',ac.signal).then(setReviews).catch(()=>{if(!ac.signal.aborted)setReviewError(true)});
    let old:{id:string;title:string}[]=[];
    try {const parsed=JSON.parse(localStorage.getItem('recent')??'[]'); if(Array.isArray(parsed))old=parsed.filter((r:any)=>r?.id!==item.id && typeof r?.title==='string');}catch{}
    setRecent(old);
    if(!item.isSample)localStorage.setItem('recent',JSON.stringify([{id:item.id,title:equipmentTitle(item)},...old].slice(0,4)));
    return()=>ac.abort();
  },[item.id]);
  const average=reviews?.length ? reviews.reduce((n,r)=>n+r.rating,0)/reviews.length : null;
  return <div className="mt-12 grid gap-12">
    <section><div className="flex items-center gap-3"><h2 className="section-heading">Rental reviews</h2>{average!==null&&<span className="flex items-center gap-1 text-sm font-bold text-brand"><Star size={16} fill="currentColor"/>{average.toFixed(1)} ({reviews?.length})</span>}</div>
      <div className="surface mt-4 p-6">{reviewError?<p className="subtle">Reviews could not be loaded.</p>:reviews===null?<p className="subtle">Loading reviews…</p>:!reviews.length?<p className="subtle">No reviews yet. Only completed rentals can be reviewed.</p>:reviews.map(r=><div key={r.id} className="border-b border-[#e2e8e3] py-4 last:border-b-0"><div className="flex flex-wrap items-center gap-2"><strong>{r.authorName}</strong><span className="text-amber-700" aria-label={r.rating+' out of 5 stars'}>{'★'.repeat(r.rating)}</span></div><p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">{r.text}</p></div>)}</div>
    </section>
    <section><h2 className="section-heading mb-5">Similar equipment</h2><Results query={`category=${encodeURIComponent(item.category)}`} exclude={item.id} limit={3}/></section>
    {recent.length>0&&<section><h2 className="section-heading mb-4">Recently viewed</h2><div className="flex flex-wrap gap-2">{recent.map(r=><Link key={r.id} to={`/item/${r.id}`} className="btn-secondary">{r.title}</Link>)}</div></section>}
  </div>;
}
