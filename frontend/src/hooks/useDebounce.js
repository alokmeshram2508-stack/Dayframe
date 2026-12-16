import { useEffect, useState } from 'react';

/**
 * Delays updating a reactive value until the specified delay has elapsed without changes.
 */
export const useDebounce = (value, delayMs = 220) => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debouncedValue;
};
