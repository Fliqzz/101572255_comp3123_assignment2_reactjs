import { useEffect } from 'react';

export default function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | Employee Management App` : 'Employee Management App';
  }, [title]);
}
