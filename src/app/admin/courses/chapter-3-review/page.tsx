import 'server-only';
import {headers} from 'next/headers';
import {notFound} from 'next/navigation';
import {getLocale} from 'next-intl/server';
import {getRequestAppUser, getRequestAuthUser, getRequestMasterFlags} from '@/lib/supabase/request';
import {createClient} from '@/lib/supabase/server';
import {Chapter3Review} from './review';

type Query = {unit?: string; lang?: string};

export default async function Chapter3ReviewPage({searchParams}: {searchParams: Promise<Query>}) {
  // Draft answer keys must stay behind the real account check even on a direct request.
  const {data: {user}} = await getRequestAuthUser();
  if (!user || (await headers()).get('x-app-preview') === '1') notFound();
  const actor = await getRequestAppUser(user.id);
  if (actor?.role !== 'admin' || actor.status !== 'active' || actor.must_change_password) notFound();
  if (!(await getRequestMasterFlags()).elearning) notFound();
  const {data, error} = await (await createClient()).rpc('rpc_super_admin_context');
  if (error || data?.[0]?.is_super_admin !== true || data[0].is_persona !== false) notFound();

  const {unit, lang} = await searchParams;
  if (unit !== undefined && (typeof unit !== 'string' || !/^(?:[1-9]|1[0-2])$/.test(unit))) notFound();
  const language = lang === 'en' || lang === 'fil' ? lang : await getLocale();
  return <Chapter3Review unit={Number(unit ?? 1)} lang={language === 'en' ? 'en' : 'fil'}/>;
}
