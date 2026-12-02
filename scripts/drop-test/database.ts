// The db container is not published, so the drop test talks to Postgres through psql in it.
import { execFileSync } from 'node:child_process';

/** Runs SQL read from stdin, so psql can bind `:'name'` variables. Returns unaligned rows. */
export function psql(sql: string, variables: Record<string, string> = {}): string[][] {
  const args = ['compose', 'exec', '-T', 'db', 'psql', '-U', 'eps', '-d', 'eps'];
  args.push('-X', '-q', '-At', '-F', '|', '-v', 'ON_ERROR_STOP=1');
  for (const [name, value] of Object.entries(variables)) args.push('-v', `${name}=${value}`);
  const output = execFileSync('docker', args, { input: sql, encoding: 'utf8' });
  return output
    .split('\n')
    .filter((line) => line !== '')
    .map((line) => line.split('|'));
}

export function findDropTier(): string {
  const [row] = psql('select id from ticket_tiers where drop order by id limit 1;');
  if (row?.[0] === undefined) throw new Error('No drop tier in the database: is the stack seeded?');
  return row[0];
}

/**
 * Gives the drop tier exactly `tickets` again: its holds, orders and tickets go. The tier row is
 * locked for the whole transaction, so no hold, release or sweep moves its stock between the
 * delete and the reset. Its holds are locked just before it, the order the api's statements use
 * (holds, then tier), so a sweep running at that moment waits instead of deadlocking.
 */
export function resetTier(tierId: string, tickets: number): void {
  psql(
    `begin;
     select id from holds where tier_id = :'tier' for update;
     select id from ticket_tiers where id = :'tier' for update;
     delete from tickets where order_id in
       (select o.id from orders o join holds h on h.id = o.hold_id where h.tier_id = :'tier');
     delete from orders where hold_id in (select id from holds where tier_id = :'tier');
     delete from holds where tier_id = :'tier';
     update ticket_tiers set capacity = :tickets, available = :tickets where id = :'tier';
     commit;`,
    { tier: tierId, tickets: String(tickets) },
  );
}

export interface TierCounts {
  capacity: number;
  available: number;
  activeHolds: number;
  heldTickets: number;
  soldTickets: number;
}

export function readTier(tierId: string): TierCounts {
  const [row] = psql(
    `select t.capacity, t.available,
            count(h.id) filter (where h.status = 'active'),
            coalesce(sum(h.qty) filter (where h.status = 'active'), 0),
            coalesce(sum(h.qty) filter (where h.status = 'converted'), 0)
       from ticket_tiers t left join holds h on h.tier_id = t.id
      where t.id = :'tier'
      group by t.id;`,
    { tier: tierId },
  );
  if (row === undefined) throw new Error(`Tier ${tierId} not found`);
  const [capacity = 0, available = 0, activeHolds = 0, heldTickets = 0, soldTickets = 0] =
    row.map(Number);
  return { capacity, available, activeHolds, heldTickets, soldTickets };
}
