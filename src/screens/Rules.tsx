import { FOCUS_RULE_ID, RULES } from '../seed'

export default function Rules() {
  const focus = RULES.find((r) => r.id === FOCUS_RULE_ID)
  const others = RULES.filter((r) => r.id !== FOCUS_RULE_ID)

  return (
    <section>
      <h2>Quy tắc</h2>
      <p className="muted">
        Danh sách câu hỏi chỉ để gợi ý, không phải kịch bản. Mỗi tuần chỉ tập trung vào một quy tắc.
      </p>

      {focus && (
        <>
          <h3>Tuần này</h3>
          <RuleCard rule={focus} highlight />
        </>
      )}

      <h3>Các quy tắc khác</h3>
      {others.map((r) => (
        <RuleCard key={r.id} rule={r} />
      ))}
    </section>
  )
}

function RuleCard({ rule, highlight }: { rule: (typeof RULES)[number]; highlight?: boolean }) {
  return (
    <article className={highlight ? 'card focus' : 'card'}>
      <h4>{rule.id}. {rule.title}</h4>
      <p><b>Nên:</b> {rule.do}</p>
      <p><b>Tránh:</b> {rule.avoid}</p>
      <p className="muted"><b>Vì sao:</b> {rule.why}</p>
    </article>
  )
}
