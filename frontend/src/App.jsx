import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { metadataTags, pageMetadata } from './config/seo.js';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import Navbar from './components/navigation/Navbar.jsx';
import HomePage from './pages/public/HomePage.jsx';
import PublicTrackingPage from './pages/public/PublicTrackingPage.jsx';
import LoginPage from './pages/public/LoginPage.jsx';
import ChangePasswordPage from './pages/ChangePasswordPage.jsx';
const AdminDashboard = React.lazy(() => import('./pages/admin/AdminDashboard.jsx'));
const DeliveryDriverPage = React.lazy(() => import('./pages/delivery/DeliveryDriverPage.jsx'));
const SellerOrdersPage = React.lazy(() => import('./pages/seller/SellerOrdersPage.jsx'));

// Route gardée par rôle
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400 text-sm">
        Chargement...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <React.Suspense fallback={<p role="status" className="p-6">Chargement de votre espace…</p>}>{children}</React.Suspense>;
};

function PageHead() {
  const { pathname, search } = useLocation();
  React.useEffect(() => {
    const page = pageMetadata(pathname.replace(/\/+$/, '') || '/', search);
    const canonical = document.querySelector('link[rel="canonical"]');
    const origin = canonical ? new URL(canonical.href).origin : window.location.origin;
    document.title = page.title;
    document.querySelectorAll('meta[property="og:url"], meta[property="og:image"]').forEach(tag => tag.remove());
    for (const [attribute, key, content] of metadataTags(page, origin)) {
      const tag = document.querySelector(`meta[${attribute}="${key}"]`) || document.createElement('meta');
      tag.setAttribute(attribute, key);
      tag.content = content;
      if (!tag.isConnected) document.head.append(tag);
    }
    if (page.path) {
      const link = canonical || document.createElement('link');
      link.rel = 'canonical';
      link.href = origin + page.path;
      if (!canonical) document.head.append(link);
    } else canonical?.remove();
  }, [pathname, search]);
  return null;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <PageHead />
        <div className="min-h-screen bg-slate-50 flex flex-col text-slate-900">
          <Navbar />
          <main className="flex-1">
            <Routes>
              {/* Page d'Accueil conforme à la maquette */}
              <Route path="/" element={<HomePage />} />
              <Route path="/a-propos" element={<HomePage section="a-propos" />} />
              <Route path="/contact" element={<HomePage section="contact" />} />
              
              {/* Page de Suivi de Commande Client avec Carte & Satellite */}
              <Route path="/tracking" element={<PublicTrackingPage />} />
              <Route path="/suivi" element={<PublicTrackingPage />} />
              
              {/* Page de Connexion */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/compte/mot-de-passe" element={<ProtectedRoute><ChangePasswordPage /></ProtectedRoute>} />

              {/* Espaces d'administration et de gestion protégés par rôles */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/delivery"
                element={
                  <ProtectedRoute allowedRoles={['DELIVERY', 'ADMIN']}>
                    <DeliveryDriverPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/seller"
                element={
                  <ProtectedRoute allowedRoles={['SELLER']}>
                    <SellerOrdersPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={
                <section className="mx-auto max-w-xl px-6 py-24 text-center">
                  <h1 className="text-3xl font-bold">404 — Page introuvable</h1>
                  <p className="mt-4 text-slate-600">La page demandée est introuvable.</p>
                  <Link className="mt-6 inline-block font-semibold text-blue-700 underline" to="/">Retour à l’accueil</Link>
                </section>
              } />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
