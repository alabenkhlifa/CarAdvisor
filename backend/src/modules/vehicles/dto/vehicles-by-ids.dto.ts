import { IsArray, IsInt, Min, Max, ArrayMaxSize } from 'class-validator';

export class VehiclesByIdsDto {
  @IsArray()
  @ArrayMaxSize(500)
  @IsInt({ each: true })
  @Min(1, { each: true })
  @Max(2147483647, { each: true })
  ids!: number[];
}
