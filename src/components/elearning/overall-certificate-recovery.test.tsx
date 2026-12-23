import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import {beforeEach,expect,it,vi} from 'vitest';
import {OverallCertificateRecovery} from './overall-certificate-recovery';
import {CHAPTERS} from '@/lib/assessor/certifications';
import type {OverallProgress} from '@/lib/assessor/overall-certifications';

const mocks=vi.hoisted(()=>({rpc:vi.fn(),refresh:vi.fn()}));
vi.mock('next/navigation',()=>({useRouter:()=>({refresh:mocks.refresh})}));
vi.mock('@/lib/supabase/client',()=>({createClient:()=>({rpc:mocks.rpc})}));
beforeEach(()=>vi.clearAllMocks());
const progress:OverallProgress={ruleAvailable:true,qualifiedCount:3,requiredCount:3,nextStep:null,awards:[],
  chapters:CHAPTERS.map(chapterKey=>({chapterKey,status:'qualified'}))};
const show=(data:OverallProgress)=>render(<OverallCertificateRecovery locale="en" programId="manual" progress={data}/>);

it('never offers recovery on a disabled, partial or duplicated source set, or an existing revoked award',()=>{
  for(const data of [{...progress,ruleAvailable:false},{...progress,qualifiedCount:2},
    {...progress,chapters:[progress.chapters[0],progress.chapters[0],progress.chapters[2]]},
    {...progress,awards:[{certificateId:'id',ruleVersion:'v',issuedAt:'2026-12-23',status:'revoked' as const,outputAvailable:true}]}]){
    expect(show(data).container).toBeEmptyDOMElement();
  }
  expect(mocks.rpc).not.toHaveBeenCalled();
});
it('only requests recovery on demand and refreshes after a confirmed response',async()=>{
  mocks.rpc.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({data:'00000000-0000-4000-8000-000000000001'});
  show(progress);
  expect(mocks.rpc).not.toHaveBeenCalled();
  const button=screen.getByRole('button',{name:'Recover overall certificate'});
  fireEvent.click(button);
  expect(await screen.findByRole('alert')).toBeVisible();
  expect(mocks.refresh).not.toHaveBeenCalled();
  fireEvent.click(button);
  await waitFor(()=>expect(mocks.refresh).toHaveBeenCalledOnce());
  expect(mocks.rpc).toHaveBeenCalledWith('rpc_assessor_overall_award_ensure',{p_program_id:'manual'});
  expect(button).toBeDisabled();
});
