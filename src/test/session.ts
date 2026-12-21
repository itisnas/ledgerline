import { signIn, verifyCode } from '@/api/auth'
import { DEMO_PASSWORD } from '@/api/contract'

/** Signs in through the API, as the sign-in and code pages do, without rendering them. Any 6 digits pass. */
export async function signInAs(email: string) {
  await signIn({ email, password: DEMO_PASSWORD })
  await verifyCode('123456')
}
