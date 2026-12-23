import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import db from '../config/db.js';
import {authenticate} from '../middlewares/auth.middleware.js';
import {authorize} from '../middlewares/role.middleware.js';
import {check,account,password,zone,sale,settlementAmount} from '../services/operations.js';

const router = Router();
const handle = fn => async (req,res,next) => {
  try { res.json(await fn(req)); } catch (error) { next(error); }
};
const admin = authorize('ADMIN');
const reason = z.string().trim().min(1).max(500);
const transaction = fn => db.$transaction(fn,{isolationLevel:'Serializable'});
router.use(authenticate);
router.patch('/users/:id',admin,handle(async ({params,body}) => {
  const data = account.parse(body);
  await db.user.update({where:{id:params.id},data});
  return {success:true};
}));
router.put('/users/:id/password',admin,handle(async ({params,body,user}) => {
  check(user.id !== params.id,'Utilisez votre page de changement de mot de passe.');
  const hash = await bcrypt.hash(password.parse(body.password),10);
  await db.user.update({where:{id:params.id,role:{in:['DELIVERY','SELLER']}},data:{password:hash}});
  return {success:true};
}));
router.patch('/zones/:id',admin,handle(async ({params,body}) =>
  db.zone.update({where:{id:params.id},data:zone.extend({isActive:z.boolean()}).parse(body)})));

router.get('/deliveries/:id/proof',handle(async ({params,user}) => {
  const scope = user.role === 'ADMIN' ? {} : user.role === 'SELLER' ? {order:{sellerId:user.id}} : {deliveryPersonId:user.id};
  const d = await db.delivery.findFirst({where:{id:params.id,...scope},select:{proof:true}});
  check(d?.proof,'Preuve indisponible.',404);
  return {...d.proof,photo:'data:image/jpeg;base64,'+d.proof.photo.toString('base64')};
}));
router.post('/deliveries/:id/settlements',admin,handle(({params,body,user}) => transaction(async tx=>{
  const kind = z.enum(['CASH','PAYOUT']).parse(body.kind);
  const d = await tx.delivery.findUnique({where:{id:params.id},include:{order:true,payments:true}});
  const amount = settlementAmount(d,kind);
  check(amount === body.amount, 'Montant modifié, actualisez.',409);
  return tx.settlement.create({data:{kind,amount,reference:reason.parse(body.reference),adminId:user.id,deliveryId:d.id}});
})));

router.patch('/orders/:id',authorize('ADMIN','SELLER'),handle(({params,body,user}) => transaction(async tx=>{
  const order = await tx.order.findUnique({where:{id:params.id},include:{delivery:true}});
  check(order && (user.role === 'ADMIN' || user.id === order.sellerId),'Commande introuvable.',404);
  const d = order.delivery;
  const returned = body.action === 'return';
  check(returned ? user.role === 'ADMIN' && order.status === 'ECHEC'
    : ['EN_ATTENTE','VALIDEE','AFFECTEE','REPROGRAMMEE'].includes(order.status),'Opération interdite à ce stade.',409);
  if (body.action === 'cancel' || returned) {
    const comment = (returned ? 'Retour au vendeur — ' : 'Annulation — ') + reason.parse(body.reason);
    if (d) await tx.delivery.update({where:{id:d.id,status:order.status},data:{
      status:'ANNULEE',returnedAt:returned ? new Date() : null,routePosition:null,
      statusHistories:{create:{status:'ANNULEE',comment,changedById:user.id}}
    }});
    await tx.order.update({where:{id:order.id},data:{status:'ANNULEE',...(!d ? {notes:[order.notes,comment,user.id].filter(Boolean).join(' · ')} : {})}});
  } else {
    check(body.action === 'edit','Action inconnue.');
    const {items,...data} = sale.parse(body);
    const area = await tx.zone.findUnique({where:{id:data.zoneId}});
    check(area?.isActive,'Choisissez une zone active.');
    const deliveryFee = order.zoneId === area.id ? order.deliveryFee : area.fraisLivraison;
    const create = items.map(i=>({...i,totalPrice:i.quantity*i.unitPrice}));
    const totalProductsAmount = create.reduce((sum,i)=>sum+i.totalPrice,0);
    await tx.order.update({where:{id:order.id},data:{...data,deliveryFee,totalProductsAmount,
      totalAmount:totalProductsAmount+deliveryFee,items:{deleteMany:{},create}}});
    if (d) await tx.statusHistory.create({data:{deliveryId:d.id,status:d.status,changedById:user.id,comment:'Commande modifiée'}});
  }
  return {success:true};
})));
export default router;
