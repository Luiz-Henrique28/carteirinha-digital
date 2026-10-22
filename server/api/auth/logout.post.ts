export default defineEventHandler(async (event) => {
  clearSessionCookies(event)
  setResponseStatus(event, 204)
  return null
})
