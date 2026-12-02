import { Injectable, type OnModuleInit } from '@nestjs/common';
import type { AgentTurn } from '../agent-turn.js';
import { DemoFactsBuilder } from './demo-facts.js';
import { demoRouteFor } from './demo-intent.js';
import { playDemoScript } from './demo-player.js';
import { type DemoScript, type DemoScriptId, loadDemoScripts } from './demo-script.js';

/** Nova without a provider: scripted traces with live catalog numbers, on the same SSE stream. */
@Injectable()
export class DemoAgent implements OnModuleInit {
  private scripts: Record<DemoScriptId, DemoScript> | undefined;

  constructor(private readonly facts: DemoFactsBuilder) {}

  async onModuleInit(): Promise<void> {
    this.scripts = await loadDemoScripts();
  }

  async run(turn: AgentTurn, skip?: ReadonlySet<string>): Promise<void> {
    if (!this.scripts) throw new Error('DemoAgent used before init');
    const id = demoRouteFor(turn.request.message);
    const script = this.scripts[id];
    await playDemoScript(script, await this.facts.build(id, script, turn), turn, skip);
  }
}
