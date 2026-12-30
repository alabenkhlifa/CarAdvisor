import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { BodyType } from '../../entities/model.entity';
import { toBodyTypes } from '../vehicles/dto/body-types';

@Injectable()
export class BodyTypesPipe implements PipeTransform {
  transform(value: unknown): BodyType[] | undefined {
    const bodyTypes = toBodyTypes(value);
    if (bodyTypes?.some((b) => !Object.values(BodyType).includes(b as BodyType))) {
      throw new BadRequestException('Unknown body type');
    }
    return bodyTypes as BodyType[] | undefined;
  }
}
