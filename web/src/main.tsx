import { useEffect, useState } from 'react';
import { api } from './shared';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Link, NavLink, useLocation } from 'react-router-dom';
import { ArrowUpRight, ChevronDown, Heart, Menu, Package, MapPin, UserRound, X } from 'lucide-react';
import Home from './pages/Home';
import Search from './pages/Search';
import Account from './pages/Account';
import Item from './pages/Item';
import Dashboard from './pages/Dashboard';
import Wishlist from './pages/Wishlist';
import Help from './pages/Help';
import Verification from './pages/Verification';
import AdminVerification from './pages/AdminVerification';
import './index.css';

export function Brand({ dark = false }: { dark?: boolean }) {
  return <Link to="/" aria-label="RentKart home" className="inline-flex items-center gap-2.5">
    <span className={`grid size-10 shrink-0 place-items-center rounded-[12px] ${dark ? 'bg-white text-brand' : 'bg-brand text-white'}`}><Package size={23} strokeWidth={2.2} /></span>
    <span className="text-xl font-extrabold tracking-[-.06em]">Rent<span className={dark ? 'text-emerald-200' : 'text-brand'}>Kart</span></span>
  </Link>;
}

function Nav() {
  const [me, setMe] = useState<{ name: string; accountType: string; role?: string; emailVerified?: boolean } | null>(null);
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => { setOpen(false); }, [loc.pathname, loc.search]);
  useEffect(() => {
    let active = true;
    const load = () => localStorage.getItem('token') ? api('/me').then(d => { if (active) setMe(d); }).catch(() => { if (active) setMe(null); }) : setMe(null);
    load();
    addEventListener('auth', load);
    return () => { active = false; removeEventListener('auth', load); };
  }, []);
  const logout = () => { localStorage.removeItem('token'); dispatchEvent(new Event('auth')); location.assign('/'); };
  const links = <>
    <NavLink to="/search" className={({ isActive }) => `nav-link ${isActive ? 'text-brand!' : ''}`}>Browse equipment</NavLink>
    <a href="/#how" className="nav-link">How it works</a>
    <Link to="/lender" className="nav-link">List equipment</Link>
  </>;
  const auth = me ? <>
    <Link to="/wishlist" className="grid size-11 place-items-center rounded-xl text-brand hover:bg-emerald-50" aria-label="Wishlist"><Heart size={21} /></Link>
    <details className="relative" onClick={e => { if ((e.target as HTMLElement).closest('a')) e.currentTarget.open = false; }}>
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl border border-[#dce5de] px-2.5 py-2 text-sm font-bold">
        <span className="grid size-7 place-items-center rounded-full bg-[#e7f0ea] text-brand">{(me.name[0] || 'U').toUpperCase()}</span><span className="hidden max-w-28 truncate sm:block">{me.name}</span><ChevronDown size={15} />
      </summary>
      <div className="absolute right-0 top-full z-30 mt-2 grid w-56 gap-1 rounded-2xl border border-[#dce5de] bg-white p-2 shadow-lg">
        <Link className="rounded-lg p-3 hover:bg-paper" to="/dashboard?view=renter">My rentals</Link>
        <Link className="rounded-lg p-3 hover:bg-paper" to="/dashboard?view=lender">My listings</Link>
        <Link className="rounded-lg p-3 hover:bg-paper" to="/renter">My account</Link>
        <Link className="rounded-lg p-3 hover:bg-paper" to="/verification">Trust &amp; verification</Link>
        {me.role === 'ADMIN' && me.emailVerified && <Link className="rounded-lg p-3 hover:bg-paper" to="/admin/verification">Verification queue</Link>}
        <Link className="rounded-lg p-3 hover:bg-paper" to="/wishlist">Wishlist</Link>
        <button className="rounded-lg p-3 text-left text-red-700 hover:bg-red-50" onClick={logout}>Sign out</button>
      </div>
    </details>
  </> : <>
    <Link to="/renter" className="nav-link flex items-center gap-1.5"><UserRound size={17} /> Sign in</Link>
    <Link to="/renter?mode=signup" className="btn">Get started <ArrowUpRight size={15} /></Link>
  </>;
  return <header className="sticky top-0 z-20 border-b border-[#dce5de] bg-white/95 backdrop-blur">
    <nav aria-label="Main navigation" className="wrap flex min-h-[76px] items-center justify-between gap-4">
      <div className="flex items-center gap-5"><Brand /><span className="hidden items-center gap-1 border-l border-slate-200 pl-5 text-xs font-semibold text-slate-600 xl:flex"><MapPin size={15} className="text-brand" /> Bhopal</span></div>
      <div className="hidden items-center gap-4 lg:flex">{links}</div>
      <div className="hidden items-center gap-2 lg:flex">{auth}</div>
      <button aria-expanded={open} aria-controls="mobile-navigation" aria-label={open ? 'Close navigation' : 'Open navigation'} onClick={() => setOpen(!open)} className="grid size-11 place-items-center rounded-xl border border-[#dce5de] lg:hidden">{open ? <X /> : <Menu />}</button>
    </nav>
    {open && <div id="mobile-navigation" className="wrap grid gap-1 border-t border-[#dce5de] py-4 lg:hidden">{links}<div className="mt-2 flex flex-wrap items-center gap-2 border-t border-[#dce5de] pt-3">{auth}</div></div>}
  </header>;
}

function ScrollToPage() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash === '#how') requestAnimationFrame(() => document.getElementById('how')?.scrollIntoView());
    else window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash]);
  return null;
}

function Footer() {
  return <footer className="mt-16 bg-[#142b23] py-11 text-[#c0d2c7] sm:mt-24">
    <div className="wrap grid gap-9 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.3fr]">
      <div><div className="text-white"><Brand dark /></div><p className="mt-4 max-w-xs text-sm leading-relaxed">Find useful equipment for your next project. Rent smarter, own less.</p></div>
      <div className="grid content-start gap-3 text-sm"><p className="font-bold text-white">Explore</p><Link to="/search" className="hover:text-white">Browse equipment</Link><a href="/#how" className="hover:text-white">How it works</a><Link to="/lender" className="hover:text-white">Become a lender</Link></div>
      <div className="grid content-start gap-3 text-sm"><p className="font-bold text-white">Your account</p><Link to="/renter" className="hover:text-white">Sign in</Link><Link to="/dashboard" className="hover:text-white">My dashboard</Link><Link to="/help" className="hover:text-white">Rental help & safety</Link></div>
      <div><p className="flex items-center gap-2 font-bold text-white"><MapPin size={18} /> Bhopal, India</p><p className="mt-3 text-sm leading-relaxed">Rental charges are paid directly to the owner. RentKart does not currently process or protect online payments.</p></div>
    </div>
    <div className="wrap mt-9"><div className="border-t border-white/15 pt-5 text-xs">© {new Date().getFullYear()} RentKart</div></div>
  </footer>;
}

function NotFound() {
  return <main className="wrap grid place-items-center py-24 text-center"><div><h1 className="text-3xl font-bold">Page not found</h1><p className="mt-3 text-slate-600">Let's get you back to the marketplace.</p><Link className="btn mt-6" to="/">Go to homepage</Link></div></main>;
}

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <a className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:rounded focus:bg-white focus:p-3" href="#main-content">Skip to content</a>
    <ScrollToPage /><Nav />
    <div id="main-content" className="flex min-h-0 flex-1 flex-col" tabIndex={-1}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/search" element={<Search />} />
        <Route path="/lender" element={<Account key="L" type="LENDER" />} />
        <Route path="/renter" element={<Account key="R" type="RENTER" />} />
        <Route path="/item/:id" element={<Item />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/wishlist" element={<Wishlist />} />
        <Route path="/help" element={<Help />} />
        <Route path="/verification" element={<Verification />} />
        <Route path="/admin/verification" element={<AdminVerification />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </div>
    <Footer />
  </BrowserRouter>
);
