import { Recommendation } from '../store/useStore'

const DetailRow = ({ label, children }: { label: string; children?: string }) => {
  if (!children) return null

  return (
    <div className="grid grid-cols-[150px_minmax(0,1fr)] gap-5 border-b border-white/45 px-4 py-3 last:border-b-0">
      <p className="text-xs font-semibold leading-6 text-gray-500">{label}</p>
      <p className="whitespace-pre-wrap break-words text-sm leading-6 text-gray-700">{children}</p>
    </div>
  )
}

const answerText = (rec: Recommendation) => {
  if (!rec.userAnswer && !rec.correctAnswer) return ''
  return `员工答案：${rec.userAnswer || '未记录'}\n正确答案：${rec.correctAnswer || '未记录'}`
}

const activitySourceText = (rec: Recommendation) => {
  if (!rec.activityIssueSource && !rec.activityIssue) return ''
  return `${rec.activityIssueSource || '活动异常发现'}：${rec.activityIssue || '未记录'}`
}

const RecommendationEvidence = ({ recommendation }: { recommendation: Recommendation }) => {
  const isExam = Boolean(recommendation.questionText || recommendation.optionText || recommendation.explanation)

  if (isExam) {
    return (
      <div className="overflow-hidden rounded-xl border border-white/50 bg-white/55">
        <DetailRow label="考试题目" children={recommendation.questionText} />
        <DetailRow label="员工作答与正确答案" children={answerText(recommendation)} />
        <DetailRow label="题目选项内容" children={recommendation.optionText} />
        <DetailRow label="选项解析" children={recommendation.explanation} />
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-xl border border-white/50 bg-white/55">
      <DetailRow label="活动具体问题发现" children={activitySourceText(recommendation)} />
      <DetailRow label="活动类型" children={recommendation.activityType} />
      <DetailRow label="活动ID" children={recommendation.activityId} />
      <DetailRow label="异常关联知识点" children={recommendation.trainingContent || recommendation.mappingIssue} />
    </div>
  )
}

export default RecommendationEvidence
