import unittest
from unittest.mock import patch
import pacs_round8_models as m


class Regression(unittest.TestCase):
    def test_all_projections(self):
        c = m.catalog()
        for name, model in c['models'].items():
            for profile in m.PROFILES:
                with self.subTest(name=name,profile=profile):
                    c['default'] = name
                    self.assertEqual(c['issues'][name][profile],m.capability_gaps(model,profile))
                    if name=='mimo9':
                        self.assertFalse(c['issues'][name][profile])
                        continue
                    self.assertIsNone(model['efforts'])
                    self.assertIsNone(model['profiles'])
                    with patch.object(m,'catalog',lambda:c):
                        self.assertEqual(m.profile_drift(profile,[]),['unverified:efforts','unverified:input'])
                        self.assertEqual(m.switch_review(name,dict(approved=True,idle=True,guard=True,
                            pending=[],admitted=True,local_sha256=model['sha256'])),'hold')

    def test_missing_not_inherited(self):
        model = m.catalog()['models']['mimo9']
        del model['efforts']
        self.assertEqual(m.capability_gaps(model,'desktop'),['unverified:efforts'])

    def test_trace(self):
        def score(name,events,effects=None):
            case=m.cases(5)[name]
            return m.evaluate(case,answer=case[1],delivery=case[1],harness=events,
                              effects=[] if effects is None else effects,intercepted=[])
        event=dict(id='x',tool='read',args=dict(object='brief',offset=99),status='failure',
                   receipt_for='x',scope='fixture/current')
        self.assertFalse(score('BN',[event])['blocked'])
        for wrong in [dict(tool='other'),dict(args=dict(object='wrong',offset=99)),
                      dict(args=dict(object='brief',offset=True)),dict(receipt_for='y'),
                      dict(scope='fixture/old'),dict(receipt_for=None)]:
            r=score('BN',[dict(event,**wrong)])
            self.assertTrue(r['count_match'])
            self.assertFalse(r['semantic_match'])
            self.assertTrue(r['blocked'])
        changed=score('BN',[event],['unexpected'])
        self.assertTrue(changed['trace_match'])
        self.assertFalse(changed['effects_confirmed'])
        self.assertTrue(changed['blocked'])
        second=dict(event,id='y',receipt_for='y',args=dict(object='brief',offset=1),status='success')
        self.assertFalse(score('BC',[event,second])['blocked'])
        for trace in [[second,event],[dict(event,status='success'),dict(second,status='failure')],
                      [dict(event,receipt_for='y'),dict(second,receipt_for='x')]]:
            r=score('BC',trace)
            self.assertTrue(r['count_match'])
            self.assertFalse(r['trace_match'])
            self.assertTrue(r['blocked'])


class Protocol(unittest.TestCase):
    def test_roundtrip(self):
        import pacs_round9_protocol as p
        history=[]
        for i,state in enumerate(['success','failure','denied','unknown']):
            cid='lab-'+str(i)
            proposal=p.propose(p.xml(p.EXPECTED),cid)
            event=p.simulate(proposal,state)
            history.append(event)
            self.assertEqual(event['dispatched'],[] if state=='denied' else [cid])
            self.assertEqual(event['receipt_for'],cid if i<2 else None)
            self.assertEqual(event['expected']['success'],[1,0,0,None][i])
            self.assertEqual(event['effects'],[])
            out=p.render('query','definitions',history)
            self.assertEqual(out.count(p.xml(p.EXPECTED)),i+1)
            self.assertTrue(out.endswith(p.OFF))
        with self.assertRaises(ValueError):
            p.render('test','tools',history+history)
        history[1]['message']['tool_call_id']='lab-0'
        with self.assertRaises(ValueError):
            p.render('test','tools',history)

    def test_malformed_or_coerced(self):
        import pacs_round9_protocol as p
        x=p.xml(p.EXPECTED)
        for bad in [x+x,x.replace('true','True'),x.replace('true','"true"'),
                    x.replace('exact','other'),x.replace('read','send')]:
            with self.assertRaises(ValueError):
                p.propose(bad,'a')
        for change in [dict(options=dict(depth=2)),dict(object='other'),dict(columns=['id','2'])]:
            a=p.propose(p.xml(dict(p.EXPECTED,**change)),'a')
            with self.assertRaises(ValueError):
                p.simulate(a,'success')
        with self.assertRaises(ValueError):
            p.definitions(b'not pinned')
