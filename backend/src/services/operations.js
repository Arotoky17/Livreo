import { z } from 'zod';
import { validateProfilePhoto } from './profilePhoto.service.js';

export function check(ok, message, statusCode = 400) {
  if (!ok) throw Object.assign(new Error(message), { statusCode });
}
const text = n => z.string().trim().min(1).max(n);
const price = z.number().finite().min(0).max(1e9);
export const zone = z.object({nom:text(100),description:z.string().trim().max(500).nullish(),fraisLivraison:price});
export const account = z.object({nom:text(150),email:text(254).email().toLowerCase(),telephone:z.string().trim().max(60).nullish()});
export const password = z.string().refine(v => [...v].length >= 15 && Buffer.byteLength(v) <= 72,
  'Mot de passe requis de 15 caractères minimum et 72 octets maximum.');
const latitude = z.number().min(-90).max(90), longitude = z.number().min(-180).max(180);
export const position = z.object({ latitude,longitude,accuracy:z.number().finite().nonnegative().nullish(),
  speed:z.number().finite().nonnegative().nullish(), heading:z.number().min(0).max(360).nullish() });
export const sale = z.object({
  customerName:text(200), customerPhone:text(60), deliveryAddress:text(500), zoneId:z.string().uuid(),
  deliveryDetails:z.string().trim().max(500).nullish(),notes:z.string().trim().max(500).nullish(),
  destinationLatitude:latitude.nullish(),destinationLongitude:longitude.nullish(),
  paymentMethod:z.enum(['CASH_ON_DELIVERY','PREPAID']).default('CASH_ON_DELIVERY'),
  items:z.array(z.object({productName:text(160),quantity:z.number().int().min(1).max(100000),unitPrice:price})).min(1).max(30)
}).refine(v => (v.destinationLatitude == null) === (v.destinationLongitude == null));

export function transition(d, input, role) {
  const { status, collectedAmount } = input;
  const admin = role === 'ADMIN';
  const now = new Date();
  if (status === 'REPROGRAMMEE' && admin && d.status === 'ECHEC') {
    const scheduledAt = z.string().datetime().transform(v=>new Date(v)).parse(input.scheduledAt);
    check(scheduledAt > now, 'Choisissez une date future.');
    return {status, scheduledAt, startedAt:null, assignedAt:null, deliveryPersonId:null, routePosition:null};
  }
  if (status === 'EN_ROUTE' && d.status === 'AFFECTEE' && d.deliveryPersonId) {
    check(!d.scheduledAt || d.scheduledAt <= now, 'Le créneau prévu n’est pas encore atteint.');
    return {status, startedAt:now, failureReason:null};
  }
  check(d.status === 'EN_ROUTE' && ['ECHEC','LIVREE'].includes(status), 'Transition interdite.',409);
  if (status === 'ECHEC') return {status, failureReason:text(500).parse(input.failureReason)};
  const data = {status, completedAt:now, proof:{create:{
    recipient:text(120).parse(input.recipient), photo:validateProfilePhoto(input.photo)
  }}};
  if (d.order.paymentMethod === 'PREPAID') {
    check(collectedAmount === undefined, 'Aucun encaissement sur une commande prépayée.');
  } else {
    check(Number.isSafeInteger(collectedAmount) && collectedAmount >= 0 && collectedAmount <= 3000001000000000, 'Montant entier en ariary requis.');
    data.collectedAmount = collectedAmount;
    data.sellerPayout = Math.max(0, collectedAmount - d.order.deliveryFee);
  }
  return data;
}

export function settlementAmount(d, kind) {
  check(d?.status === 'LIVREE' && d.order.paymentMethod === 'CASH_ON_DELIVERY', 'Course non éligible.',409);
  check(!d.payments.some(p => p.kind === kind), 'Règlement déjà enregistré.',409);
  check(kind === 'CASH' || d.payments.some(p => p.kind === 'CASH'), 'Confirmez la remise de caisse au préalable.',409);
  const amount = kind === 'CASH' ? d.collectedAmount : d.sellerPayout;
  check(Number.isFinite(amount) && amount > 0 && Math.round(amount * 100) / 100 === amount, 'Montant à vérifier.');
  return amount;
}
