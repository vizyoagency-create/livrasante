import { Component, input, output, signal } from '@angular/core';
import { ImageCropperComponent, ImageCroppedEvent } from 'ngx-image-cropper';

@Component({
  selector: 'app-image-crop-modal',
  standalone: true,
  imports: [ImageCropperComponent],
  template: `
    <!-- Backdrop -->
    <div
      class="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4"
      role="dialog"
      tabindex="-1"
      (click)="cancelled.emit()"
      (keydown.escape)="cancelled.emit()"
    >
      <!-- Modal -->
      <div
        class="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
        role="document"
        (click)="$event.stopPropagation()"
        (keydown)="$event.stopPropagation()"
      >
        <!-- Header -->
        <div class="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h3 class="text-lg font-semibold text-gray-900">Recadrer l'image</h3>
            <p class="text-sm text-gray-500 mt-0.5">
              Dimensions recommandées : {{ resizeToWidth() }} &times; {{ resizeToHeight() }} px
            </p>
          </div>
          <button
            type="button"
            (click)="cancelled.emit()"
            class="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors text-gray-400 hover:text-gray-600"
            aria-label="Fermer"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <!-- Cropper -->
        <div class="flex-1 overflow-auto p-4 bg-gray-50 min-h-[300px]">
          @if (isLoading()) {
            <div class="flex items-center justify-center h-64">
              <svg class="animate-spin h-8 w-8 text-green-600" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
              </svg>
            </div>
          }
          <image-cropper
            [imageFile]="imageFile()"
            [maintainAspectRatio]="true"
            [aspectRatio]="aspectRatio()"
            [resizeToWidth]="resizeToWidth()"
            [resizeToHeight]="resizeToHeight()"
            [onlyScaleDown]="true"
            [imageQuality]="92"
            format="jpeg"
            output="blob"
            [allowMoveImage]="true"
            alignImage="center"
            backgroundColor="#f9fafb"
            (imageCropped)="onImageCropped($event)"
            (imageLoaded)="isLoading.set(false)"
            (loadImageFailed)="onLoadFailed()"
            [class.hidden]="isLoading()"
          />
          @if (loadError()) {
            <div class="flex flex-col items-center justify-center h-48 text-center">
              <svg class="w-12 h-12 text-red-400 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              <p class="text-sm text-red-600 font-medium">Impossible de charger l'image</p>
              <p class="text-xs text-gray-500 mt-1">Vérifiez le format du fichier (JPEG ou PNG)</p>
            </div>
          }
        </div>

        <!-- Footer -->
        <div class="flex items-center justify-between px-6 py-4 border-t border-gray-100 bg-white">
          <p class="text-xs text-gray-400">
            Ratio {{ aspectRatio() === 2 ? '2:1' : aspectRatio() + ':1' }} &middot; JPEG 92%
          </p>
          <div class="flex items-center gap-3">
            <button
              type="button"
              (click)="cancelled.emit()"
              class="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            >
              Annuler
            </button>
            <button
              type="button"
              (click)="confirm()"
              [disabled]="!croppedBlob()"
              class="px-5 py-2 text-sm font-semibold text-white bg-green-600 hover:bg-green-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Valider
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: contents;
      }

      image-cropper {
        max-height: 400px;
      }
    `,
  ],
})
export class ImageCropModalComponent {
  readonly imageFile = input.required<File>();
  readonly aspectRatio = input(2);
  readonly resizeToWidth = input(1200);
  readonly resizeToHeight = input(600);

  readonly cropped = output<Blob>();
  readonly cancelled = output<void>();

  readonly isLoading = signal(true);
  readonly loadError = signal(false);
  readonly croppedBlob = signal<Blob | null>(null);

  onImageCropped(event: ImageCroppedEvent): void {
    if (event.blob) {
      this.croppedBlob.set(event.blob);
    }
  }

  onLoadFailed(): void {
    this.isLoading.set(false);
    this.loadError.set(true);
  }

  confirm(): void {
    const blob = this.croppedBlob();
    if (blob) {
      this.cropped.emit(blob);
    }
  }
}
