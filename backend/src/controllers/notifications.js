import prisma from '../config/db.js';

export const notifications = notificationHandler(prisma);

export function notificationHandler(db) {
  return async (req, res, next) => {
    try {
      res.set('Cache-Control', 'no-store');
      const { role, id } = req.user;
      const now = Date.now();
      const since = Number(req.query.since);
      // Initial connection establishes a baseline without replaying the history.
      if (!Number.isSafeInteger(since) || since <= 0 || since > now) {
        return res.json({ cursor: now, events: [] });
      }
      // Allow recent transactions time to commit before advancing the cursor.
      const cursor = Math.max(since, now - 2000);
      const createdAt = { gt: new Date(Math.max(since, now - 86400000)), lte: new Date(cursor) };
      const delivery = role === 'SELLER' ? { order: { sellerId: id } }
        : role === 'DELIVERY' ? { deliveryPersonId: id } : {};
      const [orders, changes] = await Promise.all([
        role === 'ADMIN' ? db.order.findMany({
          where: { createdAt },
          select: { id: true, createdAt: true, delivery: { select: { trackingCode: true } } },
        }) : [],
        db.statusHistory.findMany({
          where: {
            createdAt, delivery,
            status: { in: role === 'DELIVERY' ? ['AFFECTEE'] : ['AFFECTEE', 'EN_ROUTE', 'LIVREE', 'ECHEC'] },
            OR: [{ changedById: null }, { changedById: { not: id } }],
          },
          select: { id: true, status: true, createdAt: true, delivery: { select: { trackingCode: true } } },
        }),
      ]);
      const events = [...orders, ...changes].sort((a, b) => a.createdAt - b.createdAt)
        .map(row => ({
          id: row.id, status: row.status ?? 'VENTE',
          code: row.delivery?.trackingCode ?? 'CMD-' + row.id.slice(0, 8).toUpperCase(),
        }));
      return res.json({ cursor, events });
    } catch (error) {
      next(error);
    }
  };
}
