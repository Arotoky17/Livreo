import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { MapPin, ShieldCheck, Zap, PackageCheck, Truck, ArrowRight, ArrowUpRight, MessageCircle, Phone, Headphones, KeyRound, Users } from 'lucide-react';
import Logo from '../../components/navigation/Logo.jsx';
import TrackingMapPreview from '../../components/home/TrackingMapPreview.jsx';
import { homeConfig } from '../../config/home.js';
import '../../styles/HomePage.css';

const benefits = [
  { icon: Truck, title: 'Livraison organisée', description: 'Des courses coordonnées, de la prise en charge à la livraison.' },
  { icon: MapPin, title: 'Suivi géolocalisé', description: 'La position disponible du livreur sur une carte interactive.' },
  { icon: PackageCheck, title: 'Gestion des commandes', description: 'Vos commandes centralisées pour un suivi plus simple.' },
  { icon: ShieldCheck, title: 'Suivi sécurisé', description: 'Un code de suivi pour consulter votre livraison.' },
];

function ContactLink({ href, label, detail, icon: Icon, tone }) {
  const content = (
    <>
      <span className="home-contact-icon"><Icon size={21} aria-hidden="true" /></span>
      <span className="home-contact-card-copy">
        <strong>{label}</strong>
        <small>{href ? detail : 'Coordonnées à venir'}</small>
      </span>
    </>
  );
  const className = `home-contact-card home-contact-card--${tone}`;

  return href ? (
    <a className={className} href={href} target={href.startsWith('tel:') ? undefined : '_blank'} rel="noopener noreferrer">
      {content}<ArrowUpRight className="home-contact-arrow" size={17} aria-hidden="true" />
    </a>
  ) : <span className={className}>{content}</span>;
}

export default function HomePage({ section }) {
  const { hash, key } = useLocation();
  const target = hash.slice(1) || section;

  useEffect(() => {
    if (target) {
      document.getElementById(target)?.scrollIntoView({ behavior: section || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  }, [key, section, target]);

  return (
    <div className="livreo-home">
      <section className="landing-hero" aria-labelledby="landing-title">
        <div className="hero-art">
          <img src="/images/livreo-background-courier.webp"
            width="1672" height="941" fetchPriority="high"
            alt="Un livreur Livreo pose la main sur son carton, à côté d’un smartphone et devant le Rova d’Antananarivo" />
        </div>
        <svg className="tracking-scenery" viewBox="0 0 1672 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <g id="livreo-village">
              <path d="M0 65 22 48 44 65H38V88H7V65Z M55 50 88 27 120 50H112V88H63V50Z M127 65 149 48 171 65H164V88H134V65Z M186 49 211 32 236 49H231V88H191V49Z M202 31V13H209V4H212V13H219V31Z M246 65 275 46 303 65H297V88H252V65Z" />
              <g fill="#eaf3ff"><path d="M16 70H23V88H16Z M72 57H80V67H72Z M94 57H102V67H94Z M83 75H93V88H83Z M145 70H153V88H145Z M199 57H206V66H199Z M216 57H223V66H216Z M207 75H216V88H207Z M263 70H271V80H263Z M280 70H288V80H280Z" /></g>
              <path d="M318 88Q330 55 326 35H331Q335 62 326 88Z M329 35Q309 17 302 38Q318 30 329 38Q338 12 351 31Q341 30 333 40Q357 29 360 49Q344 37 331 43Q310 35 306 55Q319 43 329 43Z" />
            </g>
          </defs>
          <g fill="#95c5ff" opacity=".9"><use href="#livreo-village" x="170" y="0" /><use href="#livreo-village" x="620" y="8" /><use href="#livreo-village" x="1050" y="0" /><use href="#livreo-village" x="1390" y="8" /></g>
          <path fill="#c8e3ff" d="M0 48Q240 110 570 70T1100 64T1672 46V100H0Z" />
          <path fill="#53aaff" d="M0 70Q300 115 700 75T1200 72T1672 64V100H0Z" />
          <path fill="#2490ff" d="M0 90Q330 38 680 84T1230 74T1672 84V100H0Z" />
          <path fill="#0860f5" d="M0 70Q330 145 720 96T1260 89T1672 50V100H0Z" />
        </svg>
        <div className="hero-copy">
          <span className="landing-label"><Zap size={17} fill="currentColor" aria-hidden="true" />Livraison rapide à Madagascar</span>
          <h1 id="landing-title">Vos commandes<br />en ligne, livrées<br /><span>en toute confiance&nbsp;!
            <svg className="title-underline" viewBox="0 0 260 18" aria-hidden="true"><path d="M3 13 Q130 -4 257 13" /></svg>
          </span></h1>
          <p>Livreo centralise vos commandes et vous permet de suivre votre livraison en temps réel, partout à Madagascar.</p>
        </div>
      </section>

      <section className="landing-services" aria-label="Services Livreo">
        <ul className="landing-service-list">
          <li><MapPin aria-hidden="true" /><span>Suivi en temps réel</span></li>
          <li><PackageCheck aria-hidden="true" /><span>Gestion simplifiée</span></li>
          <li><Headphones aria-hidden="true" /><span>Support dédié</span></li>
        </ul>
      </section>

      <section className="landing-benefits" aria-label="Les avantages Livreo">
        {benefits.map(({ icon: Icon, title, description }) => (
          <div className="benefit" key={title}>
            <Icon className="benefit-icon" strokeWidth={2.8} aria-hidden="true" />
            <div><h2>{title}</h2><p>{description}</p></div>
          </div>
        ))}
      </section>

      <section id="a-propos" className="landing-gps" aria-labelledby="gps-title">
        <div className="gps-copy">
          <h2 id="gps-title">À propos de <span>Livreo</span></h2>
          <p>Livreo organise les livraisons de commandes en ligne à Madagascar, de la prise en charge du colis jusqu’à sa remise au client.</p>
          <h3>Comment suivre votre colis ?</h3>
          <ol className="gps-steps" role="list">
            <li><KeyRound size={17} aria-hidden="true" /> Saisissez votre code de suivi.</li>
            <li><MapPin size={17} aria-hidden="true" /> Consultez le statut et la position disponible sur la carte.</li>
          </ol>
          <Link to="/tracking" className="landing-button">Suivre ma commande<ArrowRight size={18} /></Link>
        </div>
        <figure className="gps-preview">
          <div className="gps-preview-heading"><span><MapPin size={17} />Aperçu du suivi</span><span className="gps-example">Illustration</span></div>
          <TrackingMapPreview />
          <figcaption className="gps-status"><span className="gps-status-icon"><PackageCheck size={23} aria-hidden="true" /></span><div><strong>En cours de livraison</strong><span>Le suivi réel affiche une position récente lorsque le GPS est actif.</span></div></figcaption>
        </figure>
      </section>

      <section id="contact" className="home-section home-direct-contact" aria-labelledby="contact-title">
        <div className="home-contact-panel">
          <div className="home-contact-intro">
            <span className="home-contact-heading-icon"><Headphones size={25} aria-hidden="true" /></span>
            <h2 id="contact-title">Une question sur votre livraison ?</h2>
            <p>Si vous avez un code de suivi, gardez-le à portée de main lorsque vous nous contactez.</p>
          </div>
          <div className="home-contact-links">
            <ContactLink href={homeConfig.contacts.whatsapp} icon={MessageCircle} label="WhatsApp" detail="Écrire à Livreo" tone="whatsapp" />
            <ContactLink href={homeConfig.contacts.phone ? `tel:${homeConfig.contacts.phone}` : ''} icon={Phone} label="Téléphone" detail={homeConfig.contacts.phone} tone="phone" />
            <ContactLink href={homeConfig.contacts.facebook} icon={Users} label="Facebook" detail="Rechercher Livreo" tone="facebook" />
          </div>
        </div>
      </section>

      <footer className="landing-footer">

        <div className="landing-contact">
          <div className="footer-brand"><Logo /><p>Vos commandes et vos livraisons réunies, pour rester plus proches partout à Madagascar.</p></div>
          <nav aria-label="Navigation du pied de page"><h2>Découvrir Livreo</h2><Link to="/">Accueil</Link><Link to="/tracking">Suivi de commande</Link><a href="#a-propos">À propos</a><a href="#contact">Contact</a></nav>
          <div className="footer-spaces"><h2>Gardons le lien</h2><p>Un colis à retrouver ou une course à préparer ?</p><Link className="footer-tracking-link" to="/tracking"><PackageCheck size={18} />Suivre mon colis<ArrowRight size={16} /></Link><Link to="/login">Connexion Livreo<ArrowRight size={15} /></Link></div>
          <div className="footer-bottom"><span>La référence de la livraison sécurisée à Madagascar</span><Link to="/tracking">Une question sur votre colis ? Consultez votre suivi<ArrowRight size={14} /></Link></div>
        </div>
      </footer>
    </div>
  );
}
