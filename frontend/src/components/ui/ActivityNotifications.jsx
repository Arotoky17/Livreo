import { useEffect, useEffectEvent, useState } from 'react';
import api from '../../services/api.js';
import Notification from './Notification.jsx';

const labels = {
  VENTE: ['Nouvelle vente', 'Nouvelles ventes'],
  AFFECTEE: ['Livraison affectée', 'Livraisons affectées'],
  EN_ROUTE: ['Livraison en route', 'Livraisons en route'],
  LIVREE: ['Livraison terminée', 'Livraisons terminées'],
  ECHEC: ['Échec de livraison', 'Échecs de livraison'],
};

export default function ActivityNotifications({ refresh }) {
  const [queue, setQueue] = useState([]);
  const updatePage = useEffectEvent(() => { void refresh(); });
  useEffect(() => {
    const controller = new AbortController();
    let cursor, timer;
    async function poll() {
      try {
        const { data } = await api.get('/notifications', {
          params: { since: cursor }, signal: controller.signal, timeout: 10000,
        });
        if (controller.signal.aborted) return;
        cursor = data.cursor;
        if (data.events.length) {
          const groups = new Map();
          for (const event of data.events) {
            if (!groups.has(event.status)) groups.set(event.status, []);
            groups.get(event.status).push(event);
          }
          const alerts = Array.from(groups, ([status, rows]) => ({
            id: rows[0].id,
            type: status === 'ECHEC' ? 'error' : 'success',
            message: rows.length === 1 ? labels[status][0] + ' · ' + rows[0].code
              : rows.length + ' ' + labels[status][1].toLowerCase(),
          }));
          setQueue(previous => [...previous, ...alerts]);
          updatePage();
        }
      } catch {
        // Retry from the same cursor after a network interruption.
      } finally {
        if (!controller.signal.aborted) timer = window.setTimeout(poll, 10000);
      }
    }
    void poll();
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, []);

  return queue.slice(0, 2).map(item => (
    <Notification key={item.id} type={item.type} message={item.message}
      onClose={() => setQueue(previous => previous.filter(entry => entry.id !== item.id))} />
  ));
}
