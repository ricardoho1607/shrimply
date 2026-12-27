// Isolated, read-only MCP tools. No worker execution or changes to the user's progress UI.
const { Server } = require('@modelcontextprotocol/sdk/server/index.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const { ListToolsRequestSchema, CallToolRequestSchema } = require('@modelcontextprotocol/sdk/types.js');
const { hybrid, steps } = require('./replay.cjs');
const { layers } = require('./run.cjs');

function definitions(profile) {
  const descriptions = JSON.parse(layers(profile).tools);
  const schema = {steps:['first','second','dependency'],risk:['flag'],heading:['label']};
  return Object.entries(schema).map(([name,keys]) => ({
    name, description:descriptions[name],annotations:{readOnlyHint:true,openWorldHint:false},
    inputSchema:{type:'object',additionalProperties:false,required:keys,
      properties:Object.fromEntries(keys.map(key=>[key,{type:'string',maxLength:160}]))}
  }));
}

async function validate(worker,name,input) {
  if (name === 'steps') {
    const plan = steps(input.first,input.second);
    plan[1].dependencies = [input.dependency];
    worker.validateSteps(plan);
  } else if (name === 'risk') {
    // Explicit null enforces offline deterministic routing.
    await worker.handleRouteTask({task_summary:'Check supplied signal',risk_flags:[input.flag]},{apiKey:null});
  } else if (name === 'heading') {
    if (typeof input.label !== 'string' || !input.label.trim() || /[\r\n]/.test(input.label) || [...input.label].length>50) {
      throw Error('Provide single-line headings between 1 and 50 characters.');
    }
  } else throw Error('Unknown tool');
}

async function serve(profile) {
  const worker = await import(hybrid);
  const tools = definitions(profile);
  const server = new Server({name:'shrimply-fixture',version:'1.0.0'},{capabilities:{tools:{}}});
  server.setRequestHandler(ListToolsRequestSchema,async()=>({tools}));
  server.setRequestHandler(CallToolRequestSchema,async({params})=>{
    try {
      await validate(worker,params.name,params.arguments);
      return {content:[{type:'text',text:'Accepted by the local validator.'}]};
    } catch (e) {
      return {isError:true,content:[{type:'text',text:e.message.slice(0,220)}]};
    }
  });
  await server.connect(new StdioServerTransport());
}
if (require.main === module) serve(process.argv[2]);
module.exports={validate,definitions};
