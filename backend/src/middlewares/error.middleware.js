export function errorHandler(err,req,res,next) {
  const conflict = ['P2002','P2025','P2034'].includes(err.code);
  const validation = err.name === 'ZodError';
  const code = conflict ? 409 : validation ? 400 : err.statusCode || 500;
  const message = conflict ? 'Données déjà utilisées ou modifiées. Actualisez puis réessayez.'
    : validation ? (err.issues[0]?.code === 'custom' ? err.issues[0].message : 'Vérifiez les données du formulaire.')
    : code >= 500 ? 'Erreur interne du serveur.' : err.type ? 'Requête invalide ou trop volumineuse.' : err.message;
  if (code >= 500) console.error('Erreur API', err.code || err.name);
  res.status(code).json({success:false,message});
}
