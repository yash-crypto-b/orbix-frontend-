import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { KeyRound, Mail } from 'lucide-react';
import Card, { CardBody, CardHeader, CardTitle } from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import { organizationApi } from '../../api/organizationApi';

export default function AcceptInvitationPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [form, setForm] = useState({
    fullName: '',
    password: '',
  });

  const acceptMutation = useMutation({
    mutationFn: organizationApi.acceptInvite,
    onSuccess: (data) => {
      toast.success('Invitation accepted.');
      navigate('/invitation/accepted', { state: data });
    },
    onError: (error) => {
      toast.error(error?.response?.data?.error?.message || 'Unable to accept invitation.');
    },
  });

  return (
    <div className="auth-screen">
      <Card className="auth-card auth-card--wide">
        <CardHeader>
          <CardTitle>Accept invitation</CardTitle>
        </CardHeader>
        <CardBody>
          <div className="stack">
            <p className="eyebrow">Secure invite link</p>
            <p>
              This invitation is tied to a role and expires after 24 hours. Enter your details to create access.
            </p>

            <form
              className="stack"
              onSubmit={(event) => {
                event.preventDefault();
                acceptMutation.mutate({ token, ...form });
              }}
            >
              <Input
                label="Full name"
                value={form.fullName}
                onChange={(event) => setForm((current) => ({ ...current, fullName: event.target.value }))}
                placeholder="Jordan Lee"
              />
              <Input
                label="Password"
                type="password"
                value={form.password}
                onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
                placeholder="Create a secure password"
              />
              <div className="field">
                <span className="field__label">Invitation token</span>
                <div className="input input--readonly">
                  <Mail size={16} />
                  <span>{token || 'Missing token'}</span>
                </div>
              </div>
              <Button type="submit" disabled={!token || acceptMutation.isPending}>
                {acceptMutation.isPending ? <Spinner size="sm" /> : (
                  <>
                    <KeyRound size={16} /> Accept invitation
                  </>
                )}
              </Button>
            </form>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
