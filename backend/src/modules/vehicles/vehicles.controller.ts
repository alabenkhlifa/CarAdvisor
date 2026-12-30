import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  Body,
  ParseIntPipe,
} from '@nestjs/common';
import { VehiclesService } from './vehicles.service';
import { ScoringService } from './scoring.service';
import { SearchVehiclesDto } from './dto/search-vehicles.dto';
import { CompareVehiclesDto } from './dto/compare-vehicles.dto';
import { RecommendDto } from './dto/recommend.dto';
import { VehiclesByIdsDto } from './dto/vehicles-by-ids.dto';
import { paginate } from '../../common/dto/pagination.dto';

@Controller('api/vehicles')
export class VehiclesController {
  constructor(
    private readonly vehiclesService: VehiclesService,
    private readonly scoringService: ScoringService,
  ) {}

  @Get()
  search(@Query() query: SearchVehiclesDto) {
    return this.vehiclesService.search(query);
  }

  @Get(':id')
  findById(@Param('id', ParseIntPipe) id: number) {
    return this.vehiclesService.findById(id);
  }

  @Post('compare')
  compare(@Body() body: CompareVehiclesDto) {
    return this.vehiclesService.compare(body.ids);
  }

  @Post('by-ids')
  findByIds(@Body() body: VehiclesByIdsDto) {
    return this.vehiclesService.findAvailable(body.ids);
  }

  @Post('recommend')
  async recommend(@Body() body: RecommendDto) {
    const searchQuery = {
      market: body.market,
      condition: body.condition === 'both' ? undefined : body.condition,
      minPrice: body.openMin ? undefined : body.minPrice,
      maxPrice: body.openMax ? undefined : body.maxPrice,
      bodyType: body.bodyType,
      fuelType: body.fuelType,
      transmission: body.transmission,
      brandId: body.brandId,
      modelId: body.modelId,
      sort: body.sort,
    };

    // A chosen sort order wins over the match score
    if (body.sort) {
      return this.vehiclesService.search({
        ...searchQuery,
        page: body.page,
        limit: body.limit,
      });
    }

    const matches = await this.vehiclesService.findAllMatching(searchQuery);

    const scored = this.scoringService.scoreVehicles(matches, {
      minPrice: body.minPrice,
      maxPrice: body.maxPrice,
      openMin: body.openMin,
      openMax: body.openMax,
      fuelType: body.fuelType,
      transmission: body.transmission,
      bodyType: body.bodyType,
    });

    const start = (body.page - 1) * body.limit;
    const pageIds = scored.slice(start, start + body.limit).map((v) => v.id);
    const data = await this.vehiclesService.findInOrder(pageIds);

    return paginate(data, scored.length, body.page, body.limit);
  }
}
