import { cn } from '../../lib/cn';

export default function Input({ className, label, error, ...props }) {
  return (
    <label className="field">
      {label ? <span className="field__label">{label}</span> : null}
      <input className={cn('input', error && 'input--error', className)} {...props} />
      {error ? <span className="field__error">{error}</span> : null}
    </label>
  );
}
