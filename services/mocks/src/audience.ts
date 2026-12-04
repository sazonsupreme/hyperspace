/**
 * The second example mock partner: an audience of members, each with a segment,
 * an engagement score and the signals worked out about them. Read-only, the way
 * an insights system usually is to the apps that show its data.
 *
 * Replace it with the prototype's own partners: one file like this per mock.
 */
import { assertValid, type Member } from '@hyperspace/schema'

export class AudienceStore {
  private members = new Map<string, Member>()

  constructor(seed: Member[]) {
    this.reset(seed)
  }

  reset(seed: Member[]): void {
    this.members = new Map(seed.map((member) => [member.id, assertValid<Member>('objects/member', structuredClone(member))]))
  }

  list(): Member[] {
    return [...this.members.values()].sort((a, b) => a.id.localeCompare(b.id))
  }

  get(id: string): Member | undefined {
    return this.members.get(id)
  }
}
