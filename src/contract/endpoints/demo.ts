import {
  DemoHealth,
  DemoHealthUpdate,
  DemoModeSwitch,
  DemoSettings,
  DemoSettingsUpdate,
  SimulateInbound,
} from '../demo.ts'
import type { AnyEndpoint } from '../endpoint.ts'
import { PROBLEM_CODE } from '../problems.ts'
import { Me } from '../session.ts'
import { Transaction } from '../transactions.ts'

/** Demo controls: the presenter’s, not part of the product. */
export const demoEndpoints = {
  demoHealth: {
    method: 'GET',
    path: '/__demo/health',
    access: 'public',
    summary: 'Demo controls: how the mock backend is misbehaving.',
    response: DemoHealth,
  } satisfies AnyEndpoint,
  updateDemoHealth: {
    method: 'PUT',
    path: '/__demo/health',
    access: 'public',
    summary: 'Demo controls: change how the mock backend misbehaves.',
    body: DemoHealthUpdate,
    response: DemoHealth,
  } satisfies AnyEndpoint,
  demoSettings: {
    method: 'GET',
    path: '/__demo/settings',
    access: 'public',
    summary: 'Demo controls: presenter settings.',
    response: DemoSettings,
  } satisfies AnyEndpoint,
  updateDemoSettings: {
    method: 'PUT',
    path: '/__demo/settings',
    access: 'public',
    summary: 'Demo controls: change presenter settings.',
    body: DemoSettingsUpdate,
    response: DemoSettings,
  } satisfies AnyEndpoint,
  switchDemoMode: {
    method: 'POST',
    path: '/__demo/mode',
    access: 'signed_in',
    summary:
      'Demo controls: sign in as the other side’s demo user, Nadia for the Compliance console or Andrew for the client app.',
    body: DemoModeSwitch,
    response: Me,
  } satisfies AnyEndpoint,
  simulateInbound: {
    method: 'POST',
    path: '/__demo/inbound-payment',
    access: 'signed_in',
    creates: true,
    summary: 'Demo controls: pay money into one of the signed-in user’s live accounts.',
    body: SimulateInbound,
    errors: [PROBLEM_CODE.live_account_not_found],
    response: Transaction,
  } satisfies AnyEndpoint,
  resetDemo: {
    method: 'POST',
    path: '/__demo/reset',
    access: 'public',
    summary: 'Demo controls: back to the seed data. Whoever is signed in stays signed in.',
    response: DemoSettings,
  } satisfies AnyEndpoint,
}
