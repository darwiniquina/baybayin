import { useState } from 'react'
import { MotionConfig } from 'motion/react'
import { ALL_LESSONS, type Lesson } from './data/lessons.ts'
import { completeLesson, loadProgress, saveProgress, type Progress } from './lib/progress.ts'
import LessonScreen from './components/LessonScreen.tsx'
import PathScreen from './components/PathScreen.tsx'
import NameScreen from './components/NameScreen.tsx'
import WelcomeScreen from './components/WelcomeScreen.tsx'

type Screen = 'welcome' | 'path' | 'name'

export default function App() {
  const [progress, setProgress] = useState<Progress>(loadProgress)
  const [lesson, setLesson] = useState<Lesson | null>(null)
  const [screen, setScreen] = useState<Screen>('welcome')

  function finish(lessonId: string) {
    const next = completeLesson(progress, lessonId)
    saveProgress(next)
    setProgress(next)
    setLesson(null)
    setScreen('path')
  }

  let page
  if (lesson) {
    page = <LessonScreen key={lesson.id} lesson={lesson} onComplete={() => finish(lesson.id)} onExit={() => setLesson(null)} />
  } else if (screen === 'name') {
    page = <NameScreen onExit={() => setScreen('path')} />
  } else if (screen === 'welcome') {
    page = <WelcomeScreen progress={progress} onStart={() => setScreen('path')} onName={() => setScreen('name')} />
  } else {
    page = (
      <PathScreen
        progress={progress}
        onStart={(id) => setLesson(ALL_LESSONS.find((l) => l.id === id) ?? null)}
        onName={() => setScreen('name')}
        onHome={() => setScreen('welcome')}
      />
    )
  }
  // Respect the OS "reduce motion" setting for every animation.
  return <MotionConfig reducedMotion="user">{page}</MotionConfig>
}
