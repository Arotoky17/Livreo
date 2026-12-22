export function pageMetadata(path, search = '') {
  if (['/', '/contact', '/a-propos'].includes(path)) return {
    path: '/',
    title: 'Livreo | Livraison et suivi de colis à Madagascar',
    description: 'Organisez vos livraisons à Madagascar avec Livreo. Gérez vos commandes en ligne et suivez vos colis de la prise en charge à la remise au client.',
  };
  if (['/tracking', '/suivi'].includes(path)) return {
    path: '/tracking',
    title: 'Suivre mon colis à Madagascar | Livreo',
    description: 'Saisissez votre code de suivi Livreo pour consulter le statut de votre livraison et voir la position du livreur sur la carte lorsqu’elle est disponible.',
    private: new URLSearchParams(search).has('code'),
  };
  return { private: true, title: 'Espace personnel | Livreo', description: 'Accédez à votre espace Livreo.' };
}

export function metadataTags(page, origin) {
  const tags = [
    ['name', 'description', page.description],
    ['name', 'robots', page.private ? 'noindex, nofollow' : 'index, follow, max-image-preview:large'],
    ['property', 'og:title', page.title],
    ['property', 'og:description', page.description],
    ['property', 'og:site_name', 'Livreo'],
    ['property', 'og:type', 'website'],
    ['name', 'twitter:card', 'summary_large_image'],
  ];
  if (origin && page.path) {
    tags.push(['property', 'og:url', origin + page.path],
      ['property', 'og:image', origin + '/images/livreo-hero.webp']);
  }
  return tags;
}
