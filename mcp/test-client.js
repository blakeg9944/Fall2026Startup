// Starts server.js the way Claude Desktop does (over stdio), lists its tools, and calls each one.
// Run with: node test-client.js   (add GLUTENGUARD_URL=http://localhost:4000 to test against a local service)
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const transport = new StdioClientTransport({
  command: process.execPath,
  args: [new URL('./server.js', import.meta.url).pathname],
  env: { ...process.env },
});
const client = new Client({ name: 'glutenguard-test', version: '1.0.0' });
await client.connect(transport);

const { tools } = await client.listTools();
console.log('Tools:', tools.map((tool) => `${tool.name}${tool.annotations?.readOnlyHint ? ' (read-only)' : ''}`).join(', '));
console.log('Instructions:', client.getInstructions()?.slice(0, 80) + '...');

async function call(name, args = {}) {
  const result = await client.callTool({ name, arguments: args });
  console.log(`\n===== ${name} ${JSON.stringify(args)}${result.isError ? ' [ERROR]' : ''} =====`);
  console.log(result.content.map((part) => part.text).join('\n'));
  return result;
}

await call('list_reviewed_restaurants');
await call('recent_reviews', { limit: 3 });
const search = await call('search_restaurants', { query: 'Cafe Rio Provo', limit: 3 });
const firstId = search.content[0].text.match(/\(id: ([^)]+)\)/)?.[1];
if (firstId) await call('get_restaurant_safety', { restaurantId: firstId });
await call('get_restaurant_safety', { restaurantId: 'not-a-real-id' });

await client.close();
