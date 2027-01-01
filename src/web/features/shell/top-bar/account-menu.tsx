import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ArrowLeftRight, LogOut, Settings } from 'lucide-react'
import type { Me } from '@/contract'
import { STAFF_TITLE_LABEL } from '@/web/lib/staff-title'
import { meQuery } from '@/web/api/session'
import { Avatar } from '@/web/components/avatar'
import { RoleBadge } from '@/web/components/badges'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuSegment,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/web/components/dropdown-menu'
import { useSignOut } from '@/web/features/auth'
import { useSwitchSides } from '@/web/features/demo'
import { setThemePreference, THEME_OPTIONS, useThemePreference } from '@/web/lib/preferences'
import { ROLE_LABEL } from '@/domain/banking/access'
import type { ShellEntity } from '../static-shell'

/** The presenter's jump to the other side of the demo, set apart from the product's own items. */
function SwitchSidesItem() {
  const sides = useSwitchSides()
  if (!sides) return null

  return (
    <>
      <DropdownMenuSeparator />
      <DropdownMenuGroup>
        <DropdownMenuLabel className="flex items-center gap-1.5">
          Demo <span className="demo-pill h-4.5 px-1.5 text-[10.5px]">internal</span>
        </DropdownMenuLabel>
        <DropdownMenuItem onClick={() => void sides.switchSides()}>
          <ArrowLeftRight aria-hidden="true" className="text-ink-muted" />
          {sides.label}
        </DropdownMenuItem>
      </DropdownMenuGroup>
    </>
  )
}

/** Light · Dark · System as the menu's own choices, so its arrow keys reach them. */
function ThemeChoice() {
  return (
    <DropdownMenuRadioGroup value={useThemePreference()} onValueChange={setThemePreference} className="px-2.5 pb-2">
      <DropdownMenuLabel className="px-0 pt-1.5 pb-1.5">Theme</DropdownMenuLabel>
      <div className="seg-track flex">
        {THEME_OPTIONS.map((o) => (
          <DropdownMenuSegment key={o.value} value={o.value} closeOnClick={false}>
            {o.label}
          </DropdownMenuSegment>
        ))}
      </div>
    </DropdownMenuRadioGroup>
  )
}

/** "Nadia Karim · Compliance lead" for staff; clients have no title, so just their name. */
function nameAndTitle(me: Me) {
  return me.title ? `${me.name} · ${STAFF_TITLE_LABEL[me.title]}` : me.name
}

export function AvatarMenu({ entity }: { entity?: ShellEntity }) {
  // In cache from the root loader, so this never suspends.
  const { data: me } = useSuspenseQuery(meQuery())
  const signOut = useSignOut()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={`${me.name}, account menu`} className="rounded-full">
        <Avatar initials={me.name.charAt(0)} tone="primary" size="default" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" aria-label={`Account, ${nameAndTitle(me)}`} className="w-70 p-1.5">
        {/* Who is signed in: a named group, since a menu may hold only items, groups and separators. */}
        <DropdownMenuGroup aria-label="Signed in as">
          <div className="flex items-center gap-2.5 px-2.5 pt-2 pb-2.5">
            <Avatar initials={me.name.charAt(0)} tone="primary" size="default" />
            <span className="flex min-w-0 flex-col">
              <span className="text-table font-semibold">{nameAndTitle(me)}</span>
              <span className="truncate text-caption text-ink-muted">{me.email}</span>
            </span>
          </div>
          {entity && (
            <div className="px-2.5 pb-2.5">
              <RoleBadge role={entity.role} label={`${ROLE_LABEL[entity.role]} in ${entity.name}`} />
            </div>
          )}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link to="/settings" />}>
          <Settings aria-hidden="true" className="text-ink-muted" />
          Settings
        </DropdownMenuItem>
        <ThemeChoice />
        <DropdownMenuItem onClick={signOut}>
          <LogOut aria-hidden="true" className="text-ink-muted" />
          Sign out
        </DropdownMenuItem>
        <SwitchSidesItem />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
