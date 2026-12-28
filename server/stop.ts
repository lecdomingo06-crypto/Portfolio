import { existsSync, writeFileSync } from 'node:fs'

if (existsSync('.local')) {
  writeFileSync('.local/stop', '')
  console.log('Stop requested for the portfolio in this folder.')
}
