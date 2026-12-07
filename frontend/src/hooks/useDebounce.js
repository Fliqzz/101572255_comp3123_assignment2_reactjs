import { useEffect, useState } from 'react';

// Returns `value` only after it has stopped changing for `delay` ms,
// so search does not send a request on every keystroke.
export default function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}
