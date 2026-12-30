import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsEnum, IsOptional } from 'class-validator';
import { BodyType } from '../../../entities/model.entity';

/** Accepts `suv`, `suv,sedan` or a list */
export function toBodyTypes(value: unknown): unknown[] | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  return Array.isArray(value) ? value : String(value).split(',');
}

export function IsBodyTypes() {
  return applyDecorators(
    IsOptional(),
    Transform(({ value }) => toBodyTypes(value)),
    IsEnum(BodyType, { each: true }),
  );
}
