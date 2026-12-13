import { useState } from 'react'
import { QuizOverlay } from './QuizOverlay'
import { QuizHeader } from './QuizHeader'
import { AnswerOption } from './AnswerOption'
import { QuizResults } from './QuizResults'
import { saveQuizResult } from '../../services/saveQuizResult'
import { useAuth } from '../../hooks/useAuth'
import type {
  QuizQuestion as Question,
  QuestionSet,
} from '../../types/database'

export type { Question, QuestionSet }

type QuizModalProps = {
  isOpen: boolean
  onClose: () => void
  questionSet: QuestionSet | null
  textId: string
  ownerId: string | null
  activityId?: string
  /** If provided, called instead of saving to DB — used for section quizzes */
  onFinish?: (correct: number, total: number) => void
}

export function QuizModal({
  isOpen,
  onClose,
  questionSet,
  textId,
  ownerId,
  activityId,
  onFinish,
}: QuizModalProps) {
  const { user } = useAuth()

  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState<number[]>([])

  const [isFinished, setIsFinished] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [savedWpm, setSavedWpm] = useState<number | null>(null)
  const [saveError, setSaveError] = useState(false)
  const [openedAt] = useState(() => new Date().toISOString())

  if (!questionSet) return null

  const questions = questionSet.questions
  const currentQuestion = questions[currentIndex]
  const selectedAnswer = answers[currentIndex]

  function selectAnswer(index: number) {
    const updated = [...answers]
    updated[currentIndex] = index
    setAnswers(updated)
  }

  async function finishQuiz() {
    let correctCount = 0
    questions.forEach((q, idx) => {
      if (answers[idx] === q.correctAnswer) {
        correctCount++
      }
    })
    const finalScore = Math.round((correctCount / questions.length) * 100)

    setIsFinished(true)

    // Section quiz mode: pass results to parent for aggregate scoring
    if (onFinish) {
      onFinish(correctCount, questions.length)
      return
    }

    if (!user) return

    setIsSaving(true)
    setSaveError(false)
    try {
      const result = await saveQuizResult(
        {
          text_id: textId,
          score: finalScore,
          ...(activityId
            ? { activity_id: activityId }
            : { completed_at: openedAt }),
        },
        user.id
      )
      if (result?.wpm != null) {
        setSavedWpm(result.wpm)
      }
    } catch (err) {
      console.error('Failed to save quiz result:', err)
      setSaveError(true)
    } finally {
      setIsSaving(false)
    }
  }

  function nextQuestion() {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((i) => i + 1)
    } else {
      finishQuiz()
    }
  }

  const correctAnswersCount = questions.reduce((acc, q, idx) => {
    return acc + (answers[idx] === q.correctAnswer ? 1 : 0)
  }, 0)

  const finalScore = Math.round((correctAnswersCount / questions.length) * 100)

  return (
    <QuizOverlay
      isOpen={isOpen}
      step={isFinished ? 'results' : currentIndex}
      onClose={onClose}
    >
      {isFinished ? (
        <div className="animate-in fade-in zoom-in-95 duration-500">
          <QuizResults
            score={finalScore}
            correctCount={correctAnswersCount}
            totalCount={questions.length}
            textId={textId}
            ownerId={ownerId}
            onClose={onClose}
            isSaving={isSaving}
            savedWpm={savedWpm}
            saveError={saveError}
          />
        </div>
      ) : (
        <>
          <div className="mb-4 sm:mb-8">
            <QuizHeader current={currentIndex} total={questions.length} />
          </div>

          {/* Re-trigger CSS animations (re-mounting with key) */}
          <div key={currentIndex} className="flex flex-col">
            <div className="mb-10 animate-in fade-in slide-in-from-bottom-4 duration-500 ease-out">
              <h3 className="text-xl sm:text-3xl font-medium leading-tight text-text tracking-tight">
                {currentQuestion.question}
              </h3>
            </div>

            <div className="space-y-3 flex flex-col">
              {currentQuestion.options.map((option, i) => (
                <div
                  key={i}
                  className="animate-in fade-in slide-in-from-bottom-2 fill-mode-backwards"
                  style={{
                    animationDuration: '500ms',
                    animationDelay: `${i * 100}ms`,
                  }}
                >
                  <AnswerOption
                    text={option}
                    selected={selectedAnswer === i}
                    onSelect={() => selectAnswer(i)}
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-4 mt-4 border-t border-text-secondary/10 h-16">
              {selectedAnswer !== undefined && (
                <button
                  onClick={nextQuestion}
                  className="
                    px-8 py-3 rounded-xl
                    bg-text text-bg font-medium text-base
                    hover:scale-105 active:scale-95
                    transition-all duration-300
                    animate-in fade-in slide-in-from-bottom-2
                    shadow-lg shadow-text/5
                  "
                >
                  {currentIndex === questions.length - 1
                    ? 'Finish Quiz'
                    : 'Next Question'}
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </QuizOverlay>
  )
}
