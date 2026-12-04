"""Read-only timing report from GitHub Actions run and jobs API snapshots."""
import datetime as dt
import json
import sys
import unittest


def timestamp(value):
    if not isinstance(value, str):
        raise ValueError('Missing timestamp')
    parsed = dt.datetime.fromisoformat(value.replace('Z', '+00:00'))
    if parsed.tzinfo is None:
        raise ValueError('Timestamp requires timezone')
    return parsed


def span(start, end):
    seconds = (timestamp(end) - timestamp(start)).total_seconds()
    if seconds < 0:
        raise ValueError('Negative duration')
    return seconds


def measure(run, listing):
    jobs = listing['jobs']
    if listing['total_count'] != len(jobs):
        raise ValueError('Incomplete job listing; fetch all pages')
    if run['status'] != 'completed':
        raise ValueError('Run is not complete')
    if len({job['id'] for job in jobs}) != len(jobs):
        raise ValueError('Duplicate job IDs')
    executed = [job for job in jobs if job['conclusion'] != 'skipped']
    if not executed or any(job['conclusion'] is None for job in executed):
        raise ValueError('Incomplete job execution')
    starts = [timestamp(job['started_at']) for job in executed]
    ends = [timestamp(job['completed_at']) for job in executed]
    first = min(starts)
    gate = next((j for j in executed if j['name'] == 'test'), None)
    initial = [timestamp(j['started_at']) for j in executed if j['name'].startswith('browser / ') or j['name'] in {'unit and latency benchmarks', 'experimental-pcm'}]
    deployment = next((j for j in executed if j['name'] == 'deploy'), None)
    def step_duration(name):
        matches = [s for j in executed for s in j.get('steps', []) if (s['name'] == name or s['name'].startswith(name + '@')) and s.get('conclusion') == 'success']
        return [span(s['started_at'], s['completed_at']) for s in matches]
    live = next((s for s in (deployment or {}).get('steps', []) if s['name'] == 'Verify every published file against the qualified revision' and s.get('conclusion') == 'success'), None)
    commit = run.get('head_commit', {}).get('timestamp')
    return {
        'run_id': run['id'], 'attempt': run.get('run_attempt'), 'conclusion': run['conclusion'],
        'timestamp_resolution': 'API seconds; not billed minutes or subsecond log timing',
        'commit_to_creation_s': span(commit, run['created_at']) if commit else None,
        'queue_to_first_job_s': span(run['created_at'], first.isoformat()),
        'initial_job_start_spread_s': (max(initial)-min(initial)).total_seconds() if initial else None,
        'first_job_to_gate_end_s': span(first.isoformat(), gate['completed_at']) if gate else None,
        'elapsed_job_window_s': (max(ends)-first).total_seconds(),
        'runner_job_seconds': sum(span(j['started_at'],j['completed_at']) for j in executed),
        'job_seconds': {str(j['id']): {'name': j['name'], 'conclusion': j['conclusion'], 'seconds': span(j['started_at'],j['completed_at'])} for j in executed},
        'skipped_jobs': [j['name'] for j in jobs if j['conclusion'] == 'skipped'],
        'install_step_seconds': step_duration('Install locked browser test dependencies'),
        'browser_step_seconds': step_duration('Run browser suite'),
        'packaging_step_seconds': step_duration('Run actions/upload-pages-artifact'),
        'deployment_step_seconds': step_duration('Deploy'),
        'commit_to_verified_publication_s': span(commit,live['completed_at']) if commit and live and deployment['conclusion'] == 'success' else None,
        'cache_condition': 'not inferable from job timing; inspect cache-hit logs separately',
    }


class Tests(unittest.TestCase):
    def setUp(self):
        self.run = {'id': 1, 'status':'completed', 'conclusion':'failure', 'created_at':'2026-12-04T00:00:00Z', 'head_commit':{'timestamp':'2026-12-03T23:59:55Z'}}
        def job(i,name,start,end,result):
            return {'id':i,'name':name,'started_at':f'2026-12-04T00:00:{start:02d}Z','completed_at':f'2026-12-04T00:00:{end:02d}Z','conclusion':result}
        self.jobs = {'total_count':4,'jobs':[job(1,'unit and latency benchmarks',2,12,'success'),job(2,'browser / layout',4,24,'failure'),job(3,'test',25,26,'failure'),job(4,'deploy',27,27,'skipped')]}
    def test_parallel_and_skipped(self):
        result=measure(self.run,self.jobs)
        self.assertEqual(result['runner_job_seconds'],31)
        self.assertEqual(result['queue_to_first_job_s'],2)
        self.assertEqual(result['initial_job_start_spread_s'],2)
        self.assertEqual(result['first_job_to_gate_end_s'],24)
        self.assertEqual(result['skipped_jobs'],['deploy'])
        self.assertIsNone(result['commit_to_verified_publication_s'])
    def test_incomplete(self):
        self.jobs['total_count']=5
        with self.assertRaises(ValueError): measure(self.run,self.jobs)
    def test_duplicate(self):
        self.jobs['jobs'][1]['id']=1
        with self.assertRaises(ValueError): measure(self.run,self.jobs)
    def test_running(self):
        self.run['status']='in_progress'
        with self.assertRaises(ValueError): measure(self.run,self.jobs)
    def test_negative(self):
        self.jobs['jobs'][0]['completed_at']='2026-12-04T00:00:01Z'
        with self.assertRaises(ValueError): measure(self.run,self.jobs)
    def test_publication(self):
        job=self.jobs['jobs'][-1]
        job.update(conclusion='success',completed_at='2026-12-04T00:00:35Z',steps=[{'name':'Verify every published file against the qualified revision','conclusion':'success','started_at':'2026-12-04T00:00:30Z','completed_at':'2026-12-04T00:00:34Z'}])
        self.assertEqual(measure(self.run,self.jobs)['commit_to_verified_publication_s'],39)


if __name__ == '__main__':
    if sys.argv[1:] == ['--self-test']:
        unittest.main(argv=[sys.argv[0]])
    elif len(sys.argv) == 3:
        with open(sys.argv[1]) as run_file, open(sys.argv[2]) as jobs_file:
            print(json.dumps(measure(json.load(run_file),json.load(jobs_file)),indent=2))
    else:
        raise SystemExit('Usage: measure_ci.py --self-test | RUN_JSON JOBS_JSON')
