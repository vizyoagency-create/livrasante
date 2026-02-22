export const environment = {
  production: true,
  apiUrl: 'https://api.livrasante.fr/api/v1',
  stripePublicKey: '', // TODO: production Stripe public key
  defaultDevPosition: null as { lat: number; lng: number } | null,
};
