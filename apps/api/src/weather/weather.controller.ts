import { type WeatherQuery, weatherQuerySchema, type WeatherResponse } from '@eps/contracts';
import { Controller, Get, Query } from '@nestjs/common';
import { SessionId } from '../session/session-id.decorator.js';
import { WeatherService } from './weather.service.js';

@Controller('weather')
export class WeatherController {
  constructor(private readonly weather: WeatherService) {}

  @Get()
  show(
    @SessionId() sessionId: string,
    @Query({ schema: weatherQuerySchema }) query: WeatherQuery,
  ): Promise<WeatherResponse> {
    return this.weather.showPlan(sessionId, query);
  }
}
