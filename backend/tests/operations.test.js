import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {transition,settlementAmount,position,sale,password} from '../src/services/operations.js';

const photo='data:image/jpeg;base64,'+readFileSync(new URL('./fixtures/profile-photo.jpg',import.meta.url)).toString('base64');
const course={status:'EN_ROUTE',order:{deliveryFee:5000,paymentMethod:'CASH_ON_DELIVERY'}};
const done={status:'LIVREE',collectedAmount:20000,recipient:'Test',photo};
test('Photo et réceptionnaire obligatoires',()=>{
  for(const overrides of [{recipient:' '},{photo:null},{photo:'data:text/plain,abc'},{collectedAmount:-1},{collectedAmount:null}])
    assert.throws(()=>transition(course,{...done,...overrides},'DELIVERY'));
  const result=transition(course,done,'DELIVERY');
  assert.equal(result.sellerPayout,15000);
  assert.ok(Buffer.isBuffer(result.proof.create.photo));
});
test('Prépayé sans second encaissement',()=>{
  const prepaid={...course,order:{paymentMethod:'PREPAID'}};
  assert.throws(()=>transition(prepaid,done,'DELIVERY'));
  assert.equal(transition(prepaid,{...done,collectedAmount:undefined},'DELIVERY').sellerPayout,undefined);
});
test('Clôture définitive et reprogrammation réservée à un administrateur',()=>{
  const failed={status:'ECHEC'},next={status:'REPROGRAMMEE',scheduledAt:new Date(Date.now()+600000).toISOString()};
  assert.throws(()=>transition(done,done,'ADMIN'));
  assert.throws(()=>transition(failed,next,'DELIVERY'));
  const data=transition(failed,next,'ADMIN');
  assert.throws(()=>transition({...data,status:'AFFECTEE',deliveryPersonId:'x'},{status:'EN_ROUTE'},'DELIVERY'));
});
test('Règlement complet unique après remise de caisse',()=>{
  const d={...course,...done,sellerPayout:15000,payments:[]};
  assert.throws(()=>settlementAmount(d,'PAYOUT'));
  assert.equal(settlementAmount(d,'CASH'),20000);
  d.payments.push({kind:'CASH'});
  assert.throws(()=>settlementAmount(d,'CASH'));
  assert.equal(settlementAmount(d,'PAYOUT'),15000);
  d.payments.push({kind:'PAYOUT'});
  assert.throws(()=>settlementAmount(d,'PAYOUT'));
});
test('Validation de saisie',()=>{
  assert.throws(()=>position.parse({latitude:91,longitude:0}));
  assert.throws(()=>sale.parse({items:[]}));
  assert.throws(()=>password.parse('x'));
});
