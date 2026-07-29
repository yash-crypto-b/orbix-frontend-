import { cn } from '../../lib/cn';

export default function Button({ className, variant = 'primary', ...props }) {
  return <button className={cn('btn', `btn--${variant}`, className)} {...props} />;
}
