import { useEffect, useEffectEvent, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import '../../styles/Notification.css';

export default function Notification({ type = 'error', message, onClose, retry, busy }) {
  return <Popup key={type + message} {...{ type, message, onClose, retry, busy }} />;
}

function Popup({ type, message, onClose, retry, busy }) {
  const [closed, setClosed] = useState(false);
  const [paused, setPaused] = useState(false);
  const Icon = type === 'success' ? CheckCircle2 : type === 'error' ? AlertCircle : Info;

  const onTimeout = useEffectEvent(() => onClose?.());
  useEffect(() => {
    if (type !== 'success' || paused || closed) return;
    const timer = window.setTimeout(() => {
      setClosed(true);
      onTimeout();
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [type, paused, closed]);

  if (closed) return null;
  return createPortal(
    <div className="livreo-popup" data-type={type}
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <Icon size={21} aria-hidden="true" />
      <div>
        <p role={type === 'error' ? 'alert' : 'status'}>{message}</p>
        {retry && <button type="button" disabled={busy} onClick={retry}>Réessayer</button>}
      </div>
      <button type="button" aria-label="Fermer la notification"
        onClick={() => { setClosed(true); onClose?.(); }}><X size={18} /></button>
    </div>,
    document.getElementById('notifications')
  );
}
