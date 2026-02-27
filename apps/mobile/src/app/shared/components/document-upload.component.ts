import {
  Component,
  inject,
  Input,
  Output,
  EventEmitter,
  signal,
} from '@angular/core';
import { IonIcon, IonSpinner } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  cloudUploadOutline,
  checkmarkCircleOutline,
  refreshOutline,
} from 'ionicons/icons';
import { ApiService } from '../../core/services/api.service';

interface UploadResult {
  key: string;
  url: string;
  category: string;
  originalName: string;
  mimeType: string;
  size: number;
}

@Component({
  selector: 'app-document-upload',
  standalone: true,
  imports: [IonIcon, IonSpinner],
  template: `
    <div class="document-card" [class.uploaded]="!!currentUrl" [class.uploading]="isUploading()">
      <div class="doc-icon">
        <ion-icon [name]="icon"></ion-icon>
      </div>
      <div class="doc-info">
        <span class="doc-label">{{ label }}</span>
        @if (currentUrl) {
          <span class="doc-status uploaded">
            <ion-icon name="checkmark-circle-outline"></ion-icon>
            Document fourni
          </span>
        } @else {
          <span class="doc-status pending">Non fourni</span>
        }
      </div>
      <div class="doc-action">
        @if (isUploading()) {
          <ion-spinner name="crescent" color="primary"></ion-spinner>
        } @else {
          <label class="upload-btn" [for]="inputId">
            <ion-icon [name]="currentUrl ? 'refresh-outline' : 'cloud-upload-outline'"></ion-icon>
          </label>
          <input
            [id]="inputId"
            type="file"
            accept="image/jpeg,image/png,application/pdf"
            class="file-input"
            (change)="onFileSelected($event)"
          />
        }
      </div>
    </div>

    @if (errorMessage()) {
      <p class="upload-error">{{ errorMessage() }}</p>
    }
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .document-card {
        display: flex;
        align-items: center;
        gap: 14px;
        padding: 16px;
        border-radius: 14px;
        border: 1.5px solid #e5e7eb;
        background: #fafafa;
        transition: border-color 0.2s, background 0.2s;

        &.uploaded {
          border-color: var(--ion-color-success);
          background: #f0fdf4;
        }

        &.uploading {
          opacity: 0.7;
        }
      }

      .doc-icon {
        width: 44px;
        height: 44px;
        border-radius: 12px;
        background: white;
        border: 1px solid #e5e7eb;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;

        ion-icon {
          font-size: 24px;
          color: var(--ion-color-primary);
        }
      }

      .uploaded .doc-icon {
        border-color: var(--ion-color-success);

        ion-icon {
          color: var(--ion-color-success);
        }
      }

      .doc-info {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .doc-label {
        font-size: 15px;
        font-weight: 600;
        color: var(--ion-text-color);
      }

      .doc-status {
        font-size: 13px;
        display: flex;
        align-items: center;
        gap: 4px;

        &.uploaded {
          color: var(--ion-color-success);

          ion-icon {
            font-size: 16px;
          }
        }

        &.pending {
          color: var(--ion-color-medium);
        }
      }

      .doc-action {
        flex-shrink: 0;
      }

      .upload-btn {
        width: 40px;
        height: 40px;
        border-radius: 10px;
        background: white;
        border: 1.5px solid #e5e7eb;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;

        ion-icon {
          font-size: 20px;
          color: var(--ion-color-primary);
        }
      }

      .file-input {
        display: none;
      }

      .upload-error {
        color: var(--ion-color-danger);
        font-size: 12px;
        margin: 6px 0 0;
        padding: 0 4px;
      }
    `,
  ],
})
export class DocumentUploadComponent {
  @Input({ required: true }) label!: string;
  @Input({ required: true }) icon!: string;
  @Input() currentUrl: string | null = null;
  @Input({ required: true }) uploadEndpoint!: string;
  @Output() uploaded = new EventEmitter<string>();

  private readonly api = inject(ApiService);

  readonly isUploading = signal(false);
  readonly errorMessage = signal('');

  private static counter = 0;
  readonly inputId = `doc-upload-${++DocumentUploadComponent.counter}`;

  constructor() {
    addIcons({ cloudUploadOutline, checkmarkCircleOutline, refreshOutline });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    // Reset input so same file can be re-selected
    input.value = '';

    // Validate file size (10 MB max)
    if (file.size > 10 * 1024 * 1024) {
      this.errorMessage.set('Le fichier ne doit pas dépasser 10 Mo');
      return;
    }

    this.isUploading.set(true);
    this.errorMessage.set('');

    this.api.upload<UploadResult>(this.uploadEndpoint, file).subscribe({
      next: (result) => {
        this.isUploading.set(false);
        this.currentUrl = result.key;
        this.uploaded.emit(result.key);
      },
      error: (err) => {
        this.isUploading.set(false);
        this.errorMessage.set(
          err.error?.message || "Erreur lors de l'envoi du fichier",
        );
      },
    });
  }
}
