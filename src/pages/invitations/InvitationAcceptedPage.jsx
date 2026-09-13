import { Link, useLocation } from 'react-router-dom';
import Card, { CardBody, CardHeader, CardTitle } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';

export default function InvitationAcceptedPage() {
  const location = useLocation();
  const invitation = location.state?.invitation;
  const user = location.state?.user;

  return (
    <div className="page-stack">
      <Card>
        <CardHeader>
          <CardTitle>Invitation accepted</CardTitle>
          <Badge status="active">Ready</Badge>
        </CardHeader>
        <CardBody>
          <p>Your account has been linked to the workspace.</p>
          <div className="stack">
            <div>
              <strong>Email</strong>
              <div>{invitation?.email || user?.email || 'Confirmed'}</div>
            </div>
            <div>
              <strong>Role</strong>
              <div>{invitation?.role || user?.role || 'Assigned'}</div>
            </div>
            <Link className="btn" to="/login">
              Continue to login
            </Link>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
