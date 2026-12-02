import { ArrowDown, ArrowRight, BadgeCheck, Building2, Check, CirclePlay, ClipboardCheck, Fingerprint, FlaskConical, Gauge, IndianRupee, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { demos, depositEstimate, rupees, seed, trust } from '@/lib/tenanttrust';

const sampleScore = trust(seed(), demos.tenant.id);
const sampleDeposit = depositEstimate(demos.tenant.rent ?? 0, sampleScore);

export function Brand() {
  return <Link to="/" className="brand"><img src="/tenanttrust.svg" alt="" />Tenant<span>Trust</span></Link>;
}

const features = [
  { icon: ClipboardCheck, title: 'Verified rental history', description: 'Build a portable rental record with landlord-verified tenancies and documented rent payments.', shade: 'blue', to: '/access/tenant?demo=1' },
  { icon: Gauge, title: 'Trust Score', description: 'See how your rent payments and verified history contribute to a score out of 100.', shade: 'violet', to: '/access/tenant?demo=1&next=score' },
  { icon: ShieldCheck, title: 'DepositSafe', description: 'Document property condition, review deductions, and dispute charges you don’t agree with.', shade: 'teal', to: '/access/tenant?demo=1&next=safe' },
];

export default function Index() {
  return <div className="public-site">
    <header className="public-header"><div className="wrap flex items-center justify-between gap-4"><Brand /><nav aria-label="Main navigation" className="public-nav"><a href="#how">How it works</a><a href="#features">Features</a><a href="#about">About</a></nav><div className="flex items-center gap-2 sm:gap-4"><Link className="landlord-link" to="/access/landlord">Landlord login</Link><Link className="btn btn-outline nav-button" to="/access/tenant">Tenant login <ArrowRight size={15}/></Link></div></div></header>
    <main>
      <section className="hero wrap"><div className="hero-content">
        <div className="eyebrow-pill"><span className="status-dot"/> BUILT FOR RENTERS IN INDIA</div>
        <h1>Good tenants deserve<br className="hidden xl:block"/> <span>better deposits.</span></h1>
        <p>Turn your rental history into a Trust Score. Get a lower deposit recommendation and a fairer way to handle deductions.</p>
        <div className="flex flex-wrap gap-3 mt-7"><Link className="btn btn-primary" to="/access/tenant?mode=register">Get started <ArrowRight size={18}/></Link><Link className="btn btn-outline" to="/access/tenant?demo=1"><CirclePlay size={18}/> Try the demo</Link></div>
        <div className="hero-note"><FlaskConical size={15}/> MBA academic prototype <span>·</span> No real payments</div>
      </div><div className="hero-art"><img src="/renter.svg" alt="Illustration of a renter holding the key to their apartment"/><div className="floating verification"><div className="icon-box teal"><BadgeCheck size={21}/></div><div><strong>Rental history</strong><small><span className="status-dot"/> Landlord verified</small></div></div><div className="floating floating-score"><div className="mini-ring">{sampleScore}</div><div><strong>Trust Score</strong><small>Sample rental profile</small></div><span className="score-up">↗</span></div><div className="floating savings"><div className="icon-box blue"><IndianRupee size={19}/></div><div><strong>{rupees(sampleDeposit.savings)} less</strong><small>Potential deposit savings</small></div></div></div></section>
      <section className="benefit-band" aria-label="Benefits"><div className="wrap benefit-grid"><div><div className="icon-box blue"><Fingerprint size={21}/></div><span><b>Portable rental identity</b><small>Take your track record with you</small></span></div><div><div className="icon-box blue"><IndianRupee size={20}/></div><span><b>Lower upfront costs</b><small>Recommendations based on your history</small></span></div><div><div className="icon-box teal"><ShieldCheck size={21}/></div><span><b>Fairer deposit returns</b><small>Evidence-backed deductions</small></span></div></div></section>
      <section id="features" className="wrap feature-section"><div className="section-intro"><div className="overline">THE TENANTTRUST TOOLKIT</div><h2>A fairer rental journey starts here.</h2><p>Build credibility, understand your deposit, and keep a record when it matters.</p></div><div className="feature-grid">{features.map(({icon: Icon, title, description, shade, to}) => <article className="feature-card" key={title}><div className={`icon-box ${shade}`}><Icon size={23}/></div>{shade === 'teal' && <img className="feature-art" src="/deposit-safe.svg" alt=""/>}<h3>{title}</h3><p>{description}</p><Link className="text-link" to={to}>Explore in demo <ArrowRight size={15}/></Link></article>)}</div></section>
      <section id="how" className="how-section"><div className="wrap"><div className="section-intro"><div className="overline">HOW IT WORKS</div><h2>From rental history to a fairer deposit</h2><p>Rent paid on time is hard to prove, and deductions can be hard to challenge. Here’s how TenantTrust helps.</p></div><div className="feature-grid">{[['01','Document your history','Add a rental record and attach fictional evidence for your landlord to review.'],['02','Calculate your deposit','See how your illustrative Trust Score affects your suggested deposit and compare it with a four-month benchmark.'],['03','Keep a condition record','Record the property’s condition at move-in and move-out, then use that evidence to review proposed deductions.']].map(([n,title,detail]) => <article className="step" key={n}><div className="step-no">{n}</div><h3>{title}</h3><p>{detail}</p></article>)}</div></div></section>
      <section id="about" className="wrap about-section"><div className="about-card"><div><div className="overline">ABOUT THIS PROJECT</div><h2>Try both sides of the rental journey.</h2><p>TenantTrust is an MBA academic prototype. Verification, scoring and protection are simulated; no payments are collected. Use fictional information only.</p></div><div className="flex flex-wrap gap-3"><Link className="btn btn-primary" to="/access/tenant?demo=1">Tenant demo <ArrowRight size={17}/></Link><Link className="btn btn-outline" to="/access/landlord?demo=1"><Building2 size={17}/> Landlord demo</Link></div></div></section>
    </main><footer className="public-footer"><div className="wrap flex flex-wrap justify-between items-center gap-4"><Brand/><span className="flex items-center gap-2"><Check size={15}/> Fictional data. Real-world learning.</span><a className="text-link" href="#top" onClick={e => { e.preventDefault(); window.scrollTo({top:0,behavior:'smooth'}); }}>Back to top <ArrowDown className="rotate-180" size={14}/></a></div></footer>
  </div>;
}
