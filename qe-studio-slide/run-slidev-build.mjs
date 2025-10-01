import { resolve as resolvePath } from 'node:path'
import { resolveOptions } from '@slidev/cli'
import { build as slidevBuild } from '@slidev/cli/dist/build-DPsrmpe8.js'

const entry = process.argv[2]
if (!entry) {
  console.error('Usage: node run-slidev-build.mjs <entry>')
  process.exit(1)
}

async function main() {
  const outDir = resolvePath(process.cwd(), 'dist')
  const options = await resolveOptions({ entry, output: outDir }, 'build')
  options.out = outDir
  await slidevBuild(options, {}, {})
  console.log('Slidev build completed.')
}

main().catch((error) => {
  console.error('Slidev build failed:', error)
  process.exit(1)
})
