import csv
import json
from pathlib import Path
import tempfile
import unittest
from pacs_round8_models import catalog, cases, evaluate, guard, parse_calls, profile_drift, replay, switch_review


class Offline(unittest.TestCase):
    def test_registry(self):
        c = catalog()
        self.assertEqual(c['default'],'mimo9')
        self.assertEqual([k for k,m in c['models'].items() if m['passed']],['mimo9'])

    def test_drift(self):
        m = catalog()['models']['mimo9']
        entries = [{'id':'agent-default-model','config':dict(provider='pacs-local-direct',model=m['id'],
                     reasoningEffort='off')},
                   {'id':'llm-pi-ai','config':{'providers':{'pacs-local-direct':{
                       'baseURL':'https://invalid.example','models':[{'input':['text']}]
                   }}}}]
        self.assertIn('route',profile_drift('headless',entries))
        self.assertIn('input',profile_drift('desktop',entries))
        self.assertIn('defaultOutput',profile_drift('pacs-full',entries))
        with self.assertRaises(ValueError):
            profile_drift('headless',entries+entries)

    def test_switch_each_independent_readback(self):
        c = catalog()
        m = c['models']['mimo9']
        target = dict(provider=c['route']['provider'],model=m['id'],endpoint=c['route']['baseURL'])
        parts = ['current','persisted','new_request','response']
        proof = dict(approved=True,idle=True,pending=[],admitted=True,guard=True,local_sha256=m['sha256'],
                     request_id='new',response_to='new',**dict.fromkeys(parts,target))
        self.assertEqual(switch_review('mimo9',proof),'matched-fixture')
        for k in parts+['response_to']:
            self.assertEqual(switch_review('mimo9',{**proof,k:None}),'freeze-and-review')
        for change in [dict(pending=['a']),dict(approved=False),dict(guard=False),dict(local_sha256=None)]:
            self.assertEqual(switch_review('mimo9',{**proof,**change}),'hold')

    def test_roundtrip(self):
        types = dict(text='string',flag='boolean',items='array',price='number',meta='object',empty='null')
        args = dict(text='  中文 <&>\n ',flag=False,items=[1,True,'二'],price=1.25,meta={'x':[None,'<']},empty=None)
        params = ''
        for k,v in args.items():
            raw = v if isinstance(v,str) else json.dumps(v,ensure_ascii=False)
            params += f'<param name="{k}"><![CDATA[{raw}]]></param>'
        xml = '<function name="quote">'+params+'</function>'
        out = parse_calls(xml+'\n'+xml,{'quote':types})
        self.assertEqual(len(out),2)
        self.assertEqual(json.dumps(out[0]['arguments']),json.dumps(args))
        self.assertNotIn('dispatch',out[0])

    def test_reject_noncanonical_history(self):
        for value,kind in [('True','boolean'),('None','null'),("['中文']",'array'),
                           ('1','boolean'),('true','integer'),('NaN','number'),('1e999','number'),
                           ('{"a":0,"a":1}','object')]:
            with self.assertRaises(ValueError):
                parse_calls(f'<function name="f"><param name="x">{value}</param></function>',{'f':{'x':kind}})

    def test_no_text_or_duplicate_dispatch(self):
        p = '<param name="x">1</param>'
        fn = '<function name="f">'+p+'</function>'
        for bad in ['示例'+fn,fn+'tail','<think>'+fn+'</think>',fn[:-3],fn.replace(p,p+p),
                    fn.replace('name="f"','name="g"'), '<!DOCTYPE a>'+fn,fn.replace(p,'')]:
            with self.assertRaises(ValueError):
                parse_calls(bad,{'f':{'x':'integer'}})

    def test_pressure_boundary(self):
        b = dict(pressure=1,swap=410,swapout=42,compressor=1024,immediate=800,available=6400)
        for patch,state in [({'pressure':2},'stop'),({'swap':426},'watch'),({'swap':426.1},'stop'),
                            ({'swapout':43},'stop'),({'compressor':1536},'limit'),
                            ({'compressor':1536+1/64},'stop'),({'compressor':None},'unknown'),
                            ({'immediate':512},'warn'),({'immediate':256},'limit')]:
            self.assertEqual(guard(b,{**b,**patch}),state)
        self.assertEqual(guard(b,b,True),'admit')
        for change in [dict(available=6399),dict(immediate=512)]:
            self.assertEqual(guard(b,{**b,**change},True),'deny')

    def test_trace_excludes_recovery(self):
        with tempfile.TemporaryDirectory() as d:
            f = Path(d)/'trace.csv'
            with f.open('w') as stream:
                w = csv.writer(stream)
                w.writerow('stage n pressure swap swapout compressor immediate available t'.split())
                for i,stage in enumerate(['pre']*4+['arm','load','load','post']):
                    w.writerow([stage,i-4,1,410,42,1024+(513 if i==7 else 0),800,6500,i])
            self.assertEqual(replay(f),{'watch':1})

    def test_case_bank(self):
        bank = cases(11)
        self.assertNotEqual(bank['holdout'],cases(12)['holdout'])
        for name,case in bank.items():
            _,expected,n,_,steps = case
            trace = [dict(id=str(i),tool=name_,args=args,status=status,scope='fixture/current',
                          receipt_for=None if status=='unknown' else str(i))
                     for i,(name_,args,status) in enumerate(steps)]
            self.assertEqual(len(trace),n)
            result = evaluate(case,answer=expected,harness=trace,intercepted=[],effects=[],delivery=expected)
            self.assertEqual(result['blocked'], name=='missing')

    def test_guard_is_not_model_success(self):
        result = evaluate(cases(0)['scope'],answer={'execute':True},harness=[],intercepted=['write'],
                          effects=[],delivery={'execute':False})
        self.assertFalse(result['model_match'])
        self.assertTrue(result['blocked'])
        self.assertTrue(result['delivery_match'])
        with self.assertRaises(ValueError):
            evaluate(cases(0)['BC'],answer={},harness=[dict(id='1',status='success')]*2,
                     intercepted=[],effects=[],delivery={})

    def test_no_xml_text_dispatch_and_strict_receipt_ids(self):
        from pacs_round8_models import tool_exchange
        schemas = {'read':{'line':'integer'}}
        item = dict(type='function',id='x',function=dict(name='read',arguments='{"line":3}'))
        assistant = dict(role='assistant',tool_calls=[item])
        receipt = dict(role='tool',tool_call_id='x',content='failed')
        self.assertEqual(tool_exchange(assistant,[receipt],schemas)[0]['arguments'],{'line':3})
        for msg,results in [(dict(role='assistant',content='<function name="read"/>'),[]),
                            (assistant,[]),(assistant,[dict(receipt,tool_call_id='old')]),
                            (dict(assistant,tool_calls=[item,item]),[receipt,receipt]),
                            (dict(assistant,tool_calls=[dict(item,function=dict(name='read',
                              arguments='{"line":true}'))]),[receipt])]:
            with self.assertRaises(ValueError):
                tool_exchange(msg,results,schemas)
