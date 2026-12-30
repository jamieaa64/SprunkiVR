import { AuthenticationResult, MatchAuthenticator } from '@purrnet/cheetah'

// The host is authenticated locally before the room is published. Each opening
// gets fresh identities. A letter is only a label, never a reconnect token.
type Check = (letter: string) => Promise<boolean>
let label = ''
let owner = ''
let approve: Check | undefined

// getRandomValues is also available when testing over HTTP on a home network.
function identity() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('')
}

export function invitations(name: string, check?: Check) {
  label = name
  owner = check ? identity() : ''
  approve = check
}

export class Approval extends MatchAuthenticator<string> {
  getClientPayload() {
    return owner || label
  }

  async validateClientPayload(proof: string) {
    if (owner && proof === owner) {
      const id = owner
      owner = ''
      return AuthenticationResult.accept(id)
    }
    if (typeof proof === 'string' && /^[A-Z]$/.test(proof) && await approve?.(proof))
      return AuthenticationResult.accept(identity())
    return AuthenticationResult.deny('Request rejected')
  }
}
