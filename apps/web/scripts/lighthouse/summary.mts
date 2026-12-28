import type { FlowResult, Result } from 'lighthouse'

type Metric = {
  label: string
  read: (result: Result) => number | null | undefined
  format: (value: number) => string
  /** 없으면 기준 없이 값만 보여준다 */
  limit?: { text: string; isMet: (value: number) => boolean }
}

const formatMs = (value: number) => `${Math.round(value)}ms`

const createScore = (label: string, category: string): Metric => ({
  label,
  read: ({ categories }) => categories[category]?.score,
  format: (value) => `${Math.round(value * 100)}점`,
  limit: { text: '90점 이상', isMet: (value) => value >= 0.9 },
})

const createAudit = (audit: string, metric: Omit<Metric, 'read'>): Metric => ({
  ...metric,
  read: ({ audits }) => audits[audit]?.numericValue,
})

const ACCESSIBILITY = createScore('접근성', 'accessibility')
const CLS = createAudit('cumulative-layout-shift', {
  label: 'CLS',
  format: (value) => value.toFixed(2),
  limit: { text: '0.1 이하', isMet: (value) => value <= 0.1 },
})

/** 기준은 Lighthouse의 `Good`과 Core Web Vitals다. (#109) */
const METRICS: Record<Result.GatherMode, Metric[]> = {
  navigation: [
    createScore('성능', 'performance'),
    createAudit('largest-contentful-paint', {
      label: 'LCP',
      format: (value) => `${(value / 1000).toFixed(1)}초`,
      limit: { text: '2.5초 이하', isMet: (value) => value <= 2500 },
    }),
    CLS,
    createAudit('total-blocking-time', { label: 'TBT', format: formatMs }),
    ACCESSIBILITY,
    createScore('권장 사항', 'best-practices'),
    createScore('검색 엔진 최적화', 'seo'),
  ],
  timespan: [
    createAudit('interaction-to-next-paint', {
      label: 'INP',
      format: formatMs,
      limit: { text: '200ms 이하', isMet: (value) => value <= 200 },
    }),
    CLS,
  ],
  snapshot: [ACCESSIBILITY],
}

const getMedian = (values: number[]) =>
  [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]

const createRow = (name: string, metric: Metric, results: Result[]) => {
  const values = results.flatMap((result) => metric.read(result) ?? [])
  const median = getMedian(values)
  // 일부만 재고 통과로 보이지 않게 한다.
  if (median === undefined || values.length < results.length) {
    return [name, metric.label, '재지 못함', '-', metric.limit?.text ?? '-', '-']
  }
  const { limit, format } = metric
  return [
    name,
    metric.label,
    format(median),
    values.length > 1 ? values.map(format).join(', ') : '-',
    limit?.text ?? '-',
    limit ? (limit.isMet(median) ? '통과' : '**미달**') : '-',
  ]
}

const createTable = (header: string[], rows: string[][]) =>
  [header, header.map(() => '---'), ...rows]
    .map((cells) => `| ${cells.join(' | ')} |`)
    .join('\n')

/** 총점이 기준을 넘어도 불합격한 항목이 가려지지 않게 모두 적는다. */
const findFailures = ({ categories, audits }: Result) =>
  ['accessibility', 'best-practices', 'seo'].flatMap((id) => {
    const category = categories[id]
    if (!category) return []
    return category.auditRefs.flatMap((ref) => {
      const audit = audits[ref.id]
      const isFailed =
        ref.weight > 0 && typeof audit?.score === 'number' && audit.score < 1
      return isFailed ? [`${category.title}: ${audit.title}`] : []
    })
  })

export const createSummary = ({ steps }: FlowResult) => {
  const names = [...new Set(steps.map(({ name }) => name))]
  const screens = names.map((name) => ({
    name,
    results: steps.filter((step) => step.name === name).map(({ lhr }) => lhr),
  }))

  const rows = screens.flatMap(({ name, results }) =>
    METRICS[results[0]?.gatherMode ?? 'navigation'].map((metric) =>
      createRow(name, metric, results),
    ),
  )
  const found = screens.map(({ name, results }) => ({
    name,
    failures: results.flatMap(findFailures),
  }))
  const failures = [...new Set(found.flatMap((screen) => screen.failures))]

  return [
    createTable(['화면', '항목', '가운데 값', '모든 값', '기준', '판정'], rows),
    createTable(
      ['점수를 깎은 항목', '화면'],
      failures.map((failure) => [
        failure,
        found
          .filter((screen) => screen.failures.includes(failure))
          .map(({ name }) => name)
          .join(', '),
      ]),
    ),
  ].join('\n\n')
}
