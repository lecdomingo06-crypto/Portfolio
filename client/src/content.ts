import type { ProjectId } from '../../shared/featured.ts'

export const email = 'lecdomingo06@gmail.com'

export const photo: string = '/profile.jpg'

export type CaseStudy = {
  context: string
  shortName: string
  focus: string
  challenge: string
  approach: string
  features: [string, string][]
  video?: string
  previewVideo?: string
  gallery?: { src: string; alt: string }[]
}

export const caseStudies: Record<ProjectId, CaseStudy> = {
  fgs: {
    context: 'Client project',
    shortName: 'FGS',
    video: '/media/fgs.mp4',
    previewVideo: '/media/fgs-preview.mp4',
    focus: 'Inventory & sales management',
    challenge: 'At closing time, staff need to know what sold, what’s left in stock and how much customers still owe across the gas station and farm supply store.',
    approach: 'I’m building separate workspaces for the two businesses. Staff can switch between them with one login.',
    features: [
      ['Daily sales', 'Record pump totals, deliveries and farm supply sales.'],
      ['Customer credit', 'Track credit purchases and payments against each balance.'],
      ['Management', 'Review stock and income reports and manage staff access.'],
    ],
  },
  analista: {
    context: 'Academic project',
    shortName: 'Analista',
    video: '/media/analista.mp4',
    previewVideo: '/media/analista-preview.mp4',
    focus: 'Thesis evaluation',
    challenge: 'Students need feedback from IT professionals who know their thesis topic. Finding a volunteer with the right expertise and time to review a draft can be difficult.',
    approach: 'I built a way for students to request a review, share a public project summary and keep their thesis documents private.',
    features: [
      ['Evaluator search', 'Find volunteers by expertise, experience and availability.'],
      ['Review requests', 'Tell the evaluator which parts of a draft need feedback.'],
      ['Student resources', 'Explore community projects and thesis writing tutorials.'],
    ],
  },
}
