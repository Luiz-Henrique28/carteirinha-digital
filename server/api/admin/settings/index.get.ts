import { getAppSettings } from '../../../utils/semester'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const settings = await getAppSettings()
  return { settings }
})

