import { SetMetadata } from '@nestjs/common';

// Marca una ruta como pública: no pide token.
// Uso: @Public() arriba del método o del controller.
export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);