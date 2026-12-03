import {
  Component,
  ElementRef,
  Renderer2,
  computed,
  contentChild,
  effect,
  inject,
  input,
  signal
} from '@angular/core';
import { NgControl, ValidationErrors, Validators } from '@angular/forms';
import { TranslocoPipe } from '@jsverse/transloco';

interface FieldError {
  key: string;
  params?: Record<string, unknown>;
}

// Built-in validators and their messages. A feature names messages for its own validators through
// the `errors` input.
const builtInErrors: Readonly<Record<string, (error: Record<string, unknown>) => FieldError>> = {
  required: () => ({ key: 'forms.errors.required' }),
  email: () => ({ key: 'forms.errors.email' }),
  minlength: (error) => ({ key: 'forms.errors.minLength', params: { min: error['requiredLength'] } }),
  maxlength: (error) => ({ key: 'forms.errors.maxLength', params: { max: error['requiredLength'] } }),
  min: (error) => ({ key: 'forms.errors.min', params: { min: error['min'] } }),
  max: (error) => ({ key: 'forms.errors.max', params: { max: error['max'] } })
};

let nextId = 0;

/**
 * A labelled form control with help text and its first validation error, shown once the control is
 * touched. Wraps one projected text input, textarea, or select bound with a Reactive Forms
 * directive. Checkboxes and radios use Bootstrap's form-check markup instead.
 */
@Component({
  selector: 'app-form-field',
  imports: [TranslocoPipe],
  templateUrl: './form-field.html',
  host: { class: 'd-block mb-3' }
})
export class FormField {
  private readonly renderer = inject(Renderer2);

  /** Translation keys. */
  readonly label = input.required<string>();
  readonly help = input<string>();
  /** Messages for a feature's own validators, keyed by error name. */
  readonly errors = input<Readonly<Record<string, string>>>({});

  private readonly ngControl = contentChild.required(NgControl);
  private readonly controlElement = contentChild.required(NgControl, { read: ElementRef });

  // Forms report changes through `events`, not signals, so this counter makes the computeds rerun.
  private readonly version = signal(0);

  private readonly ownId = `app-field-${nextId++}`;
  protected readonly helpId = `${this.ownId}-help`;
  protected readonly errorId = `${this.ownId}-error`;

  protected readonly controlId = computed(
    () => (this.controlElement().nativeElement as HTMLElement).id || this.ownId
  );

  protected readonly required = computed(() => {
    this.version();
    return this.ngControl().control?.hasValidator(Validators.required) ?? false;
  });

  protected readonly error = computed((): FieldError | null => {
    this.version();
    const control = this.ngControl().control;
    if (!control?.touched || !control.errors) {
      return null;
    }
    return this.messageFor(control.errors);
  });

  constructor() {
    effect((onCleanup) => {
      const subscription = this.ngControl().control?.events.subscribe(() =>
        this.version.update((version) => version + 1)
      );
      onCleanup(() => subscription?.unsubscribe());
    });

    // Links the projected control to its label, help, and error.
    effect(() => {
      const element = this.controlElement().nativeElement as HTMLElement;
      const invalid = this.error() !== null;
      const describedBy = [this.help() ? this.helpId : null, invalid ? this.errorId : null]
        .filter(Boolean)
        .join(' ');

      this.renderer.setAttribute(element, 'id', this.controlId());
      this.setOrRemove(element, 'aria-describedby', describedBy || null);
      this.setOrRemove(element, 'aria-invalid', invalid ? 'true' : null);
      if (invalid) {
        this.renderer.addClass(element, 'is-invalid');
      } else {
        this.renderer.removeClass(element, 'is-invalid');
      }
    });
  }

  private messageFor(errors: ValidationErrors): FieldError {
    const [name, value] = Object.entries(errors)[0];
    const custom = this.errors()[name];
    if (custom) {
      return { key: custom, params: typeof value === 'object' && value ? value : undefined };
    }
    return builtInErrors[name]?.(value as Record<string, unknown>) ?? { key: 'forms.errors.invalid' };
  }

  private setOrRemove(element: HTMLElement, name: string, value: string | null): void {
    if (value === null) {
      this.renderer.removeAttribute(element, name);
    } else {
      this.renderer.setAttribute(element, name, value);
    }
  }
}
