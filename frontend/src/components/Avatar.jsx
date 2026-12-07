import { useState } from 'react';
import { pictureUrl } from '../api/axiosClient';

const PLACEHOLDER = '/placeholder-avatar.svg';

// Shows the employee's picture, or the placeholder when there is none (or it fails to load).
export default function Avatar({ path, name, size = 44, className = '' }) {
  const [failed, setFailed] = useState(false);
  const src = !path || failed ? PLACEHOLDER : pictureUrl(path);
  return (
    <img
      src={src}
      alt={path && !failed ? `Profile picture of ${name}` : `No profile picture for ${name}`}
      width={size}
      height={size}
      className={`avatar ${className}`}
      onError={() => setFailed(true)}
      loading="lazy"
    />
  );
}
