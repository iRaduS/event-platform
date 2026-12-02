import {
  type Locale,
  type WeatherQuery,
  weatherQuerySchema,
  type WeatherResponse,
} from '@eps/contracts';
import { Controller, Get, Headers, Query } from '@nestjs/common';
import { SessionId } from '../session/session-id.decorator.js';
import { WeatherService } from './weather.service.js';

@Controller('weather')
export class WeatherController {
  constructor(private readonly weather: WeatherService) {}

  /** The plan's language: `?locale=`, else Accept-Language (`en…` is English), else Romanian. */
  @Get()
  show(
    @SessionId() sessionId: string,
    @Query({ schema: weatherQuerySchema }) query: WeatherQuery,
    @Headers('accept-language') acceptLanguage: string | undefined,
  ): Promise<WeatherResponse> {
    const fromHeader: Locale = acceptLanguage?.toLowerCase().startsWith('en') ? 'en' : 'ro';
    return this.weather.showPlan(sessionId, query.eventId, query.locale ?? fromHeader);
  }
}
