export type ProjectInput = {
  title: string
  description: string
  technologies: string[]
  url: string
}

export type Project = ProjectInput & { _id: string; updatedAt: string; portfolioKey?: string }
