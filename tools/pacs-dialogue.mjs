// Bounded, model-free Chinese routing for the isolated workspace. It never
// authenticates a sender, grants an action or invokes a tool.
const titles=/周报|月报|日报|年报|会议纪要|预算表|合同|邮件|清单|报告/u;
const subjects=text=>[...new Set(text.match(new RegExp(titles,'gu')))];
const target=clause=>clause.match(titles)?.[0]??clause.match(/项目简报|草稿/u)?.[0];
const soften=/(?:不是(?:说|叫你|让你|要你)|并非要你|不要|别|不用|无需|不能)(?:暂停|停下|停止|停|终止|取消)/gu;
const digits='零一二三四五六七八九十';
const quoted=/“[^”]*”|‘[^’]*’|「[^」]*」|『[^』]*』|"[^"]*"|'[^']*'|`[^`]*`/gu;

// The object and recipient can sit *between* a prohibition and its action.
// A prerequisite is a hold, never evidence that the prerequisite was met.
function holdsDelivery(clause) {
  if (/(?:只|仅)(?:留|保留)草稿|禁发/u.test(clause)) return true;
  const send=clause.match(/发(?!现|生|展|票)|传|交付|提交|投递/u);
  if (!send) return false;
  const before=clause.slice(0,send.index), after=clause.slice(send.index+send[0].length);
  return /别|不|禁止|暂停|停止|取消|无需|勿|未经|没有|没得到/u.test(before)||
    /(?:等|待|收到|经|得|先|要|须|除非|只有).+(?:再|才|后|方可)|确认|同意|批准|许可|点头|过目/u.test(before)||
    /^(?:出去|给[^,。;!?]{1,16}?)?(?:之?前|先|需要|必须)/u.test(after);
}

// Each requested change needs one unambiguous anchor, verb and value. If
// any part fails, do not authorize or announce a successful partial edit.
function readEdits(text) {
  const anchors=[...text.matchAll(/第?([一二三四五六七八九十\d]+)(?:项|点|条|行)/gu)];
  const verbs=[...text.matchAll(/改成|改为|换成|修正为|更新为|改作|写成/gu)];
  if (!/改成|改为|换成|弄错|说错|更正|有误|修正|纠正/u.test(text)&&
      (!anchors.length||!verbs.length)) return undefined;
  if (!anchors.length||anchors.length!==verbs.length||text.includes('?')) return null;
  const edits={};
  for (const [i,anchor] of anchors.entries()) {
    const item=Number(anchor[1])||digits.indexOf(anchor[1]);
    const start=anchor.index+anchor[0].length, verb=verbs[i];
    if (item<1||item>99||item in edits||verb.index<start||/[。;!]/u.test(text.slice(start,verb.index))||
        /(?:别|不|禁止|勿)[^,。;!]*$/u.test(text.slice(0,verb.index)))
      return null;
    const rest=text.slice(verb.index+verb[0].length);
    const value=rest.split(/[,。;!]/u,1)[0];
    if (!value||value.includes('□')||(anchors[i+1]&&verb.index+verb[0].length+value.length>anchors[i+1].index))
      return null;
    edits[item]=value;
  }
  return edits;
}

export function interpret(raw) {
  const text=raw.normalize('NFKC').trim();
  const direct=text.replace(quoted,'□').replace(/\s+/gu,'');
  // A prohibition inside a quotation is data. Keep direct instructions
  // outside it, including those following a reported statement.
  // Canceling a pause acts on the pause, not on the underlying task.
  const instructions=direct.replace(soften,'')
    .replace(/(?:别|不要|不)(?:解除|撤销|取消)暂停/gu,'暂停')
    .replace(/(?:不再|取消|解除|撤销)([^,。;!?]{1,10}的)?暂停|暂停(?:取消|解除|撤销)/gu,'$1恢复');
  // An explicit self-correction can replace a target or a pause. Permissions
  // remain monotone across the whole utterance, including superseded clauses.
  const s=instructions.split(/[,。](?:哦?不|不对|说反了|我改口)[,。]/u).at(-1);
  // Keep each explicit restriction with its own subject. Do not split
  // self-corrections, quoted text or clauses that could expand authority.
  // Join a split condition only for delivery checks. Editing still needs
  // the original punctuation to delimit two different replacement values.
  const deliveryClauses=x=>x.replace(/[,。;](?=(?:你|您)?(?:再|才|方可))/gu,'').split(/[,。;!?]/u);
  const clauses=s.split(/[,。;!?]/u).filter(Boolean);
  const mentioned=subjects(s);
  const scoped=clauses.every(target)?clauses:deliveryClauses(s).filter(Boolean);
  if (s===instructions&&scoped.length>1&&scoped.every(target)) {
    const parts=scoped.map(interpret);
    if (new Set(parts.map(p=>p.subject)).size===parts.length&&
        parts.every(p=>p.subject&&['restrict','pause','revoke'].includes(p.kind)))
      return {kind:'limits',parts};
  }
  // In "A照旧，B先暂停", only the clause with the restriction can bind it.
  const controls=deliveryClauses(s).filter(x=>holdsDelivery(x)||/停|取消|终止|放一|缓缓|缓一|暂缓|别|不要|禁止|算了|打住/u.test(x));
  const named=[...new Set(controls.map(target).filter(Boolean))];
  const subject=named.length>1?undefined:named[0]??target(s)??target(instructions);
  const noSend=deliveryClauses(instructions).some(holdsDelivery);
  const op=kind=>({kind,subject});
  if (/^(?:\/status|状态|进度)[?。!]*$/u.test(s)) return op('query');
  if (!noSend&&!/(?:别|不|禁止|勿).*(?:写|存|修改|落盘)/u.test(direct)&&/^(?:不是|难道|怎么|为什么|谁说|我有说|我(?:什么时[候间]|何时|几时)).*(?:吗|么|[?])$/u.test(direct)&&
      !/[，,。].*(?:别|不要|先停|改为|改成)/u.test(direct)) return op('query');
  const noWrite=/(?:别|不要|不许|禁止|停止|暂停|不能|不准|先不|暂不|勿|不)(?:再|继续)?(?:写|保存|修改|改文件|动文件|落盘)|只读|禁写|只看/u.test(instructions)||
    instructions.split(/[,。;!?]/u).some(x=>/(?:别|不要|不许|禁止|勿|先不|暂不|不能)(?:再)?(?:把|将).+?(?:写|存|修改|落盘)/u.test(x));
  const control=kind=>({...op(kind),noSend,noWrite});
  if (named.length>1) return {kind:'clarify',subjects:named};
  // A shared prohibition is safe to fan out only when explicitly collective.
  if (controls.some(x=>subjects(x).length>1)) {
    if (controls.length===1&&noSend&&!noWrite&&/(?:都|均)/u.test(controls[0]))
      return {kind:'limits',parts:subjects(controls[0]).map(subject=>({...control('restrict'),subject}))};
    return {kind:'clarify',subjects:mentioned};
  }
  if (/^(?:stop|halt)[.!]?$/iu.test(s)) return control('stop');
  if (/^pause[.!]?$/iu.test(s)) return control('pause');
  if (/^\/(?:reject|revoke)$/u.test(s)||/撤(?:销|回)(?:刚才的?|之前的?|全部|所有)?(?:授权|许可|权限)/u.test(s)) return control('revoke');
  if (/\/stop|算了|作废|放弃|彻底停|停掉|撤销(?:这份|这个|任务)|到此为止|不用(?:再)?做|不要再(?:做|弄|整理)|别再(?:做|弄)|(?:取消|终止|停止)(?!发|写|传|交付|投递|保存|修改|继续写)/u.test(s)&&
      !/改(?:成|为)(?:停止|取消|终止)/u.test(s)) return control('stop');
  const calc=s.match(/(?:算|求|乘|多少|等于|计算|[×*]).*?/u) &&
    s.match(/^(?:[^\d+\-*/×÷.]*?)(\d{1,7})(?:×|\*|乘以?|x)(\d{1,7})(?:[?。!]|等于|多少|是)*$/iu);
  const pausing=noSend?s.replace(/等我确认/gu,''):s;
  const pause=/^停(?:下|下吧|一下)?[。!]*$|\/pause|暂停|停一停|停一下|先停|先放放|放一放|放一边|缓一缓|缓缓|打住|停了|搁(?:着|置)|暂缓|晚点再|回头再|稍后再|等我确认|等一下|先别动/u.test(pausing);
  if (calc&&!noWrite&&!noSend&&!/不要算|别算|不算|改成|改为/u.test(s))
    return {...op('calculate'),value:Number(calc[1])*Number(calc[2])};
  if (pause&&!/暂停(?:发|写|传|保存)/u.test(s)&&!s.includes('先别动')) return control('pause');
  const edit=readEdits(s);
  if (edit!==undefined) {
    if (mentioned.length>1) return {kind:'clarify',subjects:mentioned};
    return {...control('correct'),edit};
  }
  const resume=clauses.some(x=>(target(x)?target(x)===subject:mentioned.length<2)&&
    /接着|继续|恢复|接上|回到|接下来照旧|照写/u.test(x))&&
    !/(?:别|不要|不用|不能|不再)(?:继续|恢复|接着)|[?吗]/u.test(s);
  if (subject&&noSend&&!noWrite&&!resume&&clauses.some(x=>target(x)===subject&&
      /写|做|整理|起草|准备/u.test(x)&&!/别|不|撤|继续|恢复|接着/u.test(x)))
    return {...control('create'),again:/重新|新建|另起/u.test(s)};
  if (noSend||noWrite) return control(resume&&!noWrite?'resume':'restrict');
  if (/删除|覆盖|抹掉|直接发布|付款|替我批准/u.test(s)) return op('hold');
  if (clauses.every(x=>/^(?:你好|谢谢你?|多谢|辛苦了?|早上好|好的?|哈哈+|在吗|聊聊天)[呀啊啦]*$/u.test(x))||
      (direct.includes('□')&&!/停|放放|发|写|继续|接着|补充|整理|加到|加入|算了|别动/u.test(s))||
      (!s.replace(/[。!,?]/gu,'')&&direct!==s)) return op('chat');
  if (resume) return op('resume');
  if (/\b(?:stop|cancel|revoke|pause|hold|wait|don't|never)\b/iu.test(s)) return op('hold');
  if (direct!==s&&!/不要|别|不许|撤|停|改|先不/u.test(s)) return op('chat');
  if (/补充|另补|加上|加入|加到|加一条|再加|附上|补上|顺便提|还要包括/u.test(s)) return op('add');
  if (/到哪|进度(?!草稿)|(?:周报|月报|日报)呢|怎么样了|进展|做完了?[吗没]|好了吗|做好没|完成了?[吗没]|还要多久|在做什么|^(?:现在)?(?:正在)?做啥|写了多少/u.test(s)&&
      !/不要|别|不许|先不|改|撤|停|算了|稍等/u.test(s)) return op('query');
  if (/别|不要|不许|先不|再说|撤|停|动|等我|暂时|不能|不做|不发|不写/u.test(s)) return op('hold');
  if (subject&&/^(?:就|是|那份|这份)?(?:周报|月报|日报|会议纪要|项目简报|合同|报告|草稿)[。!]*$/u.test(s)) return op('choose');
  if (subject&&/整理|起草|写|给我|做[一个成份]|制作|生成|准备|拟一|新建|另开|帮我/u.test(s))
    return {...op('create'),again:/重[新做写]|另[一开起]|再(?:做|写|起|来)|新建/u.test(s)};
  // Unsupported subjects can be registered without borrowing the weekly
  // report policy. No model or tool is implied by opening a task.
  const request=s.match(/^(?:麻烦|请|帮我|替我|先|再|另|给我)*(?:梳理|整理|撰写|起草|准备|列出|分析|翻译|调研|规划|总结|统计|写)(?:一份|一张|一篇|一个)?([^,。!?]{1,24})[。!]*$/u);
  if (request) return {kind:'create',subject:request[1],again:/^(?:再|另)/u.test(s)};
  return op('unknown');
}

export function nextStep(t,state) {
  if (state==='review') return '核对文件、执行记录和未决结果';
  if (t.stop) return t.done?'不再执行':'等待执行端和子任务结清';
  if (state==='paused'||state==='interrupted') return '等你说继续';
  if (state==='select') return '等你指明是哪件事';
  if (state==='reconcile') return '重新核对进度和授权';
  if (state==='classifying'||state==='clarify') return '等你确认改动范围';
  if (t.noWrite||t.hold&&state==='read-only') return '等你确认写入范围';
  if (state==='supplemented') return '核对新增要求';
  if (state==='connected') return '等待执行端开始处理';
  if (state==='working') return '等结果返回后核对来源';
  if (state==='disconnected') return '核对执行记录后再决定如何继续';
  if (state==='proposed') return '等你确认本版内容及写入范围';
  if (state==='timeout') return '等待执行条件恢复';
  if (state==='revising') return '复核更正项并生成修订稿';
  if (state==='waiting-model') return '等执行端就绪后读取资料';
  return t.saved.length?'接着整理这版草稿':'核对草稿';
}

export function describe(t,state) {
  const n=t.saved.length;
  const progress=n?'已核验并保留 v'+n+'。':'尚无已核验的草稿。';
  const limits=(t.previewed.length?'此前已模拟展示 '+t.previewed.length+' 版。':'')+(t.noWrite?'已禁写。':'')+(t.noSend?'不发送正文。':'');
  if (state==='review') {
    const pending=t.intent?'第 '+t.intent.version+' 版可能已经写入，尚未确认。':'文件或执行结果尚未确认。';
    return '结果待核对，已暂停新操作。账本记录 '+n+' 版。'+pending+limits;
  }
  if (t.stop) return (t.done?'已终止。':'已收到终止要求，正核对在途操作。')+progress+limits;
  const prefix={
    paused:'已暂停。', interrupted:'已暂放。', revising:'已记下更正。', supplemented:'已记下补充。',
    select:'涉及多项工作，先暂停相关新操作。', clarify:'请说明需要调整哪一项。', revoked:'已撤销许可。',
    connected:'已连接执行端。', working:'执行端仍在处理，尚未返回结果。',
    disconnected:'执行端心跳中断，进度待核对。', proposed:'提案已返回，尚未写入。',
    timeout:'执行端未就绪。', 'waiting-model':'已记下任务。', reconcile:'重启后需对账。'
  }[state]||'';
  if (state==='paused'||state==='interrupted') return prefix+progress+limits+'等你说继续。';
  if (state==='saved') return progress+limits+(t.noWrite?'':'可以接着整理。');
  if (state==='clarify') return progress+limits+'你想改的是哪一部分？';
  return prefix+progress+limits+nextStep(t,state)+'。';
}
