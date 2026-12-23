// Exécuter sur une base locale jetable initialisée avec init.sql.
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
const url = new URL(process.env.LIVREO_TEST_DATABASE_URL);
assert.equal(url.hostname,'127.0.0.1');
assert.equal(url.pathname,'/livreo_test');
process.env.DATABASE_URL=url.href;
process.env.DIRECT_URL=url.href;
process.env.JWT_SECRET=randomUUID();
const {default:app}=await import('../src/app.js');
const {default:db}=await import('../src/config/db.js');
const server=app.listen(0,'127.0.0.1');
await new Promise(resolve=>server.once('listening',resolve));
async function call(method,path,token,data,expected=200) {
  const r=await fetch('http://127.0.0.1:'+server.address().port+'/api/'+path,{method,
    headers:{'content-type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(data)});
  const response=await r.json();
  assert.equal(r.status,expected,path+' '+r.status+' '+response.message);
  return response;
}
try {
  const password=randomUUID();
  async function login(role) {
    const email=randomUUID()+'@example.org';
    const user=await db.user.create({data:{role,email,nom:role,password:await bcrypt.hash(password,4)}});
    const {token}=await call('POST','auth/login',null,{email,password});
    return {token,id:user.id};
  }
  const a=await login('ADMIN'),s=await login('SELLER'),other=await login('SELLER'),d=await login('DELIVERY');
  const {zone}=await call('POST','zones',a.token,{nom:randomUUID(),fraisLivraison:5000},201);
  const data={customerName:'Test',customerPhone:'000',deliveryAddress:'Test',zoneId:zone.id,items:[{productName:'Test',quantity:1,unitPrice:15000}]};
  const create=async()=> (await call('POST','orders',s.token,data,201)).order;
  const o=await create(),p='deliveries/'+o.delivery.id;
  await call('PATCH','orders/'+o.id,other.token,{action:'cancel',reason:'test'},404);
  await call('PATCH','orders/'+o.id,s.token,{...data,action:'edit',destinationLatitude:-18,destinationLongitude:47});
  await call('PATCH',p+'/assign',a.token,{deliveryPersonId:d.id});
  await call('PATCH',p+'/status',d.token,{status:'EN_ROUTE'});
  const payload={status:'LIVREE',recipient:'Test',collectedAmount:20000};
  await call('PATCH',p+'/status',d.token,payload,400);
  payload.photo='data:image/jpeg;base64,'+readFileSync(new URL('./fixtures/profile-photo.jpg',import.meta.url)).toString('base64');
  await call('PATCH',p+'/status',d.token,payload);
  assert.equal((await call('GET',p+'/proof',s.token)).photo,payload.photo);
  await call('GET',p+'/proof',other.token,undefined,404);
  await call('GET',p+'/proof',null,undefined,401);
  assert.ok(!(await call('GET','tracking/'+o.delivery.trackingCode)).tracking.photo);
  const settle=(kind,amount,status)=>call('POST',p+'/settlements',a.token,{kind,amount,reference:'Test'},status);
  await settle('PAYOUT',15000,409);
  await settle('CASH',20000);
  await settle('PAYOUT',15000);
  await settle('PAYOUT',15000,409);
  assert.equal((await call('GET','orders',s.token)).orders[0].delivery.payments.length,1);
  await call('GET','deliveries',a.token);
  const failed=await create(),f='deliveries/'+failed.delivery.id;
  await call('PATCH',f+'/assign',a.token,{deliveryPersonId:d.id});
  await call('PATCH',f+'/status',d.token,{status:'EN_ROUTE'});
  await call('PATCH',f+'/status',d.token,{status:'ECHEC',failureReason:'Absent'});
  await call('PATCH','orders/'+failed.id,a.token,{action:'return',reason:'Restitué'});
  await call('PATCH','orders/'+(await create()).id,s.token,{action:'cancel',reason:'Test'});
  const postponed=await create(), route='deliveries/'+postponed.delivery.id;
  await call('PATCH',route+'/assign',a.token,{deliveryPersonId:d.id});
  await call('PATCH',route+'/status',d.token,{status:'EN_ROUTE'});
  await call('PATCH',route+'/status',d.token,{status:'ECHEC',failureReason:'Absent'});
  const retry={status:'REPROGRAMMEE',scheduledAt:new Date(Date.now()+3600000).toISOString()};
  await call('PATCH',route+'/status',d.token,retry,409);
  await call('PATCH',route+'/status',a.token,retry);
  await call('PATCH',route+'/assign',a.token,{deliveryPersonId:d.id});
  await call('PATCH',route+'/status',d.token,{status:'EN_ROUTE'},400);
  await call('PATCH','users/'+d.id,a.token,{nom:'Livreur',email:randomUUID()+'@example.org'});
  await call('PATCH','zones/'+zone.id,a.token,{nom:zone.nom,fraisLivraison:4000,isActive:false});
  await call('PUT','users/'+s.id+'/password',a.token,{password:randomUUID()});
  await call('GET','orders',s.token,undefined,401);
  console.log('Parcours API validé');
} finally {server.close();await db.$disconnect();}
