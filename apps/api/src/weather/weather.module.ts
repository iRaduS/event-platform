import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module.js';
import { PassportEventsModule } from '../passport-events/passport-events.module.js';
import { ForecastCache } from './forecast-cache.js';
import { OpenMeteoClient } from './open-meteo.client.js';
import { WeatherController } from './weather.controller.js';
import { WeatherService } from './weather.service.js';

/** GET /weather: forecast or typical days for an event, and the plan the rules make of them. */
@Module({
  imports: [CatalogModule, PassportEventsModule],
  controllers: [WeatherController],
  providers: [ForecastCache, OpenMeteoClient, WeatherService],
  exports: [WeatherService],
})
export class WeatherModule {}
