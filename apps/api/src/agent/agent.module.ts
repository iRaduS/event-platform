import { Module } from '@nestjs/common';
import { BudgetModule } from '../budget/budget.module.js';
import { CatalogModule } from '../catalog/catalog.module.js';
import { LlmModule } from '../llm/llm.module.js';
import { ProfileModule } from '../profile/profile.module.js';
import { RecoModule } from '../reco/reco.module.js';
import { WeatherModule } from '../weather/weather.module.js';
import { AgentController } from './agent.controller.js';
import { AgentService } from './agent.service.js';
import { DemoAgent } from './demo/demo-agent.js';
import { DemoFactsBuilder } from './demo/demo-facts.js';
import { LiveAgent } from './live/live-agent.js';
import { NovaThemes } from './nova-themes.js';
import { SpeechService } from './speech/speech.service.js';
import { AgentDataTools } from './tools/data-tools.js';
import { AgentToolExecutor } from './tools/tool-executor.js';
import { AgentUiTools } from './tools/ui-tools.js';

/** POST /agent/stream (Nova, live or scripted) and POST /agent/speech (Nova's voice). */
@Module({
  imports: [LlmModule, BudgetModule, CatalogModule, RecoModule, ProfileModule, WeatherModule],
  controllers: [AgentController],
  providers: [
    AgentService,
    LiveAgent,
    DemoAgent,
    DemoFactsBuilder,
    NovaThemes,
    AgentDataTools,
    AgentUiTools,
    AgentToolExecutor,
    SpeechService,
  ],
})
export class AgentModule {}
