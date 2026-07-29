import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  BarChart3,
  CheckCircle2,
  Factory,
  Globe,
  LockKeyhole,
  MonitorCog,
  Network,
  Radar,
  ShieldCheck,
  Sparkles,
  Truck,
  Warehouse,
  Boxes,
} from 'lucide-react';
import SoftAurora from '../../components/marketing/SoftAurora';
import GooeyNav from '../../components/marketing/GooeyNav';
import SpecularButton from '../../components/marketing/SpecularButton';

const navLinks = [
  { label: 'Solutions', href: '#solutions' },
  { label: 'Tracking', href: '#tracking' },
  { label: 'Payments', href: '#payments' },
  { label: 'Case Studies', href: '#case-studies' },
];

const valueProps = [
  {
    icon: MonitorCog,
    title: 'First in first out reminders',
    description: 'Keep first in first out ordering front and center with reminders that help your team move older stock first.',
  },
  {
    icon: Network,
    title: 'Track your inventory',
    description: 'Follow stock, batches, and movement history from one workspace so every item stays visible at a glance.',
    accent: true,
  },
  {
    icon: BarChart3,
    title: 'Fast tables and cards',
    description: 'Move through compact dashboards, fast tables, and clean cards that keep daily work quick to scan.',
  },
];

const deepDivePoints = [
  {
    icon: CheckCircle2,
    title: 'QR access for every batch',
    description: 'Open batch details, scan QR codes, and jump straight to the records you need without extra searching.',
  },
  {
    icon: Radar,
    title: 'Payments with proper history',
    description: 'Review payment history, due dates, and reminders together so cash flow stays organized and easy to follow.',
  },
];

const testimonials = [
  {
    quote:
      'Orbix gave our team one place to manage stock movement, reminders, and payments without losing time across different tools.',
    name: 'Marcus Vance',
    role: 'Operations Director, NexGen Logistics',
    initials: 'MV',
  },
  {
    quote:
      'The first in, first out reminders helped us cut down on missed stock rotations and keep daily work much easier to review.',
    name: 'Ayesha Khan',
    role: 'Supply Chain Lead, Harbor Fresh',
    initials: 'AK',
  },
  {
    quote:
      'We now have cleaner workflows, faster checks, and better visibility into what needs attention across the business.',
    name: 'Daniel Brooks',
    role: 'Founder, Northline Retail',
    initials: 'DB',
  },
];

const trustIcons = [Factory, Truck, Boxes, Warehouse, BarChart3];

function BrandMark({ small = false }) {
  return (
    <div className={`landing-brand-mark${small ? ' landing-brand-mark--small' : ''}`}>
      <span>O</span>
    </div>
  );
}

function SectionHeading({ eyebrow, title, description, align = 'center' }) {
  return (
    <div className={`landing-section-heading landing-section-heading--${align}`}>
      <p className="landing-eyebrow">{eyebrow}</p>
      <h2 className="landing-h2">{title}</h2>
      <p className="landing-section-copy">{description}</p>
    </div>
  );
}

function LandingActionButton({ className = '', size = 'lg', href, to, children, ...props }) {
  return (
    <SpecularButton
      size={size}
      radius={18}
      tint="#ffffff"
      tintOpacity={0.04}
      blur={2}
      textColor="#f5f5f5"
      lineColor="#ffe28c"
      baseColor="#525252"
      intensity={1}
      shineSize={10}
      shineFade={40}
      thickness={1}
      speed={0.35}
      followMouse
      proximity={250}
      autoAnimate={false}
      href={href}
      to={to}
      className={`landing-action-button${className ? ` ${className}` : ''}`}
      {...props}
    >
      {children}
    </SpecularButton>
  );
}

export default function LandingPage() {
  const pageRef = useRef(null);
  const scrollFrameRef = useRef(0);
  const scrollStateRef = useRef({ scrollTop: 0, maxScroll: 1 });

  useEffect(() => {
    const root = pageRef.current;
    if (!root) return undefined;

    const revealTargets = root.querySelectorAll('[data-reveal]');
    const sections = root.querySelectorAll('.landing-hero, .landing-section');

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
          }
        });
      },
      { threshold: 0.18, rootMargin: '0px 0px -10% 0px' },
    );

    sections.forEach((section) => observer.observe(section));
    revealTargets.forEach((target) => observer.observe(target));

    const applyScrollState = () => {
      scrollFrameRef.current = 0;
      const { scrollTop, maxScroll } = scrollStateRef.current;
      const progress = maxScroll > 0 ? scrollTop / maxScroll : 0;
      root.style.setProperty('--scroll-progress', progress.toString());
      root.style.setProperty('--scroll-offset', `${scrollTop * 0.08}px`);
    };

    const scheduleScrollState = () => {
      if (scrollFrameRef.current) return;
      scrollFrameRef.current = window.requestAnimationFrame(applyScrollState);
    };

    const syncScrollState = () => {
      scrollStateRef.current.scrollTop = window.scrollY || document.documentElement.scrollTop;
      scrollStateRef.current.maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      scheduleScrollState();
    };

    syncScrollState();
    window.addEventListener('scroll', syncScrollState, { passive: true });
    window.addEventListener('resize', syncScrollState);

    return () => {
      observer.disconnect();
      if (scrollFrameRef.current) {
        window.cancelAnimationFrame(scrollFrameRef.current);
      }
      window.removeEventListener('scroll', syncScrollState);
      window.removeEventListener('resize', syncScrollState);
      root.style.removeProperty('--scroll-progress');
      root.style.removeProperty('--scroll-offset');
    };
  }, []);

  return (
    <div className="landing-page" ref={pageRef}>
      <div className="landing-scrollbar" aria-hidden="true">
        <span className="landing-scrollbar__fill" />
      </div>

      <div className="landing-page__aurora" aria-hidden="true">
        <SoftAurora
          speed={0.42}
          scale={1.85}
          brightness={0.92}
          color1="#f7f7f7"
          color2="#d4af37"
          noiseFrequency={2.15}
          noiseAmplitude={1}
          bandHeight={0.5}
          bandSpread={1.15}
          octaveDecay={0.24}
          layerOffset={0.35}
          colorSpeed={0.85}
          enableMouseInteraction={false}
          mouseInfluence={0.16}
        />
      </div>

      <header className="landing-nav">
        <div className="landing-nav__inner">
          <Link className="landing-brand" to="/">
            <BrandMark />
            <span className="landing-brand__name">ORBIX</span>
          </Link>

          <div className="landing-nav__center">
            <GooeyNav items={navLinks} initialActiveIndex={0} />
          </div>

          <div className="landing-nav__actions">
            <Link className="landing-text-button" to="/login">
              Login
            </Link>
            <LandingActionButton className="landing-action-button--secondary" size="sm" to="/register">
              Create an account
            </LandingActionButton>
            <LandingActionButton className="landing-action-button--primary" size="sm" to="/login">
              Get Started
            </LandingActionButton>
          </div>
        </div>
      </header>

      <main className="landing-main">
        <section className="landing-hero">
          <div className="landing-hero__glow landing-hero__glow--one" aria-hidden="true" />
          <div className="landing-hero__glow landing-hero__glow--two" aria-hidden="true" />

          <div className="landing-container landing-hero__grid">
            <div className="landing-hero__copy" data-reveal>
              <div className="landing-pill">
                <span className="landing-pill__dot" />
                Operational control, made calm
              </div>
              <h1 className="landing-h1">
                Manage inventory, automate operations, and grow your business all from one intelligent platform.
              </h1>

              <p className="landing-hero__text">
                Track stock, streamline workflows, manage payments, receive smart reminders, and gain real-time insights,
                designed to help modern businesses operate more efficiently.
              </p>

              <div className="landing-hero__features">
                <div className="landing-feature-item">
                  <span>-</span> First in first out reminders that keep older stock moving
                </div>
                <div className="landing-feature-item">
                  <span>-</span> Track your inventory across items and batches
                </div>
                <div className="landing-feature-item">
                  <span>-</span> QR lookup for fast batch access
                </div>
                <div className="landing-feature-item">
                  <span>-</span> Payment reminders with proper history
                </div>
                <div className="landing-feature-item">
                  <span>-</span> Fast tables and cards for daily work
                </div>
                <div className="landing-feature-item">
                  <span>-</span> A cleaner workflow without extra noise
                </div>
              </div>

              <div className="landing-hero__actions">
                <LandingActionButton className="landing-action-button--primary" to="/register">
                  Create an account
                </LandingActionButton>
                <LandingActionButton className="landing-action-button--secondary" to="/login">
                  Login
                </LandingActionButton>
                <LandingActionButton className="landing-action-button--secondary" href="#case-studies">
                  Learn More
                </LandingActionButton>
              </div>
            </div>

            <div className="landing-hero__visual" data-reveal>
              <div className="glass-card glass-card--hero">
                <img
                  alt="Futuristic automated warehouse at night"
                  decoding="async"
                  fetchPriority="high"
                  loading="eager"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuChFIfgp5bOD1V9h3kbgCxxS9hgI80HsebgJlyLJX0fVz0yJVBdHOC6PG7QCjr9ispYwC9hFGa8Sy1ZTSGws4YkwVOAzTCjV2U8lmafY8cTzaGtQN8vDoWWmI7ugiJeii1AdSZOWoMjBOYlPutPLcCQr_EK2VXONYdKi-6gbmxJ7qfgPdEXNF030wglfuv2l4pcYMv_ZfPoeNlw7Ux7FXF1Q3up4C2LgBiDZVeGyJw1cky57pa1uyKgIQ"
                />
              </div>
            </div>
          </div>
        </section>

        <section
          className="landing-section landing-section--soft"
          id="solutions"
        >
          <div className="landing-container">
            <SectionHeading
              eyebrow="Built for daily operations"
              title="Designed for teams that want speed and clarity"
              description="Use the same workspace to manage first in first out reminders, inventory movement, QR access, and payment history without jumping between tools."
            />

            <div className="landing-feature-grid" data-reveal>
              {valueProps.map(({ icon: Icon, title, description, accent }) => (
                <article
                  key={title}
                  className={`glass-card landing-feature-card${accent ? ' landing-feature-card--accent' : ''}`}
                >
                  <div className="landing-icon-badge">
                    <Icon size={28} />
                  </div>
                  <h3 className="landing-h3">{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section
          className="landing-section landing-section--deep"
          id="tracking"
        >
          <div className="landing-container landing-deep-grid">
            <div className="landing-deep-visual" data-reveal>
              <div className="glass-card landing-shot">
                <img
                  alt="First in, first out suggestion dashboard"
                  decoding="async"
                  loading="lazy"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuAgSrnHEitKtXSROu-wunwspTGnOX2AITOuaWAtIAR9gzKvUScXNCU4oGLYUPnyzNrDIgm6SaCJUnTaFeZXE8gsbeCm5QXF9CMtppoDLN9V9FUi-bh9YgBk3La4jmX6d2QaB5b7c_w07jrU3_1KW7Ec8HeNEidUOGcXXEb-PGl8OjiUo_EsGHKFkeLRfUV1iBmujTVTpFsVuQqikXMqX6n2TszwLS0I5HJ91rMgX38YvO8F6hA0grRqQA"
                />
              </div>
              <div className="glass-card landing-shot landing-shot--offset">
                <img
                  alt="Batch tracking timeline view"
                  decoding="async"
                  loading="lazy"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuAz44WYY_VTaf06McxpaXsJ_-_9GiZ0BXY1sEowwdE-Eyp1KzF3AbZh1HOzgvEXAKWit78g0zAo0Vql2bxImIGQalbkIzaDwLwxKulaQC9o7OGIoJcQ4WP3fhlrhbmNclx6rivxj75XyO_D-p76gIuskL4KF8t2ZlUpmoSD8DDs8gv91P_DUzqRFdZpPnPkZV2AH2BGU4Vp7kcw4pkEvIYaAYDz9Xc21ClvR70-luiVdWuK_6plTpTVLg"
                />
              </div>
            </div>

            <div className="landing-deep-copy" id="payments" data-reveal>
              <p className="landing-eyebrow landing-eyebrow--left">Operational visibility</p>
              <h2 className="landing-h2 landing-h2--left">
                Batch tracking, <br />
                <span className="landing-gradient-text">QR access, and payment history</span>
              </h2>

              <div className="landing-point-list">
                {deepDivePoints.map(({ icon: Icon, title, description }) => (
                  <div key={title} className="landing-point">
                    <div className="landing-point__icon">
                      <Icon size={18} />
                    </div>
                    <div>
                      <h3 className="landing-h3 landing-h3--small">{title}</h3>
                      <p>{description}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="landing-metrics">
                <div className="landing-metrics__header">
                  <span>LIVE WORKFLOW DATA</span>
                  <BadgeCheck size={16} />
                </div>
                <div className="landing-progress" aria-hidden="true">
                  <div className="landing-progress__fill" />
                </div>
                <div className="landing-metrics__foot">
                  <span className="landing-metrics__score">FAST TABLES + CARDS</span>
                  <span className="landing-metrics__note">Built for quick reviews and clean decision making</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          className="landing-section landing-section--trust"
        >
          <div className="landing-container">
            <p className="landing-trust-label">Trusted by Global Logistics Leaders</p>
            <div className="landing-trust-row" aria-label="Trusted by" data-reveal>
              {trustIcons.map((Icon, index) => (
                <Icon key={index} size={54} />
              ))}
            </div>

            <div className="landing-testimonial" id="case-studies" data-reveal>
              <div className="landing-quote-mark">"</div>
              <div className="landing-testimonial__grid">
                {testimonials.map(({ quote, name, role, initials }) => (
                  <div key={name} className="glass-card landing-testimonial__card" data-reveal>
                    <p className="landing-testimonial__quote">{quote}</p>

                    <div className="landing-testimonial__person">
                      <div className="landing-testimonial__avatar" aria-hidden="true">
                        {initials}
                      </div>
                      <div>
                        <strong>{name}</strong>
                        <span>{role}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="landing-section landing-section--cta">
          <div className="landing-container landing-cta" data-reveal>
            <h2 className="landing-h2 landing-cta__title">
              Ready to optimize your operations?
              <br />
              <span className="landing-gradient-text landing-gradient-text--italic">Start with a faster account setup.</span>
            </h2>

            <div className="landing-cta__actions">
              <LandingActionButton className="landing-action-button--primary" to="/register">
                Create an account
              </LandingActionButton>
              <LandingActionButton className="landing-action-button--secondary" to="/login">
                Login
              </LandingActionButton>
            </div>

            <div className="landing-cta__trust">
              <div className="landing-cta__trust-item">
                <ShieldCheck size={18} />
                <span>GDPR Compliant</span>
              </div>
              <div className="landing-cta__trust-item">
                <LockKeyhole size={18} />
                <span>256-bit Encryption</span>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-container landing-footer__inner">
          <div className="landing-footer__brand">
            <Link className="landing-brand landing-brand--footer" to="/">
              <BrandMark small />
              <span className="landing-brand__name">ORBIX</span>
            </Link>
            <p>High-performance warehouse intelligence for the global enterprise.</p>
          </div>

          <div className="landing-footer__links">
            <a href="#solutions">Privacy Policy</a>
            <a href="#solutions">Terms of Service</a>
            <a href="mailto:orbixsupport@gmail.com">orbixsupport@gmail.com</a>
          </div>

          <div className="landing-footer__social">
            <SpecularButton
              size="sm"
              radius={999}
              tint="#ffffff"
              tintOpacity={0.04}
              blur={2}
              textColor="#f5f5f5"
              lineColor="#ffe28c"
              baseColor="#525252"
              intensity={1}
              shineSize={10}
              shineFade={40}
              thickness={1}
              speed={0.35}
              followMouse
              proximity={250}
              autoAnimate={false}
              type="button"
              aria-label="Share"
              className="landing-social-button"
            >
              <Sparkles size={16} />
            </SpecularButton>
            <SpecularButton
              size="sm"
              radius={999}
              tint="#ffffff"
              tintOpacity={0.04}
              blur={2}
              textColor="#f5f5f5"
              lineColor="#ffe28c"
              baseColor="#525252"
              intensity={1}
              shineSize={10}
              shineFade={40}
              thickness={1}
              speed={0.35}
              followMouse
              proximity={250}
              autoAnimate={false}
              type="button"
              aria-label="Language"
              className="landing-social-button"
            >
              <Globe size={16} />
            </SpecularButton>
          </div>
        </div>
      </footer>
    </div>
  );
}
