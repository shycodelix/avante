import {execFileSync} from 'node:child_process';
const token=process.env.GH_DISPATCH_TOKEN;
const n=process.env.PR; const branch=process.env.BRANCH;
const api=(method,path,body)=>JSON.parse(execFileSync('curl',['-sS','-X',method,'-H',`Authorization: Bearer ${token}`,'-H','Accept: application/vnd.github+json','-H','Content-Type: application/json',...(body?['-d',JSON.stringify(body)]:[]),`https://api.github.com${path}`],{encoding:'utf8'}));
const pr0=api('GET',`/repos/shycodelix/avante/pulls/${n}`);
if(pr0.draft){
  const gql=JSON.stringify({query:`mutation { markPullRequestReadyForReview(input: {pullRequestId: "${pr0.node_id}"}) { pullRequest { number isDraft } } }`});
  const out=JSON.parse(execFileSync('curl',['-sS','-X','POST','-H',`Authorization: Bearer ${token}`,'-H','Content-Type: application/json','-d',gql,'https://api.github.com/graphql'],{encoding:'utf8'}));
  console.log('ready',out.data?.markPullRequestReadyForReview?.pullRequest?.isDraft);
}
const deadline=Date.now()+Number(process.env.WAIT_MS||270000);
let last='';
while(true){
  const pr=api('GET',`/repos/shycodelix/avante/pulls/${n}`);
  const head=pr.head.sha;
  const runs=api('GET',`/repos/shycodelix/avante/commits/${head}/check-runs?per_page=100`);
  const checks=runs.check_runs||[];
  const pending=checks.filter(c=>c.status!=='completed').length;
  const bad=checks.filter(c=>c.status==='completed'&&!['success','neutral','skipped'].includes(c.conclusion));
  const snapshot=`state=${pr.state} draft=${pr.draft} mergeable=${pr.mergeable} merge_state=${pr.mergeable_state} checks=${checks.length} pending=${pending} bad=${bad.length}`;
  if(snapshot!==last){ console.log(new Date().toISOString(),snapshot); last=snapshot; }
  if(pr.state==='open' && pr.mergeable===true && pr.mergeable_state==='clean' && checks.length>0 && pending===0 && bad.length===0){
    const commits=api('GET',`/repos/shycodelix/avante/pulls/${n}/commits?per_page=100`).map(c=>c.commit.message.split('\n')[0]);
    const hasClaim=commits.some(m=>m.startsWith('claim R-744')||m.includes('claim R-744'));
    const hasFeat=commits.some(m=>m.startsWith('feat(absorb):'));
    const hasClose=commits.some(m=>m.startsWith('docs(roadmap): close R-744'));
    const hasBuild=commits.some(m=>m.startsWith('build: refresh embedded and changelog'));
    console.log('commits',commits.length,{hasClaim,hasFeat,hasClose,hasBuild});
    if(!(hasClaim&&hasFeat&&hasClose&&hasBuild)) throw Error('missing required commit types');
    const merge=api('PUT',`/repos/shycodelix/avante/pulls/${n}/merge`,{merge_method:'merge',commit_title:`Merge pull request #${n}: R-744/R-745: absorb ISC json-stringify-safe and MIT hash-sum`});
    console.log('MERGE',JSON.stringify(merge));
    break;
  }
  if(bad.length){ console.log('BAD',bad.map(b=>`${b.name}:${b.conclusion}`).join(', ')); process.exit(2); }
  if(Date.now()>deadline){ console.log('TIMEOUT waiting'); process.exit(3); }
  await new Promise(r=>setTimeout(r,15000));
}
