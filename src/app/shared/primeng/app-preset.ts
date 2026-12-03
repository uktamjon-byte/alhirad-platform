import { definePreset } from '@primeuix/themes';
import AuraBase from '@primeuix/themes/aura/base';
import datatable from '@primeuix/themes/aura/datatable';
import iconfield from '@primeuix/themes/aura/iconfield';
import inputtext from '@primeuix/themes/aura/inputtext';
import paginator from '@primeuix/themes/aura/paginator';
import select from '@primeuix/themes/aura/select';
import selectbutton from '@primeuix/themes/aura/selectbutton';
import togglebutton from '@primeuix/themes/aura/togglebutton';

// Aura's shared tokens plus only the components the app renders. Aura's full preset carries tokens
// for about 90 components (over 100 kB in every admin page), so each one is listed here instead.
// A PrimeNG component whose tokens aren't listed renders unstyled: add its module when a page
// starts using it (select button needs toggle button; the paginator needs select).
const aura = {
  primitive: AuraBase.primitive,
  semantic: AuraBase.semantic,
  components: { datatable, iconfield, inputtext, paginator, select, selectbutton, togglebutton }
};

// PrimeNG's theme, built on Aura with every color pointing at our Bootstrap and --app-* CSS
// variables. Those variables already switch with data-bs-theme, so one scheme serves light and dark,
// and PrimeNG widgets always match the rest of the app. Values come from context/ui-context.md.
// Aura reads its surface scale in opposite directions: in light mode 0 is the lightest background
// and 950 the darkest text; in dark mode 950 is the darkest background and 0 the brightest text.
const lightSurface = {
  0: 'var(--app-paper-bg)',
  50: 'var(--bs-body-bg)',
  100: 'var(--bs-secondary-bg-subtle)',
  200: 'var(--bs-border-color)',
  300: 'var(--bs-border-color)',
  400: 'var(--bs-secondary-color)',
  500: 'var(--bs-secondary-color)',
  600: 'var(--bs-body-color)',
  700: 'var(--bs-body-color)',
  800: 'var(--bs-heading-color)',
  900: 'var(--bs-heading-color)',
  950: 'var(--bs-emphasis-color)'
};
const darkSurface = {
  0: 'var(--bs-emphasis-color)',
  50: 'var(--bs-emphasis-color)',
  100: 'var(--bs-heading-color)',
  200: 'var(--bs-heading-color)',
  300: 'var(--bs-body-color)',
  400: 'var(--bs-secondary-color)',
  500: 'var(--bs-secondary-color)',
  600: 'var(--bs-border-color)',
  700: 'var(--bs-border-color)',
  800: 'var(--bs-secondary-bg-subtle)',
  900: 'var(--app-paper-bg)',
  950: 'var(--bs-body-bg)'
};

// Everything but the surface scale is the same in both modes: the variables switch by themselves.
const scheme = {
  primary: {
    color: 'var(--bs-primary)',
    contrastColor: 'var(--bs-white)',
    hoverColor: 'var(--bs-primary-text-emphasis)',
    activeColor: 'var(--bs-primary-text-emphasis)'
  },
  highlight: {
    background: 'var(--bs-primary-bg-subtle)',
    focusBackground: 'var(--bs-primary-bg-subtle)',
    color: 'var(--bs-primary-text-emphasis)',
    focusColor: 'var(--bs-primary-text-emphasis)'
  },
  formField: {
    background: 'var(--bs-body-bg)',
    disabledBackground: 'var(--bs-secondary-bg)',
    filledBackground: 'var(--bs-body-bg)',
    filledHoverBackground: 'var(--bs-body-bg)',
    filledFocusBackground: 'var(--bs-body-bg)',
    borderColor: 'var(--bs-border-color)',
    hoverBorderColor: 'var(--bs-secondary-color)',
    focusBorderColor: 'var(--bs-primary)',
    invalidBorderColor: 'var(--bs-danger)',
    color: 'var(--bs-body-color)',
    disabledColor: 'var(--bs-secondary-color)',
    placeholderColor: 'var(--bs-secondary-color)',
    iconColor: 'var(--bs-secondary-color)',
    shadow: 'none'
  },
  text: {
    color: 'var(--bs-body-color)',
    hoverColor: 'var(--bs-emphasis-color)',
    mutedColor: 'var(--bs-secondary-color)',
    hoverMutedColor: 'var(--bs-body-color)'
  },
  content: {
    background: 'var(--app-paper-bg)',
    hoverBackground: 'var(--bs-secondary-bg-subtle)',
    borderColor: 'var(--bs-border-color)',
    color: 'var(--bs-body-color)',
    hoverColor: 'var(--bs-emphasis-color)'
  },
  overlay: {
    select: {
      background: 'var(--app-paper-bg)',
      borderColor: 'var(--bs-border-color)',
      color: 'var(--bs-body-color)'
    },
    popover: {
      background: 'var(--app-paper-bg)',
      borderColor: 'var(--bs-border-color)',
      color: 'var(--bs-body-color)'
    },
    modal: {
      background: 'var(--app-paper-bg)',
      borderColor: 'var(--bs-border-color)',
      color: 'var(--bs-body-color)'
    }
  },
  list: {
    option: {
      focusBackground: 'var(--bs-secondary-bg-subtle)',
      selectedBackground: 'var(--bs-primary-bg-subtle)',
      selectedFocusBackground: 'var(--bs-primary-bg-subtle)',
      color: 'var(--bs-body-color)',
      focusColor: 'var(--bs-secondary-text-emphasis)',
      selectedColor: 'var(--bs-primary-text-emphasis)',
      selectedFocusColor: 'var(--bs-primary-text-emphasis)',
      icon: { color: 'var(--bs-secondary-color)', focusColor: 'var(--bs-body-color)' }
    },
    optionGroup: { background: 'transparent', color: 'var(--bs-secondary-color)' }
  }
};

export const AppPreset = definePreset(aura, {
  primitive: {
    // $border-radius-sm, $border-radius, $border-radius-lg, $border-radius-xl
    borderRadius: {
      none: '0',
      xs: '0.125rem',
      sm: '0.25rem',
      md: '0.375rem',
      lg: '0.5rem',
      xl: '0.625rem'
    }
  },
  semantic: {
    focusRing: {
      width: '2px',
      style: 'solid',
      color: 'var(--bs-primary)',
      offset: '2px',
      shadow: 'none'
    },
    formField: {
      // Bootstrap's form-control padding, so PrimeNG and Bootstrap inputs line up.
      paddingX: '0.75rem',
      paddingY: '0.375rem',
      // The same soft primary shadow as Bootstrap inputs ($input-focus-box-shadow).
      focusRing: {
        width: '0',
        style: 'none',
        color: 'transparent',
        offset: '0',
        shadow: '0 0.125rem 0.375rem 0 rgba(var(--bs-primary-rgb), 0.3)'
      }
    },
    colorScheme: {
      light: { ...scheme, surface: lightSurface },
      dark: { ...scheme, surface: darkSurface }
    }
  },
  components: {
    paginator: {
      navButton: { borderRadius: '{border.radius.md}' }
    },
    datatable: {
      // $table-cell-padding-y and -x
      headerCell: { padding: '0.75rem 1rem' },
      bodyCell: { padding: '0.75rem 1rem' }
    }
  }
});
