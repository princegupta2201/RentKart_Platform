import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Phone, ShieldCheck } from 'lucide-react';
import { api } from '../shared';

type Row = { id:string; name:string; phone:string; phoneCheckId:string; phoneCheckRequestedAt:string; phoneReviewedAt:string|null };
type State = 'PENDING'|'CONFIRMED'|'DECLINED';
const labels: Record<State,string>={PENDING:'Pending callbacks',CONFIRMED:'Confirmed',DECLINED:'Declined / revoked'};
export default function AdminVerification(){
  const [view,setView]=useState<State>('PENDING');
  const [rows,setRows]=useState<Row[]|null>(null);
  const [message,setMessage]=useState('');
  const [failed,setFailed]=useState(false);
  const [busy,setBusy]=useState(false);
  const [page,setPage]=useState(1);
  const [more,setMore]=useState(false);
  const signedIn=Boolean(localStorage.getItem('token'));
  const load=async(signal?:AbortSignal)=>{
    try {
      const d=await api('/admin/verification?state='+view+'&page='+page,undefined,'GET',signal);
      if(!signal?.aborted){setRows(d.items);setMore(d.hasMore);setFailed(false);}
    }catch(e:any){if(!signal?.aborted){setRows(null);setFailed(true);setMessage(e.message||'Could not load review queue.');}}
  };
  useEffect(()=>{const ac=new AbortController();setRows(null);setMessage('');setFailed(false);if(signedIn)load(ac.signal);return()=>ac.abort()},[view,page,signedIn]);
  const act=async(row:Row,body:object)=>{
    setBusy(true);setMessage('');setFailed(false);
    try{await api('/admin/verification/'+encodeURIComponent(row.id),{...body,requestId:row.phoneCheckId});setMessage('Review saved.');await load();}
    catch(e:any){setFailed(true);setMessage(e.message||'Could not save review.');}
    finally{setBusy(false)}
  };
  const submit=(e:FormEvent<HTMLFormElement>,row:Row)=>{
    e.preventDefault();const fields=new FormData(e.currentTarget);
    act(row,{action:'confirm',reference:String(fields.get('reference')),called:fields.get('called')==='on'});
  };
  return <main className="wrap py-10 sm:py-14"><div className="mx-auto max-w-5xl">
    <div className="mb-7"><h1 className="flex items-center gap-3 text-3xl font-extrabold"><ShieldCheck className="text-brand" size={30}/> Phone confirmation queue</h1><p className="mt-3 subtle">Administrator access only. Review requested callbacks, not identity documents.</p></div>
    {!signedIn?<div className="surface p-6"><p>Sign in with your verified administrator account.</p><Link to="/renter?next=%2Fadmin%2Fverification" className="btn mt-4">Sign in</Link></div>:<>
      <div className="flex flex-wrap gap-2">{(Object.keys(labels) as State[]).map(s=><button key={s} disabled={busy} aria-pressed={view===s} className={view===s?'btn':'btn-secondary'} onClick={()=>{setView(s);setPage(1)}}>{labels[s]}</button>)}<button className="btn-secondary" disabled={busy} onClick={()=>{setMessage('');load()}}>Refresh</button></div>
      <div className="mt-5 rounded-xl bg-paper p-4 text-sm leading-relaxed">Call only the mobile number in a pending request. Ask the signed-in user to read their dedicated callback reference. Never request a password, email verification code, payment, or identity document. Do not confirm unless the callback and reference both succeed.</div>
      {message&&<p role="status" className={`mt-4 rounded-xl p-3 text-sm ${failed?'bg-red-50 text-red-800':'bg-emerald-50 text-brand'}`}>{message}</p>}
      <div className="mt-6 grid gap-4">
      {rows===null?<div role="status" className="surface p-6">{failed?'The queue is unavailable or you do not have access.':'Loading review queue…'}</div>:!rows.length?<div className="surface p-7"><p className="font-bold">No requests in this view.</p>{view==='PENDING'&&<p className="mt-2 subtle">New consented requests will appear here.</p>}</div>:rows.map(r=><article key={r.id+':'+r.phoneCheckId} className="surface p-5 sm:p-6">
        <div className="flex flex-wrap justify-between gap-4"><div><h2 className="text-lg font-bold">{r.name}</h2><p className="mt-1 flex items-center gap-2 text-sm text-slate-600"><Phone size={16}/> +91 {r.phone}</p><p className="mt-2 text-xs text-slate-500">Requested {new Date(r.phoneCheckRequestedAt).toLocaleString('en-IN')}</p></div>{view==='PENDING'&&<a className="btn-secondary self-start" href={'tel:+91'+r.phone}>Call number</a>}</div>
        {view==='PENDING'?<form onSubmit={e=>submit(e,r)} className="mt-5 grid gap-3 border-t border-[#dce5de] pt-5"><label className="field-label">Callback reference<input name="reference" className="field uppercase" minLength={8} maxLength={8} pattern="[0-9A-Fa-f]{8}" required autoComplete="off" placeholder="8 characters read by user"/></label><label className="flex items-start gap-3 text-sm"><input type="checkbox" name="called" required className="mt-1 accent-[#226e49]"/> I called the saved number and the signed-in user read this callback reference to me.</label><div className="flex flex-wrap gap-2"><button className="btn" disabled={busy}>Confirm number</button><button type="button" className="btn-secondary" disabled={busy} onClick={()=>{if(confirm('Decline this callback request?'))act(r,{action:'decline'})}}>Decline request</button></div></form>:view==='CONFIRMED'?<button className="btn-secondary mt-5" disabled={busy} onClick={()=>{if(confirm('Remove the mobile confirmation?'))act(r,{action:'revoke'})}}>Revoke confirmation</button>:null}
      </article>)}</div>
      {rows!==null&&(page>1||more)&&<div className="mt-5 flex items-center justify-between gap-4"><button className="btn-secondary" disabled={page===1||busy} onClick={()=>setPage(n=>n-1)}>Previous</button><span className="text-sm">Page {page}</span><button className="btn-secondary" disabled={!more||busy} onClick={()=>setPage(n=>n+1)}>Next</button></div>}
    </>}
  </div></main>
}
