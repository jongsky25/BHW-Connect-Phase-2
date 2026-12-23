import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import type { Notification } from "@/lib/notifications/types";
import { NotificationItem } from "./notification-item";

const invitation: Notification = {
  id: "notice",
  notification_type: "pilot.invitation",
  title_fil: "Paanyaya sa pilot",
  title_en: "Pilot invitation",
  body_fil: "Kusang-loob ang pagsali.",
  body_en: "Participation is optional.",
  created_at: "2026-12-23T05:15:00Z",
  link_path: "/training/program/assessor/qualifications",
};

it.each(["fil", "en"] as const)("shows the invitation and its destination in %s", locale => {
  render(<NotificationItem notification={invitation} locale={locale} />);
  const link = screen.getByRole("link");
  expect(link).toHaveAttribute("href", invitation.link_path);
  expect(link).toHaveTextContent(invitation[`title_${locale}`]);
  expect(link).toHaveTextContent(invitation[`body_${locale}`]);
  expect(link).not.toHaveTextContent(locale === "en" ? invitation.body_fil : invitation.body_en);
});
