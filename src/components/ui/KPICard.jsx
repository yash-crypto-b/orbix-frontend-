import { Card, CardBody } from './Card';

export default function KPICard({ label, value, subtitle, delta, icon }) {
  return (
    <Card className="kpi">
      <CardBody className="kpi__body">
        <div className="kpi__top">
          <div>
            <p className="kpi__label">{label}</p>
            <div className="kpi__value">{value}</div>
          </div>
          <div className="kpi__icon">{icon}</div>
        </div>
        {subtitle ? <p className="kpi__subtitle">{subtitle}</p> : null}
        {delta ? <p className={`kpi__delta ${delta >= 0 ? 'is-positive' : 'is-negative'}`}>{delta > 0 ? '+' : ''}{delta}%</p> : null}
      </CardBody>
    </Card>
  );
}
