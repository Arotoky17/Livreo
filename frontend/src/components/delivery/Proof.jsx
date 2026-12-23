import { useState } from 'react';
import api from '../../services/api.js';
import { prepareProfilePhoto } from '../../services/profilePhoto.js';
import { dateTime } from '../../utils/adminMetrics.js';
import { Dialog } from '../ui/PortalUI.jsx';

export function ProofFields() {
  const [photo,setPhoto] = useState(''), [error,setError] = useState(''), [busy,setBusy] = useState(false);
  async function load(event) {
    const file = event.target.files[0];
    setPhoto(''); setError('');
    if (!file) return;
    setBusy(true);
    try {setPhoto(await prepareProfilePhoto(file,true));}
    catch(e) {setError(e.message);}
    finally {setBusy(false);}
  }
  return <>
    <label>Personne ayant reçu le colis<input required name="recipient" maxLength={120}/></label>
    <label>Photo du colis remis, sans visage ni document personnel
      <input type="file" accept="image/jpeg,image/png,image/webp" required disabled={busy} onChange={load}/>
    </label>
    {busy && <p>Préparation de la photo…</p>}
    {error && <p role="alert">{error}</p>}
    {photo && <img width="180" src={photo} alt="Aperçu de la preuve"/>}
    <input type="hidden" name="photo" value={photo}/>
  </>;
}

export function ProofButton({delivery}) {
  const [proof,setProof] = useState(null), [error,setError] = useState('');
  async function show() {
    try {setError(''); setProof((await api.get('/deliveries/'+delivery.id+'/proof')).data);}
    catch {setError('Preuve indisponible.');}
  }
  if (!delivery?.proof) return null;
  return <><button className="adm-secondary-button" type="button" onClick={show}>Voir la preuve</button>
    {error && <span role="alert">{error}</span>}
    {proof && <Dialog title={'Remise · '+delivery.trackingCode} onClose={()=>setProof(null)}>
      <div style={{padding:20}}><p>Reçu par {proof.recipient} · {dateTime(proof.createdAt)}</p>
      <img src={proof.photo} style={{maxWidth:'100%'}} alt="Colis remis"/></div>
    </Dialog>}</>;
}
