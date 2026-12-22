import Notification from '../components/ui/Notification.jsx';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';
import '../styles/LoginPage.css';
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, KeyRound, LockKeyhole, ShieldCheck } from 'lucide-react';
import Logo from '../components/navigation/Logo.jsx';
import '../styles/PasswordPage.css';

const dashboardByRole = { ADMIN: '/admin', DELIVERY: '/delivery', SELLER: '/seller' };

function PasswordField({ name, label, onChange, hint }) {
  const [visible, setVisible] = useState(false);
  const current = name === 'currentPassword';
  const Icon = current ? KeyRound : LockKeyhole;
  return (
    <div className="login-control">
      <label htmlFor={name}>{label}</label>
      <div className="login-field">
        <Icon size={18} aria-hidden="true" />
        <input id={name} name={name} type={visible ? 'text' : 'password'}
          autoComplete={current ? 'current-password' : 'new-password'}
          aria-describedby={hint} required onChange={onChange} />
        <button type="button" className="login-password-toggle"
          aria-label={(visible ? 'Masquer ' : 'Afficher ') + label.toLowerCase()}
          onClick={() => setVisible(value => !value)}>
          {visible ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </div>
    </div>
  );
}

export default function ChangePasswordPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const count = [...password].length;
  const bytes = new TextEncoder().encode(password).length;

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const currentPassword = form.get('currentPassword');
    const newPassword = form.get('newPassword');
    if ([...newPassword].length < 15 || new TextEncoder().encode(newPassword).length > 72) {
      setError('Choisissez au moins 15 caractères, sans dépasser 72 octets.');
      return;
    }
    if (newPassword !== form.get('confirmation')) {
      setError('Les deux saisies du nouveau mot de passe doivent être identiques.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      await api.put('/auth/me/password', { currentPassword, newPassword });
      logout();
      navigate('/login', { replace: true, state: { passwordChanged: true } });
    } catch (err) {
      setError(err.response?.data?.message || 'Le changement a échoué. Réessayez ou reconnectez-vous.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="password-page">
      <header>
        <Logo />
        <Link to={dashboardByRole[user.role]}><ArrowLeft size={16} />Mon espace</Link>
      </header>
      <section aria-labelledby="password-title">
        <div className="password-heading"><ShieldCheck size={22} />Sécurité du compte</div>
        <h1 id="password-title">Changer mon mot de passe</h1>
        <p>Après la modification, vous devrez vous reconnecter sur tous vos appareils.</p>
        {error && <Notification message={error} onClose={() => setError('')} />}
        <form onSubmit={handleSubmit}>
          <PasswordField name="currentPassword" label="Mot de passe actuel" />
          <div>
            <PasswordField name="newPassword" label="Nouveau mot de passe" hint="password-rules"
              onChange={event => setPassword(event.target.value)} />
            <div id="password-rules" className="password-hints">
              <span data-valid={count >= 15}>
                {count >= 15 && <CheckCircle2 size={14} />}15 caractères minimum ({count})
              </span>
              <span data-invalid={bytes > 72}>{bytes} / 72 octets</span>
            </div>
          </div>
          <div>
            <PasswordField name="confirmation" label="Confirmer le mot de passe" hint="password-match"
              onChange={event => setRepeat(event.target.value)} />
            <div id="password-match" aria-live="polite">
              {repeat && <span data-valid={repeat === password} data-invalid={repeat !== password}>
                {repeat === password ? 'Les mots de passe correspondent.' : 'Les mots de passe sont différents.'}
              </span>}
            </div>
          </div>
          <button type="submit" className="login-submit" disabled={busy}>
            {busy ? 'Enregistrement…' : 'Enregistrer les modifications'}<ArrowRight size={18} />
          </button>
        </form>
      </section>
    </div>
  );
}
