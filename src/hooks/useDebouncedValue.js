import { useEffect, useState } from 'react';

/**
 * Debounce a fast-changing value (search input) so server queries fire only
 * after the user pauses typing.
 */
export default function useDebouncedValue(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
