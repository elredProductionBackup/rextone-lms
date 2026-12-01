import { redirect } from 'next/navigation'
import NextAuth from 'next-auth'
import Google from 'next-auth/providers/google'
import sql from './lib/db.js'

const domain = process.env.ALLOWED_DOMAIN
const admins = (process.env.ADMIN_EMAILS || '').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean)

export const isAdmin = (session) => admins.includes(session?.user?.email?.toLowerCase())

// For pages and actions: signed-out users go to the sign-in screen at '/'.
export async function requireUser() {
  const session = await auth()
  if (!session?.user?.email) redirect('/')
  session.user.email = session.user.email.toLowerCase()
  return session
}

export async function requireAdmin() {
  const session = await requireUser()
  if (!isAdmin(session)) redirect('/?error=' + encodeURIComponent('You are not an admin'))
  return session
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Google({ authorization: { params: { hd: domain, prompt: 'select_account' } } })],
  callbacks: {
    async signIn({ profile }) {
      const email = profile?.email?.toLowerCase()
      // hd param is only a hint; enforce the domain here
      if (!email || !profile.email_verified || !email.endsWith('@' + domain)) return false
      await sql`insert into employees (email, name) values (${email}, ${profile.name}) on conflict (email) do nothing`
      return true
    },
  },
})
