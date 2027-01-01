import { PROBLEM_CODE, endpoints, type InternalTransfer, type Me } from '@/contract'
import { MAKE_PAYMENTS } from '@/domain/banking/access'
import { withBalances } from '@/domain/banking/ledger'
import { afterTransfer, receivedLine, sentLine, transferProblem } from '@/domain/banking/transfers'
import { refused, withUser } from '../guards'
import { routeWithBody } from '../http'
import { latency } from '../latency'
import { problem, ruleProblem } from '../responses'
import { accountHeldBy, storeMovement } from '../store/entities'
import { shortId } from '../store/short-ids'

function transfer(asked: InternalTransfer, user: Me) {
  const from = accountHeldBy(user.id, asked.fromAccountId)
  const to = accountHeldBy(user.id, asked.toAccountId)
  if (!from || !to) return problem(PROBLEM_CODE.account_not_found)

  const refusal = refused(from.entity, MAKE_PAYMENTS) ?? refused(to.entity, MAKE_PAYMENTS)
  if (refusal) return refusal

  const wrong = transferProblem(asked, from, to)
  if (wrong) return ruleProblem(wrong.code, wrong.message, { [wrong.field]: wrong.message })

  const at = new Date().toISOString()
  const sent = sentLine(asked, from, to, { id: shortId('txn'), at })
  const received = receivedLine(asked, from, to, { id: shortId('txn'), at })
  const [sender, receiver] = afterTransfer(asked, from.account, to.account)
  storeMovement([sender, receiver], [sent, received])

  return withBalances([sent], [sender])[0]
}

export const transferHandlers = [
  routeWithBody(endpoints.internalTransfer, async (asked) => {
    await latency()

    return withUser((user) => transfer(asked, user))
  }),
]
