import { createPortal } from 'react-dom'
import { useEffect, useLayoutEffect, useState } from 'react'
import { OVERLAY_EXIT_ANIMATION_MS, Z_INDEX } from '../../constants/ui'
import { useEscapeKey } from '../../hooks/useEscapeKey'
import { useDialogFocus } from '../../hooks/useDialogFocus'

type QuizOverlayProps = {
  isOpen: boolean
  step: number | 'results'
  onClose: () => void
  children: React.ReactNode
}

export function QuizOverlay({
  isOpen,
  step,
  onClose,
  children,
}: QuizOverlayProps) {
  const modalRoot = document.getElementById('modal-root')

  const [isMounted, setIsMounted] = useState(false)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    if (isOpen) {
      requestAnimationFrame(() => {
        setIsMounted(true)

        requestAnimationFrame(() => {
          setIsVisible(true)
        })
      })
    } else {
      requestAnimationFrame(() => {
        setIsVisible(false)
      })

      const timer = setTimeout(
        () => setIsMounted(false),
        OVERLAY_EXIT_ANIMATION_MS
      )
      return () => clearTimeout(timer)
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen])

  useEscapeKey(onClose, isOpen)
  const dialogRef = useDialogFocus(isOpen && isMounted && !!modalRoot, 'dialog')

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!isOpen || !dialog) return
    dialog.scrollTop = 0
    dialog.focus()
  }, [dialogRef, isOpen, step])

  if (!isMounted || !modalRoot) return null

  return createPortal(
    <div
      className="fixed inset-0 flex items-center justify-center p-4"
      style={{ zIndex: Z_INDEX.QUIZ_OVERLAY }}
    >
      <div
        className={`
          absolute inset-0 bg-black/40
          transition-opacity duration-500 ease-out
          ${isVisible ? 'opacity-100' : 'opacity-0'}
        `}
        onClick={onClose}
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Reading quiz"
        tabIndex={-1}
        className={`
          relative w-full max-w-6xl max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain rounded-3xl bg-bg shadow-2xl p-4 sm:p-8
          transform transition-all duration-500 cubic-bezier(0.16, 1, 0.3, 1)
          
          ${
            isVisible
              ? 'opacity-100 scale-100 translate-y-0'
              : 'opacity-0 scale-95 translate-y-8'
          }
        `}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>,
    modalRoot
  )
}
