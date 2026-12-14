// Synthetic JSON-RPC host for the real bundled widget. No external services.
export async function mountStartupHost(
  page,
  { widgetUrl, initialResult, toolResult = initialResult, scenario, resultBeforeFailure = false },
) {
  const config = JSON.stringify({
    initialResult,
    toolResult,
    scenario,
    resultBeforeFailure,
  }).replaceAll('<', '\\u003c');
  await page.route('**/startup-host', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><html><head><title>Startup regression host</title></head><body data-attempts="0" data-early-calls="0" data-early-requests="0" data-calls="0" data-ready="false" data-methods="[]">
      <button id="initialize" hidden disabled>Complete initialization</button>
      <iframe title="Plugin" src="${widgetUrl}" style="width:100%;height:1400px;border:0"></iframe><script>
      const config = ${config};
      const frame = document.querySelector('iframe');
      const initialize = document.querySelector('#initialize');
      initialize.hidden = config.scenario !== 'manual';
      const methods = [];
      let attempts = 0, ready = false, earlyCalls = 0, earlyRequests = 0, calls = 0;
      const send = message => frame.contentWindow.postMessage({jsonrpc:'2.0', ...message}, '*');
      const deliver = () => { if(config.initialResult) send({method:'ui/notifications/tool-result',params:config.initialResult}); };
      addEventListener('message', event => {
        if(event.source !== frame.contentWindow) return;
        const m = event.data;
        if(typeof m.method === 'string') {
          methods.push(m.method);
          document.body.dataset.methods = JSON.stringify(methods);
          if(m.id !== undefined && m.method !== 'ui/initialize' && !ready) {
            document.body.dataset.earlyRequests = String(++earlyRequests);
          }
        }
        if(m.method === 'ui/initialize') {
          document.body.dataset.attempts = String(++attempts);
          if (config.resultBeforeFailure && attempts === 1) deliver();
          if(config.scenario === 'silent' || (config.scenario === 'timeout' && attempts === 1)) return;
          if(config.scenario === 'permanent' || (config.scenario === 'transient' && attempts === 1)) {
            send({id:m.id,error:{code:config.scenario === 'permanent' ? -32602 : -32603,message:'Synthetic initialization failure'}}); return;
          }
          // A tool result may arrive before the initialize response.
          deliver();
          const complete = () => send({id:m.id,result:{protocolVersion:m.params.protocolVersion,
            hostInfo:{name:'Startup regression host',version:'1'},
            hostCapabilities:{serverTools:{},updateModelContext:{},openLinks:{},message:{}},
            hostContext:{theme:'light',displayMode:'inline'}}});
          if(config.scenario === 'manual') {
            initialize.disabled = false;
            initialize.onclick = () => { initialize.disabled = true; complete(); };
          } else setTimeout(complete, 100);
          return;
        }
        if(m.method === 'ui/notifications/initialized') {
          ready = true; document.body.dataset.ready = 'true'; return;
        }
        if(m.method === 'tools/call') {
          document.body.dataset.calls = String(++calls);
          if(!ready) document.body.dataset.earlyCalls = String(++earlyCalls);
          send({id:m.id,result:config.toolResult}); return;
        }
        if(m.id !== undefined) send({id:m.id,result:{}});
      });
      </script></body></html>`,
    }),
  );
  await page.goto('/startup-host');
  return page.frameLocator('iframe');
}
