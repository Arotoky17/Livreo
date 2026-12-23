import { useEffect, useRef } from 'react';
import L from 'leaflet';

export default function Destination({ form, setForm }) {
  const node = useRef(null);
  const lat = form.destinationLatitude, lng = form.destinationLongitude;
  useEffect(() => {
    const map = L.map(node.current).setView(lat == null ? [-18.91,47.52] : [lat,lng],lat == null ? 12 : 16);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap'}).addTo(map);
    if (lat != null) L.circleMarker([lat,lng],{fillOpacity:0.8}).addTo(map);
    map.on('click',({latlng})=>setForm(f=>({...f,destinationLatitude:latlng.lat,destinationLongitude:latlng.lng})));
    return ()=>map.remove();
  },[lat,lng,setForm]);
  return <div><p>Indiquez la destination sur la carte (facultatif).</p>
    <div ref={node} style={{height:240,isolation:'isolate'}} />
    {lat != null && <button type="button" className="adm-secondary-button" onClick={()=>setForm(f=>({...f,destinationLatitude:null,destinationLongitude:null}))}>Effacer le point · {lat.toFixed(5)}, {lng.toFixed(5)}</button>}
  </div>;
}
