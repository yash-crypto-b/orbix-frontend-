import { useQuery } from '@tanstack/react-query';
import { slotApi } from '../../api/slotApi';
import { queryKeys } from '../../lib/queryKeys';

/**
 * Slot picker for the receiving form. Lists active slots with live occupancy
 * from the backend; occupied/maintenance slots are disabled with a reason.
 */
export default function SlotSelector({ value, onChange, allowEmpty = true }) {
  const slotsQuery = useQuery({
    queryKey: queryKeys.slots({ view: 'available' }),
    queryFn: slotApi.available,
    staleTime: 30 * 1000,
  });

  const slots = slotsQuery.data?.slots || [];

  return (
    <label className="field">
      <span className="field__label">Slot</span>
      <select className="input" value={value || ''} onChange={(event) => onChange(event.target.value)}>
        {allowEmpty ? <option value="">Assign later</option> : null}
        {slots.map((slot) => {
          const disabled = !slot.isActive || slot.status === 'maintenance' || slot.status === 'retired';
          return (
            <option key={slot.id} value={slot.id} disabled={disabled}>
              {slot.slotCode}
              {slot.isOccupied ? ' (occupied)' : disabled ? ` (${slot.status})` : ''}
            </option>
          );
        })}
      </select>
      {slotsQuery.isError ? <span className="field__error">Slots unavailable</span> : null}
    </label>
  );
}
