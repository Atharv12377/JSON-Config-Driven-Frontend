'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function DeleteFlowButton({ id, title }) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  async function deleteFlow() {
    if (!window.confirm(`Delete ${title}?`)) return;
    setDeleting(true);
    setError('');
    try {
      const response = await fetch(`/api/admin/flows/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error((await response.json()).error);
      router.refresh();
    } catch (error) {
      setError(error.message);
      setDeleting(false);
    }
  }

  return <div><button className="admin-danger-link" type="button" disabled={deleting} onClick={deleteFlow}>Delete</button>{error && <p role="alert">{error}</p>}</div>;
}
