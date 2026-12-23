-- Schema only. Invitations are sent separately for an approved round.
-- Keep the existing recipient RLS and do not grant any new write access.
alter table public.notifications
  drop constraint notifications_notification_type_check,
  add constraint notifications_notification_type_check check (
    notification_type in (
      'announcement.created','survey.published','course.published',
      'assessment.decided','forum.reply','flipchart.reviewed','user.transferred',
      'course_session.enrolled','feedback.reply','practice.feedback_released',
      'assessment.arrangement','assessment.formal_feedback','assessment.chapter_review',
      'pilot.invitation'
    )
  ),
  add constraint pilot_invitation_private check (
    notification_type <> 'pilot.invitation' or (
      recipient_user_id is not null and org_unit_id is null
      and subject_type = 'pilot_invitation' and subject_id is not null
    )
  );

create unique index pilot_invitation_once_per_round
  on public.notifications (recipient_user_id, subject_id)
  where notification_type = 'pilot.invitation';
