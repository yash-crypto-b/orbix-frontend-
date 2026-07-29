import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Shield } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { authApi } from '../../api/authApi';
import SpecularButton from '../../components/marketing/SpecularButton';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Spinner from '../../components/ui/Spinner';
import { useAuthStore } from '../../store/authStore';

export default function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const setTokens = useAuthStore((state) => state.setTokens);
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
  });
  const from = useMemo(() => location.state?.from || '/dashboard', [location.state]);

  const registerMutation = useMutation({
    mutationFn: authApi.register,
    onSuccess: (data) => {
      setTokens(data);
      toast.success('Account created.');
      navigate(from, { replace: true });
    },
    onError: (error) => {
      const message =
        error?.response?.data?.error?.message ||
        error?.response?.data?.message ||
        error?.message ||
        'Unable to create account.';
      toast.error(message);
    },
  });

  return (
    <div className="auth-screen">
      <div className="auth-screen__grid">
        <div className="auth-screen__hero">
          <div className="hero-badge">
            <Shield size={16} />
            Create your workspace
          </div>
          <h1>Set up a clean inventory workspace in minutes.</h1>
          <p>
            Start with first in first out reminders, inventory tracking, QR access, and payment history in one organized dashboard.
          </p>
          <ul>
            <li>Fast setup for teams that need quick access</li>
            <li>Clear inventory views from day one</li>
            <li>Payment reminders and history ready to review</li>
          </ul>
        </div>

        <Card className="auth-card">
          <div className="auth-card__brand">
            <div className="sidebar__mark">Y</div>
            <div>
              <h2>Create an account</h2>
              <p>Join Orbix Inventory</p>
            </div>
          </div>

          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault();
              registerMutation.mutate(form);
            }}
          >
            <Input
              label="Username"
              value={form.username}
              onChange={(event) => setForm((current) => ({ ...current, username: event.target.value }))}
            />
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
              disabled={registerMutation.isPending}
            >
              {registerMutation.isPending ? <Spinner size="sm" /> : 'Create an account'}
            </SpecularButton>
          </form>

          <div className="auth-card__links">
            <Link className="auth-card__link-button" to="/login">
              Back to login
            </Link>
          </div>

          <div className="auth-card__footnote">
            Your account starts with the default workspace role, and your team can adjust access later.
          </div>
        </Card>
      </div>
    </div>
  );
}
