import type { ProjectId } from '../../shared/featured.ts'

export const email = 'lecdomingo06@gmail.com'
export const github = 'https://github.com/lecdomingo06-crypto'

export const photo: string = '/profile.jpg'

export type CaseStudy = {
  context: string
  shortName: string
  focus: string
  challenge: string
  approach: string
  features: string[]
  repository?: string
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
    challenge: 'Farmers Gasoline Station sells fuel and farm supplies. At the end of each day, staff need to see what sold, what’s left in stock and what customers still owe.',
    approach: 'I’m building one app with separate workspaces for the station and the farm supply store. Staff can switch between them with the same account.',
    features: [
      'Record pump totals, deliveries and farm supply sales.',
      'Track purchases on credit and payments against each balance.',
      'Review stock and income reports and manage staff access.',
    ],
  },
  analista: {
    context: 'Academic project',
    shortName: 'Analista',
    video: '/media/analista.mp4',
    previewVideo: '/media/analista-preview.mp4',
    focus: 'Thesis evaluation',
    challenge: 'Students working on a thesis often need feedback from someone with experience in their topic. Analista helps them find volunteer IT professionals who can review their work.',
    approach: 'I built the flow from finding an evaluator to requesting a review. Students can share a public summary while keeping their thesis documents private.',
    features: [
      'Find evaluators by expertise, experience and availability.',
      'Explain where the team needs feedback on a draft.',
      'Explore community projects and thesis writing tutorials.',
    ],
  },
}
