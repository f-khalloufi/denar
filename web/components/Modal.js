'use client';
import { useEffect } from 'react';
import { useLang } from '@/components/Lang';

export default function Modal({ onClose, children }) {
  const { t } = useLang();
  useEffect(() => {
    const onKey = e => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [onClose]);
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" onClick={e => e.stopPropagation()}>
        <button className="icon x" onClick={onClose} aria-label={t('close')}>✕</button>
        {children}
      </div>
    </div>
  );
}
