import { Link, useLocation } from 'react-router-dom';
import Card, { CardBody, CardHeader, CardTitle } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';

export default function InvitationPendingPage() {
  const location = useLocation();
  const organization = location.state?.organization;
  const invitations = location.state?.invitations || [];

  return (
    <div className="page-stack">
      <Card>
        <CardHeader>
          <CardTitle>Invitation pending</CardTitle>
          <Badge status="pending">Waiting on team</Badge>
        </CardHeader>
        <CardBody>
          <p>The workspace is ready. Invitations were sent and will expire in 24 hours.</p>
          <div className="stack">
            <div>
              <strong>Organization</strong>
              <div>{organization?.name || 'Workspace created'}</div>
            </div>
            {invitations.map(({ invitation, invitationLink }) => (
              <div key={`${invitation?.email}-${invitation?.role}`} className="card card--soft">
                <strong>{invitation?.role}</strong>
                <div>{invitation?.email}</div>
                {invitationLink ? <a href={invitationLink}>{invitationLink}</a> : null}
              </div>
            ))}
            <Link className="btn" to="/dashboard">
              Create another workspace
            </Link>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
