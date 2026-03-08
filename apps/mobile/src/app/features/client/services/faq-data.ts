import { FaqCategory } from '../../../core/models/support.models';

export const FAQ_CATEGORIES: FaqCategory[] = [
  {
    id: 'ORDER',
    label: 'Ma commande',
    icon: 'shopping-bag',
    color: '#1B7A4A',
    questions: [
      {
        question: 'Où en est ma commande ?',
        answer:
          'Vous pouvez suivre votre commande en temps réel depuis l\'onglet "Commandes". Chaque étape (acceptation, préparation, livraison) est mise à jour automatiquement.',
      },
      {
        question: 'Comment annuler ma commande ?',
        answer:
          'Vous pouvez annuler votre commande tant qu\'elle n\'a pas été acceptée par la pharmacie. Rendez-vous dans le détail de la commande et appuyez sur "Annuler".',
      },
      {
        question: 'Ma commande a été refusée, pourquoi ?',
        answer:
          'La pharmacie peut refuser une commande si un produit est en rupture de stock ou si l\'ordonnance n\'est pas valide. Vous recevrez le motif de refus par notification.',
      },
    ],
  },
  {
    id: 'DELIVERY',
    label: 'Ma livraison',
    icon: 'delivery',
    color: '#2563EB',
    questions: [
      {
        question: 'Ma livraison est en retard',
        answer:
          'Les délais peuvent varier selon la distance et la disponibilité des livreurs. Vous pouvez suivre la position du livreur en temps réel depuis le détail de votre commande.',
      },
      {
        question: 'Le livreur ne trouve pas mon adresse',
        answer:
          'Vérifiez que votre adresse est correcte dans votre profil. Vous pouvez contacter le livreur via le chat de la commande pour lui donner des indications.',
      },
      {
        question: 'Je n\'ai pas reçu ma commande',
        answer:
          'Si votre commande est marquée comme livrée mais que vous ne l\'avez pas reçue, contactez notre assistant IA ci-dessous pour ouvrir un ticket de support.',
      },
    ],
  },
  {
    id: 'PAYMENT',
    label: 'Paiement',
    icon: 'wallet',
    color: '#D97706',
    questions: [
      {
        question: 'Comment payer ma commande ?',
        answer:
          'Le paiement se fait par carte bancaire via notre système sécurisé Stripe. Vos informations bancaires ne sont jamais stockées sur nos serveurs.',
      },
      {
        question: 'J\'ai été débité mais ma commande a été annulée',
        answer:
          'Le remboursement est automatique en cas d\'annulation. Il peut prendre 3 à 5 jours ouvrés pour apparaître sur votre relevé bancaire.',
      },
    ],
  },
  {
    id: 'ACCOUNT',
    label: 'Mon compte',
    icon: 'user',
    color: '#7C3AED',
    questions: [
      {
        question: 'Comment modifier mes informations ?',
        answer:
          'Rendez-vous dans l\'onglet "Profil" pour modifier vos informations personnelles, adresses de livraison et documents de santé.',
      },
      {
        question: 'Comment supprimer mon compte ?',
        answer:
          'Pour supprimer votre compte, contactez notre service client via l\'assistant IA ci-dessous. Nous traiterons votre demande dans les 48h.',
      },
    ],
  },
  {
    id: 'OTHER',
    label: 'Autre',
    icon: 'chat',
    color: '#6B7280',
    questions: [
      {
        question: 'Comment devenir livreur partenaire ?',
        answer:
          'Téléchargez l\'application LivraSanté et inscrivez-vous en tant que livreur. Vous devrez fournir une pièce d\'identité, un KBIS et une photo de votre véhicule.',
      },
      {
        question: 'Comment inscrire ma pharmacie ?',
        answer:
          'Rendez-vous sur notre site web pour créer un compte pharmacie. Vous devrez fournir votre numéro SIRET et votre licence d\'exploitation.',
      },
    ],
  },
];
