import {afterEach, beforeEach, expect, it, vi} from 'vitest';
import {cleanup, render, screen} from '@testing-library/react';
import Page from './page';
import draft from '../../../../../content/assessor/chapter-3-assessment.draft.json';

const state = vi.hoisted(() => ({
  user:true, role:'admin', status:'active', password:false, preview:false, enabled:true, rpc:vi.fn(),
}));
vi.mock('server-only',()=>({}));
vi.mock('next/navigation', () => ({notFound:()=>{throw new Error('NOT_FOUND');}}));
vi.mock('next/headers', () => ({headers:async()=>new Headers({'x-app-preview':state.preview?'1':'0'})}));
vi.mock('next-intl/server', () => ({getLocale:async()=>'fil'}));
vi.mock('@/lib/supabase/request', () => ({
  getRequestAuthUser:async()=>({data:{user:state.user ? {id:'a'} : null}}),
  getRequestAppUser:async()=>({role:state.role,status:state.status,must_change_password:state.password}),
  getRequestMasterFlags:async()=>({elearning:state.enabled}),
}));
vi.mock('@/lib/supabase/server', () => ({createClient:async()=>({rpc:state.rpc})}));

const page = (unit?:string, lang?:string) => Page({searchParams:Promise.resolve({unit,lang})});
beforeEach(()=>{
  Object.assign(state,{user:true,role:'admin',status:'active',password:false,preview:false,enabled:true});
  state.rpc.mockReset().mockResolvedValue({data:[{is_super_admin:true,is_persona:false}],error:null});
});
afterEach(cleanup);

it.each([{user:false},{role:'bhw'},{role:'assessor'},{status:'deactivated'},{password:true},{preview:true},{enabled:false}])(
  'rejects disallowed access before reading the proposal %j',async patch=>{
    Object.assign(state,patch);
    await expect(page()).rejects.toThrow('NOT_FOUND');
    expect(state.rpc).not.toHaveBeenCalled();
  });
it.each([{data:[{is_super_admin:false}]},{data:[]},{data:[{is_super_admin:true,is_persona:true}]},{error:'failed'}])(
  'denies ordinary admins, personas and failed checks %j',async response=>{
    state.rpc.mockResolvedValue(response);
    await expect(page()).rejects.toThrow('NOT_FOUND');
  });
it.each(['0','13','01','3.2','__proto__'])('rejects invalid unit %s',async unit=>{
  await expect(page(unit)).rejects.toThrow('NOT_FOUND');
});
it.each(['fil','en'] as const)('exposes just one unit at a time to the reviewer in %s',async lang=>{
  for (let i=1;i<=12;i++) {
    const {container,unmount}=render(await page(String(i),lang));
    expect(state.rpc).toHaveBeenCalledWith('rpc_super_admin_context');
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(screen.getByRole('link',{name:'3.'+i})).toHaveAttribute('aria-current','page');
    const toggle = screen.getByRole('link',{name:/Basahin sa Filipino|Read in English/});
    expect(toggle).toHaveAttribute('href',`/admin/courses/chapter-3-review?unit=${i}&lang=${lang==='fil'?'en':'fil'}`);
    expect(container.querySelector('form,button,input')).toBeNull();
    for(const q of draft.questions) {
      expect(container.textContent?.includes(q.prompt[lang])).toBe(q.lesson.startsWith('3.'+i+'.'));
    }
    expect(container.textContent).toContain(draft.orientation.cases[i-1].reason[lang]);
    unmount();
  }
});
