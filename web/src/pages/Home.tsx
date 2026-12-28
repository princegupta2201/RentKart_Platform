import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, CalendarDays, CheckCircle2, MapPin, PackageCheck, Search as SearchIcon, Wallet, ClipboardList } from 'lucide-react';
import { categories, Results } from '../shared';

const steps = [
  { title: 'Find your equipment', desc: 'Compare tools near you by category, daily rates and availability.', Icon: SearchIcon },
  { title: 'Request your dates', desc: 'Choose your rental period and wait for the owner to accept.', Icon: CalendarDays },
  { title: 'Collect and return', desc: 'Agree on the pickup, payment and return conditions with the owner.', Icon: PackageCheck },
];

export default function Home() {
  const go = useNavigate();
  return (
    <main>
      <section className="wrap pt-5 sm:pt-8">
        <div className="grid overflow-hidden rounded-[28px] border border-[#dae4dc] bg-[#eaf0e9] lg:min-h-[480px] lg:grid-cols-[1.08fr_.92fr]">
          <div className="flex flex-col justify-center px-6 py-10 sm:px-11 sm:py-14 xl:px-14">
            <div className="mb-6 flex items-center gap-2 text-sm font-bold text-brand"><MapPin size={18} /> Local equipment rentals in Bhopal</div>
            <h1 className="max-w-2xl text-[clamp(2.5rem,5vw,4.5rem)] leading-[1.02] font-extrabold tracking-[-.055em]">The right equipment.<br /><span className="text-brand">Right when you need it.</span></h1>
            <p className="mt-6 max-w-md text-base leading-relaxed text-[#4f6458] sm:text-lg">From power tools to cameras, find equipment for the job without buying it outright.</p>
            <form className="mt-8 grid gap-2 rounded-2xl border border-[#cedbd1] bg-white p-2 shadow-sm sm:grid-cols-[1fr_auto]" onSubmit={e => {
              e.preventDefault();
              const query = String(new FormData(e.currentTarget).get('search') || '').trim();
              go('/search?' + new URLSearchParams({ ...(query ? { search: query } : {}), city: 'Bhopal' }).toString());
            }}>
              <label className="flex min-h-12 min-w-0 items-center gap-3 px-3"><SearchIcon size={22} className="shrink-0 text-brand" /><input name="search" className="w-full min-w-0 text-sm outline-none placeholder:text-slate-500" placeholder="Try drill, camera or pressure washer" aria-label="Search equipment" /></label>
              <button className="btn min-h-12">Find equipment <ArrowRight size={16} /></button>
            </form>
            <div className="mt-5 flex flex-wrap gap-2 text-xs text-[#53685b]"><span className="py-1.5 font-semibold">Explore:</span>{categories.slice(0,3).map(([name]) => <Link key={name} to={'/search?category=' + encodeURIComponent(name)} className="rounded-full border border-[#c9d8cd] px-3 py-1.5 font-semibold transition hover:border-brand hover:text-brand">{name}</Link>)}</div>
          </div>
          <div className="hero-photo relative min-h-[250px] overflow-hidden sm:min-h-[330px] lg:min-h-0">
            <img src="/images/workshop-hero.webp" alt="Power tools arranged on a professional workshop workbench" className="absolute inset-0 size-full object-cover object-[72%_center]" fetchPriority="high" />
            <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/70 to-transparent px-6 pt-14 pb-6 text-sm font-medium text-white">Equipment for home, work and everything in between.</div>
          </div>
        </div>
        <div className="mt-4 grid gap-3 rounded-2xl border border-[#dce5de] bg-white p-5 text-sm sm:grid-cols-3 sm:p-6">
          {[{Icon: MapPin, title:'Local pickup', detail:'Explore equipment in Bhopal'}, {Icon: Wallet,title:'Transparent daily rates',detail:'Review rent and refundable deposits'}, {Icon: ClipboardList,title:'Request before you rent',detail:'Owner confirms your rental dates'}].map(({Icon,title,detail}) => <div key={title} className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#edf3ee] text-brand"><Icon size={20} /></span><div><p className="font-bold">{title}</p><p className="mt-1 text-xs text-slate-600">{detail}</p></div></div>)}
        </div>
      </section>
      <section className="wrap mt-12 sm:mt-16">
        <div className="mb-6 flex items-end justify-between gap-3"><div><h2 className="section-heading">Explore by category</h2><p className="mt-2 subtle">Find the right equipment for your project.</p></div><Link to="/search" className="hidden items-center gap-1 text-sm font-bold text-brand sm:flex">View all <ArrowRight size={16} /></Link></div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{categories.map(([name, Icon]) => <Link key={name} to={`/search?category=${encodeURIComponent(name)}`} className="surface card-lift group flex min-h-[125px] flex-col items-start gap-4 p-4 sm:p-5">
          <span className="grid size-12 place-items-center rounded-2xl bg-[#eaf2ec] text-brand"><Icon size={24} strokeWidth={1.8} /></span>
          <span className="flex w-full items-end justify-between gap-1 text-sm font-bold leading-snug">{name}<ArrowUpRight size={15} className="shrink-0 text-[#8d9f92] group-hover:text-brand" /></span>
        </Link>)}</div>
      </section>
      <section className="wrap mt-12 sm:mt-16">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><h2 className="section-heading">Recently listed</h2><p className="mt-2 subtle">Discover the latest equipment offered by local owners.</p></div><Link to="/search" className="btn-secondary">Browse all <ArrowRight size={16} /></Link></div>
        <Results query="sort=newest" limit={6} home />
      </section>
      <section id="how" className="wrap mt-12 scroll-mt-24 sm:mt-16">
        <div className="rounded-[28px] bg-[#eaf0e9] p-6 sm:p-9 lg:p-12"><h2 className="section-heading">How renting works</h2><div className="mt-7 grid gap-7 md:grid-cols-3">{steps.map(({title,desc,Icon}) => <div key={title} className="border-t border-[#bdcec1] pt-5"><span className="grid size-12 place-items-center rounded-2xl bg-white text-brand"><Icon size={24} /></span><h3 className="mt-4 text-lg font-bold">{title}</h3><p className="mt-2 text-sm leading-relaxed text-[#4f6458]">{desc}</p></div>)}</div></div>
      </section>
      <section className="wrap mt-12 sm:mt-16">
        <div className="grid items-center gap-8 rounded-[28px] bg-[#142b23] p-7 text-white sm:p-10 lg:grid-cols-[1fr_auto] lg:p-12">
          <div><h2 className="max-w-xl text-3xl font-bold leading-tight sm:text-4xl">Put your unused equipment to work.</h2><p className="mt-4 max-w-lg text-sm leading-relaxed text-[#c1d3c7]">List your tools, set your rental price and decide which requests you accept.</p><p className="mt-5 flex items-center gap-2 text-sm text-[#d4e7db]"><CheckCircle2 size={18} /> Listings publish automatically after passing the checks.</p></div>
          <Link to="/lender?mode=signup" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-brand">Become a lender <ArrowUpRight size={17} /></Link>
        </div>
      </section>
    </main>
  );
}
