import { Link, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { categories, Results } from '../shared';

const steps = [
  ['Find it', 'Search by name or category and compare daily rates.'],
  ['Request dates', 'The owner accepts or rejects your request.'],
  ['Pick up and return', 'Collect the item, use it and bring it back.'],
];

export default function Home() {
  const go = useNavigate();
  useEffect(() => { if (location.hash) document.querySelector(location.hash)?.scrollIntoView(); }, []);
  return (
    <main>
      <section className="hero py-24 text-white">
        <div className="wrap grid items-center gap-10 lg:grid-cols-[1fr_300px]"><div>
          <h1 className="max-w-2xl text-4xl font-bold sm:text-6xl">Don’t buy it. Rent it when you need it.</h1>
          <p className="mt-4 max-w-xl text-slate-300">Borrow drills, mixers, cameras and more from owners in Bhopal.</p>
          <form className="mt-8 flex max-w-2xl flex-col gap-2 rounded-xl bg-white p-2 sm:flex-row"
            onSubmit={e => { e.preventDefault(); go('/search?' + new URLSearchParams(new FormData(e.currentTarget) as any)); }}>
            <input name="search" className="field" placeholder="What do you need?" aria-label="Equipment name" />
            <select name="city" className="field sm:w-40" aria-label="City"><option>Bhopal</option></select>
            <button className="btn">Search</button>
          </form>
        </div>
        <div className="hidden grid-cols-2 gap-4 lg:grid">
          {categories.slice(0, 4).map(([name, Icon], n) => <Link key={name} to={`/search?category=${encodeURIComponent(name)}`}
            className={`rounded-2xl bg-white/10 p-5 ring-1 ring-white/20 hover:bg-white/20 ${n % 2 ? 'translate-y-6' : ''}`}>
            <Icon size={36} className="mb-3 text-emerald-300" />{name}</Link>)}
        </div></div>
      </section>
      <section className="wrap mt-14">
        <h2 className="mb-5 text-2xl font-bold">Browse by category</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {categories.map(([name, Icon]) => (
            <Link key={name} to={`/search?category=${encodeURIComponent(name)}`}
              className="rounded-xl border border-slate-200 bg-white p-4 hover:border-brand">
              <Icon className="mb-2 text-brand" />{name}
            </Link>
          ))}
        </div>
      </section>
      <section className="wrap mt-14">
        <h2 className="mb-5 text-2xl font-bold">Recently listed</h2>
        <Results query="sort=newest" />
      </section>
      <section className="wrap mt-14">
        <h2 id="how" className="mb-5 scroll-mt-28 text-2xl font-bold">How renting works</h2>
        <ol className="grid gap-6 md:grid-cols-3">
          {steps.map(([t, d], n) => <li key={t} className="border-t-2 border-brand pt-3"><h3 className="font-bold">{n + 1}. {t}</h3><p>{d}</p></li>)}
        </ol>
      </section>
      <section className="wrap mt-14">
        <h2 className="mb-5 text-2xl font-bold">Why choose RentKart</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {['Save money', 'Rent only when needed', 'Earn from unused equipment', 'Find equipment nearby', 'Flexible durations', 'Clear pricing'].map(t =>
            <p key={t} className="rounded-xl bg-white p-5 font-semibold ring-1 ring-slate-200">✓ {t}</p>)}
        </div>
      </section>
      <section className="wrap mt-14">
        <div className="hero rounded-3xl p-10 text-white">
          <h2 className="mb-5 max-w-lg text-3xl font-bold">Your equipment can earn while you don’t use it.</h2>
          <Link to="/lender" className="btn inline-block">Start Earning</Link>
        </div>
      </section>
    </main>
  );
}
