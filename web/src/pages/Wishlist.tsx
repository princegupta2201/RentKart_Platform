import { useEffect, useState } from 'react';
import { api, Heart } from '../shared';

export default function Wishlist() {
  const [items, setItems] = useState<any[] | null>(null);
  const [msg, setMsg] = useState('Loading…');
  useEffect(() => { api('/saved').then(setItems).catch(e => setMsg(e.message)); }, []);
  return (
    <main className="wrap mt-10">
      <h1 className="mb-4 text-2xl font-bold">My wishlist</h1>
      {!items ? <p>{msg}</p> : !items.length ? <p>Nothing saved yet. Tap ♡ on any item.</p> : items.map(i =>
        <div key={i.id} className="border-b py-3"><a href={`/item/${i.id}`} className="font-semibold underline">{i.title}</a>, ₹{i.daily / 100} per day<Heart id={i.id} /></div>)}
    </main>
  );
}
