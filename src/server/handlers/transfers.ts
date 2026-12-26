import { endpoints, type InternalTransfer, type Me } from '@/contract'
import { MAKE_PAYMENTS } from '@/domain/banking/access'
import { afterTransfer, receivedLine, sentLine, transferProblem } from '@/domain/banking/transfers'
import { refused, withUser } from '../guards'
import { routeWithBody } from '../http'
import { latency } from '../latency'
import { problem } from '../responses'
import { accountsOf, entitiesOf, storeTransfer } from '../store/entities'

/** One of the user's accounts with the entity that holds it; undefined for one that isn't theirs. */
function sideOf(user: Me, accountId: string) {
  return entitiesOf(user.id)
    .flatMap((entity) => accountsOf(entity.id).map((account) => ({ entity, account })))
    .find(({ account }) => account.id === accountId)
}

function transfer(asked: InternalTransfer, user: Me) {
  const from = sideOf(user, asked.fromAccountId)
  const to = sideOf(user, asked.toAccountId)
  if (!from || !to) return problem(404, 'No such account')

  const refusal = refused(from.entity, MAKE_PAYMENTS) ?? refused(to.entity, MAKE_PAYMENTS)
  if (refusal) return refusal

  const wrong = transferProblem(asked, from, to)
  if (wrong) return problem(422, wrong.message, { errors: { [wrong.field]: wrong.message } })

  const at = new Date().toISOString()
  const sent = sentLine(asked, from, to, { id: crypto.randomUUID(), at })
  const received = receivedLine(asked, from, to, { id: crypto.randomUUID(), at })
  storeTransfer(afterTransfer(asked, from.account, to.account), [sent, received])

  return sent
}

export const transferHandlers = [
  routeWithBody(endpoints.internalTransfer, async (asked) => {
    await latency()

    return withUser((user) => transfer(asked, user))
  }),
]
