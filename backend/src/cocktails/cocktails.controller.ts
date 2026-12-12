import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AdminGuard } from '../common/admin.guard';
import { CocktailsService } from './cocktails.service';
import { CreateCocktailDto } from './dto/create-cocktail.dto';
import { MakeableSearchDto } from './dto/makeable-search.dto';
import { UpdateCocktailDto } from './dto/update-cocktail.dto';

/**
 * Reads are public — the app is. Writes are the owner's alone and carry {@link AdminGuard}: the
 * catalog's source of truth is `iba-cocktails-seed.json` in git, so a runtime write is at best a
 * change that the next `db:seed` silently destroys, and at worst an anonymous edit of what every
 * client renders. Guarding them beats leaving them open; removing them beats guarding them.
 */
@Controller('cocktails')
export class CocktailsController {
  constructor(private readonly cocktailsService: CocktailsService) {}

  @Get()
  findAll(@Query('q') q?: string, @Query('tag') tag?: string) {
    return this.cocktailsService.findAll(q, tag);
  }

  @Post('makeable')
  @HttpCode(200)
  makeable(@Body() dto: MakeableSearchDto) {
    return this.cocktailsService.makeable(dto);
  }

  @Get('random')
  random() {
    return this.cocktailsService.random();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.cocktailsService.findOne(id);
  }

  @Post()
  @UseGuards(AdminGuard)
  create(@Body() dto: CreateCocktailDto) {
    return this.cocktailsService.create(dto);
  }

  @Patch(':id')
  @UseGuards(AdminGuard)
  update(@Param('id') id: string, @Body() dto: UpdateCocktailDto) {
    return this.cocktailsService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(AdminGuard)
  @HttpCode(204)
  remove(@Param('id') id: string) {
    return this.cocktailsService.remove(id);
  }
}
