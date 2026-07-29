import { cn } from '../../lib/cn';

export function Card({ className, children }) {
  return <div className={cn('card', className)}>{children}</div>;
}

export function CardHeader({ className, children }) {
  return <div className={cn('card__header', className)}>{children}</div>;
}

export function CardTitle({ className, children }) {
  return <h3 className={cn('card__title', className)}>{children}</h3>;
}

export function CardBody({ className, children }) {
  return <div className={cn('card__body', className)}>{children}</div>;
}

export default Card;
