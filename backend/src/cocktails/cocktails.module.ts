import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminGuard } from '../common/admin.guard';
import { IngredientsModule } from '../ingredients/ingredients.module';
import { CocktailsController } from './cocktails.controller';
import { CocktailsService } from './cocktails.service';
import { Cocktail, CocktailSchema } from './schemas/cocktail.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Cocktail.name, schema: CocktailSchema },
    ]),
    IngredientsModule,
  ],
  controllers: [CocktailsController],
  // AdminGuard is resolved from THIS module's context, so it has to be provided here too —
  // @UseGuards() on a route does not reach into the module that happens to own the class.
  providers: [CocktailsService, AdminGuard],
  exports: [CocktailsService],
})
export class CocktailsModule {}
