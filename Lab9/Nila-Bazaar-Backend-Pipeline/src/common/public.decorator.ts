import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';
// Routes marked @Public() can be called without a token.
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
