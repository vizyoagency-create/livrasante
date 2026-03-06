import {
  Component,
  input,
  output,
  signal,
  forwardRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ControlValueAccessor,
  NG_VALUE_ACCESSOR,
  ReactiveFormsModule,
} from '@angular/forms';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { eyeOutline, eyeOffOutline } from 'ionicons/icons';

@Component({
  selector: 'app-ls-input',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, IonIcon],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => LsInputComponent),
      multi: true,
    },
  ],
  template: `
    <div class="ls-input-wrapper" [class.ls-input--error]="errorMessage()" [class.ls-input--disabled]="isDisabled()">
      @if (label()) {
        <label [for]="inputId()" class="ls-input__label">{{ label() }}</label>
      }
      <div class="ls-input__field-wrapper">
        @if (icon()) {
          <ion-icon [name]="icon()!" class="ls-input__leading-icon"></ion-icon>
        }
        <input
          [id]="inputId()"
          [type]="currentType()"
          [placeholder]="placeholder()"
          [disabled]="isDisabled()"
          [value]="value()"
          [class.ls-input--has-icon]="icon()"
          [class.ls-input--has-toggle]="showPasswordToggle() && type() === 'password'"
          class="ls-input__field"
          (input)="onInput($event)"
          (blur)="onTouched()"
        />
        @if (showPasswordToggle() && type() === 'password') {
          <button
            type="button"
            class="ls-input__toggle"
            (click)="togglePassword()"
            tabindex="-1"
          >
            <ion-icon [name]="passwordVisible() ? 'eye-off-outline' : 'eye-outline'"></ion-icon>
          </button>
        }
      </div>
      @if (errorMessage()) {
        <span class="ls-input__error">{{ errorMessage() }}</span>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }

      .ls-input-wrapper {
        display: flex;
        flex-direction: column;
        gap: var(--ls-space-1);
      }

      .ls-input__label {
        font-size: var(--ls-text-sm);
        font-weight: var(--ls-font-medium);
        color: var(--ls-gray-700);
        line-height: var(--ls-leading-sm);
      }

      .ls-input__field-wrapper {
        position: relative;
        display: flex;
        align-items: center;
      }

      .ls-input__field {
        width: 100%;
        height: 52px;
        padding: 0 var(--ls-space-4);
        background: var(--ls-gray-100);
        border: 1.5px solid var(--ls-gray-200);
        border-radius: 14px;
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-base);
        color: var(--ls-gray-800);
        outline: none;
        transition: all var(--ls-transition-fast);
      }

      .ls-input__field::placeholder {
        color: var(--ls-gray-400);
      }

      .ls-input__field:focus {
        border-color: var(--ls-primary-500);
        background: var(--ls-surface-primary);
        box-shadow: 0 0 0 3px rgba(27, 122, 74, 0.1);
      }

      .ls-input__field.ls-input--has-icon {
        padding-left: 44px;
      }

      .ls-input__field.ls-input--has-toggle {
        padding-right: 44px;
      }

      .ls-input__leading-icon {
        position: absolute;
        left: 14px;
        font-size: 20px;
        color: var(--ls-gray-400);
        pointer-events: none;
        z-index: 1;
      }

      .ls-input__toggle {
        position: absolute;
        right: 4px;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 40px;
        height: 40px;
        background: none;
        border: none;
        cursor: pointer;
        color: var(--ls-gray-400);
        font-size: 20px;
        -webkit-tap-highlight-color: transparent;
      }

      /* ─── Error state ─── */
      .ls-input--error .ls-input__field {
        border-color: var(--ls-danger);
        box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.1);
      }

      .ls-input--error .ls-input__label {
        color: var(--ls-danger);
      }

      .ls-input__error {
        font-size: var(--ls-text-xs);
        color: var(--ls-danger);
        line-height: var(--ls-leading-xs);
        padding-left: var(--ls-space-1);
      }

      /* ─── Disabled ─── */
      .ls-input--disabled .ls-input__field {
        opacity: 0.5;
        cursor: not-allowed;
      }
    `,
  ],
})
export class LsInputComponent implements ControlValueAccessor {
  label = input<string | null>(null);
  type = input<'text' | 'email' | 'password' | 'tel' | 'number'>('text');
  placeholder = input('');
  errorMessage = input<string | null>(null);
  showPasswordToggle = input(false);
  icon = input<string | null>(null);
  inputId = input('');

  valueChange = output<string>();

  value = signal('');
  passwordVisible = signal(false);
  isDisabled = signal(false);

  currentType = signal<string>('text');

  // eslint-disable-next-line @typescript-eslint/no-empty-function
  private onChange: (value: string) => void = () => {};
  // eslint-disable-next-line @typescript-eslint/no-empty-function
  onTouched: () => void = () => {};

  constructor() {
    addIcons({ eyeOutline, eyeOffOutline });
    // Initialize currentType based on type input
    // Will be properly set in writeValue or first interaction
  }

  writeValue(value: string | null): void {
    this.value.set(value || '');
    this.currentType.set(this.type());
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);
  }

  onInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.value.set(target.value);
    this.onChange(target.value);
    this.valueChange.emit(target.value);
  }

  togglePassword(): void {
    this.passwordVisible.update((v) => !v);
    this.currentType.set(this.passwordVisible() ? 'text' : 'password');
  }
}
