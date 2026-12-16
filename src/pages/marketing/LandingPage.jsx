import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useMutation } from '@tanstack/react-query';
import { ArrowRight, Boxes, Download, Eye, EyeOff, QrCode, RotateCcw, Shield } from 'lucide-react';
import { authApi } from '../../api/authApi';
import { useAuthStore } from '../../store/authStore';
import { resolvePostLoginDestination } from '../../lib/loginFlow';
import { isElectron } from '../../lib/runtime';
import './landing.css';

const desktopDownloadUrl = import.meta.env.VITE_DESKTOP_DOWNLOAD_URL || '/downloads/orbix-inventory-setup.exe';
const features = [
  ['FIFO Reminders', 'Automatically prioritize older inventory first with smart reminders that keep stock fresh and reduce waste.', RotateCcw],
  ['End-to-End Control', 'Oversee your entire stock lifecycle from one unified dashboard with movement, adjustment, and batch visibility.', Boxes],
  ['Instant QR Code Tracking', 'Scan, track, and update stock levels instantly with built-in QR code generation and mobile scanning.', QrCode],
];

function BrandMark() { return <span className="landing-brand__mark" aria-hidden="true">O</span>; }
function AuthButton({ mode, children, className = '' }) { return <button className={`landing-button ${className}`} type="button" onClick={() => { window.dispatchEvent(new CustomEvent('orbix-auth-mode', { detail: mode })); document.getElementById('auth-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }}>{children}</button>; }

function Navbar() {
  return <header className="landing-nav"><div className="landing-container landing-nav__inner"><Link className="landing-brand" to="/"><BrandMark /><span className="landing-brand__wordmark">ORBIX</span></Link><nav className="landing-nav__links" aria-label="Primary"><a href="#features">Features</a><a href="#preview">Preview</a><a href="#contact">Contact</a></nav><div className="landing-nav__actions">{!isElectron() && <a className="landing-button landing-button--download" href={desktopDownloadUrl} download><Download size={15} />Download for Windows</a>}<AuthButton mode="login" className="landing-button--ghost">Log in</AuthButton><AuthButton mode="signup" className="landing-button--primary">Create account</AuthButton></div></div></header>;
}

function AuthCard() {
  const navigate = useNavigate();
  const setTokens = useAuthStore((state) => state.setTokens);
  const [mode, setMode] = useState('login');
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirmPassword: '' });
  const [role, setRole] = useState('customer');
  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  useEffect(() => { const handler = (event) => setMode(event.detail === 'signup' ? 'signup' : 'login'); window.addEventListener('orbix-auth-mode', handler); return () => window.removeEventListener('orbix-auth-mode', handler); }, []);
  const mutation = useMutation({
    retry: false,
    mutationFn: () => mode === 'login'
      ? authApi.login({ email: form.email, password: form.password, role })
      : authApi.register({ username: form.fullName, email: form.email, password: form.password, role }),
    onSuccess: async (data) => {
      setTokens(data);
      toast.success(mode === 'login' ? 'Welcome back.' : 'Account created.', { id: 'auth-success' });
      // Destination comes from the SERVER-verified role, never the form hint.
      const destination = await resolvePostLoginDestination(data?.user);
      navigate(destination, { replace: true });
    },
    onError: (error) => toast.error(error?.response?.data?.error?.message || error?.response?.data?.message || error?.message || 'Unable to continue.', { id: 'auth-error' }),
  });
  const submit = (event) => { event.preventDefault(); if (mutation.isPending) return; if (mode === 'signup' && form.password !== form.confirmPassword) return toast.error('Passwords do not match.', { id: 'password-mismatch' }); mutation.mutate(); };
  return <div className="landing-auth-card" id="auth-card"><div className="landing-auth-card__brand"><div className="landing-card__icon"><Shield size={20} /></div><div><strong>Orbix Inventory</strong><span>Workspace access</span></div></div><div className="landing-auth-tabs" role="tablist" aria-label="Authentication"><button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'is-active' : ''} onClick={() => setMode('login')}>Log In</button><button type="button" role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'is-active' : ''} onClick={() => setMode('signup')}>Create Account</button></div><form className="landing-auth-form" onSubmit={submit}>{mode === 'signup' && <label><span>Full Name</span><input required value={form.fullName} onChange={update('fullName')} /></label>}<label><span>Email</span><input required type="email" value={form.email} onChange={update('email')} /></label><label><span>Password</span><div className="landing-password"><input required type={showPassword ? 'text' : 'password'} value={form.password} onChange={update('password')} /><button type="button" aria-label="Toggle password visibility" onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>{mode === 'signup' && <label><span>Confirm Password</span><input required type="password" value={form.confirmPassword} onChange={update('confirmPassword')} /></label>}<div className="landing-auth-tabs" role="radiogroup" aria-label="Login as">
  <button type="button" role="radio" aria-checked={role === 'customer'} className={role === 'customer' ? 'is-active' : ''} onClick={() => setRole('customer')}>Customer</button>
  <button type="button" role="radio" aria-checked={role === 'contractor'} className={role === 'contractor' ? 'is-active' : ''} onClick={() => setRole('contractor')}>Contractor</button>
</div><button className="landing-button landing-button--primary landing-auth-submit" type="submit" disabled={mutation.isPending}>{mutation.isPending ? 'Please wait...' : mode === 'login' ? 'Log In' : 'Create Account'}<ArrowRight size={16} /></button></form>{mode === 'login' && <button className="landing-auth-forgot" type="button" onClick={() => toast('Password recovery is handled by your workspace administrator.')}>Forgot password?</button>}</div>;
}

function SectionHeading({ eyebrow, title, description }) { return <div className="landing-section-heading landing-section-heading--center"><p className="landing-eyebrow">{eyebrow}</p><h2 className="landing-h2">{title}</h2><p className="landing-section-copy">{description}</p></div>; }

export default function LandingPage() {
  useEffect(() => { const previousTitle = document.title; document.title = 'Orbix | Total operational clarity for your inventory'; return () => { document.title = previousTitle; }; }, []);
  return <div className="landing-page"><Navbar /><main><section className="landing-hero"><div className="landing-container landing-hero__grid"><div className="landing-hero__copy"><div className="landing-pill"><span className="landing-pill__dot" />Operational control, made calm</div><div className="landing-hero__text"><h1 className="landing-h1">Total operational clarity for your inventory, movement, and payments.</h1><p className="landing-hero__description">Stop guessing stock levels—Orbix automates tracking, predicts reorders, and streamlines payments in real time, so you never miss a reorder or payment deadline again.</p></div><div className="landing-hero__actions"><AuthButton mode="signup" className="landing-button--primary">Create account <ArrowRight size={16} /></AuthButton><AuthButton mode="login" className="landing-button--ghost">Log in</AuthButton></div></div><AuthCard /></div></section><section className="landing-section landing-section--soft" id="preview"><div className="landing-container"><SectionHeading eyebrow="Key benefits" title="Your inventory, stock movements, and payments—in one place." description="Real-time inventory operations built for growing businesses." /><div className="landing-proof-grid">{features.map(([title, description, Icon]) => <article key={title} className="landing-card landing-proof-card"><div className="landing-card__icon"><Icon size={22} /></div><h3 className="landing-h3 landing-h3--small">{title}</h3><p>{description}</p></article>)}</div></div></section><section className="landing-section landing-section--deep" id="features"><div className="landing-container"><SectionHeading eyebrow="Built for operations" title="No more inventory spreadsheets, guesswork, or tracking delays." description="Eliminate stock waste and payment headaches automatically—Orbix keeps inventory work precise and easy to act on." /><div className="landing-feature-grid">{features.map(([title, description, Icon]) => <article key={title} className="landing-card landing-feature-card"><div className="landing-card__icon landing-card__icon--accent"><Icon size={22} /></div><h3 className="landing-h3 landing-h3--small">{title}</h3><p>{description}</p></article>)}</div></div></section><section className="landing-section landing-section--cta" id="contact"><div className="landing-container"><div className="landing-cta"><div className="landing-cta__copy"><p className="landing-eyebrow">GET STARTED WITH ORBIX</p><h2 className="landing-h2">What if your inventory managed and reordered itself?</h2><p className="landing-section-copy">The simple way to master FIFO tracking and payments—trusted by operations teams that refuse to lose control of inventory.</p></div><div className="landing-cta__actions"><AuthButton mode="signup" className="landing-button--primary">Create account <ArrowRight size={16} /></AuthButton><AuthButton mode="login" className="landing-button--ghost">Log in</AuthButton></div></div></div></section></main><footer className="landing-footer"><div className="landing-container landing-footer__inner"><div className="landing-footer__brand"><Link className="landing-brand landing-brand--footer" to="/"><BrandMark /><span className="landing-brand__wordmark">ORBIX</span></Link><p>Inventory operations for teams that want speed, clarity, and fewer moving parts.</p></div><div className="landing-footer__links"><a href="#features">Features</a><a href="#contact">Contact</a><a href="mailto:orbixsupport@gmail.com">orbixsupport@gmail.com</a></div></div></footer></div>;
}
