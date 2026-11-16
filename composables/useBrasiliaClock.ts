import type { Day } from '~/types/pass'

const TZ = 'America/Sao_Paulo'
const WEEKDAY_TO_DAY: Record<string, Day> = { Mon: 'MON', Tue: 'TUE', Wed: 'WED', Thu: 'THU', Fri: 'FRI', Sat: 'SAT', Sun: 'SUN' }

/**
 * Relógio de Brasília (America/Sao_Paulo), atualizado a cada segundo.
 * Só inicia no cliente (onMounted) e limpa o intervalo ao desmontar.
 */
export function useBrasiliaClock() {
  const now = ref<Date | null>(null)
  let timer: ReturnType<typeof setInterval> | null = null

  onMounted(() => {
    now.value = new Date()
    timer = setInterval(() => (now.value = new Date()), 1000)
  })
  onBeforeUnmount(() => {
    if (timer) clearInterval(timer)
  })

  const time = computed(() =>
    now.value
      ? new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).format(now.value)
      : '--:--:--'
  )
  const dateLabel = computed(() =>
    now.value
      ? new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' }).format(now.value)
      : ''
  )
  const weekdayName = computed(() => {
    if (!now.value) return ''
    const name = new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, weekday: 'long' }).format(now.value)
    return name.charAt(0).toUpperCase() + name.slice(1)
  })
  const today = computed<Day | null>(() =>
    now.value ? (WEEKDAY_TO_DAY[new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short' }).format(now.value)] ?? null) : null
  )

  return { now, time, dateLabel, weekdayName, today }
}
