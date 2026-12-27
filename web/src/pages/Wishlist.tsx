import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, EquipmentCard, EmptyState, type Item } from '../shared';

export default function Wishlist() {
  const [items,setItems] = useState<Item[] | null>(null);
  const [error,setError] = useState('');
  const [attempt,setAttempt]=useState(0);
  const signedIn = Boolean(localStorage.getItem('token'));
  useEffect(() => {
    if (!signedIn) return;
    let active=true;
    const load = () => {setError(''); api('/saved').then(d=>{if(active)setItems(d)}).catch(e=>{if(active)setError(e.message)})};
    load();
    addEventListener('wishlist-changed',load);
    return ()=>{active=false;removeEventListener('wishlist-changed',load)};
  }, [signedIn,attempt]);
  return <main className="wrap py-10 sm:py-14"><h1 className="text-3xl font-extrabold sm:text-4xl">Your wishlist</h1><p className="mt-2 subtle">Keep your favourite equipment in one place.</p>
    <div className="mt-7">{!signedIn ? <div className="surface p-8"><h2 className="text-xl font-bold">Sign in to see your saved equipment</h2><Link className="btn mt-4" to="/renter?next=%2Fwishlist">Sign in</Link></div> : error ? <div className="surface p-7"><p role="alert">{error}</p><button className="btn mt-4" onClick={()=>setAttempt(n=>n+1)}>Try again</button></div> : items===null ? <p role="status">Loading saved equipment…</p> : !items.length ? <EmptyState wishlist /> : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{items.map(i=><EquipmentCard key={i.id} item={i} saved />)}</div>}</div>
  </main>;
}
