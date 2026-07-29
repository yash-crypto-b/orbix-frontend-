import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Shield } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { authApi } from '../../api/authApi';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Spinner from '../../components/ui/Spinner';
import SoftAurora from '../../components/marketing/SoftAurora';
import SpecularButton from '../../components/marketing/SpecularButton';
import { useAuthStore } from '../../store/authStore';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const setTokens = useAuthStore((state) => state.setTokens);
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({
    email: '',
    password: '',
  });
  const from = useMemo(() => location.state?.from || '/dashboard', [location.state]);

  const loginMutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: (data) => {
      setTokens(data);
      toast.success('Welcome back.');
      navigate(from, { replace: true });
    },
    onError: (error) => {
      const message =
        error?.response?.data?.error?.message ||
        error?.response?.data?.message ||
        error?.message ||
        'Unable to sign in.';
      toast.error(message);
    },
  });

  return (
    <div className="auth-screen">
      <div className="auth-screen__aurora" aria-hidden="true">
        <SoftAurora
          speed={0.48}
          scale={1.7}
          brightness={0.88}
          color1="#f7f7f7"
          color2="#d4af37"
          noiseFrequency={2.25}
          noiseAmplitude={1}
          bandHeight={0.42}
          bandSpread={1.08}
          octaveDecay={0.22}
          layerOffset={0.4}
          colorSpeed={0.9}
          enableMouseInteraction={false}
          mouseInfluence={0.16}
        />
      </div>
      <div className="auth-screen__glow auth-screen__glow--one" aria-hidden="true" />
      <div className="auth-screen__glow auth-screen__glow--two" aria-hidden="true" />

      <div className="auth-screen__grid">
        <div className="auth-screen__hero">
          <div className="hero-badge">
            <Shield size={16} />
            Warehouse command center
          </div>
          <h1>See first in first out reminders, inventory movement, and payment history in one place.</h1>
          <p>
            Built for dense operational work: track your inventory, open QR-backed batches, follow payment reminders,
            and keep your team moving fast.
          </p>
          <ul>
            <li>First in first out reminders that keep older stock moving</li>
            <li>Role-aware access for the right team views</li>
            <li>Fast tables and cards for quick daily decisions</li>
          </ul>
        </div>

        <Card className="auth-card">
          <div className="auth-card__brand">
            <div className="sidebar__mark">Y</div>
            <div>
              <h2>Orbix Inventory</h2>
              <p>Sign in with email</p>
            </div>
          </div>

          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault();
              loginMutation.mutate(form);
            }}
          >
            <Input
              label="Email"
              type="email"
              value={form.email}
              onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
            />
            <label className="field">
              <span className="field__label">Password</span>
              <div className="password-field">
                <input
                  className="input"
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
                />
                <button type="button" className="icon-button" onClick={() => setShowPassword((current) => !current)}>
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>

            <SpecularButton
              type="submit"
              className="auth-card__specular auth-card__specular--submit"
              size="md"
              radius={16}
              tint="#ffffff"
              tintOpacity={0.06}
              blur={0}
              textColor="#0d0d0d"
              lineColor="#fff6c7"
              baseColor="#8a6500"
              intensity={1}
              shineSize={9}
              shineFade={34}
              thickness={1}
              speed={0.35}
              followMouse
              proximity={220}
              autoAnimate={false}
              disabled={loginMutation.isPending}
            >
              {loginMutation.isPending ? <Spinner size="sm" /> : 'Login'}
            </SpecularButton>
          </form>

          <div className="auth-card__links">
            <Link className="auth-card__link-button" to="/register">
              Create an account
            </Link>
          </div>

          <div className="auth-card__footnote">
            Use your workspace credentials to continue. If you are new here, create an account first and then sign in.
          </div>
        </Card>
      </div>
    </div>
  );
}
