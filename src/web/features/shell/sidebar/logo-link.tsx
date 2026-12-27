import { Link } from '@tanstack/react-router'
import { Lock } from 'lucide-react'
import { HOME } from '@/web/api/session'
import { Logo, LogoMark } from '@/web/components/logo'

interface LogoLinkProps {
  rail: boolean
  inConsole: boolean
  onNavigate?: () => void
}

export function LogoLink({ rail, inConsole, onNavigate }: LogoLinkProps) {
  const home = HOME[inConsole ? 'compliance' : 'client']

  if (rail) {
    return (
      <Link
        to={home}
        aria-label="Ledgerline home"
        onClick={onNavigate}
        className="grid h-8 place-items-center rounded-md"
      >
        <LogoMark />
      </Link>
    )
  }

  return (
    <Link
      to={home}
      aria-label="Ledgerline home"
      onClick={onNavigate}
      className="flex h-8 items-center self-start rounded-md px-1.5"
    >
      <Logo />
    </Link>
  )
}

export function ComplianceTag() {
  return (
    <span className="compliance-tag">
      <Lock aria-hidden="true" className="size-3" />
      Compliance
    </span>
  )
}
