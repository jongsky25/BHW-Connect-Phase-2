-- Automatic issuance must precede explicit recovery. Verify the holder's display and the original sources.
declare
  progress jsonb := public.rpc_assessor_overall_progress(program);
  cert text := progress#>>'{awards,0,certificateId}';
  display_record jsonb := public.rpc_assessor_overall_certificate_owner(cert);
  original uuid;
begin
  if progress->>'qualifiedCount' is distinct from '3' or progress->>'nextStep' is not null
    or jsonb_array_length(progress->'awards') is distinct from 1
    or display_record->>'status' is distinct from 'active'
    or display_record->>'issuerSignatory' is distinct from 'Test issuer'
    or display_record->>'issuerOrganization' is distinct from 'Test pilot'
    or display_record->>'issuerTitle' is distinct from 'Pilot issuer'
    or display_record#>>'{sources,0,sourceType}' is distinct from 'combined'
    or display_record#>>'{sources,1,sourceType}' is distinct from 'legacy'
    or display_record#>>'{sources,2,sourceId}' is distinct from receipt::text
    or public.rpc_assessor_overall_certificate_verify(cert)->>'available' is distinct from 'false'
    then raise exception 'overall display, sources or privacy mismatch'; end if;
  select id into strict original from assessor_rollout_private.overall_awards where certificate_id=cert::uuid;
  if public.rpc_assessor_overall_award_ensure(program) is distinct from original
    or public.rpc_assessor_overall_progress(program) is distinct from progress
    or (select count(*) from public.audit_events where subject_id=original and event_type='assessor.overall_award.issued')<>1
    then raise exception 'recovery changed an earned certificate'; end if;
end;

-- Switch to the local city administrator for one read of this exact chapter.
-- Do not run automated tests on hosted data.
perform set_config('request.jwt.claim.sub',(select auth_user_id::text from public.users where id=author),true);
result := public.rpc_training_dashboard(null,chapter,'assessor',(select username from public.users where id=actor),1);
if result#>>'{assessor_monitoring,overall_active}' is distinct from '1'
  or result#>>'{people,0,overall_active}' is distinct from 'true'
  or result#>>'{people,0,chapters,0,final_completed}' is distinct from 'true'
  or result#>>'{people,0,chapters,0,retry_phase}' is not null
  or result::text like '%correct_option_index%'
  then raise exception 'admin follow-up did not reflect the completed journey'; end if;
