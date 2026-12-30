import { BodyType } from '../../entities/model.entity';
import { NormalizedCarRow } from './csv-parser.service';

/** German ads write "Limousine" for these too */
const CALLED_SEDAN_LOOSELY = [BodyType.HATCHBACK, BodyType.SUV, BodyType.MINIVAN, BodyType.PICKUP];

/** The body type of one car, from its ad and the type of its model. */
export function vehicleBodyType(
  row: Pick<NormalizedCarRow, 'sourceId' | 'bodyType'>,
  modelType: BodyType,
): BodyType {
  // 9annas sellers type the body type in by hand, too unreliably to use
  if (row.sourceId.startsWith('tn-9annas-') || !row.bodyType) return modelType;
  if (row.bodyType === BodyType.SEDAN && CALLED_SEDAN_LOOSELY.includes(modelType)) return modelType;
  return row.bodyType;
}
