import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import {AssessorExam} from './assessor-exam';

const state=vi.hoisted(()=>({submissions:0,opened:0,refreshes:0,lost:false,read:vi.fn()}));
vi.mock('next/navigation',()=>({useRouter:()=>({refresh:()=>{state.refreshes++;}})}));
vi.mock('@/lib/supabase/client',()=>({createClient:()=>({from:(table:string)=>{
  expect(table).toBe('assessor_exam_attempts');
  const query={select:()=>query,eq:()=>query,maybeSingle:state.read};
  return query;
},rpc:async(name:string)=>{
  if(name==='rpc_assessor_exam_open'){
    state.opened++;
    return {data:{attempt_id:`attempt-${state.opened}`,phase:'posttest',passing_percent:80,pretest_late:false,
      questions:[{id:'q1',prompt_en:'Question',prompt_fil:'Tanong',options:[{en:'Correct',fil:'Tama'},{en:'Wrong',fil:'Mali'}]}]},error:null};
  }
  state.submissions++;
  if(state.lost)throw new Error("connection reset");
  return {data:{score_percent:state.submissions===1?79:80,passed:state.submissions>1,phase:'posttest',pretest_late:false},error:null};
}})}));
afterEach(()=>{cleanup();state.submissions=0;state.opened=0;state.refreshes=0;state.lost=false;state.read.mockReset();});

it('shows a failed result, permits retry, and stops after a passing attempt',async()=>{
  render(<AssessorExam chapterId="chapter" phase="posttest" locale="en" chapterHref="/chapter"/>);
  fireEvent.click(screen.getByRole('button',{name:'Start exam'}));
  await screen.findByRole('radio',{name:'Correct'});
  fireEvent.click(screen.getByRole('radio',{name:'Correct'}));
  fireEvent.click(screen.getByRole('button',{name:'Submit answers'}));
  await screen.findByText('Score: 79%');
  expect(screen.getByRole('button',{name:'Retry exam'})).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:'Retry exam'}));
  await screen.findByRole('radio',{name:'Correct'});
  fireEvent.click(screen.getByRole('radio',{name:'Correct'}));
  fireEvent.click(screen.getByRole('button',{name:'Submit answers'}));
  await screen.findByText('Score: 80%');
  expect(screen.getByRole('link',{name:'Start orientation'})).toHaveAttribute('href','/chapter/orientation');
  expect(screen.queryByRole('button',{name:'Retry exam'})).toBeNull();
  expect(state.refreshes).toBe(2);
});

it('requires every answer and renders the diagnostic in Filipino',async()=>{
  render(<AssessorExam chapterId="chapter" phase="pretest" locale="fil" chapterHref="/chapter"/>);
  expect(screen.getByText('Walang pasadong marka. Kumuha nito bago simulan ang mga aralin.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:'Simulan ang pagsusulit'}));
  await screen.findByRole('radio',{name:'Tama'});
  fireEvent.click(screen.getByRole('button',{name:'Isumite ang mga sagot'}));
  await waitFor(()=>expect(screen.getByRole('alert')).toHaveTextContent('Sagutin ang bawat tanong.'));
  expect(state.submissions).toBe(0);
});

it('preserves choices offline and protects departure up to a confirmed Chapter 2 submission',async()=>{
  render(<AssessorExam chapterId="chapter" phase="posttest" locale="en" chapterHref="/assessor/chapter-2"/>);
  const unload = () => !window.dispatchEvent(new Event('beforeunload',{cancelable:true}));
  fireEvent.click(screen.getByRole('button',{name:'Start exam'}));
  const choice = await screen.findByRole('radio',{name:'Correct'});
  expect(unload()).toBe(false);
  fireEvent.click(choice);
  expect(unload()).toBe(true);
  const connection = vi.spyOn(navigator,'onLine','get').mockReturnValue(false);
  try {
    fireEvent(window,new Event('offline'));
    expect(screen.getByText(/Offline\. Reconnect/)).toBeVisible();
    expect(choice).toBeChecked();
  } finally {
    connection.mockRestore();
    fireEvent(window,new Event('online'));
  }
  fireEvent.click(screen.getByRole('button',{name:'Submit answers'}));
  await screen.findByText('Score: 79%');
  await waitFor(()=>expect(unload()).toBe(false));
  expect(screen.queryByText('Review my results')).toBeNull();
});

it.each(['open','submitted'])('checks a lost Chapter 3 submission and recovers an %s attempt without replay',async status=>{
  state.lost=true;
  state.read.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({data:{
    status,phase:'posttest',score_percent:85,passed:true,pretest_late:false,
  }});
  render(<AssessorExam chapterId="chapter" phase="posttest" locale="en" chapterHref="/assessor/chapter-3"/>);
  fireEvent.click(screen.getByRole('button',{name:'Start exam'}));
  const choice=await screen.findByRole('radio',{name:'Correct'});
  fireEvent.click(choice);
  expect(screen.getByText('Answered 1/1')).toBeVisible();
  expect(window.dispatchEvent(new Event('beforeunload',{cancelable:true}))).toBe(false);
  fireEvent.click(screen.getByRole('button',{name:'Submit answers'}));
  const check=await screen.findByRole('button',{name:'Check saved score'});
  expect(screen.queryByRole('button',{name:'Submit answers'})).toBeNull();
  fireEvent.click(check);
  await screen.findByText(/Score still unconfirmed/);
  expect(choice).toBeChecked();
  expect(choice).toBeDisabled();
  fireEvent.click(check);
  if(status==='submitted'){
    expect(await screen.findByText('Score: 85%')).toBeVisible();
    expect(screen.getByRole('link',{name:'Start orientation'})).toBeVisible();
    expect(window.dispatchEvent(new Event('beforeunload',{cancelable:true}))).toBe(true);
  }else{
    expect(await screen.findByRole('button',{name:'Submit answers'})).toBeEnabled();
    expect(choice).toBeChecked();
    expect(choice).toBeEnabled();
  }
  expect(state.submissions).toBe(1);
  expect(state.opened).toBe(1);
});
