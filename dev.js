const { spawn, execSync } = require('child_process');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

console.log('🚀 Starting Standalone Third Level Officials Module...');
(() => {
  const localHosts = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);
  let summary = '';
  if (process.env.DATABASE_URL) {
    try {
      const u = new URL(process.env.DATABASE_URL);
      const host = u.hostname || 'localhost';
      const port = u.port || '5432';
      const db = u.pathname.replace(/^\//, '') || 'postgres';
      const locality = localHosts.has(host.toLowerCase()) || host.startsWith('/') ? 'LOCAL' : 'REMOTE';
      const ssl = host.toLowerCase().includes('azure') || ['require', 'verify-ca', 'verify-full'].includes(u.searchParams.get('sslmode')?.toLowerCase()) ? 'ON' : 'OFF';
      summary = `${db} @ ${host}:${port} [${locality}] (SSL: ${ssl}, via DATABASE_URL)`;
    } catch {
      summary = 'DATABASE_URL (unparseable)';
    }
  } else {
    const host = process.env.DB_HOST || process.env.PGHOST || 'localhost';
    const port = process.env.DB_PORT || process.env.PGPORT || '5432';
    const db = process.env.DB_NAME || process.env.PGDATABASE || 'insighted_standalone';
    const locality = localHosts.has(host.toLowerCase()) || host.startsWith('/') ? 'LOCAL' : 'REMOTE';
    const ssl = process.env.DB_SSL === 'true' || host.toLowerCase().includes('azure') ? 'ON' : 'OFF';
    summary = `${db} @ ${host}:${port} [${locality}] (SSL: ${ssl})`;
  }
  console.log(`🗄️  Target Database: ${summary}`);
})();

// --- PORT CLEANUP (Windows) ---
const clearPort = (port) => {
  try {
    // Find PID on port and kill it
    const stdout = execSync(`netstat -ano | findstr :${port}`).toString();
    const lines = stdout.split('\n');
    lines.forEach(line => {
      const parts = line.trim().split(/\s+/);
      const pid = parts[parts.length - 1];
      if (pid && !isNaN(pid) && pid !== '0') {
        console.log(`🧹 Cleaning up old process ${pid} on port ${port}...`);
        try {
          execSync(`taskkill /F /PID ${pid} /T`, { stdio: 'ignore' });
        } catch (e) {}
      }
    });
  } catch (e) {
    // Port is likely already clear
  }
};

console.log('🔍 Checking for lingering processes...');
if (process.env.PORT) clearPort(process.env.PORT);
clearPort(3008);
clearPort(5273);

const commands = [
  { name: 'API', cmd: 'npm', args: ['run', 'dev'], cwd: path.join(__dirname, 'api') },
  { name: 'UI', cmd: 'npm', args: ['run', 'dev'], cwd: path.join(__dirname, 'ui') }
];

commands.forEach(service => {
  const child = spawn(service.cmd, service.args, {
    cwd: service.cwd,
    shell: true,
    stdio: 'inherit'
  });

  child.on('error', (err) => {
    console.error(`❌ [${service.name}] Error:`, err);
  });

  process.on('SIGINT', () => {
    child.kill();
    process.exit();
  });
});
