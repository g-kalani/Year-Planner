// Starts a tool from the folder's true path. VS Code on Windows may open it as "c:\…"
// while Node resolves "C:\…", which makes test runners load their own modules twice.
import { spawn } from 'node:child_process'
import { realpathSync } from 'node:fs'

const real = realpathSync.native(process.cwd())
const cwd = real.charAt(0).toUpperCase() + real.slice(1)
const [entry, ...args] = process.argv.slice(2)
spawn(process.execPath, [`${cwd}/node_modules/${entry}`, ...args], { cwd, stdio: 'inherit' })
  .on('exit', (code) => process.exit(code ?? 1))
