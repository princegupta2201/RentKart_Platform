import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, AlertCircle, ImagePlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api, categories } from '../shared';

type Listing = {
  id: string; title: string; description: string; category: string; locality: string;
  address: string; pincode: string; daily: number; deposit: number; weekly: number | null;
  monthly: number | null; images: string[]; status: string;
  review?: { passed: boolean; reasons: string[] };
};
const dashboard = '/dashboard?view=lender';
const rupees = (amount?: number | null) => amount == null ? '' : amount / 100;

export default function ListingForm({ editId }: { editId: string | null }) {
  const [loaded, setLoaded] = useState<Listing | null>(null);
  const [result, setResult] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(Boolean(editId));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [photoKey, setPhotoKey] = useState(0);
  useEffect(() => {
    if (!editId) return;
    const abort = new AbortController();
    api('/listings/' + encodeURIComponent(editId) + '/edit', undefined, 'GET', abort.signal)
      .then(d => { if (!abort.signal.aborted) setLoaded(d); })
      .catch(e => { if (!abort.signal.aborted) setError(e.message); })
      .finally(() => { if (!abort.signal.aborted) setLoading(false); });
    return () => abort.abort();
  }, [editId]);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); if (busy) return;
    const v = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true); setError('');
    try {
      let images = result?.images ?? loaded?.images ?? [];
      if (v.photo instanceof File && v.photo.size) {
        if (v.photo.size > 3 * 1024 * 1024 || !['image/jpeg', 'image/png'].includes(v.photo.type))
          throw new Error('Choose a JPG or PNG photo up to 3 MB.');
        images = [(await api('/upload', v.photo)).url];
      }
      if (!images.length) throw new Error('Upload an equipment photo.');
      const body = {
        title: v.title, description: v.description, category: v.category, locality: v.locality,
        address: v.address, pincode: v.pincode, daily: Math.round(Number(v.daily)*100),
        deposit: Math.round(Number(v.deposit)*100), weekly: v.weekly ? Math.round(Number(v.weekly)*100) : null,
        monthly: v.monthly ? Math.round(Number(v.monthly)*100) : null, images,
      };
      const saved: Listing = await api(editId ? '/listings/' + encodeURIComponent(editId) : '/equipment', body, editId ? 'PUT' : 'POST');
      setResult(saved); setPhotoKey(n => n+1);
    } catch (e: any) { setError(e.message || 'Unable to save your listing.'); }
    finally { setBusy(false); }
  };
  if (loading) return <p role="status" className="subtle">Loading your listing…</p>;
  if (editId && !loaded) return <div className="grid gap-4"><p role="alert" className="text-red-700">{error || 'Listing not found.'}</p><Link className="btn-secondary" to={dashboard}>My listings</Link></div>;

  const published = result?.status === 'APPROVED';
  const finished = result && (!editId || published);
  return <div className="grid gap-5">
    {result && <div role="status" className={published ? 'rounded-2xl bg-emerald-50 p-4 text-brand' : 'rounded-2xl bg-amber-50 p-4 text-amber-900'}>
      <div className="flex items-center gap-2 font-bold">{published ? <CheckCircle2 size={21}/> : <AlertCircle size={21}/>} {published ? 'Your listing is published' : 'Action needed before publishing'}</div>
      <p className="mt-2 text-sm">{published ? 'Your equipment passed the automatic checks and is now visible to renters.' : 'Your listing is saved privately. It will remain unpublished until its checks pass.'}</p>
      {Boolean(result.review?.reasons.length) && <ul className="mt-3 list-disc space-y-2 pl-5 text-sm">{result.review!.reasons.map(reason => <li key={reason}>{reason}</li>)}</ul>}
    </div>}
    {finished ? <div className="grid gap-3">
      {published ? <Link className="btn" to={'/item/' + result.id}>View published listing</Link> : <Link className="btn" to={'/lender?edit=' + encodeURIComponent(result.id)}>Correct listing</Link>}
      <Link to={dashboard} className="btn-secondary">My listings and requests</Link>
      {!editId && <button type="button" className="font-bold text-brand" onClick={() => {setResult(null);setError('');}}>Create another listing</button>}
    </div> : <form className="grid gap-5" onSubmit={submit}>
      <p className="rounded-xl bg-[#edf3ee] p-3 text-sm leading-relaxed text-brand">RentKart automatically checks your listing details, pricing, photo and duplicate listings. If all checks pass, it is published immediately.</p>
      <div className="grid gap-2"><h2 className="text-lg font-bold">Equipment details</h2>
        <label className="field-label">Equipment name<input name="title" defaultValue={loaded?.title} className="field" placeholder="e.g. Cordless drill" minLength={3} maxLength={100} required /></label>
        <label className="field-label">Description<textarea name="description" defaultValue={loaded?.description} className="field min-h-28" minLength={20} maxLength={3000} placeholder="Describe condition, accessories and any rental requirements" required /></label>
        <label className="field-label">Category<select name="category" defaultValue={loaded?.category} className="field">{categories.map(([c]) => <option key={c}>{c}</option>)}</select></label></div>
      <div className="grid gap-3 border-t border-[#dce5de] pt-5"><h2 className="text-lg font-bold">Pickup details</h2>
        <label className="field-label">Locality<input name="locality" defaultValue={loaded?.locality} className="field" placeholder="Locality in Bhopal" minLength={2} maxLength={100} required /></label>
        <label className="field-label">Full pickup address<input name="address" defaultValue={loaded?.address} className="field" minLength={10} maxLength={500} required /></label>
        <p className="text-xs text-slate-500">The full address is shared with renters in confirmed bookings rather than displayed on the public listing.</p>
        <label className="field-label">Pincode<input name="pincode" defaultValue={loaded?.pincode} className="field" inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} required /></label></div>
      <div className="grid gap-3 border-t border-[#dce5de] pt-5"><h2 className="text-lg font-bold">Rental pricing (₹)</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="field-label">Daily rent<input name="daily" defaultValue={rupees(loaded?.daily)} type="number" min="1" step=".01" className="field" placeholder="250" required /></label>
          <label className="field-label">Refundable deposit<input name="deposit" defaultValue={rupees(loaded?.deposit)} type="number" min="0" step=".01" className="field" placeholder="1000" required /></label>
          <label className="field-label">Weekly rent (optional)<input name="weekly" defaultValue={rupees(loaded?.weekly)} type="number" min="1" step=".01" className="field" /></label>
          <label className="field-label">Monthly rent (optional)<input name="monthly" defaultValue={rupees(loaded?.monthly)} type="number" min="1" step=".01" className="field" /></label>
        </div>
      </div>
      <PhotoInput key={photoKey} required={!(result?.images ?? loaded?.images)?.length} />
      {editId && <p className="text-xs text-slate-600">You can keep your current photo or upload a replacement. If your previous photo is missing or from an older version, upload it again.</p>}
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Checking your listing…' : editId ? 'Save and recheck' : 'Submit listing for automatic checks'}</button>
      <Link to={dashboard} className="btn-secondary">My listings and requests</Link>
    </form>}
  </div>;
}
function PhotoInput({ required }: {required: boolean}) {
  const [url, setUrl] = useState('');
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  return <label className="relative grid h-48 cursor-pointer place-items-center overflow-hidden rounded-2xl border-2 border-dashed border-[#aac7b3] bg-[#edf3ee] text-center">
    {url ? <img src={url} alt="Selected equipment photo" className="h-full w-full object-cover" /> : <span className="text-brand"><ImagePlus className="mx-auto mb-2" size={32} /><strong>{required ? 'Upload equipment photo' : 'Replace equipment photo (optional)'}</strong><br /><span className="text-xs">JPG or PNG, up to 3 MB</span></span>}
    <input aria-label="Equipment photo" name="photo" type="file" accept="image/jpeg,image/png" required={required} className="absolute inset-0 cursor-pointer opacity-0" onChange={e => { const file = e.target.files?.[0]; setUrl(file ? URL.createObjectURL(file) : ''); }} />
  </label>;
}
