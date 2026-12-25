import { useEffect, useState } from 'react';
import { api } from './shared';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import Home from './pages/Home';
import Search from './pages/Search';
import Account from './pages/Account';
import Item from './pages/Item';
import Dashboard from './pages/Dashboard';
import Wishlist from './pages/Wishlist';
import './index.css';

function NavLinks() {
  const [me, setMe] = useState<{ name: string; accountType: string } | null>(null);
  useEffect(() => {
    const load = () => localStorage.getItem('token') ? api('/me').then(setMe).catch(() => setMe(null)) : setMe(null);
    load();
    addEventListener('auth', load);
    return () => removeEventListener('auth', load);
  }, []);
  const logout = () => { localStorage.removeItem('token'); location.href = '/'; };
  return (
    <>
      <div className="order-last flex w-full justify-center gap-6 text-sm font-semibold md:order-none md:w-auto">
        <Link to="/search">Browse Equipment</Link><a href="/#how">How It Works</a><Link to="/lender">List Your Equipment</Link>
      </div>
      {me ? <details className="relative" onClick={e => { if ((e.target as HTMLElement).closest('a')) e.currentTarget.open = false; }}>
        <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-brand text-white">{me.name[0].toUpperCase()}</span>{me.name} ▾</summary>
        <div className="absolute right-0 z-20 mt-2 grid w-52 gap-3 rounded-xl bg-white p-4 shadow-xl ring-1 ring-slate-200">
          <Link to="/dashboard">My Profile</Link>
          <Link to="/dashboard">{me.accountType === 'LENDER' ? 'My Listed Equipment' : 'My Bookings'}</Link>
          <Link to="/wishlist">Wishlist</Link>
          <button className="text-left text-red-700" onClick={logout}>Logout</button>
        </div>
      </details> : <div className="flex items-center gap-4 font-semibold"><Link to="/renter">Sign In</Link><Link to="/renter" className="btn">Get Started</Link></div>}
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
      <nav className="wrap flex flex-wrap items-center justify-between gap-3 py-3">
        <Link to="/" className="font-display text-xl font-bold">RentKart</Link>
        <NavLinks />
      </nav>
    </header>
    <Routes>
      <Route path="/search" element={<Search />} />
      <Route path="/lender" element={<Account key="L" type="LENDER" />} />
      <Route path="/renter" element={<Account key="R" type="RENTER" />} />
      <Route path="/item/:id" element={<Item />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/wishlist" element={<Wishlist />} />
      <Route path="*" element={<Home />} />
    </Routes>
    <footer className="mt-20 bg-ink py-12 text-slate-300">
      <div className="wrap grid gap-8 sm:grid-cols-3">
        <div><p className="font-display text-xl font-bold text-white">RentKart</p><p>Rent smart. Own less. Do more.</p></div>
        <div className="grid gap-2"><Link to="/search">Browse Equipment</Link><a href="/#how">How It Works</a><Link to="/lender">List Your Equipment</Link></div>
        <p>Currently serving Bhopal. Payment is made directly to the equipment owner.</p>
      </div>
      <p className="wrap mt-8 text-sm">© {new Date().getFullYear()} RentKart</p>
    </footer>
  </BrowserRouter>
);
