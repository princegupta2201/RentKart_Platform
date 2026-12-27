import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, ClipboardCheck, MapPin, Wallet } from 'lucide-react';

const topics = [
  { Icon: CalendarDays, title: 'Before requesting equipment', body: 'Check the dates, rental rate, deposit, description and pickup area. A request is not a confirmed booking until the owner accepts it.' },
  { Icon: Wallet, title: 'Payments and deposits', body: 'RentKart currently does not process online payments. Agree directly with the owner on the amount, payment method, deposit return conditions and cancellation arrangements. Do not pay through suspicious links.' },
  { Icon: MapPin, title: 'Pickup and privacy', body: 'Inspect equipment at pickup. Use the full pickup address and contact information available on a confirmed booking only for arranging the rental.' },
  { Icon: ClipboardCheck, title: 'Return and condition', body: 'Discuss the item’s condition, accessories, return time and any damage concerns with the owner before collecting it. Keep a shared written record and photographs when appropriate.' },
];

export default function Help() {
  return <main className="wrap py-10 sm:py-16"><div className="max-w-3xl"><h1 className="text-4xl font-bold">Rental help & safety</h1><p className="mt-4 leading-relaxed text-slate-600">Understand the rental process and the limits of the current RentKart service before booking.</p></div>
    <div className="mt-8 grid gap-4 md:grid-cols-2">{topics.map(({ Icon, title, body }) => <article key={title} className="surface p-6"><Icon size={26} className="text-brand" /><h2 className="mt-4 text-xl font-bold">{title}</h2><p className="mt-3 text-sm leading-relaxed text-slate-600">{body}</p></article>)}</div>
    <div className="mt-8 rounded-2xl border border-[#dce5de] bg-[#eaf0e9] p-6"><h2 className="text-xl font-bold">About this version</h2><p className="mt-2 subtle">Formal dispute resolution, a payment protection programme, and dedicated support are not currently provided through the platform. Only make arrangements you understand and agree to.</p><Link to="/search" className="btn mt-5">Explore equipment <ArrowRight size={16} /></Link></div>
  </main>;
}
