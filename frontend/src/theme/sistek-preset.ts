import { definePreset } from '@primeuix/themes';
import Lara from '@primeuix/themes/lara';

/** Azul empresarial Sistek — alineado con brand-default (#0066CC) */
export const SistekPreset = definePreset(Lara, {
  semantic: {
    primary: {
      50: '#e8f2fb',
      100: '#d1e5f7',
      200: '#a3cbef',
      300: '#6aade4',
      400: '#3388d6',
      500: '#0066cc',
      600: '#0052a3',
      700: '#003d7a',
      800: '#002952',
      900: '#001a33',
      950: '#000d1a',
    },
  },
});

export const SISTEK_PRIMARY = '#0066CC';
