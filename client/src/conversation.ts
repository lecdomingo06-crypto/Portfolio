export const topics = {
  projects: {
    label: 'show me your projects', progress: 'Opening case studies', status: 'Found 2 projects',
    text: 'I use the WAMP stack for two projects, one for a client and one for school. Select either project to read the case study.',
  },
  about: {
    label: 'tell me about yourself', progress: 'Opening my profile', status: 'About me',
    text: 'I’m John Oslec Domingo, but I go by Oslec. I’m a student at Isabela State University – Cauayan Campus in the Philippines, where I study Web and Mobile Application Development. I enjoy building web apps and exploring what AI agents can do.',
  },
  stack: {
    label: 'what’s your tech stack?', progress: 'Looking through my tools', status: 'My tech stack',
    text: 'I work with MERN and use WAMP for FGS and Analista. I built this portfolio with React, TypeScript and Tailwind CSS. The API uses Node.js and Express, and Vercel Blob stores visitor counts.',
  },
  ai: {
    label: 'how do you use AI?', progress: 'Opening my workflow', status: 'My workflow',
    text: 'I use AI agents to break features into smaller tasks, draft code and test it. I also build agents, automate repetitive work and integrate AI APIs into applications.',
  },
  experience: {
    label: 'what’s your experience?', progress: 'Reviewing my projects', status: 'Development experience',
    text: 'I’m the solo full-stack developer on two WAMP projects. I’m building FGS for a client and created Analista for school. I handle the interface, backend and database for both.',
  },
  contact: {
    label: 'how can I contact you?', progress: 'Opening contact details', status: 'Get in touch',
    text: 'Have a project in mind or a question about my work? Send me an email.',
  },
}

export type Topic = keyof typeof topics
export type Question = { id: Topic; label: string }
export const order = Object.keys(topics) as Topic[]
export const homeQuestions = order.map(id => ({ id, label: topics[id].label }))

// Rank the next question by the most recent reply, keeping each conversation finite.
const related: Record<Topic, Topic[]> = {
  projects: ['stack', 'ai', 'experience', 'contact'],
  about: ['experience', 'projects', 'stack', 'ai', 'contact'],
  stack: ['projects', 'ai', 'experience', 'contact', 'about'],
  ai: ['stack', 'projects', 'experience', 'contact', 'about'],
  experience: ['projects', 'contact', 'stack', 'ai', 'about'],
  contact: ['projects', 'about', 'experience', 'stack', 'ai'],
}

export function followUps(first: Topic, asked: Question[]): Question[] {
  const seen = new Set([first, ...asked.map(q => q.id)])
  const latest = asked.at(-1)?.id ?? first
  return [...new Set([...related[latest], ...related[first]])]
    .filter(id => related[first].includes(id) && !seen.has(id))
    .map(id => {
      const label = topics[id].label
      return { id, label: label[0].toUpperCase() + label.slice(1) }
    })
}

export function wordDelay(word: string) {
  const pause = /[.!?]$/.test(word) ? 105 : /[,)]$/.test(word) ? 45 : 0
  return 35 + Math.min(word.length, 10) * 4 + pause
}
