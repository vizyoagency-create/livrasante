export const environment = {
  production: false,
  apiUrl: 'http://localhost:3000/api/v1',
  stripePublicKey: 'pk_test_51SFZNG2MGukdWTwt1KomVmZ6QtMMh9UPzE1AIPp47VszzDf4SVOsOYUxwt3mrE1CDICsKpyrG8T7Gduh3NLVJ98c00rIdmHSdf',
  // Coordonnées par défaut pour le dev (Paris 2ème — Rue de la Paix)
  defaultDevPosition: { lat: 48.8698, lng: 2.3311 } as { lat: number; lng: number } | null,
};
