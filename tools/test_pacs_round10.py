import unittest
from pacs_round8_models import capability_gaps
from pacs_round10_budget import strict, scenario, A_MIN, I_MIN


def point(i=513,a=6400,**changes):
    return dict(dict(pressure=1,free=i,purgeable=0,immediate=i,available=a,filebacked=a-i,
                     swap=0,swapout=1,swapin=1,pageout=1,compressor=0,wired=1,scheduler=1,t=1),**changes)


class Boundaries(unittest.TestCase):
    def test_identity(self):
        for efforts,ok in [(None,False),(False,True),({'off':None,'high':'high'},True),
                           ({'off':'none'},False),({'off':None,'high':None},False)]:
            m=dict(thinking='off',efforts=efforts,profiles={'desktop':['text']})
            self.assertEqual(not capability_gaps(m,'desktop'),ok)

    def test_edges(self):
        b=point()
        for delta,want in [(255,'watch'),(256,'warn'),(384,'limit'),(512,'limit'),(512+1/64,'stop')]:
            self.assertEqual(strict(b,point(compressor=delta)),want)
        for i,want in [(512,'warn'),(256,'limit')]:
            self.assertEqual(strict(b,point(i=i)),want)
        for p,want in [(point(swap=16),'admit'),(point(swap=16.01),'stop'),(point(i=512),'deny'),
                       (point(a=6399),'deny'),(point(swapout=0),'unknown'),(point(swapin=0),'unknown'),
                       (point(pressure=float('nan')),'unknown'),(point(a=float('inf')),'unknown')]:
            self.assertEqual(strict(b,p,True),want)

    def test_scenario(self):
        self.assertFalse(scenario(point(),point(I_MIN,A_MIN)))
        self.assertTrue(scenario(point(),point(I_MIN+1,A_MIN)))
        self.assertFalse(scenario(point(),point(I_MIN+1,A_MIN-1)))
