import type { ProjectInput } from './project.ts'

export const projectIds = ['fgs', 'analista'] as const
export type ProjectId = typeof projectIds[number]
export type FeaturedProject = ProjectInput & { portfolioKey: ProjectId }

export const featured: FeaturedProject[] = [
  {
    portfolioKey: 'fgs',
    title: 'Farmers Gasoline Station',
    description: 'One place to track fuel sales, farm supplies, stock levels and customer credit.',
    technologies: ['WAMP'],
    url: '',
  },
  {
    portfolioKey: 'analista',
    title: 'Analista',
    description: 'A platform where students can ask volunteer IT professionals to evaluate their thesis projects.',
    technologies: ['WAMP'],
    url: '',
  },
]
