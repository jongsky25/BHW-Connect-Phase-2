import {render,screen} from '@testing-library/react';
import {expect,it} from 'vitest';
import {AssessorMonitoringPanel} from './assessor-monitoring';

it.each(['fil','en'])('separates retries from current overall achievement in %s',locale=>{
  const en=locale==='en';
  render(<AssessorMonitoringPanel locale={locale} counts={{exam_retry:3,scoring_retry:1,overall_active:0}}/>);
  expect(screen.getByText(en?'Post-test retry':'Ulit sa pangwakas na pagsusulit').nextElementSibling).toHaveTextContent('3');
  expect(screen.getByText(en?'Scoring retry':'Ulit sa pagmamarka').nextElementSibling).toHaveTextContent('1');
  expect(screen.getByText(en?'Active three-chapter certificate':'Aktibong sertipiko sa tatlong kabanata').nextElementSibling).toHaveTextContent('0');
  expect(screen.getByRole('link')).toHaveAttribute('href','/admin/assessor-qualifications');
});
