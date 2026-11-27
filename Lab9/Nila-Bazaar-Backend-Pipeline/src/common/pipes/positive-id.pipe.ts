import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

// STAGE 4 - pipe on route params. Turns "3" into the number 3, rejects "abc", "0", "-1", "1.5".
@Injectable()
export class PositiveIdPipe implements PipeTransform<string | number, number> {
  transform(value: string | number): number {
    // the global ValidationPipe may already have converted "3" to 3, so always work with text here
    if (!/^[1-9]\d*$/.test(String(value))) {
      throw new BadRequestException('ID must be a positive integer');
    }
    const id = Number(value);
    if (!Number.isSafeInteger(id)) {
      throw new BadRequestException('ID is too large');
    }
    return id;
  }
}
