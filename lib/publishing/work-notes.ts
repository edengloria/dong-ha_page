import type { Language, Post } from './types'

export const workNotesTopic = 'work-notes'
export const workNotesPath = (language: Language) => language === 'ko' ? '/blog/work/ko/' : '/blog/work/'

export const workNotesCopy = {
  en: {
    section: 'Work Notes',
    all: 'All posts',
    browse: 'Browse blog',
    introduction: 'Stories from building and shipping technology at work, and what I learned along the way.',
    empty: 'There are no published work notes yet.',
  },
  ko: {
    section: '회사에서 배운 것들',
    all: '전체 글',
    browse: '블로그 글 목록',
    introduction: '회사에서 기술을 만들고 현장에 적용하며 겪은 일과, 그 과정에서 배운 것을 기록합니다.',
    empty: '아직 공개된 글이 없습니다.',
  },
} as const

export function selectWorkNotes(posts: Post[], language: Language) {
  return posts.filter(post => post.language === language &&
    post.topics?.some(topic => topic?.slug?.current === workNotesTopic))
}
