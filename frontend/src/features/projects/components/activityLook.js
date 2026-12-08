import { CircleCheck, Clock, FilePlus, Pencil, Play, Plus, Square, Users } from "lucide-react";

// The icon for each project activity type.
export function activityIcon(type) {
  switch (type) {
    case "task_completed":
      return CircleCheck;
    case "task_created":
    case "project_created":
      return Plus;
    case "task_updated":
    case "task_moved":
    case "project_updated":
      return Pencil;
    case "timer_started":
      return Play;
    case "timer_stopped":
      return Square;
    case "file_uploaded":
      return FilePlus;
    case "member_added":
      return Users;
    default:
      return Clock;
  }
}
