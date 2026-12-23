import {useState} from 'react';
import {Dialog} from './PortalUI.jsx';
import OrderWizard from '../../pages/seller/OrderWizard.jsx';
import {ProofButton} from '../delivery/Proof.jsx';
import api from '../../services/api.js';
import {dateTime,money,matches} from '../../utils/adminMetrics.js';
import '../../styles/Operations.css';

function Action({title,url,fields,refresh,method='patch',payload={},children}) {
  const [open,setOpen]=useState(false), [busy,setBusy]=useState(false), [error,setError]=useState('');
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const data = {...payload,...Object.fromEntries(new FormData(event.currentTarget))};
    if ('fraisLivraison' in data) data.fraisLivraison=Number(data.fraisLivraison);
    if ('isActive' in data) data.isActive=data.isActive==='true';
    setBusy(true);
    try {await api.request({url,method,data});setOpen(false);await refresh();}
    catch(e) {setError(e.response?.data?.message || 'Enregistrement impossible.');}
    finally {setBusy(false);}
  }
  return <><button className="adm-secondary-button" type="button" onClick={()=>{setError('');setOpen(true);}}>{title}</button>
    {open && <Dialog title={title} onClose={()=>{if(!busy)setOpen(false);}}>
      <form className="adm-form" onSubmit={submit}>{children}
        {fields.map(([name,label,value,type='text'])=><label key={name}>{label}
          {type==='select' ? <select name={name} defaultValue={String(value)}><option value="true">Active</option><option value="false">Inactive</option></select>
            : <input name={name} type={type} defaultValue={value??''} required={!['telephone','description'].includes(name)}
              min={type==='number'?0:undefined} minLength={type==='password'?15:undefined} autoComplete={type==='password'?'new-password':'off'}/>}
        </label>)}
        {error && <p role="alert">{error}</p>}
        <button className="adm-primary-button" disabled={busy}>{busy?'Enregistrement…':'Confirmer'}</button>
      </form></Dialog>}
  </>;
}

export function Management({section,users,zones,refresh,query}) {
  const area=section==='zones';
  const rows=area ? zones : users.filter(u=>u.role===(section==='drivers'?'DELIVERY':'SELLER'));
  return <details className="ops"><summary>{area?'Modifier les tarifs et la disponibilité':'Modifier un compte ou réinitialiser son accès'}</summary>
    {rows.filter(r=>matches(query,[r.nom,r.email,r.telephone].join(' '))).map(r=><div className="ops-row" key={r.id}>
      <strong>{r.nom} · {area?(r.isActive?'Active':'Inactive'):r.email}</strong>
      {area ? <Action title="Modifier la zone" url={'/zones/'+r.id} refresh={refresh} fields={[
        ['nom','Nom',r.nom],['description','Description',r.description],['fraisLivraison','Frais (Ar)',r.fraisLivraison,'number'],['isActive','Disponibilité',r.isActive,'select']
      ]}/> : <>
        <Action title="Modifier le compte" url={'/users/'+r.id} refresh={refresh} fields={[
          ['nom','Nom',r.nom],['email','E-mail',r.email,'email'],['telephone','Téléphone',r.telephone,'tel']
        ]}/>
        <Action title="Réinitialiser le mot de passe" url={'/users/'+r.id+'/password'} method="put" refresh={refresh}
          fields={[[ 'password','Nouveau mot de passe (15 caractères minimum)',null,'password' ]]}>
          <p>Les sessions de {r.nom} seront invalidées. Communiquez le nouveau mot de passe par un canal privé.</p>
        </Action>
      </>}
    </div>)}
  </details>;
}

export function OrderActions({orders,zones,refresh,admin=false,query=''}) {
  const [editing,setEditing]=useState(null);
  return <details className="ops"><summary>Modifier, annuler ou consulter les preuves {admin && 'et les retours'}</summary>
    {orders.filter(o=>matches(query,[o.customerName,o.customerPhone,o.delivery?.trackingCode].join(' '))).map(o=>{
      const d=o.delivery, editable=['VALIDEE','AFFECTEE','REPROGRAMMEE','EN_ATTENTE'].includes(o.status);
      const returned=admin && o.status==='ECHEC';
      return <div className="ops-row" key={o.id}>
        <strong>{d?.trackingCode || o.id} · {o.customerName}</strong>
        <span>{d?.returnedAt?'Rendu au vendeur le '+dateTime(d.returnedAt):o.status}
        {d?.scheduledAt && ' · Créneau '+dateTime(d.scheduledAt)}</span>
        <ProofButton delivery={d}/>
        {editable && <button className="adm-secondary-button" onClick={()=>setEditing(o)}>Modifier</button>}
        {(editable || returned) && <Action title={returned?'Confirmer le retour au vendeur':'Annuler la commande'} url={'/orders/'+o.id}
          refresh={refresh} fields={[['reason',returned?'Motif et référence du retour':'Motif d’annulation']]} payload={{action:returned?'return':'cancel'}}>
          <p>{o.customerName} · {d?.trackingCode} · Cette action clôture la commande.</p>
        </Action>}
      </div>;
    })}
    {editing && <Dialog title="Modifier la commande" onClose={()=>setEditing(null)}>
      <OrderWizard order={editing} zones={zones.filter(z=>z.isActive)} onCancel={()=>setEditing(null)} onCreated={()=>{setEditing(null);void refresh();}}/>
    </Dialog>}
  </details>;
}

export function Ledger({deliveries,kind='PAYOUT',admin=false,refresh}) {
  const cash=kind==='CASH', groups=new Map();
  for (const d of deliveries) {
    if (d.status!=='LIVREE' || d.order.paymentMethod==='PREPAID') continue;
    const amount=cash?d.collectedAmount:d.sellerPayout;
    if (!(amount>0)) continue;
    const owner=cash?d.deliveryPerson:d.order.seller;
    const key=owner?.id || 'self';
    if(!groups.has(key)) groups.set(key,{name:owner?.nom || (admin?'Compte non attribué':'Mes ventes'),due:0,paid:0,rows:[]});
    const group=groups.get(key), payment=d.payments?.find(p=>p.kind===kind);
    group[payment?'paid':'due']+=amount;
    group.rows.push({d,amount,payment});
  }
  return <section className="ops"><h3>{cash?'Remises de caisse par livreur':'Règlements par vendeur'} · toutes périodes</h3>
    {!groups.size && <p>Aucun montant à afficher.</p>}
    {[...groups].map(([key,g])=><details key={key}><summary>{g.name} · Reste {money(g.due)} · Réglé {money(g.paid)}</summary>
      {g.rows.map(({d,amount,payment})=><div className="ops-row" key={d.id}>
        <strong>{d.trackingCode} · {money(amount)}</strong>
        {d.collectedAmount!==d.order.totalAmount && <span>Écart de caisse {money(d.collectedAmount-d.order.totalAmount)}</span>}
        {payment ? <span>Réglé le {dateTime(payment.createdAt)} · Réf. {payment.reference}</span>
          : !admin ? <span>En attente</span>
          : !cash && !d.payments?.some(p=>p.kind==='CASH') ? <span>Caisse à confirmer</span>
          : <Action title={cash?'Confirmer la remise':'Marquer comme payé'} url={'/deliveries/'+d.id+'/settlements'}
            method="post" refresh={refresh} payload={{kind,amount}} fields={[['reference','Référence du règlement']]}>
            <p>{g.name} · {d.trackingCode} · {money(amount)}</p>
            <p>Confirmez uniquement après le règlement intégral. Aucun transfert bancaire ne sera lancé.</p>
          </Action>}
      </div>)}
    </details>)}
  </section>;
}
