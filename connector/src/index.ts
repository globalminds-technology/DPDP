import { ConnectorAgent } from './agent';

const agent = new ConnectorAgent();

agent.start().catch((err) => {
  console.error('[Connector] Fatal error during startup:', err);
  process.exit(1);
});

// Graceful termination
process.on('SIGINT', () => {
  console.log('\n[Connector] SIGINT received, shutting down...');
  agent.stop();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n[Connector] SIGTERM received, shutting down...');
  agent.stop();
  process.exit(0);
});

