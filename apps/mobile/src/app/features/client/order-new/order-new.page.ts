import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup } from '@angular/forms';
import {
  IonContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonBackButton,
  IonButtons,
  IonIcon,
  IonSpinner,
  IonCheckbox,
  IonSearchbar,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  documentTextOutline,
  bagHandleOutline,
  locationOutline,
  checkmarkCircleOutline,
  cloudUploadOutline,
  removeCircleOutline,
  addCircleOutline,
  arrowForwardOutline,
  arrowBackOutline,
  cartOutline,
  medicalOutline,
  receiptOutline,
  trashOutline,
  imageOutline,
  alertCircleOutline,
  addOutline,
  removeOutline,
  pricetagOutline,
  searchOutline,
  chevronDownOutline,
  chevronUpOutline,
  shieldCheckmarkOutline,
  informationCircleOutline,
} from 'ionicons/icons';
import { CartService } from '../../../core/services/cart.service';
import { OrderService } from '../../../core/services/order.service';
import { ClientService } from '../../../core/services/client.service';
import { PharmacyService } from '../../../core/services/pharmacy.service';
import { ApiService } from '../../../core/services/api.service';
import { PaymentService } from '../../../core/services/payment.service';
import { DocumentUploadComponent } from '../../../shared/components/document-upload.component';
import { Address } from '../../../core/models/client.models';
import { CartItem, CreateOrderData } from '../../../core/models/order.models';
import { Product } from '../../../core/models/pharmacy.models';
import { cardOutline } from 'ionicons/icons';

type OrderStep = 'type' | 'pharmacy' | 'products' | 'health' | 'documents' | 'address' | 'summary' | 'payment';

const STEPS: OrderStep[] = ['type', 'pharmacy', 'products', 'health', 'documents', 'address', 'summary', 'payment'];

@Component({
  selector: 'app-order-new',
  standalone: true,
  imports: [
    DecimalPipe,
    ReactiveFormsModule,
    IonContent,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonBackButton,
    IonButtons,
    IonIcon,
    IonSpinner,
    IonCheckbox,
    IonSearchbar,
    DocumentUploadComponent,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          @if (stepIndex() > 0) {
            <button class="nav-btn" (click)="prevStep()">
              <ion-icon name="arrow-back-outline"></ion-icon>
            </button>
          } @else {
            <ion-back-button defaultHref="/client/home"></ion-back-button>
          }
        </ion-buttons>
        <ion-title>Nouvelle commande</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content [fullscreen]="true">
      <!-- Progress Bar -->
      <div class="progress-bar">
        @for (step of visibleSteps(); track step; let i = $index) {
          <div class="progress-dot" [class.active]="i <= stepIndex()" [class.current]="i === stepIndex()"></div>
        }
      </div>

      <div class="step-content">
        <!-- STEP 1: Type -->
        @if (currentStep() === 'type') {
          <div class="step-section">
            @if (startedFromCart()) {
              <!-- From cart: guided experience with prescription add-on -->
              <h2>Votre commande</h2>
              <p class="step-desc">Vérifiez votre panier et personnalisez votre commande</p>

              <!-- Cart summary -->
              <div class="from-cart-summary">
                <div class="from-cart-header">
                  <ion-icon name="cart-outline"></ion-icon>
                  <span>{{ cartItemCount() }} article{{ cartItemCount() > 1 ? 's' : '' }} dans votre panier</span>
                </div>
                @for (item of cartItems(); track item.productId) {
                  <div class="from-cart-item">
                    <span>{{ item.name }} × {{ item.quantity }}</span>
                    <span>{{ item.price * item.quantity | number:'1.2-2' }} €</span>
                  </div>
                }
                <div class="from-cart-total">
                  <span>Sous-total</span>
                  <strong>{{ cartSubtotal() | number:'1.2-2' }} €</strong>
                </div>
              </div>

              <!-- Optional prescription add-on -->
              <div class="prescription-option">
                <button
                  class="prescription-option-card"
                  [class.active]="hasPrescription()"
                  (click)="togglePrescription()"
                >
                  <div class="prescription-option-icon" [class.active]="hasPrescription()">
                    <ion-icon name="document-text-outline"></ion-icon>
                  </div>
                  <div class="prescription-option-content">
                    <strong>Ajouter une ordonnance</strong>
                    <p>Joindre une prescription pour commander aussi des médicaments</p>
                  </div>
                  <div class="prescription-check">
                    @if (hasPrescription()) {
                      <ion-icon name="checkmark-circle-outline" color="primary"></ion-icon>
                    } @else {
                      <div class="check-circle"></div>
                    }
                  </div>
                </button>

                @if (hasPrescription()) {
                  <div class="upload-section upload-section-inset">
                    <h3>Téléchargez votre ordonnance</h3>
                    @if (ordonnanceUrl()) {
                      <div class="upload-done">
                        <ion-icon name="checkmark-circle-outline" color="success"></ion-icon>
                        <span>Ordonnance envoyée</span>
                        <button class="link-btn" (click)="ordonnanceUrl.set(null)">Changer</button>
                      </div>
                    } @else {
                      <label class="upload-area" for="ordonnance-upload-cart">
                        <ion-icon name="cloud-upload-outline"></ion-icon>
                        <span>Photo ou PDF de l'ordonnance</span>
                        @if (isUploading()) {
                          <ion-spinner name="crescent" color="primary"></ion-spinner>
                        }
                      </label>
                      <input
                        id="ordonnance-upload-cart"
                        type="file"
                        accept="image/jpeg,image/png,application/pdf"
                        class="hidden-input"
                        (change)="uploadOrdonnance($event)"
                      />
                    }
                  </div>
                }
              </div>

              <div class="flow-hint">
                <ion-icon name="arrow-forward-outline"></ion-icon>
                <p>Prochaines étapes : choix de l'adresse, récapitulatif et paiement sécurisé</p>
              </div>

            } @else {
              <!-- Classic: binary type selector -->
              <h2>Type de commande</h2>
              <p class="step-desc">Choisissez le type de commande</p>

              <div class="type-cards">
                <button class="type-card" [class.selected]="hasPrescription()" (click)="selectType(true)">
                  <div class="type-icon">
                    <ion-icon name="document-text-outline"></ion-icon>
                  </div>
                  <h3>Avec ordonnance</h3>
                  <p>Médicaments sur prescription</p>
                </button>

                <button class="type-card" [class.selected]="!hasPrescription()" (click)="selectType(false)">
                  <div class="type-icon">
                    <ion-icon name="bag-handle-outline"></ion-icon>
                  </div>
                  <h3>Sans ordonnance</h3>
                  <p>Parapharmacie & OTC</p>
                </button>
              </div>

              @if (hasPrescription()) {
                <div class="upload-section">
                  <h3>Téléchargez votre ordonnance</h3>
                  @if (ordonnanceUrl()) {
                    <div class="upload-done">
                      <ion-icon name="checkmark-circle-outline" color="success"></ion-icon>
                      <span>Ordonnance envoyée</span>
                      <button class="link-btn" (click)="ordonnanceUrl.set(null)">Changer</button>
                    </div>
                  } @else {
                    <label class="upload-area" for="ordonnance-upload">
                      <ion-icon name="cloud-upload-outline"></ion-icon>
                      <span>Photo ou PDF de l'ordonnance</span>
                      @if (isUploading()) {
                        <ion-spinner name="crescent" color="primary"></ion-spinner>
                      }
                    </label>
                    <input
                      id="ordonnance-upload"
                      type="file"
                      accept="image/jpeg,image/png,application/pdf"
                      class="hidden-input"
                      (change)="uploadOrdonnance($event)"
                    />
                  }
                </div>
              }
            }

            <button class="next-btn" [disabled]="hasPrescription() && !ordonnanceUrl()" (click)="nextStep()">
              Continuer
              <ion-icon name="arrow-forward-outline"></ion-icon>
            </button>
          </div>
        }

        <!-- STEP 2: Pharmacy (skip if already selected) -->
        @if (currentStep() === 'pharmacy') {
          <div class="step-section">
            <h2>Pharmacie</h2>
            @if (selectedPharmacy()) {
              <div class="selected-pharmacy">
                <ion-icon name="checkmark-circle-outline" color="success"></ion-icon>
                <div>
                  <strong>{{ selectedPharmacy()!.name }}</strong>
                  <p>{{ selectedPharmacy()!.address }}, {{ selectedPharmacy()!.city }}</p>
                </div>
              </div>
              <button class="next-btn" (click)="nextStep()">
                Continuer
                <ion-icon name="arrow-forward-outline"></ion-icon>
              </button>
            } @else {
              <p class="step-desc">Veuillez sélectionner une pharmacie depuis l'accueil</p>
              <button class="outline-btn" (click)="goToHome()">
                Choisir une pharmacie
              </button>
            }
          </div>
        }

        <!-- STEP 3: Products -->
        @if (currentStep() === 'products') {
          <div class="step-section">
            <h2>Produits</h2>
            <p class="step-desc">
              {{ hasPrescription() ? 'Ajoutez des produits en complément de votre ordonnance' : 'Ajoutez des produits à votre commande' }}
            </p>

            <!-- Cart Summary (collapsible) -->
            @if (cartItems().length > 0) {
              <button class="cart-toggle" (click)="showCartDetail.set(!showCartDetail())">
                <div class="cart-toggle-info">
                  <ion-icon name="cart-outline"></ion-icon>
                  <span>{{ cartItemCount() }} article{{ cartItemCount() > 1 ? 's' : '' }} · {{ cartSubtotal() | number:'1.2-2' }} €</span>
                </div>
                <ion-icon [name]="showCartDetail() ? 'chevron-up-outline' : 'chevron-down-outline'"></ion-icon>
              </button>

              @if (showCartDetail()) {
                <div class="cart-list">
                  @for (item of cartItems(); track item.productId) {
                    <div class="cart-item">
                      <div class="cart-item-info">
                        <strong>{{ item.name }}</strong>
                        <span class="cart-item-price">{{ item.price | number:'1.2-2' }} €</span>
                      </div>
                      <div class="quantity-control">
                        <button (click)="decreaseQty(item)">
                          <ion-icon name="remove-circle-outline"></ion-icon>
                        </button>
                        <span>{{ item.quantity }}</span>
                        <button (click)="increaseQty(item)">
                          <ion-icon name="add-circle-outline"></ion-icon>
                        </button>
                      </div>
                    </div>
                  }
                </div>
              }
            }

            <!-- Inline Product Catalog -->
            <div class="inline-catalog">
              <h3 class="catalog-title">
                <ion-icon name="bag-handle-outline"></ion-icon>
                Parcourir les produits
              </h3>

              <!-- Category Chips -->
              @if (catalogCategories().length > 0) {
                <div class="cat-scroll">
                  <button class="cat-chip" [class.active]="!catalogCategory()" (click)="selectCatalogCategory(null)">Tous</button>
                  @for (cat of catalogCategories(); track cat) {
                    <button class="cat-chip" [class.active]="catalogCategory() === cat" (click)="selectCatalogCategory(cat)">{{ cat }}</button>
                  }
                </div>
              }

              <!-- Search -->
              <ion-searchbar
                mode="md"
                placeholder="Rechercher un produit..."
                [debounce]="400"
                (ionInput)="onCatalogSearch($event)"
                class="catalog-search"
              ></ion-searchbar>

              <!-- Product List -->
              @if (isLoadingCatalog()) {
                <div class="loading-sm"><ion-spinner name="crescent" color="primary"></ion-spinner></div>
              } @else if (catalogProducts().length > 0) {
                <div class="catalog-grid">
                  @for (product of catalogProducts(); track product.id) {
                    <div class="mini-product-card">
                      <div class="mini-product-img">
                        @if (product.imageUrl) {
                          <img [src]="product.imageUrl" [alt]="product.name" />
                        } @else {
                          <ion-icon name="image-outline"></ion-icon>
                        }
                      </div>
                      <div class="mini-product-info">
                        <span class="mini-cat">
                          <ion-icon name="pricetag-outline"></ion-icon>
                          {{ product.category }}
                        </span>
                        <strong>{{ product.name }}</strong>
                        <div class="mini-product-footer">
                          <span class="mini-price">{{ product.price | number:'1.2-2' }} €</span>
                          @if (getProductQty(product.id) === 0) {
                            <button class="mini-add-btn" (click)="addProductToCart(product)">
                              <ion-icon name="add-outline"></ion-icon>
                              Ajouter
                            </button>
                          } @else {
                            <div class="mini-qty-ctrl">
                              <button class="mini-qty-btn minus" (click)="decrementCatalogProduct(product.id)">
                                <ion-icon [name]="getProductQty(product.id) === 1 ? 'trash-outline' : 'remove-outline'"></ion-icon>
                              </button>
                              <span class="mini-qty-val">{{ getProductQty(product.id) }}</span>
                              <button class="mini-qty-btn plus" (click)="incrementCatalogProduct(product)">
                                <ion-icon name="add-outline"></ion-icon>
                              </button>
                            </div>
                          }
                        </div>
                      </div>
                    </div>
                  }
                </div>

                <!-- Pagination -->
                @if (catalogTotalPages() > 1) {
                  <div class="catalog-pagination">
                    <button [disabled]="catalogPage() <= 1" (click)="changeCatalogPage(catalogPage() - 1)">←</button>
                    <span>{{ catalogPage() }} / {{ catalogTotalPages() }}</span>
                    <button [disabled]="catalogPage() >= catalogTotalPages()" (click)="changeCatalogPage(catalogPage() + 1)">→</button>
                  </div>
                }
              } @else {
                <div class="empty-cart">
                  <ion-icon name="bag-handle-outline"></ion-icon>
                  <p>Aucun produit trouvé</p>
                </div>
              }
            </div>

            @if (!hasPrescription() && cartItems().length === 0) {
              <div class="validation-hint">
                <ion-icon name="alert-circle-outline"></ion-icon>
                <p>Ajoutez au moins un produit pour continuer</p>
              </div>
            }

            <button class="next-btn" [disabled]="!hasPrescription() && cartItems().length === 0" (click)="nextStep()">
              Continuer
              <ion-icon name="arrow-forward-outline"></ion-icon>
            </button>
          </div>
        }

        <!-- STEP 4: Health Form (only if prescription) -->
        @if (currentStep() === 'health') {
          <div class="step-section">
            <h2>Questionnaire de santé</h2>
            <p class="step-desc">Informations pour votre pharmacien</p>

            <form [formGroup]="healthForm" class="health-form">
              <div class="form-field">
                <label class="field-label" for="health-allergies">Allergies connues</label>
                <div class="input-wrapper">
                  <textarea
                    id="health-allergies"
                    formControlName="allergies"
                    placeholder="Ex: pénicilline, aspirine..."
                    rows="2"
                  ></textarea>
                </div>
              </div>

              <div class="form-field">
                <label class="field-label" for="health-treatments">Traitements en cours</label>
                <div class="input-wrapper">
                  <textarea
                    id="health-treatments"
                    formControlName="currentTreatments"
                    placeholder="Médicaments actuels..."
                    rows="2"
                  ></textarea>
                </div>
              </div>

              <div class="checkbox-field">
                <ion-checkbox formControlName="pregnant" labelPlacement="end">
                  Femme enceinte ou allaitante
                </ion-checkbox>
              </div>

              <div class="form-field">
                <label class="field-label" for="health-history">Antécédents médicaux</label>
                <div class="input-wrapper">
                  <textarea
                    id="health-history"
                    formControlName="medicalHistory"
                    placeholder="Informations pertinentes..."
                    rows="2"
                  ></textarea>
                </div>
              </div>
            </form>

            <button class="next-btn" (click)="nextStep()">
              Continuer
              <ion-icon name="arrow-forward-outline"></ion-icon>
            </button>
          </div>
        }

        <!-- STEP: Documents de santé (only if prescription) -->
        @if (currentStep() === 'documents') {
          <div class="step-section">
            <h2>Documents de santé</h2>
            <p class="step-desc">Obligatoire depuis juin 2025 pour le tiers payant</p>

            <div class="info-banner">
              <ion-icon name="information-circle-outline"></ion-icon>
              <p>Ces documents permettent à la pharmacie de gérer vos remboursements directement (tiers payant).</p>
            </div>

            <!-- Carte Vitale -->
            <div class="doc-section">
              <div class="doc-header">
                <span class="doc-title">Carte Vitale</span>
                <span class="badge-required">Obligatoire</span>
              </div>
              <p class="doc-explanation">
                Depuis juin 2025, la Carte Vitale est obligatoire pour bénéficier du tiers payant en pharmacie. Sans elle, vous devrez avancer l'intégralité des frais et demander le remboursement auprès de votre CPAM.
              </p>
              <app-document-upload
                label="Carte Vitale"
                icon="shield-checkmark-outline"
                [currentUrl]="profile()?.carteVitaleUrl ?? null"
                uploadEndpoint="/upload/carte-vitale"
                (uploaded)="onDocumentUploaded('carteVitaleUrl', $event)"
              ></app-document-upload>

              @if (!profile()?.carteVitaleUrl) {
                <div class="bypass-section">
                  <ion-checkbox
                    [checked]="skipCarteVitale()"
                    (ionChange)="skipCarteVitale.set($any($event).detail.checked)"
                    labelPlacement="end"
                  >
                    <span class="bypass-label">Je souhaite avancer les frais moi-même</span>
                  </ion-checkbox>
                </div>
              }
            </div>

            <!-- Mutuelle -->
            <div class="doc-section">
              <div class="doc-header">
                <span class="doc-title">Attestation Mutuelle</span>
                <span class="badge-optional">Optionnel</span>
              </div>
              <p class="doc-explanation">
                Votre mutuelle couvre le reste à charge non pris en charge par la Sécurité Sociale. Si vous ne la fournissez pas, vous pourrez demander le remboursement directement auprès de votre mutuelle.
              </p>
              <app-document-upload
                label="Mutuelle"
                icon="card-outline"
                [currentUrl]="profile()?.mutuelleUrl ?? null"
                uploadEndpoint="/upload/mutuelle"
                (uploaded)="onDocumentUploaded('mutuelleUrl', $event)"
              ></app-document-upload>
            </div>

            <button class="next-btn" [disabled]="!profile()?.carteVitaleUrl && !skipCarteVitale()" (click)="nextStep()">
              Continuer
              <ion-icon name="arrow-forward-outline"></ion-icon>
            </button>
          </div>
        }

        <!-- STEP 5: Address -->
        @if (currentStep() === 'address') {
          <div class="step-section">
            <h2>Adresse de livraison</h2>

            @if (isLoadingAddresses()) {
              <div class="loading-sm"><ion-spinner name="crescent" color="primary"></ion-spinner></div>
            } @else if (addresses().length === 0) {
              <div class="empty-cart">
                <ion-icon name="location-outline"></ion-icon>
                <p>Aucune adresse enregistrée. Ajoutez-en une dans votre profil.</p>
              </div>
              <button class="outline-btn" (click)="goToProfile()">Gérer mes adresses</button>
            } @else {
              <div class="address-options">
                @for (addr of addresses(); track addr.id) {
                  <button
                    class="address-option"
                    [class.selected]="selectedAddressId() === addr.id"
                    (click)="selectAddress(addr)"
                  >
                    <div class="address-option-info">
                      <strong>{{ addr.label }}</strong>
                      <p>{{ addr.street }}, {{ addr.postalCode }} {{ addr.city }}</p>
                    </div>
                    @if (selectedAddressId() === addr.id) {
                      <ion-icon name="checkmark-circle-outline" color="success"></ion-icon>
                    }
                  </button>
                }
              </div>

              @if (deliveryFeeResult()) {
                @if (deliveryFeeResult()!.outOfRange) {
                  <div class="error-banner">
                    <ion-icon name="alert-circle-outline"></ion-icon>
                    <div>
                      <p><strong>Adresse hors zone de livraison</strong></p>
                      <p>La distance maximale de livraison est de 20 km. Veuillez choisir une adresse plus proche de la pharmacie.</p>
                    </div>
                  </div>
                } @else {
                  <div class="fee-info">
                    <div class="fee-details">
                      <span>Frais de livraison estimés</span>
                      <span class="fee-distance">{{ formatDeliveryDistance(deliveryFeeResult()!.distance) }}</span>
                    </div>
                    <strong>{{ deliveryFeeResult()!.deliveryFee | number:'1.2-2' }} €</strong>
                  </div>
                }
              }

              <button class="next-btn" [disabled]="!selectedAddressId() || deliveryFeeResult()?.outOfRange" (click)="nextStep()">
                Continuer
                <ion-icon name="arrow-forward-outline"></ion-icon>
              </button>
            }
          </div>
        }

        <!-- STEP 6: Summary -->
        @if (currentStep() === 'summary') {
          <div class="step-section">
            <h2>Récapitulatif</h2>
            <p class="step-desc">Vérifiez les détails avant de confirmer</p>

            <!-- Type de commande -->
            <div class="recap-section">
              <h3 class="recap-title">
                <ion-icon name="medical-outline"></ion-icon>
                Commande
              </h3>
              <div class="recap-content">
                <div class="recap-line">
                  <span class="recap-label">Type</span>
                  <span class="recap-value">{{ hasPrescription() ? 'Avec ordonnance' : 'Sans ordonnance (OTC)' }}</span>
                </div>
                @if (hasPrescription()) {
                  <div class="recap-line">
                    <span class="recap-label">Ordonnance</span>
                    @if (ordonnanceUrl()) {
                      <span class="recap-badge badge-ok">
                        <ion-icon name="checkmark-circle-outline"></ion-icon>
                        Téléchargée
                      </span>
                    } @else {
                      <span class="recap-badge badge-neutral">
                        Sera fournie à la pharmacie
                      </span>
                    }
                  </div>
                }
              </div>
            </div>

            <!-- Pharmacie -->
            <div class="recap-section">
              <h3 class="recap-title">
                <ion-icon name="bag-handle-outline"></ion-icon>
                Pharmacie
              </h3>
              <div class="recap-content">
                <div class="recap-line single">
                  <span class="recap-value">{{ selectedPharmacy()?.name }}</span>
                </div>
              </div>
            </div>

            <!-- Adresse de livraison -->
            <div class="recap-section">
              <h3 class="recap-title">
                <ion-icon name="location-outline"></ion-icon>
                Livraison
              </h3>
              <div class="recap-content">
                <div class="recap-line">
                  <span class="recap-label">{{ selectedAddress()?.label }}</span>
                  <span class="recap-value">{{ selectedAddress()?.street }}</span>
                </div>
                <div class="recap-line">
                  <span class="recap-label">Ville</span>
                  <span class="recap-value">{{ selectedAddress()?.postalCode }} {{ selectedAddress()?.city }}</span>
                </div>
                @if (deliveryFeeResult() && !deliveryFeeResult()!.outOfRange) {
                  <div class="recap-line">
                    <span class="recap-label">Distance</span>
                    <span class="recap-value">{{ formatDeliveryDistance(deliveryFeeResult()!.distance) }}</span>
                  </div>
                }
              </div>
            </div>

            <!-- Questionnaire de santé (prescription only) -->
            @if (hasPrescription()) {
              <div class="recap-section">
                <h3 class="recap-title">
                  <ion-icon name="document-text-outline"></ion-icon>
                  Questionnaire de santé
                </h3>
                <div class="recap-content">
                  <div class="recap-line">
                    <span class="recap-label">Allergies</span>
                    <span class="recap-value">{{ healthForm.get('allergies')?.value || 'Aucune renseignée' }}</span>
                  </div>
                  <div class="recap-line">
                    <span class="recap-label">Traitements</span>
                    <span class="recap-value">{{ healthForm.get('currentTreatments')?.value || 'Aucun renseigné' }}</span>
                  </div>
                  <div class="recap-line">
                    <span class="recap-label">Grossesse / allaitement</span>
                    <span class="recap-value">{{ healthForm.get('pregnant')?.value ? 'Oui' : 'Non' }}</span>
                  </div>
                  @if (healthForm.get('medicalHistory')?.value) {
                    <div class="recap-line">
                      <span class="recap-label">Antécédents</span>
                      <span class="recap-value">{{ healthForm.get('medicalHistory')?.value }}</span>
                    </div>
                  }
                </div>
              </div>

              <!-- Documents de santé -->
              <div class="recap-section">
                <h3 class="recap-title">
                  <ion-icon name="shield-checkmark-outline"></ion-icon>
                  Documents de santé
                </h3>
                <div class="recap-content">
                  <div class="recap-line">
                    <span class="recap-label">Carte Vitale</span>
                    @if (profile()?.carteVitaleUrl) {
                      <span class="recap-badge badge-ok">
                        <ion-icon name="checkmark-circle-outline"></ion-icon>
                        Fournie
                      </span>
                    } @else {
                      <span class="recap-badge badge-warn">
                        Non fournie — frais avancés
                      </span>
                    }
                  </div>
                  <div class="recap-line">
                    <span class="recap-label">Mutuelle</span>
                    @if (profile()?.mutuelleUrl) {
                      <span class="recap-badge badge-ok">
                        <ion-icon name="checkmark-circle-outline"></ion-icon>
                        Fournie
                      </span>
                    } @else {
                      <span class="recap-badge badge-neutral">
                        Non fournie
                      </span>
                    }
                  </div>
                </div>
              </div>
            }

            <!-- Articles du panier -->
            @if (cartItems().length > 0) {
              <div class="recap-section">
                <h3 class="recap-title">
                  <ion-icon name="cart-outline"></ion-icon>
                  Articles ({{ cartItemCount() }})
                </h3>
                <div class="recap-content">
                  @for (item of cartItems(); track item.productId) {
                    <div class="recap-item">
                      <span class="recap-item-name">{{ item.name }} <span class="recap-qty">× {{ item.quantity }}</span></span>
                      <span class="recap-price">{{ item.price * item.quantity | number:'1.2-2' }} €</span>
                    </div>
                  }
                </div>
              </div>
            }

            <!-- Note ordonnance -->
            @if (hasPrescription()) {
              <div class="summary-note">
                <ion-icon name="alert-circle-outline"></ion-icon>
                <p>Le prix des médicaments sur ordonnance sera confirmé par la pharmacie après vérification.</p>
              </div>
            }

            <!-- Totaux -->
            <div class="recap-totals">
              <div class="total-row">
                <span>Sous-total produits</span>
                <span>{{ cartSubtotal() | number:'1.2-2' }} €</span>
              </div>
              <div class="total-row">
                <span>Frais de livraison</span>
                <span>{{ deliveryFeeResult()?.deliveryFee ?? 0 | number:'1.2-2' }} €</span>
              </div>
              <div class="total-row">
                <span>Frais de service (5 %)</span>
                <span>{{ platformFee() | number:'1.2-2' }} €</span>
              </div>
              <div class="total-row grand-total">
                <strong>Total estimé</strong>
                <strong>{{ estimatedTotal() | number:'1.2-2' }} €</strong>
              </div>
            </div>

            <button class="confirm-btn" [disabled]="isSubmitting()" (click)="submitOrder()">
              @if (isSubmitting()) {
                <ion-spinner name="crescent"></ion-spinner>
              } @else {
                <ion-icon name="receipt-outline"></ion-icon>
                <span>Confirmer la commande</span>
              }
            </button>

            @if (submitError()) {
              <p class="error-text">{{ submitError() }}</p>
            }
          </div>
        }

        <!-- STEP 7: Payment -->
        @if (currentStep() === 'payment') {
          <div class="step-section">
            <h2>Paiement</h2>
            <p class="step-desc">Finalisez votre commande en toute sécurité</p>

            <div class="payment-card">
              <div id="stripe-payment-element"></div>
            </div>

            @if (!isPaymentReady() && !paymentError()) {
              <div class="loading-sm"><ion-spinner name="crescent" color="primary"></ion-spinner></div>
            }

            @if (paymentError()) {
              <p class="error-text">{{ paymentError() }}</p>
            }

            <button
              class="confirm-btn"
              [disabled]="!isPaymentReady() || paymentService.isProcessing()"
              (click)="confirmPayment()"
            >
              @if (paymentService.isProcessing()) {
                <ion-spinner name="crescent"></ion-spinner>
              } @else {
                <ion-icon name="card-outline"></ion-icon>
                <span>Payer {{ displayTotal() | number:'1.2-2' }} €</span>
              }
            </button>
          </div>
        }
      </div>
    </ion-content>
  `,
  styles: [
    `
      .progress-bar {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 16px 24px 8px;
      }

      .progress-dot {
        width: 10px;
        height: 10px;
        border-radius: 50%;
        background: #e5e7eb;
        transition: all 0.3s;

        &.active { background: var(--ion-color-primary); }
        &.current { width: 24px; border-radius: 5px; }
      }

      .step-content { padding: 0 16px 40px; }

      .step-section h2 {
        font-size: 22px;
        font-weight: 700;
        margin: 16px 0 4px;
      }

      .step-desc {
        font-size: 14px;
        color: var(--ion-color-medium);
        margin: 0 0 20px;
      }

      /* ─── Type Cards ─────────────────── */
      .type-cards { display: flex; gap: 12px; margin-bottom: 20px; }

      .type-card {
        flex: 1;
        padding: 20px 14px;
        border-radius: 16px;
        border: 2px solid #e5e7eb;
        background: white;
        text-align: center;
        cursor: pointer;
        font-family: inherit;
        transition: all 0.2s;

        &.selected {
          border-color: var(--ion-color-primary);
          background: #f0faf4;
        }

        h3 { font-size: 15px; margin: 8px 0 4px; font-weight: 600; }
        p { font-size: 12px; color: var(--ion-color-medium); margin: 0; }
      }

      .type-icon {
        width: 48px; height: 48px; border-radius: 14px;
        background: #f3f4f6; margin: 0 auto;
        display: flex; align-items: center; justify-content: center;
        ion-icon { font-size: 24px; color: var(--ion-color-primary); }
      }

      .type-card.selected .type-icon { background: var(--ion-color-primary); }
      .type-card.selected .type-icon ion-icon { color: white; }

      /* ─── Upload ─────────────────────── */
      .upload-section { margin-bottom: 20px; h3 { font-size: 15px; margin: 0 0 10px; } }

      .upload-area {
        display: flex; flex-direction: column; align-items: center; gap: 8px;
        padding: 32px; border: 2px dashed #d1d5db; border-radius: 16px;
        background: #f9fafb; cursor: pointer; text-align: center;
        ion-icon { font-size: 32px; color: var(--ion-color-primary); }
        span { font-size: 14px; color: var(--ion-color-medium); }
      }

      .upload-done {
        display: flex; align-items: center; gap: 10px;
        padding: 14px 16px; background: #f0fdf4;
        border-radius: 12px; border: 1px solid #bbf7d0;
        ion-icon { font-size: 24px; }
        span { flex: 1; font-size: 15px; font-weight: 500; }
      }

      .link-btn {
        background: none; border: none; color: var(--ion-color-primary);
        font-weight: 600; font-size: 14px; cursor: pointer; font-family: inherit;
      }

      .hidden-input { display: none; }

      /* ─── From Cart Summary ────────── */
      .from-cart-summary {
        background: #f0fdf4;
        border: 1.5px solid #bbf7d0;
        border-radius: 14px;
        padding: 14px 16px;
        margin-bottom: 16px;
      }

      .from-cart-header {
        display: flex; align-items: center; gap: 8px;
        font-size: 14px; font-weight: 600; color: var(--ion-color-primary);
        padding-bottom: 10px; border-bottom: 1px solid #bbf7d0;
        ion-icon { font-size: 20px; }
      }

      .from-cart-item {
        display: flex; justify-content: space-between; align-items: center;
        padding: 8px 0; font-size: 13px; color: var(--ion-text-color);
        &:not(:last-of-type) { border-bottom: 1px solid #dcfce7; }
      }

      .from-cart-total {
        display: flex; justify-content: space-between; align-items: center;
        padding-top: 10px; margin-top: 2px;
        border-top: 1.5px solid #bbf7d0; font-size: 14px;
        strong { color: var(--ion-color-primary); font-size: 16px; }
      }

      /* ─── Prescription Option Card ──── */
      .prescription-option { margin-bottom: 16px; }

      .prescription-option-card {
        display: flex; align-items: center; gap: 12px;
        width: 100%; padding: 14px 16px; border-radius: 14px;
        border: 2px solid #e5e7eb; background: white;
        cursor: pointer; font-family: inherit; text-align: left;
        transition: all 0.2s;
        &.active { border-color: var(--ion-color-primary); background: #f0faf4; }
      }

      .prescription-option-icon {
        width: 44px; height: 44px; border-radius: 12px;
        background: #f3f4f6; display: flex;
        align-items: center; justify-content: center; flex-shrink: 0;
        transition: all 0.2s;
        ion-icon { font-size: 22px; color: var(--ion-color-medium); transition: color 0.2s; }
        &.active { background: var(--ion-color-primary); }
        &.active ion-icon { color: white; }
      }

      .prescription-option-content {
        flex: 1; min-width: 0;
        strong { font-size: 14px; display: block; margin-bottom: 2px; }
        p { font-size: 12px; color: var(--ion-color-medium); margin: 0; line-height: 1.3; }
      }

      .prescription-check {
        flex-shrink: 0;
        ion-icon { font-size: 24px; }
      }

      .check-circle {
        width: 22px; height: 22px; border-radius: 50%;
        border: 2px solid #d1d5db;
      }

      .upload-section-inset {
        margin-top: 12px; padding: 14px 16px;
        background: #fafafa; border-radius: 12px;
        border: 1.5px solid #e5e7eb;
      }

      /* ─── Flow Hint ────────────────── */
      .flow-hint {
        display: flex; align-items: center; gap: 8px;
        padding: 10px 14px; background: #f3f4f6;
        border-radius: 10px; margin-bottom: 8px;
        ion-icon { font-size: 16px; color: var(--ion-color-medium); flex-shrink: 0; }
        p { font-size: 12px; color: var(--ion-color-medium); margin: 0; }
      }

      /* ─── Selected Pharmacy ──────────── */
      .selected-pharmacy {
        display: flex; align-items: center; gap: 12px;
        padding: 16px; background: #f0fdf4; border-radius: 14px;
        border: 1px solid #bbf7d0; margin-bottom: 20px;
        ion-icon { font-size: 24px; flex-shrink: 0; }
        strong { font-size: 15px; }
        p { font-size: 13px; color: var(--ion-color-medium); margin: 4px 0 0; }
      }

      /* ─── Cart ───────────────────────── */
      .cart-toggle {
        display: flex; align-items: center; justify-content: space-between;
        width: 100%; padding: 12px 16px; border-radius: 12px;
        background: #f0fdf4; border: 1.5px solid #bbf7d0;
        cursor: pointer; font-family: inherit; margin-bottom: 12px;
        ion-icon { font-size: 18px; color: var(--ion-color-primary); }
      }

      .cart-toggle-info {
        display: flex; align-items: center; gap: 8px;
        font-size: 14px; font-weight: 600; color: var(--ion-color-primary);
      }

      .cart-list { margin-bottom: 12px; }

      .cart-item {
        display: flex; align-items: center; justify-content: space-between;
        padding: 10px 0; border-bottom: 1px solid #f3f4f6;
      }

      .cart-item-info { flex: 1; strong { font-size: 14px; display: block; } }
      .cart-item-price { font-size: 13px; color: var(--ion-color-primary); font-weight: 600; }

      .quantity-control {
        display: flex; align-items: center; gap: 8px;
        button {
          background: none; border: none; cursor: pointer; padding: 4px;
          ion-icon { font-size: 24px; color: var(--ion-color-primary); }
        }
        span { font-size: 16px; font-weight: 600; min-width: 24px; text-align: center; }
      }

      .empty-cart {
        text-align: center; padding: 24px 0;
        ion-icon { font-size: 36px; color: #d1d5db; margin-bottom: 8px; }
        p { font-size: 14px; color: var(--ion-color-medium); margin: 0; }
      }

      /* ─── Inline Catalog ────────────── */
      .inline-catalog {
        margin-bottom: 16px; padding: 16px;
        background: #f9fafb; border-radius: 14px;
        border: 1.5px solid #e5e7eb;
      }

      .catalog-title {
        display: flex; align-items: center; gap: 8px;
        font-size: 16px; font-weight: 600; margin: 0 0 12px;
        ion-icon { font-size: 20px; color: var(--ion-color-primary); }
      }

      .cat-scroll {
        display: flex; gap: 6px; overflow-x: auto;
        padding-bottom: 4px; margin-bottom: 8px;
        scrollbar-width: none;
        &::-webkit-scrollbar { display: none; }
      }

      .cat-chip {
        white-space: nowrap; padding: 6px 14px;
        border-radius: 18px; border: 1.5px solid #e5e7eb;
        background: white; font-size: 12px; font-weight: 500;
        font-family: inherit; color: var(--ion-color-medium);
        cursor: pointer; transition: all 0.2s;
        &.active { background: var(--ion-color-primary); color: white; border-color: var(--ion-color-primary); }
      }

      .catalog-search {
        --border-radius: 10px; --background: white;
        --box-shadow: none; padding: 0; margin: 0 0 12px;
        font-size: 14px;
      }

      .catalog-grid { display: flex; flex-direction: column; gap: 8px; }

      .mini-product-card {
        display: flex; background: white; border: 1px solid #e5e7eb;
        border-radius: 12px; overflow: hidden;
      }

      .mini-product-img {
        width: 72px; min-height: 72px; background: #f3f4f6;
        display: flex; align-items: center; justify-content: center; flex-shrink: 0;
        img { width: 100%; height: 100%; object-fit: cover; }
        ion-icon { font-size: 24px; color: #d1d5db; }
      }

      .mini-product-info {
        flex: 1; padding: 8px 10px; display: flex; flex-direction: column;
        min-width: 0;
        strong { font-size: 13px; line-height: 1.2; margin-bottom: 4px; }
      }

      .mini-cat {
        display: flex; align-items: center; gap: 3px;
        font-size: 10px; color: var(--ion-color-medium); margin-bottom: 2px;
        ion-icon { font-size: 11px; }
      }

      .mini-product-footer {
        display: flex; align-items: center; justify-content: space-between;
        margin-top: auto;
      }

      .mini-price { font-size: 14px; font-weight: 700; color: var(--ion-color-primary); }

      .mini-add-btn {
        display: flex; align-items: center; gap: 3px;
        padding: 5px 10px; border-radius: 8px; border: none;
        background: var(--ion-color-primary); color: white;
        font-size: 11px; font-weight: 600; font-family: inherit; cursor: pointer;
        ion-icon { font-size: 13px; }
      }

      .mini-qty-ctrl {
        display: flex; align-items: center;
        border-radius: 8px; overflow: hidden;
        border: 1.5px solid var(--ion-color-primary);
      }

      .mini-qty-btn {
        width: 30px; height: 30px; border: none;
        display: flex; align-items: center; justify-content: center;
        cursor: pointer; padding: 0;
        ion-icon { font-size: 14px; }
        &.minus { background: #f0faf4; color: var(--ion-color-primary); }
        &.plus { background: var(--ion-color-primary); color: white; }
      }

      .mini-qty-val {
        min-width: 26px; text-align: center;
        font-size: 13px; font-weight: 700; color: var(--ion-color-primary);
      }

      .catalog-pagination {
        display: flex; align-items: center; justify-content: center;
        gap: 12px; padding: 12px 0 0;
        button {
          width: 36px; height: 36px; border-radius: 8px;
          border: 1.5px solid #e5e7eb; background: white;
          font-size: 16px; cursor: pointer; color: var(--ion-color-primary);
          &:disabled { color: #d1d5db; cursor: not-allowed; }
        }
        span { font-size: 13px; color: var(--ion-color-medium); }
      }

      /* ─── Health Form ────────────────── */
      .health-form { display: flex; flex-direction: column; gap: 14px; margin-bottom: 20px; }

      .form-field { display: flex; flex-direction: column; gap: 4px; }

      .field-label { font-size: 13px; font-weight: 500; }

      .input-wrapper {
        background: #f9fafb; border: 1.5px solid #e5e7eb; border-radius: 12px;
        padding: 10px 14px; transition: border-color 0.2s;
        &:focus-within { border-color: var(--ion-color-primary); background: white; }
        textarea {
          width: 100%; border: none; outline: none; background: transparent;
          font-size: 15px; font-family: inherit; color: var(--ion-text-color);
          resize: none;
          &::placeholder { color: #9ca3af; }
        }
      }

      .checkbox-field {
        padding: 8px 0;
        ion-checkbox { --background: #f9fafb; --background-checked: var(--ion-color-primary); }
      }

      /* ─── Documents Step ───────────── */
      .info-banner {
        display: flex; align-items: flex-start; gap: 10px;
        padding: 12px 16px; background: #eff6ff;
        border: 1px solid #bfdbfe; border-radius: 12px; margin-bottom: 20px;
        ion-icon { font-size: 20px; color: #2563eb; flex-shrink: 0; margin-top: 2px; }
        p { font-size: 13px; color: var(--ion-text-color); margin: 0; line-height: 1.4; }
      }

      .doc-section { margin-bottom: 16px; }

      .doc-header {
        display: flex; align-items: center; justify-content: space-between;
        margin-bottom: 6px;
      }

      .doc-title { font-size: 15px; font-weight: 600; }

      .doc-explanation {
        font-size: 13px; color: var(--ion-color-medium);
        margin: 0 0 10px; line-height: 1.4;
      }

      .badge-required {
        font-size: 11px; font-weight: 600;
        color: var(--ion-color-primary); background: #f0fdf4;
        border: 1px solid #bbf7d0; padding: 3px 10px; border-radius: 20px;
      }

      .badge-optional {
        font-size: 11px; font-weight: 600;
        color: var(--ion-color-medium); background: #f3f4f6;
        border: 1px solid #e5e7eb; padding: 3px 10px; border-radius: 20px;
      }

      .bypass-section {
        margin-top: 12px; padding: 12px 16px;
        background: #fff7ed; border: 1px solid #fed7aa; border-radius: 12px;
        ion-checkbox {
          --background: white;
          --background-checked: var(--ion-color-primary);
          font-size: 13px;
        }
      }

      .bypass-label {
        font-size: 13px; color: var(--ion-text-color);
      }

      /* ─── Address ────────────────────── */
      .loading-sm { display: flex; justify-content: center; padding: 32px 0; }

      .address-options { display: flex; flex-direction: column; gap: 10px; margin-bottom: 16px; }

      .address-option {
        display: flex; align-items: center; gap: 12px;
        padding: 14px 16px; border: 2px solid #e5e7eb; border-radius: 14px;
        background: white; cursor: pointer; text-align: left;
        font-family: inherit; width: 100%;
        transition: border-color 0.2s;

        &.selected { border-color: var(--ion-color-success); background: #f0fdf4; }
        ion-icon { font-size: 24px; flex-shrink: 0; }
      }

      .address-option-info {
        flex: 1;
        strong { font-size: 14px; display: block; }
        p { font-size: 13px; color: var(--ion-color-medium); margin: 4px 0 0; }
      }

      .fee-info {
        display: flex; justify-content: space-between; align-items: center;
        padding: 14px 16px; background: #f0faf4; border-radius: 12px; margin-bottom: 12px;
        strong { font-size: 16px; color: var(--ion-color-primary); }
      }

      .fee-details {
        display: flex; flex-direction: column; gap: 2px;
        span { font-size: 14px; }
      }

      .fee-distance { font-size: 12px; color: var(--ion-color-medium); }

      .warning-banner {
        display: flex; align-items: flex-start; gap: 10px;
        padding: 12px 16px; background: #fff7ed; border: 1px solid #fed7aa;
        border-radius: 12px; margin-bottom: 16px;
        ion-icon { font-size: 20px; color: #f59e0b; flex-shrink: 0; margin-top: 2px; }
        p { font-size: 13px; color: var(--ion-text-color); margin: 0; }
      }

      .error-banner {
        display: flex; align-items: flex-start; gap: 10px;
        padding: 14px 16px; background: #fef2f2; border: 1.5px solid #fca5a5;
        border-radius: 12px; margin-bottom: 16px;
        ion-icon { font-size: 22px; color: var(--ion-color-danger); flex-shrink: 0; margin-top: 2px; }
        p { font-size: 13px; color: var(--ion-text-color); margin: 0; line-height: 1.4; }
        strong { color: var(--ion-color-danger); }
      }

      /* ─── Summary / Recap ─────────────── */
      .recap-section {
        background: white;
        border: 1.5px solid #e5e7eb;
        border-radius: 14px;
        padding: 16px;
        margin-bottom: 12px;
      }

      .recap-title {
        display: flex;
        align-items: center;
        gap: 8px;
        margin: 0 0 12px;
        font-size: 14px;
        font-weight: 700;
        color: var(--ion-text-color);
        text-transform: uppercase;
        letter-spacing: 0.3px;
        ion-icon { font-size: 18px; color: var(--ion-color-primary); }
      }

      .recap-content {
        display: flex;
        flex-direction: column;
      }

      .recap-line {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 7px 0;
        font-size: 14px;
        gap: 12px;
        &:not(:last-child) { border-bottom: 1px solid #f3f4f6; }
        &.single { justify-content: flex-start; }
      }

      .recap-label {
        color: var(--ion-color-medium);
        font-size: 13px;
        flex-shrink: 0;
      }

      .recap-value {
        color: var(--ion-text-color);
        font-weight: 500;
        text-align: right;
      }

      .recap-badge {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 3px 10px;
        border-radius: 20px;
        font-size: 12px;
        font-weight: 600;
        white-space: nowrap;
        ion-icon { font-size: 14px; }
      }

      .badge-ok {
        background: #ecfdf5;
        color: var(--ion-color-success);
      }

      .badge-warn {
        background: #fff7ed;
        color: #d97706;
      }

      .badge-neutral {
        background: #f3f4f6;
        color: var(--ion-color-medium);
      }

      .recap-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 7px 0;
        font-size: 14px;
        &:not(:last-child) { border-bottom: 1px solid #f3f4f6; }
      }

      .recap-item-name {
        color: var(--ion-text-color);
        flex: 1;
        min-width: 0;
      }

      .recap-qty {
        color: var(--ion-color-medium);
        font-size: 13px;
      }

      .recap-price {
        font-weight: 600;
        color: var(--ion-text-color);
        margin-left: 12px;
        white-space: nowrap;
      }

      .summary-note {
        display: flex; align-items: flex-start; gap: 10px;
        padding: 12px 16px; background: #fff7ed; border: 1px solid #fed7aa;
        border-radius: 12px; margin-bottom: 12px;
        ion-icon { font-size: 20px; color: #f59e0b; flex-shrink: 0; margin-top: 2px; }
        p { font-size: 13px; color: var(--ion-text-color); margin: 0; line-height: 1.4; }
      }

      .recap-totals {
        background: white;
        border: 1.5px solid #e5e7eb;
        border-radius: 14px;
        padding: 16px;
        margin-bottom: 20px;
      }

      .total-row {
        display: flex; justify-content: space-between;
        padding: 8px 0; font-size: 14px;
        &:not(:last-child) { border-bottom: 1px solid #f3f4f6; }
        &.grand-total {
          padding-top: 12px;
          margin-top: 4px;
          font-size: 17px;
          border-top: 1.5px solid #e5e7eb;
        }
      }

      .confirm-btn {
        width: 100%; height: 52px; background: var(--ion-color-primary);
        border: none; border-radius: 14px; color: white;
        font-size: 16px; font-weight: 700; font-family: inherit; cursor: pointer;
        display: flex; align-items: center; justify-content: center; gap: 8px;
        &:disabled { opacity: 0.5; }
        ion-icon { font-size: 20px; }
        ion-spinner { color: white; width: 24px; height: 24px; }
      }

      .error-text { color: var(--ion-color-danger); font-size: 13px; text-align: center; margin-top: 8px; }

      .validation-hint {
        display: flex; align-items: center; gap: 8px;
        padding: 10px 14px; background: #fff7ed; border: 1px solid #fed7aa;
        border-radius: 10px; margin-top: 12px;
        ion-icon { font-size: 18px; color: #f59e0b; flex-shrink: 0; }
        p { font-size: 13px; color: var(--ion-text-color); margin: 0; }
      }

      /* ─── Payment ────────────────────── */
      .payment-card {
        background: white; border: 1.5px solid #e5e7eb; border-radius: 14px;
        padding: 20px; margin-bottom: 20px; min-height: 80px;
      }

      /* ─── Shared Buttons ─────────────── */
      .next-btn {
        width: 100%; height: 48px; background: var(--ion-color-primary);
        border: none; border-radius: 12px; color: white;
        font-size: 15px; font-weight: 600; font-family: inherit; cursor: pointer;
        display: flex; align-items: center; justify-content: center; gap: 8px;
        margin-top: 8px;
        &:disabled { opacity: 0.5; }
        ion-icon { font-size: 18px; }
      }

      .outline-btn {
        width: 100%; height: 48px; border: 2px solid var(--ion-color-primary);
        border-radius: 12px; background: transparent; color: var(--ion-color-primary);
        font-size: 15px; font-weight: 600; font-family: inherit; cursor: pointer;
        margin-top: 12px;
      }

      .nav-btn {
        background: none; border: none; padding: 8px 16px; cursor: pointer;
        ion-icon { font-size: 24px; color: var(--ion-text-color); }
      }
    `,
  ],
})
export class OrderNewPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly cartService = inject(CartService);
  private readonly orderService = inject(OrderService);
  private readonly clientService = inject(ClientService);
  private readonly pharmacyService = inject(PharmacyService);
  private readonly api = inject(ApiService);
  readonly paymentService = inject(PaymentService);

  // Step management
  readonly currentStep = signal<OrderStep>('type');
  readonly stepIndex = computed(() => this.visibleSteps().indexOf(this.currentStep()));

  // Order data
  readonly hasPrescription = signal(false);
  readonly ordonnanceUrl = signal<string | null>(null);
  readonly isUploading = signal(false);
  readonly startedFromCart = signal(false);

  // Health documents (Carte Vitale + Mutuelle)
  readonly profile = this.clientService.profile;
  readonly skipCarteVitale = signal(false);

  // Pharmacy
  readonly selectedPharmacy = this.pharmacyService.selectedPharmacy;

  // Cart
  readonly cartItems = this.cartService.items;
  readonly cartSubtotal = this.cartService.subtotal;
  readonly cartItemCount = this.cartService.itemCount;
  readonly showCartDetail = signal(false);

  // Inline Catalog
  readonly catalogProducts = signal<Product[]>([]);
  readonly catalogCategories = signal<string[]>([]);
  readonly catalogCategory = signal<string | null>(null);
  readonly catalogSearch = signal('');
  readonly catalogPage = signal(1);
  readonly catalogTotalPages = signal(1);
  readonly isLoadingCatalog = signal(false);
  private catalogLoaded = false;

  // Health form
  healthForm: FormGroup = this.fb.group({
    allergies: [''],
    currentTreatments: [''],
    pregnant: [false],
    medicalHistory: [''],
  });

  // Address
  readonly addresses = this.clientService.addresses;
  readonly isLoadingAddresses = signal(false);
  readonly selectedAddressId = signal<string | null>(null);
  readonly selectedAddress = computed(() =>
    this.addresses().find((a) => a.id === this.selectedAddressId()),
  );

  // Delivery fee
  readonly deliveryFeeResult = signal<{ distance: number; deliveryFee: number; outOfRange: boolean } | null>(null);

  // Summary (must match backend: PLATFORM_FEE_RATE = 0.05)
  readonly platformFee = computed(() => {
    const sub = this.cartSubtotal();
    const fee = this.deliveryFeeResult()?.deliveryFee ?? 0;
    return Math.round((sub + fee) * 0.05 * 100) / 100;
  });

  readonly estimatedTotal = computed(() => {
    const sub = this.cartSubtotal();
    const fee = this.deliveryFeeResult()?.deliveryFee ?? 0;
    const platform = this.platformFee();
    return Math.round((sub + fee + platform) * 100) / 100;
  });

  // Submit
  readonly isSubmitting = signal(false);
  readonly submitError = signal('');

  // Payment
  readonly createdOrderId = signal<string | null>(null);
  readonly isPaymentReady = signal(false);
  readonly paymentError = signal('');
  readonly finalTotal = signal<number | null>(null);
  private stripeCardElement: unknown = null;

  // Display total: use saved finalTotal after cart clear, or estimatedTotal before
  readonly displayTotal = computed(() => this.finalTotal() ?? this.estimatedTotal());

  // Visible steps (skip 'health' if no prescription, skip 'payment' until order created)
  readonly visibleSteps = computed(() =>
    this.hasPrescription()
      ? STEPS
      : STEPS.filter((s) => s !== 'health' && s !== 'documents'),
  );

  constructor() {
    addIcons({
      documentTextOutline, bagHandleOutline, locationOutline,
      checkmarkCircleOutline, cloudUploadOutline,
      removeCircleOutline, addCircleOutline,
      arrowForwardOutline, arrowBackOutline,
      cartOutline, medicalOutline, receiptOutline,
      trashOutline, imageOutline, cardOutline, alertCircleOutline,
      addOutline, removeOutline, pricetagOutline, searchOutline,
      chevronDownOutline, chevronUpOutline,
      shieldCheckmarkOutline, informationCircleOutline,
    });
  }

  ngOnInit(): void {
    // Pre-select pharmacy from query params
    const qp = this.route.snapshot.queryParams;
    if (qp['type'] === 'prescription') {
      this.hasPrescription.set(true);
    }
    // Detect if user started from cart (has items but not prescription mode)
    if (qp['type'] !== 'prescription' && this.cartItems().length > 0) {
      this.startedFromCart.set(true);
    }

    // Load profile (for health documents pre-fill)
    this.clientService.getProfile().subscribe();

    // Load addresses
    this.isLoadingAddresses.set(true);
    this.clientService.getAddresses().subscribe({
      next: () => this.isLoadingAddresses.set(false),
      error: () => this.isLoadingAddresses.set(false),
    });
  }

  // ─── Step Navigation ───────────────────────────────────────

  nextStep(): void {
    const steps = this.visibleSteps();
    const idx = steps.indexOf(this.currentStep());

    // Block progression from 'products' step if no items AND no prescription
    if (this.currentStep() === 'products' && !this.hasPrescription() && this.cartItems().length === 0) {
      return;
    }

    // Block progression from 'documents' step if no Carte Vitale and no bypass
    if (this.currentStep() === 'documents' && !this.profile()?.carteVitaleUrl && !this.skipCarteVitale()) {
      return;
    }

    // Block progression from 'address' step if address is out of delivery range (>20km)
    if (this.currentStep() === 'address' && this.deliveryFeeResult()?.outOfRange) {
      return;
    }

    if (idx < steps.length - 1) {
      const next = steps[idx + 1];
      this.currentStep.set(next);
      if (next === 'products' && !this.catalogLoaded) {
        this.loadCatalog();
      }
    }
  }

  prevStep(): void {
    const steps = this.visibleSteps();
    const idx = steps.indexOf(this.currentStep());
    if (idx > 0) {
      this.currentStep.set(steps[idx - 1]);
    }
  }

  // ─── Step 1: Type ──────────────────────────────────────────

  selectType(prescription: boolean): void {
    this.hasPrescription.set(prescription);
    if (!prescription) {
      this.ordonnanceUrl.set(null);
    }
  }

  togglePrescription(): void {
    const newValue = !this.hasPrescription();
    this.hasPrescription.set(newValue);
    if (!newValue) {
      this.ordonnanceUrl.set(null);
    }
  }

  uploadOrdonnance(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    input.value = '';

    this.isUploading.set(true);
    this.api.upload<{ key: string }>('/upload/ordonnance', file).subscribe({
      next: (result) => {
        this.ordonnanceUrl.set(result.key);
        this.isUploading.set(false);
      },
      error: () => this.isUploading.set(false),
    });
  }

  // ─── Step: Documents de santé ─────────────────────────────

  onDocumentUploaded(field: 'carteVitaleUrl' | 'mutuelleUrl', key: string): void {
    this.clientService.updateProfile({ [field]: key }).subscribe();
  }

  // ─── Step 3: Products ──────────────────────────────────────

  increaseQty(item: CartItem): void {
    this.cartService.updateQuantity(item.productId, item.quantity + 1);
  }

  decreaseQty(item: CartItem): void {
    this.cartService.updateQuantity(item.productId, item.quantity - 1);
  }

  // ─── Step 3: Inline Catalog ─────────────────────────────────

  private loadCatalog(): void {
    const pharmacyId = this.selectedPharmacy()?.id;
    if (!pharmacyId) return;

    this.catalogLoaded = true;

    // Load categories
    this.pharmacyService.findCategories(pharmacyId).subscribe({
      next: (cats) => this.catalogCategories.set(cats),
    });

    // Load products
    this.loadCatalogProducts();
  }

  private loadCatalogProducts(): void {
    const pharmacyId = this.selectedPharmacy()?.id;
    if (!pharmacyId) return;

    this.isLoadingCatalog.set(true);
    this.pharmacyService
      .findProducts(pharmacyId, {
        category: this.catalogCategory() || undefined,
        search: this.catalogSearch() || undefined,
        page: this.catalogPage(),
        limit: 10,
      })
      .subscribe({
        next: (result) => {
          this.catalogProducts.set(result.data);
          this.catalogTotalPages.set(result.meta.totalPages);
          this.isLoadingCatalog.set(false);
        },
        error: () => this.isLoadingCatalog.set(false),
      });
  }

  selectCatalogCategory(category: string | null): void {
    this.catalogCategory.set(category);
    this.catalogPage.set(1);
    this.loadCatalogProducts();
  }

  onCatalogSearch(event: CustomEvent): void {
    const value = (event.detail?.value as string) || '';
    this.catalogSearch.set(value);
    this.catalogPage.set(1);
    this.loadCatalogProducts();
  }

  changeCatalogPage(page: number): void {
    this.catalogPage.set(page);
    this.loadCatalogProducts();
  }

  getProductQty(productId: string): number {
    const item = this.cartItems().find((i) => i.productId === productId);
    return item ? item.quantity : 0;
  }

  addProductToCart(product: Product): void {
    const pharmacyId = this.selectedPharmacy()?.id;
    if (!pharmacyId) return;

    const cartItem: CartItem = {
      productId: product.id,
      name: product.name,
      price: product.price,
      quantity: 1,
      imageUrl: product.imageUrl || null,
    };
    this.cartService.addItem(cartItem, pharmacyId);
  }

  incrementCatalogProduct(product: Product): void {
    const currentQty = this.getProductQty(product.id);
    this.cartService.updateQuantity(product.id, currentQty + 1);
  }

  decrementCatalogProduct(productId: string): void {
    const currentQty = this.getProductQty(productId);
    this.cartService.updateQuantity(productId, currentQty - 1);
  }

  // ─── Step 5: Address ───────────────────────────────────────

  selectAddress(addr: Address): void {
    this.selectedAddressId.set(addr.id);
    // Calculate delivery fee
    const pharmacy = this.selectedPharmacy();
    if (pharmacy) {
      this.orderService.getDeliveryFee(pharmacy.id, addr.id).subscribe({
        next: (result) => this.deliveryFeeResult.set(result),
      });
    }
  }

  // ─── Step 6: Submit → Create Order + Go to Payment ───────

  submitOrder(): void {
    const pharmacy = this.selectedPharmacy();
    const addressId = this.selectedAddressId();
    if (!pharmacy || !addressId) return;

    // Validate: must have items or prescription
    if (this.cartItems().length === 0 && !this.ordonnanceUrl()) {
      this.submitError.set('Ajoutez au moins un produit ou une ordonnance');
      return;
    }

    // Validate: address must be within delivery range (20km)
    if (this.deliveryFeeResult()?.outOfRange) {
      this.submitError.set('L\'adresse de livraison est hors zone (max 20 km)');
      return;
    }

    this.isSubmitting.set(true);
    this.submitError.set('');

    const data: CreateOrderData = {
      pharmacyId: pharmacy.id,
      addressId,
      ordonnanceUrl: this.ordonnanceUrl() || undefined,
      healthFormData: this.hasPrescription() ? this.healthForm.value : undefined,
      items: this.cartItems().map((item) => ({
        productId: item.productId,
        label: item.name,
        quantity: item.quantity,
        unitPrice: item.price,
      })),
    };

    this.orderService.create(data).subscribe({
      next: (order) => {
        this.isSubmitting.set(false);
        this.finalTotal.set(this.estimatedTotal());
        this.cartService.clear();
        this.createdOrderId.set(order.id);
        // Move to payment step
        this.currentStep.set('payment');
        this.initStripePayment(order.id);
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.submitError.set(
          err.error?.message || 'Erreur lors de la création de la commande',
        );
      },
    });
  }

  // ─── Step 7: Payment ────────────────────────────────────────

  private async initStripePayment(orderId: string): Promise<void> {
    this.paymentError.set('');
    this.isPaymentReady.set(false);

    try {
      const stripe = await this.paymentService.getStripe();
      if (!stripe) {
        this.paymentError.set('Impossible de charger le module de paiement');
        return;
      }

      // Create PaymentIntent on backend
      this.paymentService.createPaymentIntent(orderId).subscribe({
        next: async (result) => {
          const elements = stripe.elements({
            clientSecret: result.clientSecret,
            appearance: {
              theme: 'stripe',
              variables: {
                colorPrimary: '#1B7A4A',
                borderRadius: '12px',
              },
            },
          });

          const cardElement = elements.create('payment');
          const container = document.getElementById('stripe-payment-element');
          if (container) {
            cardElement.mount(container);
            this.stripeCardElement = { stripe, elements, cardElement };
            this.isPaymentReady.set(true);
          }
        },
        error: (err) => {
          this.paymentError.set(
            err.error?.message || 'Erreur lors de l\'initialisation du paiement',
          );
        },
      });
    } catch {
      this.paymentError.set('Erreur lors du chargement de Stripe');
    }
  }

  async confirmPayment(): Promise<void> {
    const ctx = this.stripeCardElement as {
      stripe: import('@stripe/stripe-js').Stripe;
      elements: import('@stripe/stripe-js').StripeElements;
    } | null;
    if (!ctx) return;

    this.paymentService.isProcessing.set(true);
    this.paymentError.set('');

    const { error } = await ctx.stripe.confirmPayment({
      elements: ctx.elements,
      confirmParams: { return_url: window.location.origin + '/client/orders' },
      redirect: 'if_required',
    });

    if (error) {
      this.paymentService.isProcessing.set(false);
      this.paymentError.set(error.message || 'Erreur lors du paiement');
      return;
    }

    // Confirm on backend
    const orderId = this.createdOrderId();
    if (orderId) {
      this.paymentService.confirmPayment(orderId).subscribe({
        next: () => {
          this.paymentService.isProcessing.set(false);
          this.router.navigate(['/client/order', orderId]);
        },
        error: () => {
          this.paymentService.isProcessing.set(false);
          // Payment succeeded on Stripe side, redirect anyway
          this.router.navigate(['/client/order', orderId]);
        },
      });
    }
  }

  formatDeliveryDistance(meters: number): string {
    if (meters >= 1000) {
      return `~${(meters / 1000).toFixed(1)} km de la pharmacie`;
    }
    return `~${Math.round(meters)} m de la pharmacie`;
  }

  // ─── Navigation ────────────────────────────────────────────

  goToHome(): void {
    this.router.navigate(['/client/home']);
  }

  goToProfile(): void {
    this.router.navigate(['/client/profile']);
  }
}
