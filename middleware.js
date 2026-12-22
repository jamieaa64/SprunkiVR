import { ipAddress, next } from '@vercel/functions'
import { siteAccess } from './server/site-access.mjs'

export const config = { runtime: 'nodejs' }

export default async function middleware(request) {
  const env = {
    SPRUNKI_PUBLIC_HOSTS: 'sprunkivr.org',
    SPRUNKI_PICKER_HOST: 'dev.sprunkivr.org',
    SPRUNKI_PREVIEW_REPO: 'jamieaa64/SprunkiVR',
    SPRUNKI_PREVIEW_TEMPLATE: 'sprunkivr-git-{branch}-jamie-abrahams-projects.vercel.app',
    ...process.env,
  }
  return (await siteAccess(request, env, ipAddress(request))) ?? next()
}
